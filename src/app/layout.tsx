import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { BookingStoreProvider } from "@/lib/store";
import { SiteHeader } from "@/components/site-header";
import { MobileNav } from "@/components/mobile-nav";
import { SiteFooter } from "@/components/site-footer";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Koora Central — book pitches, courts and nets in one place",
    template: "%s · Koora Central",
  },
  description:
    "One platform for booking football pitches, basketball courts, cricket nets, padel and more. Live availability, split payments with your mates, and twice-weekly drop-in games.",
  manifest: "/manifest.webmanifest",
  applicationName: "Koora Central",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Koora Central" },
  openGraph: {
    title: "Koora Central",
    description:
      "Book pitches, courts and nets across every venue in your city — with split payments and drop-in games.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#05090b" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
  width: "device-width",
  initialScale: 1,
  // Never block zoom — it is an accessibility failure.
  maximumScale: 5,
};

/** Applies the stored theme before first paint so there is no flash. */
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("koora.theme");if(t==="light"){document.documentElement.classList.remove("dark")}else{document.documentElement.classList.add("dark")}}catch(e){document.documentElement.classList.add("dark")}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${outfit.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-ink text-text antialiased">
        <BookingStoreProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:font-semibold focus:text-brand-ink"
          >
            Skip to content
          </a>
          <SiteHeader />
          <main id="main" className="pb-24 md:pb-0">
            {children}
          </main>
          <SiteFooter />
          <MobileNav />
        </BookingStoreProvider>
      </body>
    </html>
  );
}
