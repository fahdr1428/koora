import Link from "next/link";
import { Logo } from "./logo";

const COLUMNS = [
  {
    title: "Play",
    links: [
      { href: "/venues?sport=football", label: "Football pitches" },
      { href: "/venues?sport=basketball", label: "Basketball courts" },
      { href: "/venues?sport=cricket", label: "Cricket nets" },
      { href: "/venues?sport=padel", label: "Padel courts" },
    ],
  },
  {
    title: "Platform",
    links: [
      { href: "/drop-in", label: "Drop-in games" },
      { href: "/bookings", label: "My bookings" },
      { href: "/partners", label: "List your venue" },
      { href: "/account", label: "My account" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-sunken">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr] lg:px-8">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-muted">
            One place to book every pitch, court and net in the UAE. Live availability from partner
            venues, payments split however your group likes, and drop-in games twice a week.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h2 className="text-xs font-semibold uppercase tracking-widest text-faint">
              {col.title}
            </h2>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-sm text-muted transition-colors duration-200 hover:text-text"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-7xl px-4 py-6 text-xs text-faint sm:px-6 lg:px-8">
          Koora Central — proof of concept. Venues, availability, payments and venue confirmations
          are simulated for demonstration. No real bookings are made, no money moves, and full card
          numbers are never stored or transmitted.
        </p>
      </div>
    </footer>
  );
}
