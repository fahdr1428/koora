import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CheckoutClient } from "@/components/checkout-client";
import { getCourt, getVenue } from "@/lib/venues";
import { platformNow } from "@/lib/clock";
import { slotsForCourt } from "@/lib/slots";
import { findGame } from "@/lib/dropin";

export const metadata = { title: "Checkout" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const { today } = platformNow();
  const slotId = one(sp.slot);
  const gameParam = one(sp.game);

  if (gameParam) {
    const game = findGame(gameParam, today);
    if (!game) notFound();
    const entry = getCourt(game.courtId);
    if (!entry) notFound();
    const spotsLeft = Math.max(1, game.capacity - game.joined);

    return (
      <Shell backHref="/drop-in" backLabel="All drop-in games">
        <CheckoutClient
          venue={entry.venue}
          court={entry.court}
          date={game.date}
          start={game.start}
          end={game.end}
          unitPrice={game.pricePerPlayer}
          today={today}
          kind="dropin"
          gameId={game.id}
          gameTitle={game.title}
          maxQuantity={Math.min(4, spotsLeft)}
          heading="Join the game"
        />
      </Shell>
    );
  }

  if (!slotId) notFound();
  const [courtId, date, startRaw] = slotId.split("__");
  const entry = courtId ? getCourt(courtId) : undefined;
  const start = Number(startRaw);
  if (!entry || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(start)) notFound();

  const { court, venue } = entry;
  // Re-derive the slot rather than trusting the URL — a hand-edited price or a
  // slot that is already taken must not reach checkout.
  const slot = slotsForCourt(venue, court, date).find((s) => s.start === start);
  if (!slot) notFound();

  if (slot.status !== "open") {
    return (
      <Shell backHref={`/venues/${venue.slug}?date=${date}`} backLabel="Back to venue" title="Slot just went">
        <div className="card mx-auto max-w-lg p-8 text-center">
          <h2 className="font-display text-xl font-semibold">Someone beat you to it</h2>
          <p className="mt-2 text-sm text-muted">
            That slot is no longer available. There are usually others on the same day.
          </p>
          <Link
            href={`/venues/${venue.slug}?date=${date}`}
            className="mt-5 inline-flex min-h-[48px] items-center rounded-xl bg-brand px-5 text-sm font-semibold text-brand-ink"
          >
            See what&apos;s left at {venue.name}
          </Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      backHref={`/venues/${venue.slug}?date=${date}`}
      backLabel={`Back to ${venue.name}`}
    >
      <CheckoutClient
        venue={venue}
        court={court}
        date={slot.date}
        start={slot.start}
        end={slot.end}
        unitPrice={slot.price}
        today={today}
        kind="venue"
        heading="Confirm your booking"
      />
    </Shell>
  );
}

function Shell({
  backHref,
  backLabel,
  title,
  children,
}: {
  backHref: string;
  backLabel: string;
  /** Omitted when the child component owns the page heading. */
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href={backHref}
        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-muted transition-colors duration-200 hover:text-text"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> {backLabel}
      </Link>
      {title && (
        <h1 className="mb-6 mt-2 font-display text-3xl font-bold sm:text-4xl">{title}</h1>
      )}
      {children}
    </div>
  );
}
