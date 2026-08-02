"use client";

import { useState } from "react";
import Link from "next/link";
import { CreditCard, LogOut, MapPin, Star, Trash2, User as UserIcon } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useBookings } from "@/lib/store";
import { SignInPanel } from "./sign-in-panel";
import { CITIES } from "@/lib/venues";
import { money } from "@/lib/format";
import type { Emirate } from "@/lib/types";

export function AccountClient() {
  const { user, hydrated, signOut, updateProfile, removeCard, setDefaultCard } = useAuth();
  const { bookings } = useBookings();
  const [saved, setSaved] = useState(false);

  if (!hydrated) {
    return <div className="card mt-8 h-72 animate-pulse bg-elevated" aria-label="Loading account" />;
  }

  if (!user) {
    return (
      <div className="mt-8">
        <SignInPanel intro="Sign in to see your bookings, saved cards and payment plans." />
      </div>
    );
  }

  const confirmed = bookings.filter((b) => b.status === "confirmed");
  const spent = confirmed.reduce((sum, b) => sum + b.payment.amount, 0);

  return (
    <div className="mt-8 space-y-6">
      <section className="card p-6">
        <div className="flex flex-wrap items-center gap-4">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-brand text-xl font-bold text-brand-ink">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-2xl font-bold">{user.name}</h2>
            <p className="truncate text-sm text-muted">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line px-4 text-sm font-medium text-muted transition-colors duration-200 hover:border-danger hover:text-danger"
          >
            <LogOut className="h-4 w-4" aria-hidden /> Sign out
          </button>
        </div>

        <dl className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-3">
          <Stat label="Bookings" value={String(confirmed.length)} />
          <Stat label="Paid through Koora" value={money(spent)} />
          <Stat label="Member since" value={new Date(user.createdAt).getFullYear().toString()} />
        </dl>
      </section>

      <section className="card p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <UserIcon className="h-5 w-5 text-brand" aria-hidden /> Profile
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Name">
            <input
              value={user.name}
              onChange={(e) => {
                updateProfile({ name: e.target.value });
                setSaved(true);
              }}
              className="acc-input"
            />
          </Field>
          <Field label="Mobile">
            <input
              value={user.phone ?? ""}
              onChange={(e) => {
                updateProfile({ phone: e.target.value });
                setSaved(true);
              }}
              inputMode="tel"
              placeholder="+971 50 123 4567"
              className="acc-input"
            />
          </Field>
          <Field label="Home emirate">
            <select
              value={user.city ?? ""}
              onChange={(e) => {
                updateProfile({ city: (e.target.value || undefined) as Emirate | undefined });
                setSaved(true);
              }}
              className="acc-input cursor-pointer"
            >
              <option value="">No preference</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {saved && (
          <p className="mt-3 text-xs text-brand" role="status">
            Saved.
          </p>
        )}
        {user.city && (
          <Link
            href={`/venues?city=${encodeURIComponent(user.city)}`}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-brand"
          >
            <MapPin className="h-4 w-4" aria-hidden /> See what&apos;s open in {user.city}
          </Link>
        )}
      </section>

      <section className="card p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <CreditCard className="h-5 w-5 text-brand" aria-hidden /> Saved cards
        </h2>
        {user.cards.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No cards yet. Tick “save this card” at checkout and it will appear here.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {user.cards.map((c) => (
              <li
                key={c.id}
                className="flex items-center gap-3 rounded-xl border border-line bg-elevated p-3"
              >
                <CreditCard className="h-5 w-5 text-muted" aria-hidden />
                <span className="flex-1 text-sm font-medium capitalize">
                  {c.brand} ···· {c.last4}
                </span>
                <span className="text-xs text-faint">
                  {String(c.expMonth).padStart(2, "0")}/{String(c.expYear).slice(-2)}
                </span>
                {c.isDefault ? (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-brand-soft px-2 py-1 text-xs font-semibold text-brand">
                    <Star className="h-3 w-3 fill-current" aria-hidden /> Default
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDefaultCard(c.id)}
                    className="rounded-lg border border-line px-2 py-1 text-xs font-medium text-muted transition-colors duration-200 hover:text-text"
                  >
                    Make default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeCard(c.id)}
                  aria-label={`Remove card ending ${c.last4}`}
                  className="grid h-9 w-9 place-items-center rounded-lg text-faint transition-colors duration-200 hover:bg-sunken hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-xs leading-relaxed text-faint">
          Only the brand, expiry and last four digits are ever kept — the full number never leaves
          the checkout form.
        </p>
      </section>

      <style>{`
        .acc-input {
          width: 100%;
          background: transparent;
          border: 0;
          padding: 0;
          font-size: 0.9375rem;
          font-weight: 500;
          color: var(--text);
          outline: none;
        }
        .acc-input::placeholder { color: var(--text-faint); font-weight: 400; }
        .acc-input option { background: var(--elevated); color: var(--text); }
      `}</style>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-sunken p-4">
      <dt className="text-xs font-semibold uppercase tracking-wider text-faint">{label}</dt>
      <dd className="mt-1 font-display text-xl font-bold">{value}</dd>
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
