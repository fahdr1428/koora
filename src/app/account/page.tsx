import { AccountClient } from "@/components/account-client";

export const metadata = { title: "My account" };

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <header>
        <h1 className="font-display text-3xl font-bold sm:text-4xl">My account</h1>
        <p className="mt-2 max-w-xl text-sm text-muted">
          Your profile, saved cards and everything you&apos;ve booked across the UAE.
        </p>
      </header>
      <AccountClient />
    </div>
  );
}
