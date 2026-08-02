import type { Venue } from "./types";

const CURRENCY_LOCALE: Record<Venue["currency"], string> = {
  GBP: "en-GB",
  AED: "en-AE",
  QAR: "en-QA",
};

export function money(amount: number, currency: Venue["currency"] = "GBP") {
  return new Intl.NumberFormat(CURRENCY_LOCALE[currency], {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Minutes from midnight -> "19:30" */
export function clock(minutes: number) {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function duration(minutes: number) {
  if (minutes % 60 === 0) return `${minutes / 60}h`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

/** All dates on the platform are handled as UTC YYYY-MM-DD so server and client agree. */
export function toISODate(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function fromISODate(iso: string) {
  return new Date(`${iso}T00:00:00Z`);
}

export function addDays(iso: string, days: number) {
  const d = fromISODate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toISODate(d);
}

export function dayIndex(iso: string) {
  return fromISODate(iso).getUTCDay();
}

const DAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function dayName(iso: string, long = false) {
  const i = dayIndex(iso);
  return long ? DAY_LONG[i] : DAY_SHORT[i];
}

export function dayNumber(iso: string) {
  return fromISODate(iso).getUTCDate();
}

export function monthShort(iso: string) {
  return MONTH_SHORT[fromISODate(iso).getUTCMonth()];
}

/** "Today", "Tomorrow", or "Thu 14 Aug" */
export function relativeDay(iso: string, todayIso: string) {
  if (iso === todayIso) return "Today";
  if (iso === addDays(todayIso, 1)) return "Tomorrow";
  return `${dayName(iso)} ${dayNumber(iso)} ${monthShort(iso)}`;
}

export function isWeekend(iso: string) {
  const d = dayIndex(iso);
  return d === 0 || d === 6;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}
