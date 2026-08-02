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
import type { Booking, Participant } from "./types";

const KEY = "koora.bookings.v1";

type StoreValue = {
  /** False until localStorage has been read — render skeletons, never mismatched markup. */
  hydrated: boolean;
  bookings: Booking[];
  addBooking: (b: Booking) => void;
  cancelBooking: (id: string) => void;
  settleParticipant: (bookingId: string, participantId: string) => void;
  nudgeAll: (bookingId: string) => void;
  isSlotBooked: (courtId: string, date: string, start: number) => boolean;
  joinedGameIds: Set<string>;
};

const StoreContext = createContext<StoreValue | null>(null);

export function BookingStoreProvider({ children }: { children: ReactNode }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) setBookings(JSON.parse(raw) as Booking[]);
    } catch {
      // Corrupt or unavailable storage just means an empty demo account.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(bookings));
    } catch {
      // Ignore quota / private-mode failures.
    }
  }, [bookings, hydrated]);

  const addBooking = useCallback((b: Booking) => {
    setBookings((prev) => [b, ...prev.filter((x) => x.id !== b.id)]);
  }, []);

  const cancelBooking = useCallback((id: string) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: "cancelled" as const } : b)),
    );
  }, []);

  const settleParticipant = useCallback((bookingId: string, participantId: string) => {
    setBookings((prev) =>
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

  const nudgeAll = useCallback((bookingId: string) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? { ...b, participants: b.participants.map((p) => ({ ...p })) }
          : b,
      ),
    );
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
      hydrated,
      bookings,
      addBooking,
      cancelBooking,
      settleParticipant,
      nudgeAll,
      isSlotBooked,
      joinedGameIds,
    }),
    [hydrated, bookings, addBooking, cancelBooking, settleParticipant, nudgeAll, isSlotBooked, joinedGameIds],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useBookings() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useBookings must be used inside <BookingStoreProvider>");
  return ctx;
}

/** Split `total` across `n` people without losing pennies to rounding. */
export function evenSplit(total: number, n: number): number[] {
  if (n <= 0) return [];
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / n);
  const remainder = cents - base * n;
  return Array.from({ length: n }, (_, i) => (base + (i < remainder ? 1 : 0)) / 100);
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
