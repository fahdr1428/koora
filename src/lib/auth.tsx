"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Emirate, SavedCard, User } from "./types";

/**
 * Device-local accounts.
 *
 * This is a real account *shape* — registration, credential check, session,
 * profile, saved cards — running against localStorage instead of a server. It is
 * deliberately not a security boundary: anything in the browser can read it, so
 * treat it as a demo of the flows, not as authentication. Swapping this provider
 * for a real auth service is the single change needed, because every consumer
 * only touches the interface below.
 *
 * Passwords are salted and hashed rather than stored in the clear — not because
 * that makes client-side storage safe, but because demo credentials get reused
 * on real services and plaintext would leak them.
 */

const USERS_KEY = "koora.users.v2";
const SESSION_KEY = "koora.session.v2";

type StoredUser = User & { salt: string; hash: string };

type AuthValue = {
  hydrated: boolean;
  user: User | null;
  signUp: (input: {
    name: string;
    email: string;
    password: string;
    city?: Emirate;
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
  signIn: (
    email: string,
    password: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  signOut: () => void;
  updateProfile: (patch: Partial<Pick<User, "name" | "phone" | "city">>) => void;
  addCard: (card: Omit<SavedCard, "id" | "isDefault">) => SavedCard | null;
  removeCard: (id: string) => void;
  setDefaultCard: (id: string) => void;
};

const AuthContext = createContext<AuthValue | null>(null);

function readUsers(): StoredUser[] {
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as StoredUser[]) : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]) {
  try {
    window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // Storage unavailable — the session simply won't survive a reload.
  }
}

function randomSalt() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password: string, salt: string) {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Strip the credential fields before anything else sees the user. */
function publicUser(u: StoredUser): User {
  const { salt: _salt, hash: _hash, ...rest } = u;
  return rest;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const id = window.localStorage.getItem(SESSION_KEY);
      if (id) {
        const found = readUsers().find((u) => u.id === id);
        if (found) setUser(publicUser(found));
      }
    } catch {
      // No session to restore.
    }
    setHydrated(true);
  }, []);

  const persistSession = useCallback((id: string | null) => {
    try {
      if (id) window.localStorage.setItem(SESSION_KEY, id);
      else window.localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore.
    }
  }, []);

  const signUp = useCallback<AuthValue["signUp"]>(
    async ({ name, email, password, city }) => {
      const clean = email.trim().toLowerCase();
      if (!clean.includes("@")) return { ok: false, error: "Enter a valid email address." };
      if (password.length < 8)
        return { ok: false, error: "Passwords need to be at least 8 characters." };

      const users = readUsers();
      if (users.some((u) => u.email === clean))
        return { ok: false, error: "There is already an account with that email." };

      const salt = randomSalt();
      const record: StoredUser = {
        id: `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
        name: name.trim() || "Player",
        email: clean,
        city,
        createdAt: new Date().toISOString(),
        cards: [],
        salt,
        hash: await hashPassword(password, salt),
      };

      writeUsers([...users, record]);
      persistSession(record.id);
      setUser(publicUser(record));
      return { ok: true };
    },
    [persistSession],
  );

  const signIn = useCallback<AuthValue["signIn"]>(
    async (email, password) => {
      const clean = email.trim().toLowerCase();
      const found = readUsers().find((u) => u.email === clean);
      // Same message either way — never reveal whether an email is registered.
      const generic = { ok: false as const, error: "Email or password is incorrect." };
      if (!found) return generic;
      const hash = await hashPassword(password, found.salt);
      if (hash !== found.hash) return generic;

      persistSession(found.id);
      setUser(publicUser(found));
      return { ok: true };
    },
    [persistSession],
  );

  const signOut = useCallback(() => {
    persistSession(null);
    setUser(null);
  }, [persistSession]);

  /** Write a change through to both the registry and the session copy. */
  const mutate = useCallback(
    (fn: (u: StoredUser) => StoredUser) => {
      setUser((current) => {
        if (!current) return current;
        const users = readUsers();
        const idx = users.findIndex((u) => u.id === current.id);
        if (idx === -1) return current;
        const next = fn(users[idx]);
        users[idx] = next;
        writeUsers(users);
        return publicUser(next);
      });
    },
    [],
  );

  const updateProfile = useCallback<AuthValue["updateProfile"]>(
    (patch) => mutate((u) => ({ ...u, ...patch })),
    [mutate],
  );

  const addCard = useCallback<AuthValue["addCard"]>(
    (card) => {
      const saved: SavedCard = {
        ...card,
        id: `card_${Math.random().toString(36).slice(2, 10)}`,
        isDefault: true,
      };
      mutate((u) => ({
        ...u,
        cards: [...u.cards.map((c) => ({ ...c, isDefault: false })), saved],
      }));
      return saved;
    },
    [mutate],
  );

  const removeCard = useCallback<AuthValue["removeCard"]>(
    (id) =>
      mutate((u) => {
        const cards = u.cards.filter((c) => c.id !== id);
        // Never leave the wallet without a default.
        if (cards.length && !cards.some((c) => c.isDefault)) cards[0].isDefault = true;
        return { ...u, cards };
      }),
    [mutate],
  );

  const setDefaultCard = useCallback<AuthValue["setDefaultCard"]>(
    (id) => mutate((u) => ({ ...u, cards: u.cards.map((c) => ({ ...c, isDefault: c.id === id })) })),
    [mutate],
  );

  const value = useMemo(
    () => ({
      hydrated,
      user,
      signUp,
      signIn,
      signOut,
      updateProfile,
      addCard,
      removeCard,
      setDefaultCard,
    }),
    [hydrated, user, signUp, signIn, signOut, updateProfile, addCard, removeCard, setDefaultCard],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

/** Derive the card brand from the leading digits, the way a real form would. */
export function detectBrand(number: string): SavedCard["brand"] {
  const digits = number.replace(/\D/g, "");
  if (/^3[47]/.test(digits)) return "amex";
  if (/^5[1-5]/.test(digits) || /^2[2-7]/.test(digits)) return "mastercard";
  return "visa";
}

export function luhnValid(number: string) {
  const digits = number.replace(/\D/g, "");
  if (digits.length < 13) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}
