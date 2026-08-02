"use client";

import Link from "next/link";
import { useState } from "react";
import {
  BellRing,
  CalendarX2,
  Check,
  ChevronRight,
  MapPin,
  Ticket,
} from "lucide-react";
import { useBookings, outstanding } from "@/lib/store";
import { getCourt, getVenue } from "@/lib/venues";
import { clock, initials, money, relativeDay } from "@/lib/format";
import { SportIcon } from "./sport-icon";
import type { Booking } from "@/lib/types";

const SPLIT_LABEL: Record<Booking["splitMode"], string> = {
  full: "Paid in full",
  even: "Split evenly",
  custom: "Custom split",
  deposit: "Deposit paid",
};

export function BookingsClient({ today }: { today: string }) {
  const { bookings, hydrated } = useBookings();

  if (!hydrated) {
    return (
      <div className="mt-8 space-y-3" aria-busy="true" aria-label="Loading bookings">
        {[0, 1].map((i) => (
          <div key={i} className="card h-40 animate-pulse bg-elevated" />
        ))}
      </div>
    );
  }

  const active = bookings.filter((b) => b.status === "confirmed" && b.date >= today);
  const past = bookings.filter((b) => b.status !== "confirmed" || b.date < today);

  if (bookings.length === 0) {
    return (
      <div className="card mt-8 flex flex-col items-center gap-3 p-12 text-center">
        <Ticket className="h-8 w-8 text-faint" aria-hidden />
        <h2 className="font-display text-xl font-semibold">No bookings yet</h2>
        <p className="max-w-sm text-sm text-muted">
          Find a slot at any venue on the platform, or grab a spot in one of this week&apos;s
          drop-in games.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Link
            href="/venues"
            className="inline-flex min-h-[48px] items-center rounded-xl bg-brand px-5 text-sm font-semibold text-brand-ink"
          >
            Find a venue
          </Link>
          <Link
            href="/drop-in"
            className="inline-flex min-h-[48px] items-center rounded-xl border border-line px-5 text-sm font-medium text-muted transition-colors duration-200 hover:text-text"
          >
            Drop-in games
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-8">
      <section>
        <h2 className="font-display text-xl font-bold">Upcoming ({active.length})</h2>
        {active.length === 0 ? (
          <p className="card mt-3 p-5 text-sm text-muted">
            Nothing coming up.{" "}
            <Link href="/venues" className="font-semibold text-brand underline underline-offset-4">
              Book your next game
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {active.map((b) => (
              <li key={b.id}>
                <BookingCard booking={b} today={today} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {past.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-bold">Past & cancelled</h2>
          <ul className="mt-3 space-y-3">
            {past.map((b) => (
              <li key={b.id}>
                <BookingCard booking={b} today={today} archived />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function BookingCard({
  booking,
  today,
  archived = false,
}: {
  booking: Booking;
  today: string;
  archived?: boolean;
}) {
  const { settleParticipant, cancelBooking } = useBookings();
  const [nudged, setNudged] = useState<string[]>([]);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const venue = getVenue(booking.venueId);
  const entry = getCourt(booking.courtId);
  if (!venue || !entry) return null;

  const owed = outstanding(booking.participants);
  const others = booking.participants.filter((p) => !p.organiser);

  return (
    <article className={`card overflow-hidden ${archived ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-start gap-4 p-4 sm:p-5">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
          <SportIcon sport={entry.court.sport} className="h-6 w-6" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg font-bold">
              <Link href={`/venues/${venue.slug}`} className="hover:text-brand">
                {venue.name}
              </Link>
            </h3>
            {booking.status === "cancelled" && (
              <span className="chip border-danger/40 text-danger">Cancelled</span>
            )}
            {booking.kind === "dropin" && <span className="chip">Drop-in</span>}
          </div>

          <p className="mt-1 text-sm text-muted">
            {entry.court.name} · {entry.court.format}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="font-semibold">
              {relativeDay(booking.date, today)}, {clock(booking.start)}–{clock(booking.end)}
            </span>
            <span className="flex items-center gap-1.5 text-muted">
              <MapPin className="h-4 w-4" aria-hidden /> {venue.address}
            </span>
          </p>
        </div>

        <div className="text-right">
          <p className="font-mono text-xs text-faint">{booking.reference}</p>
          <p className="font-display text-xl font-bold tabular-nums">
            {money(booking.total, booking.currency)}
          </p>
          <p className="text-xs text-muted">{SPLIT_LABEL[booking.splitMode]}</p>
        </div>
      </div>

      {others.length > 0 && (
        <div className="border-t border-line bg-sunken p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">
              {owed > 0 ? (
                <>
                  {money(owed, booking.currency)} outstanding from {others.filter((p) => p.status === "pending").length}{" "}
                  player{others.filter((p) => p.status === "pending").length === 1 ? "" : "s"}
                </>
              ) : (
                "Everyone has paid"
              )}
            </h4>
            {booking.splitMode === "deposit" && (
              <span className="text-xs text-muted">Balance due 2h before kick-off</span>
            )}
          </div>

          <ul className="mt-3 space-y-2">
            {booking.participants.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <span
                  aria-hidden
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold ${
                    p.status === "paid" ? "bg-brand text-brand-ink" : "bg-elevated text-muted"
                  }`}
                >
                  {initials(p.name) || "?"}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">
                  {p.name}
                  {p.organiser && <span className="ml-1.5 text-xs text-faint">Organiser</span>}
                </span>
                <span className="text-sm font-semibold tabular-nums">
                  {money(p.amount, booking.currency)}
                </span>
                {p.status === "paid" ? (
                  <span className="inline-flex min-w-[5.5rem] items-center justify-center gap-1 rounded-lg bg-brand-soft px-2.5 py-1.5 text-xs font-semibold text-brand">
                    <Check className="h-3.5 w-3.5" aria-hidden /> Paid
                  </span>
                ) : archived ? (
                  <span className="min-w-[5.5rem] text-center text-xs text-faint">Unpaid</span>
                ) : (
                  <span className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setNudged((n) => [...new Set([...n, p.id])])}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-medium text-muted transition-colors duration-200 hover:text-text"
                    >
                      <BellRing className="h-3.5 w-3.5" aria-hidden />
                      {nudged.includes(p.id) ? "Reminded" : "Remind"}
                    </button>
                    <button
                      type="button"
                      onClick={() => settleParticipant(booking.id, p.id)}
                      className="inline-flex min-h-[36px] items-center rounded-lg bg-brand px-2.5 text-xs font-semibold text-brand-ink transition-[filter] duration-200 hover:brightness-105"
                    >
                      Mark paid
                    </button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {!archived && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-5">
          <p className="text-xs text-faint">Free cancellation up to 24 hours before kick-off.</p>
          {confirmCancel ? (
            <span className="flex items-center gap-2">
              <span className="text-xs text-muted">Cancel this booking?</span>
              <button
                type="button"
                onClick={() => cancelBooking(booking.id)}
                className="inline-flex min-h-[36px] items-center rounded-lg bg-danger px-3 text-xs font-semibold text-white"
              >
                Yes, cancel
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                className="inline-flex min-h-[36px] items-center rounded-lg border border-line px-3 text-xs font-medium text-muted"
              >
                Keep it
              </button>
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-muted transition-colors duration-200 hover:border-danger hover:text-danger"
              >
                <CalendarX2 className="h-3.5 w-3.5" aria-hidden /> Cancel booking
              </button>
              <Link
                href={`/venues/${venue.slug}?date=${booking.date}`}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-brand"
              >
                Book again <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </span>
          )}
        </div>
      )}
    </article>
  );
}
