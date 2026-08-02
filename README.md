# Koora Central

One platform for booking sports facilities across the UAE — football pitches, basketball courts,
cricket nets, padel, tennis, badminton and beach volleyball — with accounts, group payments,
flexible payment plans, and the booking pushed straight into the venue's own system.

This repository is a working **proof of concept**. The full journey runs end to end on a simulated
inventory, payment and venue-integration layer. No real bookings are made and no money moves.

## What works today

| Area | Status |
| --- | --- |
| UAE venue network | ✅ 14 venues across Dubai, Abu Dhabi, Sharjah, Ajman and Ras Al Khaimah, all priced in AED |
| Venue imagery | ✅ Nine drawn scene types per space (turf, indoor pitch, arena court, padel box, cricket nets, beach, aerial), on cards, hero and a switchable gallery |
| Cross-venue search | ✅ Ranked by the next genuinely open slot, never by paid placement |
| Filters | ✅ Sport, emirate, date (14 days), time of day, indoor/outdoor, sort; visual sport tiles on the home page |
| Venue pages | ✅ Court-by-court hourly grid, peak pricing, A/C flags, amenities, opening hours |
| Accounts | ✅ Sign up / sign in / sign out, profile, home emirate, saved cards, bookings scoped to the user |
| Payments | ✅ Card entry with Luhn + brand detection, payment intent → authorise → capture, decline handling, saved cards |
| Splitting | ✅ Pay in full, split evenly, custom amounts — with per-player balances, reminders and settling |
| Payment plans | ✅ Pay now, 20% deposit with the balance on match day, or pay in 3 across a month |
| Venue booking push | ✅ On capture the booking is pushed to the venue — API for partners (instant, returns their own reference), email for the rest (confirmed within 2h) |
| Drop-in games | ✅ Seven recurring series, each twice a week, with live capacity |
| Installable app | ✅ PWA manifest, standalone display, shortcuts, bottom nav |
| Theming | ✅ Dark (default) and light, both contrast-checked |

## Running it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run typecheck
```

Node 20+ is required.

**Sandbox test cards** — `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined by the
bank, `4000 0000 0000 9995` fails for insufficient funds. Any future expiry and any 3-digit CVC.

## How it is put together

- **Next.js 15 (App Router) + React 19 + TypeScript**, Tailwind CSS v4 with CSS custom properties
  for theming. Icons are Lucide plus a purpose-drawn sport glyph set.
- **No database.** Availability is generated deterministically from a hash of
  `court id + date + start time` (`src/lib/slots.ts`), so server and browser always agree and any URL
  is reproducible. Accounts and bookings live in `localStorage`.
- **Time-sensitive routes are `force-dynamic`** so "next available" is never a build-time snapshot.
  `platformNow()` is the single source of "now", passed down as props — client components never
  derive their own, which keeps hydration stable.
- **Money never loses fils.** `evenSplit()` and the instalment builder distribute remainders one
  minor unit at a time, so shares and schedules always reconcile to the total.

```
src/
  app/            routes: /, /venues, /venues/[slug], /checkout, /drop-in, /bookings, /account, /partners
  components/     UI — search, filters, venue scenes and gallery, slot grid, checkout, bookings, account
  lib/            types, venues, availability, drop-in schedule, auth, payments, venue sync, store, formatting
```

### The four seams that face reality

Each of these is isolated behind an interface so going live means replacing one module, not
rewriting the app:

| Seam | File | What replaces it |
| --- | --- | --- |
| Inventory | `lib/slots.ts` | Venue APIs / calendar sync behind `slotsForCourt` and `availability` |
| Payments | `lib/payments.ts` | A `PaymentProvider` implementation (Stripe, Checkout.com, Telr), with `confirm` moved behind a server route |
| Venue booking | `lib/venue-sync.ts` | Per-partner adapters; the retry/attempt shape is already what a queue worker would report |
| Identity | `lib/auth.tsx` | A real auth service plus a database; every consumer only touches the context interface |

## Known limits of the proof of concept

Worth being explicit, because these look real in the UI:

- **Accounts are not secure.** Credentials live in this browser. Passwords are salted and hashed
  (SHA-256) so demo passwords reused from elsewhere don't sit in the clear, but anything in the
  browser is readable — this is a demo of the flows, not authentication. There is no password reset.
- **No money moves.** The provider is a sandbox that simulates authorise/capture and honours the
  test-card decline codes. Full card numbers never leave the checkout form; only brand, expiry and
  last four are kept.
- **Venue confirmations are simulated.** Partner venues "confirm" with a generated reference; no
  real venue is contacted.
- **Payment links aren't sent.** Other players' shares are tracked and settleable in the UI, but no
  SMS, WhatsApp or email is delivered.
- **Scheduled instalments don't charge themselves.** They are recorded and displayed; a real build
  needs a scheduler and a stored payment credential.
- **Venue imagery is illustrated, not photographed.** Drawing the spaces avoids licensed stock and
  third-party image hosts. When venues supply their own photos, `VenueScene` becomes the fallback.
- **Dates and times are handled in UTC.** A production build would resolve each venue's local
  timezone.

Venue names, ratings, reviews and inventory are invented for demonstration and are not affiliated
with any real business.

## What's next

1. Real inventory for a first partner venue, then the payout and reconciliation reporting behind it.
2. A payment provider with split/multi-party support, plus the scheduler for deposits and instalments.
3. Delivery for payment links (WhatsApp is the right channel here) and booking reminders.
4. The venue-side portal: inventory, pricing rules, utilisation, payouts.
5. Native app — a React Native client can reuse `src/lib` wholesale, since the domain layer is plain
   TypeScript with no DOM dependencies.
