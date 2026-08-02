"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock, Check, MapPin, Users } from "lucide-react";
import type { DropInGame, SportId, Venue } from "@/lib/types";
import { LEVEL_LABEL } from "@/lib/dropin";
import { clock, money, relativeDay } from "@/lib/format";
import { SPORTS, sportName } from "@/lib/sports";
import { SportIcon } from "./sport-icon";
import { useBookings } from "@/lib/store";

type Row = { game: DropInGame; venue: Venue };

export function DropInList({ rows, today }: { rows: Row[]; today: string }) {
  const { joinedGameIds, hydrated } = useBookings();
  const [sport, setSport] = useState<SportId | null>(null);
  const [city, setCity] = useState<string | null>(null);

  const cities = Array.from(new Set(rows.map((r) => r.venue.city))).sort();
  const sports = SPORTS.filter((s) => rows.some((r) => r.game.sport === s.id));

  const filtered = rows
    .filter((r) => (sport ? r.game.sport === sport : true))
    .filter((r) => (city ? r.venue.city === city : true));

  return (
    <>
      <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label="Filter by sport">
        <Chip active={!sport} onClick={() => setSport(null)}>
          All sports
        </Chip>
        {sports.map((s) => (
          <Chip key={s.id} active={sport === s.id} onClick={() => setSport(s.id)}>
            <SportIcon sport={s.id} className="h-4 w-4" />
            {s.short}
          </Chip>
        ))}
      </div>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label="Filter by city">
        <Chip active={!city} onClick={() => setCity(null)}>
          Everywhere
        </Chip>
        {cities.map((c) => (
          <Chip key={c} active={city === c} onClick={() => setCity(c)}>
            {c}
          </Chip>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="card mt-6 p-6 text-sm text-muted">
          No drop-in games match that yet. New sessions are added every week.
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {filtered.map(({ game, venue }) => {
            const joined = hydrated && joinedGameIds.has(game.id);
            const left = Math.max(0, game.capacity - game.joined);
            const pct = Math.round((game.joined / game.capacity) * 100);

            return (
              <li key={game.id} id={game.id} className="scroll-mt-24">
                <article className="card p-4 sm:p-5">
                  <div className="flex flex-wrap items-start gap-4">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                      <SportIcon sport={game.sport} className="h-6 w-6" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-bold">{game.title}</h3>
                        <span className="chip">{LEVEL_LABEL[game.level]}</span>
                        {joined && (
                          <span className="chip border-brand/40 bg-brand-soft text-brand">
                            <Check className="h-3.5 w-3.5" aria-hidden /> You&apos;re in
                          </span>
                        )}
                      </div>

                      <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                        <span className="flex items-center gap-1.5">
                          <CalendarClock className="h-4 w-4" aria-hidden />
                          {relativeDay(game.date, today)} · {clock(game.start)}–{clock(game.end)}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <MapPin className="h-4 w-4" aria-hidden />
                          <Link
                            href={`/venues/${venue.slug}`}
                            className="underline-offset-4 hover:text-text hover:underline"
                          >
                            {venue.name}
                          </Link>
                          , {venue.area}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Users className="h-4 w-4" aria-hidden />
                          {sportName(game.sport)} · hosted by {game.host}
                        </span>
                      </p>

                      <div className="mt-3 max-w-sm">
                        <div className="flex items-center justify-between text-xs">
                          <span className={left <= 2 ? "font-semibold text-accent" : "text-muted"}>
                            {left > 0 ? `${left} of ${game.capacity} spots left` : "Full"}
                          </span>
                          <span className="text-faint">{pct}% filled</span>
                        </div>
                        <div
                          className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sunken"
                          role="progressbar"
                          aria-valuenow={pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${game.title} capacity`}
                        >
                          <span
                            className={`block h-full rounded-full transition-[width] duration-300 ${
                              left <= 2 ? "bg-accent" : "bg-brand"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex w-full shrink-0 items-center justify-between gap-3 sm:w-auto sm:flex-col sm:items-end">
                      <p className="font-display text-xl font-bold tabular-nums">
                        {money(game.pricePerPlayer, venue.currency)}
                        <span className="text-sm font-normal text-faint"> pp</span>
                      </p>
                      {joined ? (
                        <Link
                          href="/bookings"
                          className="inline-flex min-h-[44px] items-center rounded-xl border border-line px-4 text-sm font-semibold text-muted transition-colors duration-200 hover:text-text"
                        >
                          View booking
                        </Link>
                      ) : (
                        <Link
                          href={`/checkout?game=${game.id}`}
                          className={`inline-flex min-h-[44px] items-center rounded-xl px-4 text-sm font-semibold transition-[filter,transform] duration-200 active:scale-[0.98] ${
                            left > 0
                              ? "bg-brand text-brand-ink hover:brightness-105"
                              : "border border-line text-muted"
                          }`}
                        >
                          {left > 0 ? "Grab a spot" : "Join waitlist"}
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors duration-200 ${
        active
          ? "border-brand bg-brand text-brand-ink"
          : "border-line bg-elevated text-muted hover:border-line-strong hover:text-text"
      }`}
    >
      {children}
    </button>
  );
}
