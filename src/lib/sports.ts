import type { Sport, SportId } from "./types";

export const SPORTS: Sport[] = [
  { id: "football", name: "Football", short: "Football", defaultDuration: 60 },
  { id: "basketball", name: "Basketball", short: "Basketball", defaultDuration: 60 },
  { id: "cricket", name: "Cricket", short: "Cricket", defaultDuration: 90 },
  { id: "padel", name: "Padel", short: "Padel", defaultDuration: 90 },
  { id: "tennis", name: "Tennis", short: "Tennis", defaultDuration: 60 },
  { id: "badminton", name: "Badminton", short: "Badminton", defaultDuration: 60 },
  { id: "volleyball", name: "Volleyball", short: "Volleyball", defaultDuration: 60 },
];

export const SPORT_MAP: Record<SportId, Sport> = Object.fromEntries(
  SPORTS.map((s) => [s.id, s]),
) as Record<SportId, Sport>;

export function sportName(id: SportId) {
  return SPORT_MAP[id]?.name ?? id;
}
