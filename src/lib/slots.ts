import { SPORT_MAP } from "./sports";
import type { Court, Slot, SportId, Venue } from "./types";
import { dayIndex, isWeekend } from "./format";

/**
 * Availability is generated deterministically from the court id + date + start time
 * so the server and the client always agree without a database round-trip.
 * Swapping this module for a real inventory API is the main "go live" step.
 */
function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rand(seed: string) {
  return hash(seed) / 4294967296;
}

export function isPeak(date: string, start: number) {
  const weekend = isWeekend(date);
  if (weekend) return start >= 9 * 60 && start < 14 * 60;
  return start >= 17 * 60 && start < 22 * 60;
}

/** Peak slots carry a surcharge; early-morning slots are discounted. */
export function priceFor(court: Court, date: string, start: number, minutes: number) {
  const base = (court.pricePerHour * minutes) / 60;
  let multiplier = 1;
  if (isPeak(date, start)) multiplier = 1.2;
  else if (start < 9 * 60) multiplier = 0.8;
  return Math.round(base * multiplier);
}

function statusFor(court: Court, venue: Venue, date: string, start: number): Slot["status"] {
  const r = rand(`${court.id}|${date}|${start}`);
  const peak = isPeak(date, start);
  // Partner venues carry real demand; independents look quieter.
  const demand = (peak ? 0.62 : 0.2) + (venue.partner ? 0.12 : 0) + (venue.featured ? 0.05 : 0);
  if (r < demand) return "booked";
  if (r < demand + 0.05) return "held";
  return "open";
}

export function slotsForCourt(venue: Venue, court: Court, date: string): Slot[] {
  const minutes = SPORT_MAP[court.sport].defaultDuration;
  const slots: Slot[] = [];
  // Sunday evenings close early at council-run sites.
  const close = !venue.partner && dayIndex(date) === 0 ? venue.hours.close - 120 : venue.hours.close;
  for (let start = venue.hours.open; start + minutes <= close; start += minutes) {
    slots.push({
      id: `${court.id}__${date}__${start}`,
      venueId: venue.id,
      courtId: court.id,
      date,
      start,
      end: start + minutes,
      price: priceFor(court, date, start, minutes),
      status: statusFor(court, venue, date, start),
      peak: isPeak(date, start),
    });
  }
  return slots;
}

export function slotsForVenue(venue: Venue, date: string, sport?: SportId) {
  return venue.courts
    .filter((c) => !sport || c.sport === sport)
    .map((court) => ({ court, slots: slotsForCourt(venue, court, date) }));
}

export function parseSlotId(id: string) {
  const [courtId, date, start] = id.split("__");
  if (!courtId || !date || !start) return null;
  return { courtId, date, start: Number(start) };
}

export type Availability = {
  open: number;
  total: number;
  /** The soonest open slot on or after `fromDate`, searching up to 7 days out. */
  next: Slot | null;
  /** Cheapest open slot found on the searched day */
  from: number | null;
};

/**
 * "Most available" ranking data: how much of the day is still open, and the very
 * next bookable slot. `nowMinutes` hides slots that have already started today.
 */
export function availability(
  venue: Venue,
  date: string,
  opts: {
    sport?: SportId;
    nowMinutes?: number;
    today?: string;
    horizonDays?: number;
    /** Minutes-from-midnight window, e.g. evenings only */
    window?: { from: number; to: number };
    indoor?: boolean;
  } = {},
): Availability {
  const { sport, nowMinutes = 0, today, horizonDays = 7, window, indoor } = opts;
  const groups = slotsForVenue(venue, date, sport).filter(
    (g) => indoor === undefined || g.court.indoor === indoor,
  );
  const all = groups.flatMap((g) => g.slots);
  const bookable = all
    .filter((s) => !(today && s.date === today && s.start < nowMinutes))
    .filter((s) => !window || (s.start >= window.from && s.start < window.to));
  const openSlots = bookable.filter((s) => s.status === "open");

  let next: Slot | null = openSlots.length
    ? openSlots.reduce((a, b) => (a.start <= b.start ? a : b))
    : null;

  // Nothing left today — look ahead so the card can still say when they can play.
  if (!next) {
    for (let i = 1; i <= horizonDays && !next; i++) {
      const iso = addDaysISO(date, i);
      const ahead = slotsForVenue(venue, iso, sport)
        .filter((g) => indoor === undefined || g.court.indoor === indoor)
        .flatMap((g) => g.slots)
        .filter((s) => s.status === "open")
        .filter((s) => !window || (s.start >= window.from && s.start < window.to));
      if (ahead.length) next = ahead.reduce((a, b) => (a.start <= b.start ? a : b));
    }
  }

  return {
    open: openSlots.length,
    total: bookable.length,
    next,
    from: openSlots.length ? Math.min(...openSlots.map((s) => s.price)) : null,
  };
}

function addDaysISO(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
