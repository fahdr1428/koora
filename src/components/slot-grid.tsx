"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import type { Court, Slot, Venue } from "@/lib/types";
import { clock, money } from "@/lib/format";
import { useBookings } from "@/lib/store";
import { SportIcon } from "./sport-icon";

export function SlotGrid({
  venue,
  groups,
  today,
  nowMinutes,
  date,
}: {
  venue: Venue;
  groups: { court: Court; slots: Slot[] }[];
  today: string;
  nowMinutes: number;
  date: string;
}) {
  const { isSlotBooked, hydrated } = useBookings();

  if (groups.length === 0) {
    return (
      <p className="card p-6 text-sm text-muted">
        No courts match that sport at this venue. Clear the sport filter to see everything.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {groups.map(({ court, slots }) => {
        const openCount = slots.filter(
          (s) =>
            s.status === "open" &&
            !(date === today && s.start < nowMinutes) &&
            !(hydrated && isSlotBooked(court.id, s.date, s.start)),
        ).length;

        return (
          <section key={court.id} aria-labelledby={`court-${court.id}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                id={`court-${court.id}`}
                className="flex items-center gap-2 font-display text-lg font-semibold"
              >
                <SportIcon sport={court.sport} className="h-5 w-5 text-brand" />
                {court.name}
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <span className="chip">{court.format}</span>
                <span className="chip">{court.surface}</span>
                <span className="chip">{court.indoor ? "Indoor" : "Outdoor"}</span>
                <span className="chip">
                  {money(court.pricePerHour, venue.currency)}/hr
                </span>
              </div>
            </div>

            <p className="mt-1.5 text-xs text-faint">
              {openCount > 0
                ? `${openCount} slot${openCount === 1 ? "" : "s"} open`
                : "Nothing left on this court today"}
            </p>

            <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2">
              {slots.map((slot) => {
                const past = date === today && slot.start < nowMinutes;
                const mine = hydrated && isSlotBooked(court.id, slot.date, slot.start);
                const disabled = past || mine || slot.status !== "open";

                if (disabled) {
                  return (
                    <li key={slot.id}>
                      <span
                        aria-disabled="true"
                        className={`flex min-h-[62px] flex-col justify-center rounded-xl border border-line px-3 py-2 text-left ${
                          mine ? "border-brand/60 bg-brand-soft" : "bg-sunken"
                        }`}
                      >
                        <span
                          className={`font-display text-base font-bold tabular-nums ${
                            mine ? "text-brand" : "text-faint line-through decoration-1"
                          }`}
                        >
                          {clock(slot.start)}
                        </span>
                        <span className="flex items-center gap-1 text-[11px] text-faint">
                          {mine ? (
                            "Yours"
                          ) : past ? (
                            "Passed"
                          ) : slot.status === "held" ? (
                            <>
                              <Lock className="h-3 w-3" aria-hidden /> On hold
                            </>
                          ) : (
                            "Booked"
                          )}
                        </span>
                      </span>
                    </li>
                  );
                }

                return (
                  <li key={slot.id}>
                    <Link
                      href={`/checkout?slot=${slot.id}`}
                      className="flex min-h-[62px] flex-col justify-center rounded-xl border border-line bg-elevated px-3 py-2 transition-[border-color,transform,background] duration-200 hover:border-brand hover:bg-brand-soft active:scale-[0.98]"
                    >
                      <span className="font-display text-base font-bold tabular-nums">
                        {clock(slot.start)}–{clock(slot.end)}
                      </span>
                      <span className="flex items-center gap-1.5 text-[11px]">
                        <span className="font-semibold text-brand">
                          {money(slot.price, venue.currency)}
                        </span>
                        {slot.peak && <span className="text-warn">Peak</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
