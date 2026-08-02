import { CalendarDays, HandCoins, UserPlus } from "lucide-react";
import { DropInList } from "@/components/dropin-list";
import { SERIES, upcomingGames } from "@/lib/dropin";
import { getVenue } from "@/lib/venues";
import { platformNow } from "@/lib/clock";

// Availability is relative to "now", so never serve a build-time snapshot.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Drop-in games",
  description:
    "Turn up on your own and play. Recurring drop-in sessions twice a week — pay for your spot, we sort the rest.",
};

const DAY_LONG = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];

export default function DropInPage() {
  const { today } = platformNow();
  const rows = upcomingGames(today, 21)
    .map((game) => ({ game, venue: getVenue(game.venueId)! }))
    .filter((r) => Boolean(r.venue));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">
          No team required
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold sm:text-5xl">Drop-in games</h1>
        <p className="mt-3 text-muted">
          Every session runs on the same two nights each week, at the same venue, with the same
          format. Book a single spot, show up, get put in a team. If a session fills, join the
          waitlist and you&apos;ll be first in when someone drops.
        </p>
      </header>

      <ul className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { Icon: CalendarDays, t: "Twice every week", d: "Same nights, same courts — put it in the calendar once." },
          { Icon: HandCoins, t: "Pay per spot", d: "One player, one price. No season commitment." },
          { Icon: UserPlus, t: "Come alone", d: "Teams are picked on the night. Everyone gets a game." },
        ].map(({ Icon, t, d }) => (
          <li key={t} className="card p-4">
            <Icon className="h-5 w-5 text-brand" aria-hidden />
            <h2 className="mt-2.5 font-semibold">{t}</h2>
            <p className="mt-1 text-sm text-muted">{d}</p>
          </li>
        ))}
      </ul>

      <section className="mt-8">
        <h2 className="font-display text-xl font-bold">The weekly schedule</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {SERIES.map((s) => (
            <li key={s.key} className="chip">
              <strong className="font-semibold text-text">{s.title}</strong>
              <span aria-hidden>·</span>
              {s.weekdays.map((d) => DAY_LONG[d]).join(" & ")}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-xl font-bold">Next three weeks</h2>
        <DropInList rows={rows} today={today} />
      </section>
    </div>
  );
}
