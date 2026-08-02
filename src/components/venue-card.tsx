import Link from "next/link";
import { MapPin, Star, Zap } from "lucide-react";
import type { Venue } from "@/lib/types";
import type { Availability } from "@/lib/slots";
import { SportIcon } from "./sport-icon";
import { clock, money, relativeDay } from "@/lib/format";
import { sportName } from "@/lib/sports";

export function VenueCard({
  venue,
  avail,
  today,
  date,
}: {
  venue: Venue;
  avail: Availability;
  today: string;
  date: string;
}) {
  const nextLabel = avail.next
    ? `${relativeDay(avail.next.date, today)} · ${clock(avail.next.start)}`
    : "Fully booked this week";
  const scarce = avail.total > 0 && avail.open > 0 && avail.open / avail.total < 0.25;

  return (
    <article className="card group relative overflow-hidden transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] focus-within:-translate-y-0.5">
      <div
        className="relative h-28 overflow-hidden"
        style={{ background: `linear-gradient(120deg, ${venue.hue[0]}, ${venue.hue[1]})` }}
      >
        <div className="absolute inset-0 opacity-[0.22] mix-blend-overlay [background:repeating-linear-gradient(90deg,#000_0_2px,transparent_2px_28px)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
        <div className="absolute left-4 top-4 flex gap-1.5">
          {venue.featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
              <Zap className="h-3 w-3" aria-hidden /> Featured
            </span>
          )}
          {venue.partner && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#0b1512]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#04834a] animate-live" aria-hidden />
              Live availability
            </span>
          )}
        </div>
        <div className="absolute bottom-3 right-4 flex gap-1.5 text-white/95">
          {venue.sports.slice(0, 4).map((s) => (
            <SportIcon key={s} sport={s} title={sportName(s)} className="h-[18px] w-[18px]" />
          ))}
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-base font-semibold leading-snug">
            <Link href={`/venues/${venue.slug}?date=${date}`} className="after:absolute after:inset-0">
              {venue.name}
            </Link>
          </h3>
          <span className="flex shrink-0 items-center gap-1 text-sm font-semibold">
            <Star className="h-3.5 w-3.5 fill-warn text-warn" aria-hidden />
            {venue.rating.toFixed(1)}
            <span className="font-normal text-faint">({venue.reviews})</span>
          </span>
        </div>

        <p className="mt-1 flex items-center gap-1 text-sm text-muted">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {venue.area}, {venue.city}
        </p>

        <div className="mt-3.5 flex items-end justify-between gap-3 border-t border-line pt-3.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-faint">
              Next available
            </p>
            <p className={`mt-0.5 text-sm font-semibold ${avail.next ? "text-brand" : "text-muted"}`}>
              {nextLabel}
            </p>
          </div>
          <div className="text-right">
            {avail.from !== null && (
              <p className="text-sm font-semibold">
                {money(avail.from, venue.currency)}
                <span className="font-normal text-faint"> /slot</span>
              </p>
            )}
            <p className={`text-xs ${scarce ? "font-semibold text-accent" : "text-faint"}`}>
              {avail.open} of {avail.total} slots open
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
