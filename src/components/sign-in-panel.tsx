"use client";

import { useState } from "react";
import { AlertCircle, Loader2, LogIn, UserPlus } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { CITIES } from "@/lib/venues";
import type { Emirate } from "@/lib/types";

export function SignInPanel({ intro }: { intro?: string }) {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"in" | "up">("up");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState<Emirate | "">("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result =
      mode === "up"
        ? await signUp({ name, email, password, city: city || undefined })
        : await signIn(email, password);
    if (!result.ok) setError(result.error);
    setBusy(false);
  }

  return (
    <div className="card mx-auto max-w-md p-6">
      <div
        className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-sunken p-1"
        role="tablist"
        aria-label="Account"
      >
        {(
          [
            ["up", "Create account"],
            ["in", "Sign in"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => {
              setMode(value);
              setError(null);
            }}
            className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors duration-200 ${
              mode === value ? "bg-brand text-brand-ink" : "text-muted hover:text-text"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {intro && <p className="mb-4 text-sm text-muted">{intro}</p>}

      <form onSubmit={submit} className="space-y-3">
        {mode === "up" && (
          <Field label="Your name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
              placeholder="Omar Al Mansoori"
              className="input"
            />
          </Field>
        )}

        <Field label="Email">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            placeholder="you@example.com"
            className="input"
          />
        </Field>

        <Field label="Password">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "up" ? "new-password" : "current-password"}
            required
            minLength={8}
            placeholder={mode === "up" ? "At least 8 characters" : "Your password"}
            className="input"
          />
        </Field>

        {mode === "up" && (
          <Field label="Where do you play?">
            <select
              value={city}
              onChange={(e) => setCity(e.target.value as Emirate | "")}
              className="input cursor-pointer"
            >
              <option value="">Pick later</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        )}

        {error && (
          <p className="flex items-start gap-2 text-sm text-danger" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 font-semibold text-brand-ink transition-[filter] duration-200 hover:brightness-105 disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden />
          ) : mode === "up" ? (
            <UserPlus className="h-[18px] w-[18px]" aria-hidden />
          ) : (
            <LogIn className="h-[18px] w-[18px]" aria-hidden />
          )}
          {mode === "up" ? "Create my account" : "Sign in"}
        </button>
      </form>

      <p className="mt-4 text-xs leading-relaxed text-faint">
        Demo accounts live in this browser only — nothing is sent anywhere and there is no password
        recovery. Don&apos;t reuse a password you use elsewhere.
      </p>

      <style>{`
        .input {
          width: 100%;
          background: transparent;
          border: 0;
          padding: 0;
          font-size: 0.9375rem;
          font-weight: 500;
          color: var(--text);
          outline: none;
        }
        .input::placeholder { color: var(--text-faint); font-weight: 400; }
        .input option { background: var(--elevated); color: var(--text); }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-h-[58px] flex-col justify-center rounded-xl border border-line bg-elevated px-3.5 py-2 focus-within:border-brand">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-faint">{label}</span>
      {children}
    </label>
  );
}
