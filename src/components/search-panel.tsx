"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { SPORTS } from "@/lib/sports";
import { SportIcon } from "./sport-icon";
import { addDays, relativeDay } from "@/lib/format";
import type { SportId } from "@/lib/types";

const TIMES = [
  { value: "any", label: "Any time" },
  { value: "morning", label: "Morning · before 12" },
  { value: "afternoon", label: "Afternoon · 12–17" },
  { value: "evening", label: "Evening · after 17" },
];

/**
 * Plain GET form pointed at /venues — it works without JavaScript and produces a
 * shareable URL, which is what people paste into the group chat.
 */
export function SearchPanel({
  cities,
  today,
  defaultSport = "football",
}: {
  cities: string[];
  today: string;
  defaultSport?: SportId;
}) {
  const [sport, setSport] = useState<SportId>(defaultSport);
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));

  return (
    <form action="/venues" className="card overflow-hidden p-2 shadow-[var(--shadow-lift)]">
      <input type="hidden" name="sport" value={sport} />

      <div
        className="no-scrollbar -mx-2 flex gap-1.5 overflow-x-auto px-2 pb-2 pt-1"
        role="radiogroup"
        aria-label="Sport"
      >
        {SPORTS.map((s) => {
          const active = s.id === sport;
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setSport(s.id)}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-3.5 text-sm font-medium transition-colors duration-200 ${
                active
                  ? "bg-brand text-brand-ink"
                  : "border border-line bg-elevated text-muted hover:text-text"
              }`}
            >
              <SportIcon sport={s.id} className="h-[18px] w-[18px]" />
              {s.short}
            </button>
          );
        })}
      </div>

      <div className="grid gap-2 border-t border-line pt-2 sm:grid-cols-2 lg:grid-cols-[1.1fr_1.1fr_1.2fr_auto]">
        <Field label="Emirate">
          <select name="city" className="field" defaultValue="">
            <option value="">All emirates</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Date">
          <select name="date" className="field" defaultValue={today}>
            {days.map((d) => (
              <option key={d} value={d}>
                {relativeDay(d, today)}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Time">
          <select name="time" className="field" defaultValue="any">
            {TIMES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>

        <button
          type="submit"
          className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-brand-ink transition-[filter,transform] duration-200 hover:brightness-105 active:scale-[0.98]"
        >
          <Search className="h-[18px] w-[18px]" aria-hidden />
          Search slots
        </button>
      </div>

      <style>{`
        .field {
          width: 100%;
          min-height: 32px;
          background: transparent;
          border: 0;
          padding: 0;
          font-size: 0.9375rem;
          font-weight: 600;
          color: var(--text);
          appearance: none;
          cursor: pointer;
        }
        .field:focus { outline: none; }
        .field option { background: var(--elevated); color: var(--text); }
      `}</style>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-h-[56px] cursor-pointer flex-col justify-center rounded-xl border border-line bg-elevated px-3.5 py-2 transition-colors duration-200 focus-within:border-brand hover:border-line-strong">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-faint">{label}</span>
      {children}
    </label>
  );
}
