"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  Minus,
  Plus,
  Send,
  ShieldCheck,
  Split,
  Ticket,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import type {
  Booking,
  Court,
  Instalment,
  Participant,
  PaymentPlan,
  SplitMode,
  Venue,
  VenueSync,
} from "@/lib/types";
import { clock, initials, money, relativeDay } from "@/lib/format";
import { reference, useBookings } from "@/lib/store";
import { detectBrand, luhnValid, useAuth } from "@/lib/auth";
import {
  buildInstalments,
  dueToday,
  evenSplit,
  mockProvider,
  PLAN_LABEL,
  TEST_CARDS,
} from "@/lib/payments";
import { pushToVenue, queuedSync, SYNC_LABEL } from "@/lib/venue-sync";
import { SportIcon } from "./sport-icon";
import { SignInPanel } from "./sign-in-panel";

type Line = { id: string; name: string; amount: number };

const SPLITS: { id: SplitMode; label: string; blurb: string; Icon: typeof Ticket }[] = [
  { id: "full", label: "I'll cover it", blurb: "One card, nobody to chase.", Icon: Ticket },
  { id: "even", label: "Split evenly", blurb: "Everyone pays the same share.", Icon: Split },
  { id: "custom", label: "Custom amounts", blurb: "Set what each person owes.", Icon: Users },
];

const PLANS: { id: PaymentPlan; blurb: string; Icon: typeof Ticket }[] = [
  { id: "now", blurb: "Your full share today.", Icon: Wallet },
  { id: "deposit", blurb: "20% today, the balance on match day.", Icon: ShieldCheck },
  { id: "instalments", blurb: "A third today, then two more a fortnight apart.", Icon: CalendarClock },
];

type Stage = "form" | "processing" | "done";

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
  const { addBooking, updateSync } = useBookings();
  const { user, hydrated, addCard } = useAuth();

  const [quantity, setQuantity] = useState(1);
  const [split, setSplit] = useState<SplitMode>(kind === "dropin" ? "full" : "even");
  const [plan, setPlan] = useState<PaymentPlan>("now");
  const [lines, setLines] = useState<Line[]>([
    { id: "p2", name: "", amount: 0 },
    { id: "p3", name: "", amount: 0 },
  ]);

  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [saveCard, setSaveCard] = useState(true);
  const [useSavedId, setUseSavedId] = useState<string | null>(null);

  const [stage, setStage] = useState<Stage>("form");
  const [steps, setSteps] = useState<string[]>([]);
  const [sync, setSync] = useState<VenueSync>(queuedSync(venue));
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const total = unitPrice * quantity;
  const named = lines.filter((l) => l.name.trim().length > 0);
  const headcount = 1 + named.length;

  const shares = useMemo(() => {
    if (split === "full") return [total];
    if (split === "even") return evenSplit(total, headcount);
    const others = named.map((l) => l.amount);
    const rest = Math.round((total - others.reduce((a, b) => a + b, 0)) * 100) / 100;
    return [rest, ...others];
  }, [split, total, headcount, named]);

  const myShare = shares[0] ?? total;
  const payNow = dueToday(myShare, plan);
  const schedule = buildInstalments(myShare, plan, date, today);
  const collectedFromOthers = Math.round((total - myShare) * 100) / 100;

  const customSum = Math.round(shares.reduce((a, b) => a + b, 0) * 100) / 100;
  const customValid = split !== "custom" || (myShare >= 0 && customSum === total);
  const needsPlayers = split !== "full" && named.length === 0;

  const savedCards = user?.cards ?? [];
  const activeCard = savedCards.find((c) => c.id === useSavedId) ?? null;
  const digits = cardNumber.replace(/\D/g, "");
  const newCardValid =
    luhnValid(cardNumber) && /^\d{2}\s*\/\s*\d{2}$/.test(expiry) && /^\d{3,4}$/.test(cvc);
  const cardReady = Boolean(activeCard) || newCardValid;

  function updateLine(id: string, patch: Partial<Line>) {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }

  async function pay() {
    setTouched(true);
    setError(null);
    if (!user || !customValid || needsPlayers || !cardReady) return;

    const last4 = activeCard ? activeCard.last4 : digits.slice(-4);

    setStage("processing");
    setSteps(["Creating payment"]);

    let intent = await mockProvider.createIntent({
      amount: payNow,
      cardLast4: last4,
      description: `${venue.name} · ${court.name} · ${date} ${clock(start)}`,
    });

    setSteps((s) => [...s, "Authorising with your bank"]);
    intent = await mockProvider.confirm(intent);

    if (intent.status !== "captured") {
      setError(intent.failureReason ?? "The payment could not be completed.");
      setStage("form");
      setSteps([]);
      return;
    }

    setSteps((s) => [...s, `Payment captured · ${money(payNow)}`, SYNC_LABEL.queued]);

    // Only once the money is captured do we reserve against the venue.
    const finalSync = await pushToVenue(venue, (s) => {
      setSync(s);
      setSteps((prev) => {
        const label = SYNC_LABEL[s.status];
        return prev[prev.length - 1] === label ? prev : [...prev, label];
      });
    });

    if (!activeCard && saveCard) {
      const [mm, yy] = expiry.split("/").map((p) => Number(p.trim()));
      addCard({ brand: detectBrand(cardNumber), last4: last4, expMonth: mm, expYear: 2000 + yy });
    }

    const roster: Participant[] = [
      {
        id: "organiser",
        name: user.name,
        amount: myShare,
        status: "paid" as const,
        organiser: true,
      },
      ...named.map((l, i) => ({
        id: l.id,
        name: l.name.trim(),
        amount: split === "full" ? 0 : shares[i + 1] ?? 0,
        status: "pending" as const,
      })),
    ];

    const record: Booking = {
      id: `${court.id}__${date}__${start}__${Date.now()}`,
      reference: reference(),
      userId: user.id,
      kind,
      venueId: venue.id,
      courtId: court.id,
      date,
      start,
      end,
      total,
      currency: "AED",
      createdAt: new Date().toISOString(),
      splitMode: split,
      plan,
      participants: roster.filter((p) => p.organiser || p.amount > 0),
      instalments: schedule,
      payment: intent,
      sync: finalSync,
      gameId,
      status: "confirmed",
    };

    addBooking(record);
    updateSync(record.id, finalSync);
    setBooking(record);
    setStage("done");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (!hydrated) {
    return <div className="card h-72 animate-pulse bg-elevated" aria-label="Loading checkout" />;
  }

  if (!user) {
    return (
      <>
        <h1 className="mb-2 mt-2 font-display text-3xl font-bold sm:text-4xl">{heading}</h1>
        <p className="mb-6 max-w-xl text-muted">
          Bookings are tied to an account so you can see them later, track who has paid, and get the
          venue&apos;s confirmation. It takes a moment.
        </p>
        <SignInPanel intro="Create an account or sign in to finish this booking." />
      </>
    );
  }

  if (stage === "done" && booking) {
    return <Confirmation booking={booking} venue={venue} court={court} today={today} />;
  }

  return (
    <>
      <h1 className="mb-6 mt-2 font-display text-3xl font-bold sm:text-4xl">{heading}</h1>

      {stage === "processing" && <Processing steps={steps} sync={sync} />}

      <div
        className={`grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start ${
          stage === "processing" ? "pointer-events-none opacity-40" : ""
        }`}
      >
        <div className="space-y-6">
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
                <span className="ml-2 text-sm text-muted">{money(unitPrice)} per player</span>
              </div>
            </section>
          )}

          {/* Who pays what */}
          <section className="card p-5">
            <h2 className="font-display text-lg font-semibold">Who&apos;s paying?</h2>
            <p className="mt-1 text-sm text-muted">
              The slot is reserved as soon as your share clears — unpaid shares just show as
              outstanding.
            </p>

            <div className="mt-4 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Split the bill">
              {SPLITS.map(({ id, label, blurb, Icon }) => (
                <OptionCard
                  key={id}
                  active={split === id}
                  onClick={() => setSplit(id)}
                  Icon={Icon}
                  label={label}
                  blurb={blurb}
                />
              ))}
            </div>

            <div className="mt-5 space-y-2">
              <div className="flex items-center gap-3 rounded-xl border border-brand/40 bg-brand-soft p-3">
                <Avatar name={user.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{user.name}</span>
                  <span className="text-xs text-muted">You · organiser</span>
                </span>
                <span className="font-display text-base font-bold tabular-nums">
                  {money(myShare)}
                </span>
              </div>

              {split !== "full" &&
                lines.map((line, i) => (
                  <div
                    key={line.id}
                    className="flex items-center gap-3 rounded-xl border border-line bg-elevated p-3"
                  >
                    <Avatar name={line.name || "?"} muted />
                    <label className="min-w-0 flex-1">
                      <span className="sr-only">Player {i + 2} name</span>
                      <input
                        value={line.name}
                        onChange={(e) => updateLine(line.id, { name: e.target.value })}
                        placeholder={`Player ${i + 2} name`}
                        className="w-full bg-transparent text-sm font-medium text-text outline-none placeholder:text-faint"
                      />
                      <span className="text-xs text-muted">Gets a payment link</span>
                    </label>

                    {split === "custom" && line.name.trim() ? (
                      <label className="flex items-center gap-1 rounded-lg border border-line bg-surface px-2 py-1.5">
                        <span className="sr-only">Amount for {line.name}</span>
                        <span className="text-xs text-faint">AED</span>
                        <input
                          type="number"
                          min={0}
                          step="5"
                          inputMode="decimal"
                          value={line.amount || ""}
                          onChange={(e) =>
                            updateLine(line.id, { amount: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-20 bg-transparent text-right text-sm font-semibold tabular-nums outline-none"
                        />
                      </label>
                    ) : (
                      <span className="text-sm font-semibold tabular-nums text-muted">
                        {split === "even" && line.name.trim()
                          ? money(shares[named.findIndex((n) => n.id === line.id) + 1] ?? 0)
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

            {split !== "full" && (
              <button
                type="button"
                onClick={() =>
                  setLines((prev) => [
                    ...prev,
                    { id: `p${prev.length + 2}-${Date.now()}`, name: "", amount: 0 },
                  ])
                }
                className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-dashed border-line-strong px-4 text-sm font-medium text-muted transition-colors duration-200 hover:border-brand hover:text-brand"
              >
                <Plus className="h-4 w-4" aria-hidden /> Add player
              </button>
            )}

            {touched && needsPlayers && (
              <Notice tone="error">
                Add at least one other player to split with, or switch to “I&apos;ll cover it”.
              </Notice>
            )}
            {split === "custom" && named.length > 0 && (
              <Notice tone={customValid ? "muted" : "error"}>
                {customValid
                  ? `You cover the remaining ${money(myShare)}.`
                  : `Shares add up to ${money(customSum)} — that's over the ${money(total)} total.`}
              </Notice>
            )}
          </section>

          {/* Payment plan */}
          <section className="card p-5">
            <h2 className="font-display text-lg font-semibold">Your payment plan</h2>
            <p className="mt-1 text-sm text-muted">
              This applies to your {money(myShare)} share. Other players always pay theirs in one go.
            </p>

            <div className="mt-4 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Payment plan">
              {PLANS.map(({ id, blurb, Icon }) => (
                <OptionCard
                  key={id}
                  active={plan === id}
                  onClick={() => setPlan(id)}
                  Icon={Icon}
                  label={PLAN_LABEL[id]}
                  blurb={blurb}
                />
              ))}
            </div>

            {plan !== "now" && (
              <ol className="mt-4 space-y-2 rounded-xl border border-line bg-sunken p-3">
                {schedule.map((i, idx) => (
                  <li key={i.id} className="flex items-center gap-3 text-sm">
                    <span
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                        idx === 0 ? "bg-brand text-brand-ink" : "bg-elevated text-muted"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="flex-1">
                      {idx === 0 ? "Today" : relativeDay(i.dueDate, today)}
                      {idx > 0 && <span className="ml-2 text-xs text-faint">scheduled</span>}
                    </span>
                    <span className="font-semibold tabular-nums">{money(i.amount)}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* Card */}
          <section className="card p-5">
            <h2 className="font-display text-lg font-semibold">Pay with</h2>

            {savedCards.length > 0 && (
              <div className="mt-4 space-y-2" role="radiogroup" aria-label="Saved cards">
                {savedCards.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={useSavedId === c.id}
                    onClick={() => setUseSavedId(c.id)}
                    className={`flex min-h-[56px] w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors duration-200 ${
                      useSavedId === c.id
                        ? "border-brand bg-brand-soft"
                        : "border-line bg-elevated hover:border-line-strong"
                    }`}
                  >
                    <CreditCard className="h-5 w-5 text-muted" aria-hidden />
                    <span className="flex-1 text-sm font-medium capitalize">
                      {c.brand} ···· {c.last4}
                    </span>
                    <span className="text-xs text-faint">
                      {String(c.expMonth).padStart(2, "0")}/{String(c.expYear).slice(-2)}
                    </span>
                  </button>
                ))}
                <button
                  type="button"
                  role="radio"
                  aria-checked={useSavedId === null}
                  onClick={() => setUseSavedId(null)}
                  className={`flex min-h-[48px] w-full items-center gap-2 rounded-xl border border-dashed p-3 text-sm font-medium transition-colors duration-200 ${
                    useSavedId === null ? "border-brand text-brand" : "border-line-strong text-muted"
                  }`}
                >
                  <Plus className="h-4 w-4" aria-hidden /> Use a different card
                </button>
              </div>
            )}

            {!activeCard && (
              <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_7rem_6rem]">
                <Field label="Card number">
                  <input
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    inputMode="numeric"
                    autoComplete="cc-number"
                    placeholder="4242 4242 4242 4242"
                    aria-invalid={touched && !luhnValid(cardNumber)}
                    className="w-full bg-transparent font-medium tabular-nums text-text outline-none placeholder:text-faint"
                  />
                </Field>
                <Field label="Expiry">
                  <input
                    value={expiry}
                    onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    placeholder="09/28"
                    className="w-full bg-transparent font-medium tabular-nums text-text outline-none placeholder:text-faint"
                  />
                </Field>
                <Field label="CVC">
                  <input
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    placeholder="123"
                    className="w-full bg-transparent font-medium tabular-nums text-text outline-none placeholder:text-faint"
                  />
                </Field>
              </div>
            )}

            {!activeCard && (
              <label className="mt-3 flex items-center gap-2.5 text-sm text-muted">
                <input
                  type="checkbox"
                  checked={saveCard}
                  onChange={(e) => setSaveCard(e.target.checked)}
                  className="h-4 w-4 accent-[var(--brand)]"
                />
                Save this card for next time
              </label>
            )}

            {touched && !cardReady && (
              <Notice tone="error">Enter a valid card number, expiry and CVC.</Notice>
            )}
            {error && <Notice tone="error">{error}</Notice>}

            <p className="mt-4 flex items-start gap-2 rounded-xl bg-sunken p-3 text-xs leading-relaxed text-muted">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>
                Sandbox checkout — no money moves and the full card number never leaves this page.
                Use <code className="font-mono">{TEST_CARDS.success}</code> to succeed or{" "}
                <code className="font-mono">{TEST_CARDS.declined}</code> to see a decline.
              </span>
            </p>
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
                {gameTitle ? venue.name : court.name} · {venue.area}, {venue.city}
              </p>
            </div>
          </div>

          <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-sm">
            <SummaryRow label="When">
              {relativeDay(date, today)}, {clock(start)}–{clock(end)}
            </SummaryRow>
            <SummaryRow label={kind === "dropin" ? "Spots" : "Court"}>
              {kind === "dropin" ? `${quantity} × ${money(unitPrice)}` : court.format}
            </SummaryRow>
            <SummaryRow label="Players">{headcount}</SummaryRow>
            <SummaryRow label="Confirmation">
              {venue.partner ? "Instant" : "Within 2 hours"}
            </SummaryRow>
          </dl>

          <div className="mt-4 space-y-2 border-t border-line pt-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-muted">Booking total</span>
              <span className="font-display text-2xl font-bold tabular-nums">{money(total)}</span>
            </div>
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-muted">Your share</span>
              <span className="tabular-nums">{money(myShare)}</span>
            </div>
            {collectedFromOthers > 0 && (
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-muted">Collected from others</span>
                <span className="tabular-nums text-muted">{money(collectedFromOthers)}</span>
              </div>
            )}
            <div className="flex items-baseline justify-between border-t border-line pt-2 text-sm">
              <span className="font-semibold">You pay today</span>
              <span className="font-display text-lg font-bold tabular-nums text-brand">
                {money(payNow)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={pay}
            disabled={stage === "processing"}
            className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 font-semibold text-brand-ink transition-[filter,transform] duration-200 hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
          >
            {stage === "processing" ? (
              <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden />
            ) : (
              <CreditCard className="h-[18px] w-[18px]" aria-hidden />
            )}
            Pay {money(payNow)} and book
          </button>

          <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-faint">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            We reserve the court with {venue.name} the moment payment clears. Free cancellation up to
            24 hours before.
          </p>
        </aside>
      </div>
    </>
  );
}

/* ── Processing overlay ───────────────────────────────────────────────────── */

function Processing({ steps, sync }: { steps: string[]; sync: VenueSync }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="card animate-rise mb-6 flex flex-col gap-3 p-5"
    >
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
        <Loader2 className="h-5 w-5 animate-spin text-brand" aria-hidden />
        Booking your court
      </h2>
      <ol className="space-y-2">
        {steps.map((s, i) => {
          const done = i < steps.length - 1;
          return (
            <li key={s + i} className="flex items-center gap-2.5 text-sm">
              {done ? (
                <Check className="h-4 w-4 shrink-0 text-brand" aria-hidden />
              ) : (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted" aria-hidden />
              )}
              <span className={done ? "text-muted" : "font-medium"}>{s}</span>
            </li>
          );
        })}
      </ol>
      {sync.venueReference && (
        <p className="text-xs text-faint">Venue reference {sync.venueReference}</p>
      )}
    </div>
  );
}

/* ── Confirmation ─────────────────────────────────────────────────────────── */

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
  const upcoming = booking.instalments.filter((i) => i.status === "scheduled");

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
            <SummaryRow label="Paid today">
              {money(booking.payment.amount)} · card ···· {booking.payment.cardLast4}
            </SummaryRow>
            <SummaryRow label="Booking total">{money(booking.total)}</SummaryRow>
          </dl>

          <SyncPanel sync={booking.sync} venue={venue} />

          {upcoming.length > 0 && (
            <div className="rounded-xl border border-line bg-sunken p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <CalendarClock className="h-4 w-4 text-brand" aria-hidden />
                {PLAN_LABEL[booking.plan]} — {upcoming.length} payment
                {upcoming.length === 1 ? "" : "s"} still to come
              </h2>
              <ul className="mt-3 space-y-2">
                {upcoming.map((i) => (
                  <InstalmentRow key={i.id} instalment={i} today={today} />
                ))}
              </ul>
            </div>
          )}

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
                    <span className="font-semibold tabular-nums">{money(p.amount)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-faint">Track and nudge them from My bookings.</p>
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

export function SyncPanel({ sync, venue }: { sync: VenueSync; venue: Venue }) {
  const confirmed = sync.status === "confirmed";
  const failed = sync.status === "failed";

  return (
    <div
      className={`rounded-xl border p-4 ${
        confirmed ? "border-brand/40 bg-brand-soft" : failed ? "border-danger/40" : "border-line bg-sunken"
      }`}
    >
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        {confirmed ? (
          <CheckCircle2 className="h-4 w-4 text-brand" aria-hidden />
        ) : failed ? (
          <AlertCircle className="h-4 w-4 text-danger" aria-hidden />
        ) : (
          <Send className="h-4 w-4 text-muted" aria-hidden />
        )}
        {SYNC_LABEL[sync.status]}
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed text-muted">
        {confirmed ? (
          <>
            {venue.name} has the booking in their own system under reference{" "}
            <strong className="font-mono text-text">{sync.venueReference}</strong>. Give that at the
            gate if anyone asks.
          </>
        ) : failed ? (
          <>We could not reach the venue. Your payment has been refunded automatically.</>
        ) : (
          <>
            Sent to {venue.name} by {sync.channel === "api" ? "their booking system" : "email"}. They
            confirm within two hours and you&apos;ll get the venue reference then.
          </>
        )}
      </p>
    </div>
  );
}

export function InstalmentRow({ instalment, today }: { instalment: Instalment; today: string }) {
  const paid = instalment.status === "paid";
  return (
    <li className="flex items-center gap-3 text-sm">
      <span
        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${
          paid ? "bg-brand text-brand-ink" : "bg-elevated text-muted"
        }`}
      >
        {paid ? <Check className="h-3.5 w-3.5" aria-hidden /> : <CalendarClock className="h-3.5 w-3.5" aria-hidden />}
      </span>
      <span className="flex-1">
        {relativeDay(instalment.dueDate, today)}
        <span className="ml-2 text-xs text-faint">{paid ? "paid" : "scheduled"}</span>
      </span>
      <span className="font-semibold tabular-nums">{money(instalment.amount)}</span>
    </li>
  );
}

/* ── Small pieces ─────────────────────────────────────────────────────────── */

function OptionCard({
  active,
  onClick,
  Icon,
  label,
  blurb,
}: {
  active: boolean;
  onClick: () => void;
  Icon: typeof Ticket;
  label: string;
  blurb: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`flex min-h-[88px] flex-col gap-1.5 rounded-xl border p-3.5 text-left transition-colors duration-200 ${
        active ? "border-brand bg-brand-soft" : "border-line bg-elevated hover:border-line-strong"
      }`}
    >
      <span
        className={`grid h-8 w-8 place-items-center rounded-lg ${
          active ? "bg-brand text-brand-ink" : "bg-sunken text-muted"
        }`}
      >
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <span className="text-sm font-semibold">{label}</span>
      <span className="text-xs leading-snug text-muted">{blurb}</span>
    </button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-h-[56px] flex-col justify-center rounded-xl border border-line bg-elevated px-3.5 py-2 focus-within:border-brand">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-faint">{label}</span>
      {children}
    </label>
  );
}

function Notice({ tone, children }: { tone: "error" | "muted"; children: React.ReactNode }) {
  return (
    <p
      className={`mt-3 flex items-start gap-2 text-sm ${tone === "error" ? "text-danger" : "text-muted"}`}
      role={tone === "error" ? "alert" : undefined}
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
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

function formatCardNumber(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 19);
  return d.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length <= 2 ? d : `${d.slice(0, 2)}/${d.slice(2)}`;
}
