import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Accessibility,
  ArrowLeft,
  Coffee,
  Dumbbell,
  Lightbulb,
  MapPin,
  ParkingCircle,
  ShowerHead,
  Star,
  Train,
  Users,
  Wallet,
} from "lucide-react";
import { VENUE_BY_SLUG } from "@/lib/venues";
import { slotsForVenue } from "@/lib/slots";
import { platformNow } from "@/lib/clock";
import { SlotGrid } from "@/components/slot-grid";
import { SportIcon } from "@/components/sport-icon";
import { addDays, clock, dayName, dayNumber, money, relativeDay } from "@/lib/format";
import { sportName } from "@/lib/sports";
import type { Amenity, SportId } from "@/lib/types";

// Availability is relative to "now", so never serve a build-time snapshot.
export const dynamic = "force-dynamic";

const AMENITY: Record<Amenity, { label: string; Icon: typeof Coffee }> = {
  parking: { label: "Free parking", Icon: ParkingCircle },
  changing: { label: "Changing rooms", Icon: Users },
  showers: { label: "Showers", Icon: ShowerHead },
  floodlights: { label: "Floodlit", Icon: Lightbulb },
  cafe: { label: "Café", Icon: Coffee },
  equipment: { label: "Equipment included", Icon: Dumbbell },
  spectator: { label: "Spectator area", Icon: Users },
  wheelchair: { label: "Step-free access", Icon: Accessibility },
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const venue = VENUE_BY_SLUG.get(slug);
  return { title: venue ? venue.name : "Venue" };
}

export default async function VenuePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const venue = VENUE_BY_SLUG.get(slug);
  if (!venue) notFound();

  const { today, nowMinutes } = platformNow();
  const rawDate = Array.isArray(sp.date) ? sp.date[0] : sp.date;
  const date = rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : today;
  const rawSport = Array.isArray(sp.sport) ? sp.sport[0] : sp.sport;
  const sport = venue.sports.includes(rawSport as SportId) ? (rawSport as SportId) : undefined;

  const groups = slotsForVenue(venue, date, sport);
  const cheapest = Math.min(...venue.courts.map((c) => c.pricePerHour));

  return (
    <div>
      {/* Hero */}
      <div
        className="relative h-48 sm:h-64"
        style={{ background: `linear-gradient(120deg, ${venue.hue[0]}, ${venue.hue[1]})` }}
      >
        <div className="absolute inset-0 opacity-[0.18] mix-blend-overlay [background:repeating-linear-gradient(90deg,#000_0_2px,transparent_2px_36px)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--ink)] via-[var(--ink)]/25 to-transparent" />
        <div className="relative mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
          <Link
            href="/venues"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-black/40 px-3 text-sm font-medium text-white backdrop-blur transition-colors duration-200 hover:bg-black/60"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden /> All venues
          </Link>
        </div>
      </div>

      {/* relative + z-10: the hero above is positioned, so static content would paint under it */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <header className="-mt-14 sm:-mt-16">
          <div className="flex flex-wrap items-center gap-2">
            {venue.partner && (
              <span className="chip border-brand/40 bg-brand-soft text-brand">
                <span className="h-1.5 w-1.5 rounded-full bg-brand animate-live" aria-hidden />
                Live availability
              </span>
            )}
            {venue.sports.map((s) => (
              <Link key={s} href={`/venues/${venue.slug}?date=${date}&sport=${s}`} className="chip hover:text-text">
                <SportIcon sport={s} className="h-4 w-4" />
                {sportName(s)}
              </Link>
            ))}
            {sport && (
              <Link href={`/venues/${venue.slug}?date=${date}`} className="chip text-brand">
                Clear sport
              </Link>
            )}
          </div>

          <h1 className="mt-3 font-display text-3xl font-bold sm:text-5xl">{venue.name}</h1>

          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted">
            <span className="flex items-center gap-1.5 font-semibold text-text">
              <Star className="h-4 w-4 fill-warn text-warn" aria-hidden />
              {venue.rating.toFixed(1)}
              <span className="font-normal text-faint">({venue.reviews.toLocaleString()} reviews)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4" aria-hidden /> {venue.address}
            </span>
            <span className="flex items-center gap-1.5">
              <Train className="h-4 w-4" aria-hidden /> {venue.transit}
            </span>
            <span className="flex items-center gap-1.5">
              <Wallet className="h-4 w-4" aria-hidden /> From {money(cheapest, venue.currency)}/hr
            </span>
          </div>

          <p className="mt-4 max-w-3xl text-muted">{venue.blurb}</p>

          <ul className="mt-4 flex flex-wrap gap-2">
            {venue.amenities.map((a) => {
              const { label, Icon } = AMENITY[a];
              return (
                <li key={a} className="chip">
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                  {label}
                </li>
              );
            })}
          </ul>
        </header>

        {/* Date strip */}
        <div className="sticky top-16 z-30 -mx-4 mt-8 border-y border-line bg-[color-mix(in_srgb,var(--ink)_88%,transparent)] px-4 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:border sm:px-3">
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {Array.from({ length: 14 }, (_, i) => addDays(today, i)).map((d) => {
              const active = d === date;
              return (
                <Link
                  key={d}
                  href={`/venues/${venue.slug}?date=${d}${sport ? `&sport=${sport}` : ""}`}
                  aria-current={active ? "date" : undefined}
                  className={`flex min-h-[58px] w-14 shrink-0 flex-col items-center justify-center rounded-xl border text-sm transition-colors duration-200 ${
                    active
                      ? "border-brand bg-brand text-brand-ink"
                      : "border-line bg-elevated text-muted hover:border-line-strong hover:text-text"
                  }`}
                >
                  <span className="text-[11px] font-medium uppercase tracking-wide">
                    {d === today ? "Today" : dayName(d)}
                  </span>
                  <span className="font-display text-lg font-bold leading-tight">{dayNumber(d)}</span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="grid gap-8 py-8 lg:grid-cols-[1fr_20rem] lg:items-start">
          <div>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-bold">
                {relativeDay(date, today)} · availability
              </h2>
              <ul className="flex flex-wrap gap-3 text-xs text-muted">
                <Legend className="border-brand bg-brand-soft">Open</Legend>
                <Legend className="border-line bg-sunken">Taken</Legend>
                <Legend className="border-warn/60 bg-warn-soft">Peak price</Legend>
              </ul>
            </div>

            <SlotGrid
              venue={venue}
              groups={groups}
              today={today}
              nowMinutes={nowMinutes}
              date={date}
            />
          </div>

          <aside className="card sticky top-36 hidden p-5 lg:block">
            <h2 className="font-display text-lg font-semibold">Good to know</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <Row label="Opening hours">
                {clock(venue.hours.open)} – {clock(venue.hours.close)}
              </Row>
              <Row label="Courts & pitches">{venue.courts.length}</Row>
              <Row label="Booking window">14 days ahead</Row>
              <Row label="Cancellation">Free up to 24h before</Row>
              <Row label="Confirmation">
                {venue.partner ? "Instant" : "Within 2 hours"}
              </Row>
            </dl>
            <p className="mt-5 rounded-xl bg-brand-soft p-3 text-xs leading-relaxed text-text">
              Booking for a group? Choose <strong>Split the bill</strong> at checkout and everyone
              gets their own payment link — the slot is held as soon as you confirm.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Legend({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-1.5">
      <span className={`h-3 w-5 rounded border ${className}`} aria-hidden />
      {children}
    </li>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line pb-3 last:border-0 last:pb-0">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}
