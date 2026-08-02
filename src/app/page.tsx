import Link from "next/link";
import { ArrowRight, CalendarClock, ShieldCheck, Split, Ticket, Users, Zap } from "lucide-react";
import { SearchPanel } from "@/components/search-panel";
import { VenueCard } from "@/components/venue-card";
import { SportIcon } from "@/components/sport-icon";
import { VenueScene } from "@/components/venue-scene";
import { CITIES, VENUES, getVenue } from "@/lib/venues";
import { availability, slotsForVenue } from "@/lib/slots";
import { platformNow } from "@/lib/clock";
import { clock, money, relativeDay } from "@/lib/format";
import { upcomingGames, LEVEL_LABEL } from "@/lib/dropin";
import { SPORTS, sportName } from "@/lib/sports";
import type { SceneId, SportId } from "@/lib/types";

// Availability is relative to "now", so never serve a build-time snapshot.
export const dynamic = "force-dynamic";

export default function HomePage() {
  const { today, nowMinutes } = platformNow();

  // The soonest bookable slots anywhere on the platform — the "just tell me where
  // I can play tonight" answer that sits above every filter.
  const tonight = VENUES.flatMap((venue) =>
    slotsForVenue(venue, today)
      .flatMap((g) => g.slots.map((s) => ({ slot: s, court: g.court, venue })))
      .filter((x) => x.slot.status === "open" && x.slot.start >= nowMinutes + 45),
  )
    .sort((a, b) => a.slot.start - b.slot.start || a.venue.name.localeCompare(b.venue.name))
    .slice(0, 6);

  const featured = VENUES.filter((v) => v.featured).slice(0, 3);
  const games = upcomingGames(today, 14).slice(0, 3);

  return (
    <>
      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <section className="pitch-glow relative overflow-hidden border-b border-line">
        <div className="pitch-lines absolute inset-0" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-14 sm:px-6 sm:pt-20 lg:px-8">
          <span className="chip animate-rise border-brand/30 bg-brand-soft text-brand">
            <span className="h-1.5 w-1.5 rounded-full bg-brand animate-live" aria-hidden />
            Live availability from {VENUES.filter((v) => v.partner).length} partner venues
          </span>

          <h1 className="animate-rise mt-5 max-w-4xl font-display text-[2.5rem] font-bold leading-[1.05] sm:text-6xl lg:text-7xl">
            Every pitch, court and net
            <br />
            <span className="text-brand">in the UAE, in one place.</span>
          </h1>

          <p className="animate-rise mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
            Dubai, Abu Dhabi, Sharjah, Ajman and Ras Al Khaimah — every venue in one search. Find
            the next free 5-a-side, split the bill with the group, pay how you like, and we reserve
            the court with the venue for you.
          </p>

          <div className="animate-rise mt-8 max-w-5xl">
            <SearchPanel cities={CITIES} today={today} />
          </div>

          <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm">
            {[
              { k: `${VENUES.length} venues`, v: `across ${CITIES.length} emirates` },
              { k: `${SPORTS.length} sports`, v: "football to padel" },
              { k: "Split the bill", v: "or pay in 3" },
              { k: "Drop-in games", v: "twice every week" },
            ].map((s) => (
              <div key={s.k} className="flex items-baseline gap-2">
                <dt className="font-semibold">{s.k}</dt>
                <dd className="text-faint">{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Playing tonight ────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <SectionHead
          eyebrow="Soonest available"
          title={nowMinutes >= 16 * 60 ? "Free to play tonight" : "Open later today"}
          blurb="Ranked by the next slot that is actually open, not by who paid us the most."
          href="/venues"
          hrefLabel="See all availability"
        />

        {tonight.length === 0 ? (
          <p className="card mt-6 p-6 text-sm text-muted">
            Everything left today is booked. <Link href="/venues" className="font-semibold text-brand underline underline-offset-4">Look at tomorrow</Link>.
          </p>
        ) : (
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {tonight.map(({ slot, court, venue }) => (
              <li key={slot.id}>
                <Link
                  href={`/checkout?slot=${slot.id}`}
                  className="card group flex items-center gap-4 p-4 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
                >
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                    <SportIcon sport={court.sport} className="h-6 w-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className="font-display text-lg font-bold tabular-nums">
                        {clock(slot.start)}
                      </span>
                      <span className="truncate text-sm font-medium">{venue.name}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted">
                      {court.name} · {court.format} · {venue.area}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm font-semibold">
                      {money(slot.price)}
                    </span>
                    <span className="text-xs text-faint">{slot.peak ? "Peak" : "Off-peak"}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ── Sports rail ────────────────────────────────────────────────────── */}
      <section className="border-y border-line bg-sunken">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">What do you want to play?</h2>
          <p className="mt-2 text-sm text-muted">
            Pick a sport and we&apos;ll show every venue with a court free.
          </p>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {SPORTS.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/venues?sport=${s.id}&date=${today}`}
                  className="group relative block h-32 overflow-hidden rounded-2xl border border-line transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-brand sm:h-36"
                >
                  <VenueScene
                    scene={SPORT_SCENE[s.id]}
                    hue={SPORT_HUE[s.id]}
                    uid={`sport-${s.id}`}
                    className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <span className="absolute inset-x-3 bottom-3 flex items-center gap-2 text-white">
                    <SportIcon sport={s.id} className="h-5 w-5" />
                    <span className="font-display text-base font-semibold">{s.name}</span>
                  </span>
                  <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur">
                    {VENUES.filter((v) => v.sports.includes(s.id)).length} venues
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Featured venues ────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <SectionHead
          eyebrow="Partner venues"
          title="Featured this week"
          blurb="Partner venues sync live inventory, so the court is reserved in their own system the moment you pay."
          href="/partners"
          hrefLabel="How partnering works"
        />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((venue) => (
            <VenueCard
              key={venue.id}
              venue={venue}
              today={today}
              date={today}
              avail={availability(venue, today, { nowMinutes, today })}
            />
          ))}
        </div>
      </section>

      {/* ── Drop-in games ──────────────────────────────────────────────────── */}
      <section className="border-y border-line bg-sunken">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <SectionHead
            eyebrow="No team? No problem"
            title="Drop-in games, twice a week"
            blurb="Turn up alone, pay for your spot, play with whoever else booked. Same nights every week."
            href="/drop-in"
            hrefLabel="All drop-in games"
          />
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {games.map((g) => {
              const venue = getVenue(g.venueId)!;
              const left = g.capacity - g.joined;
              return (
                <li key={g.id}>
                  <Link
                    href={`/drop-in#${g.id}`}
                    className="card flex h-full flex-col p-5 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
                  >
                    <div className="flex items-center gap-2 text-brand">
                      <SportIcon sport={g.sport} className="h-5 w-5" />
                      <span className="text-xs font-semibold uppercase tracking-wider">
                        {sportName(g.sport)} · {LEVEL_LABEL[g.level]}
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-xl font-bold">{g.title}</h3>
                    <p className="mt-1 text-sm text-muted">
                      {relativeDay(g.date, today)} · {clock(g.start)}–{clock(g.end)}
                    </p>
                    <p className="text-sm text-muted">
                      {venue.name}, {venue.area}
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                      <span
                        className={`text-sm font-semibold ${left <= 2 ? "text-accent" : "text-brand"}`}
                      >
                        {left > 0 ? `${left} spot${left === 1 ? "" : "s"} left` : "Full — join waitlist"}
                      </span>
                      <span className="text-sm font-semibold">
                        {money(g.pricePerPlayer)}
                        <span className="font-normal text-faint"> pp</span>
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ── Payments ───────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <SectionHead
          eyebrow="Payments"
          title="Nobody chases anybody for a tenner"
          blurb="Pick how the pitch gets paid for at checkout. Everyone gets their own link; the booking is held either way."
        />
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            {
              Icon: Ticket,
              title: "Pay in full",
              body: "One person covers it, confirmed instantly. The classic.",
            },
            {
              Icon: Split,
              title: "Split the bill",
              body: "Split evenly or set custom amounts. Each player gets a payment link and the balance updates live.",
            },
            {
              Icon: ShieldCheck,
              title: "Deposit or pay in 3",
              body: "Hold the slot with 20% today and settle on match day, or spread your share across three payments.",
            },
          ].map(({ Icon, title, body }) => (
            <div key={title} className="card p-6">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ───────────────────────────────────────────────────── */}
      <section className="border-t border-line bg-sunken">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <div>
              <h2 className="font-display text-3xl font-bold sm:text-4xl">
                Built for the group chat
              </h2>
              <p className="mt-3 max-w-lg text-muted">
                Search once across every venue in the country, lock the slot, and let the platform
                handle who owes what. Venues keep their own pricing and rules — we push the
                confirmed booking straight into their system.
              </p>
              <Link
                href="/venues"
                className="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-brand-ink transition-[filter,transform] duration-200 hover:brightness-105 active:scale-[0.98]"
              >
                Find a slot <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            <ol className="grid gap-3 sm:grid-cols-2">
              {[
                { Icon: Zap, t: "Search every venue at once", d: "One query, live inventory across five emirates." },
                { Icon: CalendarClock, t: "Pick the slot that works", d: "Real availability by court, hour by hour." },
                { Icon: Users, t: "Add your players", d: "Invite the group and choose how to split it." },
                { Icon: ShieldCheck, t: "We book it for you", d: "Paid, reserved at the venue, reference in your pocket." },
              ].map(({ Icon, t, d }, i) => (
                <li key={t} className="card p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-sm font-bold text-brand-ink">
                      {i + 1}
                    </span>
                    <Icon className="h-5 w-5 text-brand" aria-hidden />
                  </div>
                  <h3 className="mt-3 font-semibold">{t}</h3>
                  <p className="mt-1 text-sm text-muted">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}

function SectionHead({
  eyebrow,
  title,
  blurb,
  href,
  hrefLabel,
}: {
  eyebrow: string;
  title: string;
  blurb?: string;
  href?: string;
  hrefLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">{eyebrow}</p>
        <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">{title}</h2>
        {blurb && <p className="mt-2 text-sm leading-relaxed text-muted">{blurb}</p>}
      </div>
      {href && hrefLabel && (
        <Link
          href={href}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand transition-colors duration-200 hover:brightness-110"
        >
          {hrefLabel} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}

/** Which drawn scene best represents each sport on the browse tiles. */
const SPORT_SCENE: Record<SportId, SceneId> = {
  football: "turf-night",
  basketball: "court-indoor",
  cricket: "cricket-net",
  padel: "padel-glass",
  tennis: "court-rooftop",
  badminton: "court-indoor",
  volleyball: "beach",
};

const SPORT_HUE: Record<SportId, [string, string]> = {
  football: ["#0BE38A", "#0A7CFF"],
  basketball: ["#FF6B4A", "#FFB020"],
  cricket: ["#FFB020", "#FF6B4A"],
  padel: ["#0A7CFF", "#7C5CFF"],
  tennis: ["#7C5CFF", "#22D3EE"],
  badminton: ["#22D3EE", "#0BE38A"],
  volleyball: ["#FFB020", "#22D3EE"],
};
