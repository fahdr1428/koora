import { Suspense } from "react";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { VenueFilters } from "@/components/venue-filters";
import { VenueCard } from "@/components/venue-card";
import { CITIES, VENUES } from "@/lib/venues";
import { availability } from "@/lib/slots";
import { platformNow } from "@/lib/clock";
import { relativeDay } from "@/lib/format";
import { sportName } from "@/lib/sports";
import type { SportId } from "@/lib/types";

// Availability is relative to "now", so never serve a build-time snapshot.
export const dynamic = "force-dynamic";

export const metadata = { title: "Find a venue" };

const WINDOWS: Record<string, { from: number; to: number }> = {
  morning: { from: 0, to: 12 * 60 },
  afternoon: { from: 12 * 60, to: 17 * 60 },
  evening: { from: 17 * 60, to: 24 * 60 },
};

type SearchParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function VenuesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const { today, nowMinutes } = platformNow();

  const sport = one(sp.sport) as SportId | undefined;
  const city = one(sp.city);
  const date = one(sp.date) ?? today;
  const time = one(sp.time) ?? "any";
  const indoorParam = one(sp.indoor);
  const sort = one(sp.sort) ?? "soonest";

  const indoor = indoorParam === "yes" ? true : indoorParam === "no" ? false : undefined;
  const window = WINDOWS[time];

  const results = VENUES.filter((v) => (sport ? v.sports.includes(sport) : true))
    .filter((v) => (city ? v.city === city : true))
    .filter((v) =>
      indoor === undefined
        ? true
        : v.courts.some((c) => c.indoor === indoor && (!sport || c.sport === sport)),
    )
    .map((venue) => ({
      venue,
      avail: availability(venue, date, { sport, nowMinutes, today, window, indoor }),
    }))
    .filter((r) => r.avail.total > 0);

  results.sort((a, b) => {
    // Featured partners get a lift, but never above a genuinely sooner slot.
    if (sort === "most") return b.avail.open - a.avail.open;
    if (sort === "rating") return b.venue.rating - a.venue.rating;
    if (sort === "price") {
      const av = a.avail.from ?? Infinity;
      const bv = b.avail.from ?? Infinity;
      return av - bv;
    }
    const an = a.avail.next;
    const bn = b.avail.next;
    if (!an && !bn) return Number(b.venue.featured) - Number(a.venue.featured);
    if (!an) return 1;
    if (!bn) return -1;
    if (an.date !== bn.date) return an.date < bn.date ? -1 : 1;
    if (an.start !== bn.start) return an.start - bn.start;
    return Number(b.venue.featured) - Number(a.venue.featured);
  });

  const openTotal = results.reduce((sum, r) => sum + r.avail.open, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">
          {sport ? `${sportName(sport)} in ${city ?? "every city"}` : "Find a slot"}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {openTotal} open slot{openTotal === 1 ? "" : "s"} across {results.length} venue
          {results.length === 1 ? "" : "s"} · {relativeDay(date, today)}
          {time !== "any" && ` · ${time}s`}
        </p>
      </header>

      <Suspense fallback={<div className="h-40" />}>
        <VenueFilters cities={CITIES} today={today} />
      </Suspense>

      {results.length === 0 ? (
        <div className="card mt-8 flex flex-col items-center gap-3 p-12 text-center">
          <SearchX className="h-8 w-8 text-faint" aria-hidden />
          <h2 className="font-display text-xl font-semibold">Nothing matches that yet</h2>
          <p className="max-w-sm text-sm text-muted">
            Try widening the time window, switching city, or looking at another day — most venues
            release new inventory 14 days ahead.
          </p>
          <Link
            href="/venues"
            className="mt-2 inline-flex min-h-[44px] items-center rounded-xl bg-brand px-5 text-sm font-semibold text-brand-ink"
          >
            Reset filters
          </Link>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map(({ venue, avail }) => (
            <li key={venue.id}>
              <VenueCard venue={venue} avail={avail} today={today} date={date} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
