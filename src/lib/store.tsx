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
import type { Booking, Participant, VenueSync } from "./types";
import { useAuth } from "./auth";

const KEY = "koora.bookings.v2";

type StoreValue = {
  /** False until localStorage has been read — render skeletons, never mismatched markup. */
  hydrated: boolean;
  /** Only the signed-in user's bookings. */
  bookings: Booking[];
  addBooking: (b: Booking) => void;
  cancelBooking: (id: string) => void;
  settleParticipant: (bookingId: string, participantId: string) => void;
  updateSync: (bookingId: string, sync: VenueSync) => void;
  isSlotBooked: (courtId: string, date: string, start: number) => boolean;
  joinedGameIds: Set<string>;
};

const StoreContext = createContext<StoreValue | null>(null);

export function BookingStoreProvider({ children }: { children: ReactNode }) {
  const { user, hydrated: authReady } = useAuth();
  const [all, setAll] = useState<Booking[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) setAll(JSON.parse(raw) as Booking[]);
    } catch {
      // Corrupt or unavailable storage just means an empty demo account.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(all));
    } catch {
      // Ignore quota / private-mode failures.
    }
  }, [all, hydrated]);

  // Bookings belong to an account, so signing out empties the list rather than
  // leaking the previous person's games to whoever signs in next.
  const bookings = useMemo(
    () => (user ? all.filter((b) => b.userId === user.id) : []),
    [all, user],
  );

  const addBooking = useCallback((b: Booking) => {
    setAll((prev) => [b, ...prev.filter((x) => x.id !== b.id)]);
  }, []);

  const cancelBooking = useCallback((id: string) => {
    setAll((prev) => prev.map((b) => (b.id === id ? { ...b, status: "cancelled" as const } : b)));
  }, []);

  const settleParticipant = useCallback((bookingId: string, participantId: string) => {
    setAll((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              participants: b.participants.map((p) =>
                p.id === participantId ? { ...p, status: "paid" as const } : p,
              ),
            }
          : b,
      ),
    );
  }, []);

  const updateSync = useCallback((bookingId: string, sync: VenueSync) => {
    setAll((prev) => prev.map((b) => (b.id === bookingId ? { ...b, sync } : b)));
  }, []);

  const isSlotBooked = useCallback(
    (courtId: string, date: string, start: number) =>
      bookings.some(
        (b) =>
          b.status === "confirmed" &&
          b.courtId === courtId &&
          b.date === date &&
          b.start === start,
      ),
    [bookings],
  );

  const joinedGameIds = useMemo(
    () =>
      new Set(
        bookings.filter((b) => b.status === "confirmed" && b.gameId).map((b) => b.gameId as string),
      ),
    [bookings],
  );

  const value = useMemo(
    () => ({
      hydrated: hydrated && authReady,
      bookings,
      addBooking,
      cancelBooking,
      settleParticipant,
      updateSync,
      isSlotBooked,
      joinedGameIds,
    }),
    [
      hydrated,
      authReady,
      bookings,
      addBooking,
      cancelBooking,
      settleParticipant,
      updateSync,
      isSlotBooked,
      joinedGameIds,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useBookings() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useBookings must be used inside <BookingStoreProvider>");
  return ctx;
}

export function outstanding(participants: Participant[]) {
  return participants.filter((p) => p.status === "pending").reduce((sum, p) => sum + p.amount, 0);
}

export function reference() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `KC-${out}`;
}
