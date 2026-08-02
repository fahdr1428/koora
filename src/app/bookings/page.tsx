import { BookingsClient } from "@/components/bookings-client";
import { platformNow } from "@/lib/clock";

export const metadata = { title: "My bookings" };

export default function BookingsPage() {
  const { today } = platformNow();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <header>
        <h1 className="font-display text-3xl font-bold sm:text-4xl">My bookings</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Everything you&apos;ve booked across every venue, plus who still owes what. Bookings in
          this proof of concept are stored on this device only.
        </p>
      </header>

      <BookingsClient today={today} />
    </div>
  );
}
