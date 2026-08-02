import type { DropInGame, SkillLevel, SportId } from "./types";
import { addDays, dayIndex } from "./format";
import { COURT_BY_ID } from "./venues";

type Series = {
  key: string;
  title: string;
  sport: SportId;
  courtId: string;
  /** Two nights a week, every week — the core drop-in promise. */
  weekdays: [number, number];
  start: number;
  minutes: number;
  capacity: number;
  level: SkillLevel;
  host: string;
  pricePerPlayer: number;
};

const H = (h: number, m = 0) => h * 60 + m;

export const SERIES: Series[] = [
  {
    key: "tnl",
    title: "Tuesday Night Lights",
    sport: "football",
    courtId: "v-powerleague-shoreditch-p3",
    weekdays: [2, 4],
    start: H(19),
    minutes: 60,
    capacity: 14,
    level: "casual",
    host: "Koora Central",
    pricePerPlayer: 9,
  },
  {
    key: "runs",
    title: "Midweek Runs",
    sport: "basketball",
    courtId: "v-southbank-dome-b1",
    weekdays: [3, 0],
    start: H(20),
    minutes: 90,
    capacity: 12,
    level: "intermediate",
    host: "Koora Central",
    pricePerPlayer: 8,
  },
  {
    key: "nets",
    title: "Open Nets",
    sport: "cricket",
    courtId: "v-lords-nets-n3",
    weekdays: [1, 6],
    start: H(18, 30),
    minutes: 90,
    capacity: 8,
    level: "all",
    host: "Koora Central",
    pricePerPlayer: 12,
  },
  {
    key: "padel-social",
    title: "Padel Social",
    sport: "padel",
    courtId: "v-padel-kings-cross-pd1",
    weekdays: [2, 6],
    start: H(18),
    minutes: 90,
    capacity: 8,
    level: "all",
    host: "Padel Yard",
    pricePerPlayer: 15,
  },
  {
    key: "dxb-5s",
    title: "Al Barsha Fives",
    sport: "football",
    courtId: "v-dubai-sports-city-p1",
    weekdays: [1, 4],
    start: H(21),
    minutes: 60,
    capacity: 10,
    level: "competitive",
    host: "Al Barsha Sports Club",
    pricePerPlayer: 45,
  },
  {
    key: "mcr-5s",
    title: "Ancoats Indoor Fives",
    sport: "football",
    courtId: "v-manchester-arena-sports-p1",
    weekdays: [3, 6],
    start: H(19, 30),
    minutes: 60,
    capacity: 10,
    level: "casual",
    host: "Northside Arena",
    pricePerPlayer: 7,
  },
];

function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function joinedFor(series: Series, date: string) {
  const r = hash(`${series.key}|${date}`) / 4294967296;
  // Weighted towards busy — drop-ins fill up, that's the pitch.
  const filled = Math.round(series.capacity * (0.45 + r * 0.6));
  return Math.min(series.capacity, filled);
}

export function gameId(seriesKey: string, date: string) {
  return `${seriesKey}__${date}`;
}

export function upcomingGames(fromDate: string, days = 21): DropInGame[] {
  const games: DropInGame[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(fromDate, i);
    const wd = dayIndex(date);
    for (const s of SERIES) {
      if (!s.weekdays.includes(wd)) continue;
      const entry = COURT_BY_ID.get(s.courtId);
      if (!entry) continue;
      games.push({
        id: gameId(s.key, date),
        sport: s.sport,
        venueId: entry.venue.id,
        courtId: s.courtId,
        date,
        start: s.start,
        end: s.start + s.minutes,
        pricePerPlayer: s.pricePerPlayer,
        capacity: s.capacity,
        joined: joinedFor(s, date),
        level: s.level,
        host: s.host,
        title: s.title,
      });
    }
  }
  return games.sort((a, b) => (a.date === b.date ? a.start - b.start : a.date < b.date ? -1 : 1));
}

export function findGame(id: string, fromDate: string) {
  const [key, date] = id.split("__");
  const series = SERIES.find((s) => s.key === key);
  if (!series || !date) return null;
  return upcomingGames(fromDate, 28).find((g) => g.id === id) ?? null;
}

export const LEVEL_LABEL: Record<SkillLevel, string> = {
  all: "All levels",
  casual: "Casual",
  intermediate: "Intermediate",
  competitive: "Competitive",
};
