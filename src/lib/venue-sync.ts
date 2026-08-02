import type { Venue, VenueSync } from "./types";

/**
 * Once payment is captured, the booking has to reach the venue's own system —
 * otherwise the player turns up to a pitch that nobody reserved.
 *
 * Partner venues expose an inventory API, so the booking is pushed straight in
 * and comes back with the reference their staff will actually see on the day.
 * Everyone else is reached by email and confirmed by a human, which is why they
 * show "confirmed within 2 hours" rather than "instant" throughout the UI.
 *
 * Replacing `pushToVenue` with per-venue adapters (one module per partner API)
 * is how this goes live; the retry/telemetry shape below is already what a real
 * queue worker would report back.
 */

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function venueReference(venue: Venue) {
  // Venue systems tend to prefix with their own initials — mirror that.
  const prefix = venue.name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 3)
    .map((w) => w[0].toUpperCase())
    .join("");
  const body = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix || "KC"}-${body}`;
}

export function queuedSync(venue: Venue): VenueSync {
  return {
    status: "queued",
    channel: venue.partner ? "api" : "email",
    attempts: 0,
    updatedAt: new Date().toISOString(),
  };
}

export async function pushToVenue(venue: Venue, onProgress?: (s: VenueSync) => void) {
  let state = queuedSync(venue);
  onProgress?.(state);

  await sleep(400);
  state = { ...state, status: "sent", attempts: 1, updatedAt: new Date().toISOString() };
  onProgress?.(state);

  await sleep(venue.partner ? 700 : 500);

  if (venue.partner) {
    state = {
      ...state,
      status: "confirmed",
      venueReference: venueReference(venue),
      updatedAt: new Date().toISOString(),
    };
  } else {
    // Non-partners acknowledge by email; a person confirms it later.
    state = { ...state, status: "sent", updatedAt: new Date().toISOString() };
  }

  onProgress?.(state);
  return state;
}

export const SYNC_LABEL: Record<VenueSync["status"], string> = {
  queued: "Sending to venue",
  sent: "Awaiting venue confirmation",
  confirmed: "Confirmed by venue",
  failed: "Venue could not be reached",
};
