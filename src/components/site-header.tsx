"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { useBookings } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { UserRound } from "lucide-react";

const LINKS = [
  { href: "/venues", label: "Find a venue" },
  { href: "/drop-in", label: "Drop-in games" },
  { href: "/bookings", label: "My bookings" },
  { href: "/partners", label: "List your venue" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { bookings, hydrated } = useBookings();
  const { user } = useAuth();
  const live = hydrated ? bookings.filter((b) => b.status === "confirmed").length : 0;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-[color-mix(in_srgb,var(--ink)_82%,transparent)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0" aria-label="Koora Central home">
          <Logo />
        </Link>

        <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label="Main">
          {LINKS.map((l) => {
            const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`relative rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200 ${
                  active ? "text-text" : "text-muted hover:text-text"
                }`}
              >
                {l.label}
                {l.href === "/bookings" && live > 0 && (
                  <span className="ml-1.5 rounded-full bg-brand px-1.5 py-0.5 text-[11px] font-bold text-brand-ink">
                    {live}
                  </span>
                )}
                {active && (
                  <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-brand" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <ThemeToggle />
          <Link
            href="/account"
            aria-label={user ? `Account — ${user.name}` : "Sign in"}
            className={`inline-flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition-[filter,transform] duration-200 active:scale-[0.98] ${
              user
                ? "border border-line bg-elevated text-text hover:border-brand"
                : "bg-brand text-brand-ink hover:brightness-105"
            }`}
          >
            {user ? (
              <>
                <span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-xs font-bold text-brand-ink">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden sm:inline">{user.name.split(" ")[0]}</span>
              </>
            ) : (
              <>
                <UserRound className="h-[18px] w-[18px]" aria-hidden />
                <span className="hidden sm:inline">Sign in</span>
              </>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
