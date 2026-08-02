"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Minus,
  Plus,
  Send,
  ShieldCheck,
  Split,
  Ticket,
  Trash2,
  Users,
} from "lucide-react";
import type { Booking, Court, Participant, SplitMode, Venue } from "@/lib/types";
import { clock, initials, money, relativeDay } from "@/lib/format";
import { evenSplit, reference, useBookings } from "@/lib/store";
import { SportIcon } from "./sport-icon";

type Line = { id: string; name: string; amount: number; locked: boolean };

const MODES: { id: SplitMode; label: string; blurb: string; Icon: typeof Ticket }[] = [
  { id: "full", label: "I'll pay it all", blurb: "One card, confirmed instantly.", Icon: Ticket },
  { id: "even", label: "Split evenly", blurb: "Everyone pays the same share.", Icon: Split },
  { id: "custom", label: "Custom amounts", blurb: "Set what each person owes.", Icon: Users },
  { id: "deposit", label: "Deposit only", blurb: "20% now, the rest before kick-off.", Icon: ShieldCheck },
];

export function CheckoutClient({
  venue,
  court,
  date,
  start,
  end,
  unitPrice,
  today,
  kind,
  gameId,
  gameTitle,
  maxQuantity = 1,
  heading,
}: {
  venue: Venue;
  court: Court;
  date: string;
  start: number;
  end: number;
  /** Slot price for a venue booking, or per-player price for a drop-in */
  unitPrice: number;
  today: string;
  kind: "venue" | "dropin";
  gameId?: string;
  gameTitle?: string;
  maxQuantity?: number;
  /** Rendered as the page's only h1 — it becomes the confirmation headline once booked. */
  heading: string;
}) {
  const { addBooking } = useBookings();

  const [quantity, setQuantity] = useState(1);
  const [mode, setMode] = useState<SplitMode>(kind === "dropin" ? "full" : "even");
  const [organiser, setOrganiser] = useState("You");
  const [lines, setLines] = useState<Line[]>([
    { id: "p2", name: "", amount: 0, locked: false },
    { id: "p3", name: "", amount: 0, locked: false },
  ]);
  const [confirmed, setConfirmed] = useState<Booking | null>(null);
  const [copied, setCopied] = useState(false);
  const [touched, setTouched] = useState(false);

  const total = unitPrice * quantity;
  const named = lines.filter((l) => l.name.trim().length > 0);
  const headcount = 1 + named.length;

  const shares = useMemo(() => {
    if (mode === "full") return [total];
    if (mode === "deposit") return [Math.round(total * 0.2 * 100) / 100];
    if (mode === "even") return evenSplit(total, headcount);
    // Custom: organiser covers whatever is left after the named players' amounts.
    const others = named.map((l) => l.amount);
    const rest = Math.round((total - others.reduce((a, b) => a + b, 0)) * 100) / 100;
    return [rest, ...others];
  }, [mode, total, headcount, named]);

  const customTotal =
    mode === "custom" ? Math.round(shares.reduce((a, b) => a + b, 0) * 100) / 100 : total;
  const customValid = mode !== "custom" || (shares[0] >= 0 && customTotal === total);
  const needsPlayers = (mode === "even" || mode === "custom") && named.length === 0;

  function updateLine(id: string, patch: Partial<Line>) {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }

  function confirm() {
    setTouched(true);
    if (!customValid || needsPlayers) return;

    const roster: Participant[] = [
      {
        id: "organiser",
        name: organiser.trim() || "You",
        amount: shares[0] ?? total,
        status: "paid" as const,
        organiser: true,
      },
      ...named.map((l, i) => ({
        id: l.id,
        name: l.name.trim(),
        amount: mode === "full" || mode === "deposit" ? 0 : shares[i + 1] ?? 0,
        status: "pending" as const,
      })),
    ];
    const participants = roster.filter((p) => p.organiser || p.amount > 0);

    const booking: Booking = {
      id: `${court.id}__${date}__${start}__${Date.now()}`,
      reference: reference(),
      kind,
      venueId: venue.id,
      courtId: court.id,
      date,
      start,
      end,
      total,
      currency: venue.currency,
      createdAt: new Date().toISOString(),
      splitMode: mode,
      participants,
      gameId,
      status: "confirmed",
    };

    addBooking(booking);
    setConfirmed(booking);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (confirmed) {
    return <Confirmation booking={confirmed} venue={venue} court={court} today={today} />;
  }

  const dueNow = shares[0] ?? total;

  return (
    <>
    <h1 className="mb-6 mt-2 font-display text-3xl font-bold sm:text-4xl">{heading}</h1>
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
      <div className="space-y-6">
        {/* Who's playing */}
        {kind === "dropin" && (
          <section className="card p-5">
            <h2 className="font-display text-lg font-semibold">How many spots?</h2>
            <p className="mt-1 text-sm text-muted">
              Bringing friends? Grab their spots now — {maxQuantity} left in this game.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <Stepper
                label="Decrease spots"
                Icon={Minus}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
              />
              <span className="min-w-12 text-center font-display text-2xl font-bold tabular-nums">
                {quantity}
              </span>
              <Stepper
                label="Increase spots"
                Icon={Plus}
                onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                disabled={quantity >= maxQuantity}
              />
              <span className="ml-2 text-sm text-muted">
                {money(unitPrice, venue.currency)} per player
              </span>
            </div>
          </section>
        )}

        {/* Payment mode */}
        <section className="card p-5">
          <h2 className="font-display text-lg font-semibold">How do you want to pay?</h2>
          <p className="mt-1 text-sm text-muted">
            The slot is held either way — unpaid shares just show as outstanding.
          </p>

          <div className="mt-4 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
            {MODES.map(({ id, label, blurb, Icon }) => {
              const active = mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setMode(id)}
                  className={`flex min-h-[72px] items-start gap-3 rounded-xl border p-3.5 text-left transition-colors duration-200 ${
                    active
                      ? "border-brand bg-brand-soft"
                      : "border-line bg-elevated hover:border-line-strong"
                  }`}
                >
                  <span
                    className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                      active ? "bg-brand text-brand-ink" : "bg-sunken text-muted"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{label}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-muted">{blurb}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Players */}
        <section className="card p-5">
          <h2 className="font-display text-lg font-semibold">Your group</h2>
          <p className="mt-1 text-sm text-muted">
            {mode === "full" || mode === "deposit"
              ? "Add players so they get the booking details. You're covering the cost."
              : "Everyone you add gets a payment link by text or WhatsApp."}
          </p>

          <div className="mt-4 space-y-2">
            <div className="flex items-center gap-3 rounded-xl border border-brand/40 bg-brand-soft p-3">
              <Avatar name={organiser || "You"} />
              <label className="flex-1">
                <span className="sr-only">Your name</span>
                <input
                  value={organiser}
                  onChange={(e) => setOrganiser(e.target.value)}
                  placeholder="Your name"
                  className="w-full bg-transparent text-sm font-semibold text-text outline-none placeholder:text-faint"
                />
                <span className="text-xs text-muted">Organiser · pays now</span>
              </label>
              <span className="font-display text-base font-bold tabular-nums">
                {money(dueNow, venue.currency)}
              </span>
            </div>

            {lines.map((line, i) => (
              <div key={line.id} className="flex items-center gap-3 rounded-xl border border-line bg-elevated p-3">
                <Avatar name={line.name || "?"} muted />
                <label className="min-w-0 flex-1">
                  <span className="sr-only">Player {i + 2} name</span>
                  <input
                    value={line.name}
                    onChange={(e) => updateLine(line.id, { name: e.target.value })}
                    placeholder={`Player ${i + 2} name`}
                    className="w-full bg-transparent text-sm font-medium text-text outline-none placeholder:text-faint"
                  />
                  <span className="text-xs text-muted">
                    {mode === "full" || mode === "deposit" ? "Guest" : "Gets a payment link"}
                  </span>
                </label>

                {mode === "custom" && line.name.trim() ? (
                  <label className="flex items-center gap-1 rounded-lg border border-line bg-surface px-2 py-1.5">
                    <span className="sr-only">Amount for {line.name}</span>
                    <span className="text-xs text-faint">{venue.currency}</span>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      inputMode="decimal"
                      value={line.amount || ""}
                      onChange={(e) =>
                        updateLine(line.id, { amount: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-16 bg-transparent text-right text-sm font-semibold tabular-nums outline-none"
                    />
                  </label>
                ) : (
                  <span className="text-sm font-semibold tabular-nums text-muted">
                    {mode === "even" && line.name.trim()
                      ? money(shares[named.findIndex((n) => n.id === line.id) + 1] ?? 0, venue.currency)
                      : "—"}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => setLines((prev) => prev.filter((l) => l.id !== line.id))}
                  aria-label={`Remove player ${i + 2}`}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-faint transition-colors duration-200 hover:bg-sunken hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setLines((prev) => [
                ...prev,
                { id: `p${prev.length + 2}-${Date.now()}`, name: "", amount: 0, locked: false },
              ])
            }
            className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-dashed border-line-strong px-4 text-sm font-medium text-muted transition-colors duration-200 hover:border-brand hover:text-brand"
          >
            <Plus className="h-4 w-4" aria-hidden /> Add player
          </button>

          {touched && needsPlayers && (
            <p className="mt-3 flex items-start gap-2 text-sm text-danger" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              Add at least one other player to split with, or switch to “I’ll pay it all”.
            </p>
          )}

          {mode === "custom" && named.length > 0 && (
            <p
              className={`mt-3 flex items-start gap-2 text-sm ${
                customValid ? "text-muted" : "text-danger"
              }`}
              role={customValid ? undefined : "alert"}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {customValid
                ? `You cover the remaining ${money(shares[0], venue.currency)}.`
                : `Shares add up to ${money(customTotal, venue.currency)} — that's over the ${money(
                    total,
                    venue.currency,
                  )} total.`}
            </p>
          )}
        </section>
      </div>

      {/* Summary */}
      <aside className="card sticky top-20 p-5">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
            <SportIcon sport={court.sport} className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold leading-snug">
              {gameTitle ?? venue.name}
            </h2>
            <p className="text-sm text-muted">
              {gameTitle ? venue.name : court.name} · {venue.area}
            </p>
          </div>
        </div>

        <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-sm">
          <SummaryRow label="When">
            {relativeDay(date, today)}, {clock(start)}–{clock(end)}
          </SummaryRow>
          <SummaryRow label={kind === "dropin" ? "Spots" : "Court"}>
            {kind === "dropin" ? `${quantity} × ${money(unitPrice, venue.currency)}` : court.format}
          </SummaryRow>
          <SummaryRow label="Players">{headcount}</SummaryRow>
        </dl>

        <div className="mt-4 space-y-2 border-t border-line pt-4">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-muted">Total</span>
            <span className="font-display text-2xl font-bold tabular-nums">
              {money(total, venue.currency)}
            </span>
          </div>
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-medium">You pay now</span>
            <span className="font-semibold tabular-nums text-brand">
              {money(Math.max(0, dueNow), venue.currency)}
            </span>
          </div>
          {total - dueNow > 0.005 && (
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-muted">Collected from others</span>
              <span className="tabular-nums text-muted">
                {money(Math.round((total - dueNow) * 100) / 100, venue.currency)}
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={confirm}
          className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 font-semibold text-brand-ink transition-[filter,transform] duration-200 hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
        >
          <CreditCard className="h-[18px] w-[18px]" aria-hidden />
          Confirm and pay {money(Math.max(0, dueNow), venue.currency)}
        </button>

        <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-faint">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          Demo checkout — no card details are collected and no money moves. Free cancellation up to
          24 hours before.
        </p>

        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-line text-sm font-medium text-muted transition-colors duration-200 hover:text-text"
        >
          {copied ? <Check className="h-4 w-4 text-brand" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
          {copied ? "Link copied" : "Share this slot"}
        </button>
      </aside>
    </div>
    </>
  );
}

function Confirmation({
  booking,
  venue,
  court,
  today,
}: {
  booking: Booking;
  venue: Venue;
  court: Court;
  today: string;
}) {
  const pending = booking.participants.filter((p) => p.status === "pending");

  return (
    <div className="mx-auto max-w-2xl">
      <div className="card animate-rise overflow-hidden">
        <div className="bg-brand-soft p-6 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand text-brand-ink">
            <CheckCircle2 className="h-7 w-7" aria-hidden />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold">You&apos;re on.</h1>
          <p className="mt-1 text-sm text-muted">
            {venue.name} · {court.name}
          </p>
          <p className="mt-3 inline-flex items-center gap-2 rounded-lg bg-surface px-3 py-1.5 font-mono text-sm font-semibold">
            {booking.reference}
          </p>
        </div>

        <div className="space-y-4 p-6">
          <dl className="space-y-2.5 text-sm">
            <SummaryRow label="When">
              {relativeDay(booking.date, today)}, {clock(booking.start)}–{clock(booking.end)}
            </SummaryRow>
            <SummaryRow label="Where">{venue.address}</SummaryRow>
            <SummaryRow label="Total">{money(booking.total, booking.currency)}</SummaryRow>
          </dl>

          {pending.length > 0 && (
            <div className="rounded-xl border border-line bg-sunken p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Send className="h-4 w-4 text-brand" aria-hidden />
                {pending.length} payment link{pending.length === 1 ? "" : "s"} ready to send
              </h2>
              <ul className="mt-3 space-y-2">
                {pending.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 text-sm">
                    <Avatar name={p.name} muted />
                    <span className="flex-1 truncate">{p.name}</span>
                    <span className="font-semibold tabular-nums">
                      {money(p.amount, booking.currency)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-faint">
                Track and nudge them from My bookings.
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Link
              href="/bookings"
              className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-brand px-5 text-sm font-semibold text-brand-ink"
            >
              View my bookings
            </Link>
            <Link
              href="/venues"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-line px-5 text-sm font-medium text-muted transition-colors duration-200 hover:text-text"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden /> Book another
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

function Avatar({ name, muted = false }: { name: string; muted?: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold ${
        muted ? "bg-sunken text-muted" : "bg-brand text-brand-ink"
      }`}
    >
      {initials(name) || "?"}
    </span>
  );
}

function Stepper({
  label,
  Icon,
  onClick,
  disabled,
}: {
  label: string;
  Icon: typeof Plus;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-elevated text-text transition-colors duration-200 hover:border-brand disabled:opacity-40"
    >
      <Icon className="h-4 w-4" aria-hidden />
    </button>
  );
}
