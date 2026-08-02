"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { SPORTS } from "@/lib/sports";
import { SportIcon } from "./sport-icon";
import { addDays, dayName, dayNumber, relativeDay } from "@/lib/format";

export const SORTS = [
  { value: "soonest", label: "Soonest available" },
  { value: "most", label: "Most slots open" },
  { value: "price", label: "Price: low to high" },
  { value: "rating", label: "Top rated" },
];

export const TIMES = [
  { value: "any", label: "Any time" },
  { value: "morning", label: "Morning" },
  { value: "afternoon", label: "Afternoon" },
  { value: "evening", label: "Evening" },
];

export function VenueFilters({ cities, today }: { cities: string[]; today: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const date = params.get("date") ?? today;

  const setParam = useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(params.toString());
      if (!value) next.delete(key);
      else next.set(key, value);
      startTransition(() => router.replace(`/venues?${next.toString()}`, { scroll: false }));
    },
    [params, router],
  );

  const sport = params.get("sport");
  const city = params.get("city") ?? "";
  const time = params.get("time") ?? "any";
  const sort = params.get("sort") ?? "soonest";
  const indoor = params.get("indoor");
  const hasFilters = Boolean(sport || city || (time !== "any") || indoor || date !== today);

  return (
    <div
      className={`space-y-4 transition-opacity duration-200 ${pending ? "opacity-60" : "opacity-100"}`}
      aria-busy={pending}
    >
      {/* Sports */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label="Filter by sport">
        <FilterChip active={!sport} onClick={() => setParam("sport", null)}>
          All sports
        </FilterChip>
        {SPORTS.map((s) => (
          <FilterChip key={s.id} active={sport === s.id} onClick={() => setParam("sport", s.id)}>
            <SportIcon sport={s.id} className="h-4 w-4" />
            {s.short}
          </FilterChip>
        ))}
      </div>

      {/* Date strip */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label="Filter by date">
        {Array.from({ length: 14 }, (_, i) => addDays(today, i)).map((d) => {
          const active = d === date;
          return (
            <button
              key={d}
              type="button"
              onClick={() => setParam("date", d)}
              aria-pressed={active}
              aria-label={relativeDay(d, today)}
              className={`flex min-h-[60px] w-14 shrink-0 flex-col items-center justify-center rounded-xl border text-sm transition-colors duration-200 ${
                active
                  ? "border-brand bg-brand text-brand-ink"
                  : "border-line bg-elevated text-muted hover:border-line-strong hover:text-text"
              }`}
            >
              <span className="text-[11px] font-medium uppercase tracking-wide">
                {d === today ? "Today" : dayName(d)}
              </span>
              <span className="font-display text-lg font-bold leading-tight">{dayNumber(d)}</span>
            </button>
          );
        })}
      </div>

      {/* Selects */}
      <div className="flex flex-wrap items-center gap-2">
        <SelectFilter label="Emirate" value={city} onChange={(v) => setParam("city", v || null)}>
          <option value="">All emirates</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </SelectFilter>

        <SelectFilter label="Time" value={time} onChange={(v) => setParam("time", v === "any" ? null : v)}>
          {TIMES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </SelectFilter>

        <SelectFilter
          label="Cover"
          value={indoor ?? ""}
          onChange={(v) => setParam("indoor", v || null)}
        >
          <option value="">Indoor & outdoor</option>
          <option value="yes">Indoor only</option>
          <option value="no">Outdoor only</option>
        </SelectFilter>

        <SelectFilter label="Sort" value={sort} onChange={(v) => setParam("sort", v === "soonest" ? null : v)}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </SelectFilter>

        {hasFilters && (
          <button
            type="button"
            onClick={() => startTransition(() => router.replace("/venues", { scroll: false }))}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-muted transition-colors duration-200 hover:text-text"
          >
            <X className="h-4 w-4" aria-hidden />
            Clear
          </button>
        )}
      </div>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors duration-200 ${
        active
          ? "border-brand bg-brand text-brand-ink"
          : "border-line bg-elevated text-muted hover:border-line-strong hover:text-text"
      }`}
    >
      {children}
    </button>
  );
}

function SelectFilter({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-elevated px-3 text-sm focus-within:border-brand">
      <SlidersHorizontal className="h-4 w-4 shrink-0 text-faint" aria-hidden />
      <span className="text-faint">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="cursor-pointer appearance-none bg-transparent py-2 pr-1 font-medium text-text focus:outline-none [&>option]:bg-[var(--elevated)] [&>option]:text-[var(--text)]"
      >
        {children}
      </select>
    </label>
  );
}
