import Link from "next/link";
import {
  BarChart3,
  Check,
  CreditCard,
  Plug,
  Star,
  TrendingUp,
} from "lucide-react";
import { VENUES } from "@/lib/venues";

export const metadata = {
  title: "List your venue",
  description:
    "Put your pitches, courts and nets in front of every player in the city. Live inventory sync, instant confirmation and payouts handled.",
};

const TIERS = [
  {
    name: "Listed",
    price: "Free",
    note: "Commission on completed bookings only",
    features: [
      "Venue profile and photos",
      "Appear in every relevant search",
      "Booking requests by email",
      "Confirm manually within 2 hours",
    ],
    cta: "Claim your venue",
    highlight: false,
  },
  {
    name: "Live",
    price: "Lower commission",
    note: "For venues running their own booking system",
    features: [
      "Two-way calendar sync",
      "Instant confirmation badge",
      "Real-time price and peak rules",
      "Split payments collected for you",
      "Weekly payouts, one statement",
    ],
    cta: "Talk to us about syncing",
    highlight: true,
  },
  {
    name: "Featured",
    price: "Monthly placement",
    note: "Paid promotion on top of the Live plan",
    features: [
      "Top placement in your emirate and sport",
      "Homepage feature slot",
      "Drop-in game hosting",
      "Off-peak fill campaigns",
    ],
    cta: "See placement options",
    highlight: false,
  },
];

export default function PartnersPage() {
  const partners = VENUES.filter((v) => v.partner).length;

  return (
    <div>
      <section className="pitch-glow border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">For venues</p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl font-bold sm:text-6xl">
            Fill your off-peak. Keep your pricing.
          </h1>
          <p className="mt-4 max-w-2xl text-muted sm:text-lg">
            Koora Central sends players to your courts across all seven emirates without changing how
            you run them. You set the prices, the rules and the cancellation policy — we handle
            discovery, group payments, and the awkward bit where four people each owe you AED 50.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="mailto:partners@kooracentral.example?subject=Listing%20my%20venue"
              className="inline-flex min-h-[52px] items-center rounded-xl bg-brand px-6 font-semibold text-brand-ink transition-[filter,transform] duration-200 hover:brightness-105 active:scale-[0.98]"
            >
              List your venue
            </a>
            <Link
              href="/venues"
              className="inline-flex min-h-[52px] items-center rounded-xl border border-line px-6 font-medium text-muted transition-colors duration-200 hover:text-text"
            >
              See how venues appear
            </Link>
          </div>
          <p className="mt-4 text-sm text-faint">
            {partners} venues already syncing live availability.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { Icon: TrendingUp, t: "Fill dead hours", d: "Off-peak pricing rules and targeted drop-in sessions on the nights you never sell." },
            { Icon: CreditCard, t: "Group payments solved", d: "Players split the bill and choose payment plans between themselves. You get one settled payment." },
            { Icon: Plug, t: "Sync, don't re-key", d: "Two-way calendar sync means no double bookings and no manual updates." },
            { Icon: BarChart3, t: "See what sells", d: "Utilisation by court, hour and sport — and what players searched for and didn't find." },
          ].map(({ Icon, t, d }) => (
            <div key={t} className="card p-5">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <h2 className="mt-4 font-display text-lg font-semibold">{t}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-sunken">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold">How partnering works</h2>
          <p className="mt-2 max-w-2xl text-muted">
            Start free and move up when the bookings justify it. Commercial terms below are
            indicative for this proof of concept.
          </p>

          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            {TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`card relative flex flex-col p-6 ${
                  tier.highlight ? "border-brand shadow-[var(--shadow-lift)]" : ""
                }`}
              >
                {tier.highlight && (
                  <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1 text-xs font-bold text-brand-ink">
                    <Star className="h-3 w-3 fill-current" aria-hidden /> Most partners
                  </span>
                )}
                <h3 className="font-display text-xl font-bold">{tier.name}</h3>
                <p className="mt-1 font-display text-2xl font-bold text-brand">{tier.price}</p>
                <p className="mt-1 text-sm text-muted">{tier.note}</p>
                <ul className="mt-5 flex-1 space-y-2.5">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
                      {f}
                    </li>
                  ))}
                </ul>
                <a
                  href="mailto:partners@kooracentral.example"
                  className={`mt-6 inline-flex min-h-[48px] items-center justify-center rounded-xl px-5 text-sm font-semibold transition-[filter] duration-200 ${
                    tier.highlight
                      ? "bg-brand text-brand-ink hover:brightness-105"
                      : "border border-line text-text hover:border-brand"
                  }`}
                >
                  {tier.cta}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <h2 className="font-display text-3xl font-bold">Ready to be found?</h2>
        <p className="mt-3 text-muted">
          Send us your venue and we&apos;ll have your courts live in search — usually within a week.
        </p>
        <a
          href="mailto:partners@kooracentral.example?subject=Listing%20my%20venue"
          className="mt-6 inline-flex min-h-[52px] items-center rounded-xl bg-brand px-7 font-semibold text-brand-ink transition-[filter,transform] duration-200 hover:brightness-105 active:scale-[0.98]"
        >
          Get in touch
        </a>
      </section>
    </div>
  );
}
