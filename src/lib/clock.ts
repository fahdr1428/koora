import { toISODate } from "./format";

/**
 * Single source of truth for "now" across the app. Server components read it and
 * pass it down as props so client components never derive a different value and
 * trip hydration. Everything is UTC — a real build would resolve the venue's
 * local timezone here instead.
 */
export function platformNow() {
  const now = new Date();
  return {
    today: toISODate(now),
    nowMinutes: now.getUTCHours() * 60 + now.getUTCMinutes(),
  };
}
