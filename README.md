# Koora Central

One platform for booking sports facilities — football pitches, basketball courts, cricket nets,
padel, tennis, badminton and volleyball — across every venue in the city, with group payments and
recurring drop-in games.

This repository is a working **proof of concept**: the full booking journey runs end to end, on a
simulated inventory layer. No real bookings are made and no card details are collected.

## What works today

| Area | Status |
| --- | --- |
| Cross-venue search with live-style availability | ✅ 12 venues, 5 cities, 7 sports, 50+ courts |
| "Soonest available" ranking | ✅ Sorts by the next genuinely open slot, not by paid placement |
| Filters | ✅ Sport, city, date (14 days), time of day, indoor/outdoor, sort |
| Venue pages | ✅ Court-by-court hourly grid, peak pricing, amenities, opening hours |
| Checkout | ✅ Slot re-validated server-side, then confirmed with a booking reference |
| Payments | ✅ Pay in full · split evenly · custom amounts · 20% deposit |
| Split tracking | ✅ Per-player balances, remind, mark paid, outstanding total |
| Drop-in games | ✅ Six recurring series, each running twice a week, with live capacity |
| My bookings | ✅ Upcoming / past, cancellation, re-book |
| Venue partner pitch | ✅ Tiers and commercial model outline (`/partners`) |
| Installable app | ✅ PWA manifest, standalone display, app shortcuts, bottom nav |
| Theming | ✅ Dark (default) and light, both contrast-checked |

## Running it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run typecheck
```

Node 20+ is required.

## How it is put together

- **Next.js 15 (App Router) + React 19 + TypeScript**, Tailwind CSS v4 with CSS custom properties
  for theming. Icons are Lucide plus a purpose-drawn sport glyph set (`src/components/sport-icon.tsx`).
- **No database.** Availability is generated deterministically from a hash of
  `court id + date + start time` (`src/lib/slots.ts`), so the server and the browser always agree
  and any URL is reproducible. Bookings you make are stored in `localStorage`
  (`src/lib/store.tsx`).
- **Time-sensitive routes are `force-dynamic`** so "next available" is never a build-time snapshot.
  `platformNow()` (`src/lib/clock.ts`) is the single source of "now" and is passed down as props —
  client components never derive their own, which keeps hydration stable.
- **Money never loses pennies.** `evenSplit()` distributes remainders one minor unit at a time.

```
src/
  app/            routes: /, /venues, /venues/[slug], /checkout, /drop-in, /bookings, /partners
  components/     UI — search, filters, slot grid, checkout, bookings, drop-in list
  lib/            types, seed venues, availability engine, drop-in schedule, store, formatting
```

## Going from POC to product

The seams are deliberately narrow. In rough order:

1. **Replace the availability engine.** `slotsForCourt()` and `availability()` in `src/lib/slots.ts`
   are the only places that invent inventory. Swap them for venue APIs / calendar sync behind the
   same signatures and everything above them keeps working.
2. **Persist bookings.** `BookingStoreProvider` in `src/lib/store.tsx` is a drop-in seam for a
   database plus auth — the components only depend on its interface.
3. **Real payments.** Wire the four payment modes to a PSP with split/multi-party support (Stripe
   Connect destination charges, or payment links per participant). Held-not-paid bookings and the
   deposit balance need a scheduler.
4. **Accounts and notifications.** Payment links currently render as a list; they need to become
   real links delivered by SMS/WhatsApp/email, with reminders.
5. **Venue-side portal.** `/partners` describes the commercial model; the admin surface (inventory,
   pricing rules, payouts, utilisation) is not built yet.
6. **Native app.** The PWA is installable now. A React Native / Expo client can reuse `src/lib`
   wholesale, since the domain layer is plain TypeScript with no DOM dependencies.

## Notes on the demo data

Venues, prices, ratings and reviews are invented for demonstration and are not affiliated with any
real business. Prices are shown in each venue's local currency (GBP, AED, QAR). All dates and times
are handled in UTC; a production build would resolve each venue's local timezone.
