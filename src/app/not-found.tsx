import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-24 text-center">
      <Compass className="h-9 w-9 text-faint" aria-hidden />
      <h1 className="font-display text-3xl font-bold">That slot has moved on</h1>
      <p className="text-muted">
        The page, venue or booking you were after isn&apos;t here. Availability changes fast —
        try searching again.
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Link
          href="/venues"
          className="inline-flex min-h-[48px] items-center rounded-xl bg-brand px-5 text-sm font-semibold text-brand-ink"
        >
          Find a venue
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-[48px] items-center rounded-xl border border-line px-5 text-sm font-medium text-muted transition-colors duration-200 hover:text-text"
        >
          Back home
        </Link>
      </div>
    </div>
  );
}
