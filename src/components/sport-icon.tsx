import type { SVGProps } from "react";
import type { SportId } from "@/lib/types";

/**
 * Purpose-drawn sport glyphs on the same 24px / 2px-stroke grid as Lucide, so the
 * icon set reads as one family. Never emoji — they render inconsistently and
 * carry no accessible name.
 */
type IconProps = SVGProps<SVGSVGElement> & { sport: SportId; title?: string };

const PATHS: Record<SportId, React.ReactNode> = {
  football: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8.4 15.42 10.89 14.12 14.91 9.88 14.91 8.58 10.89Z" />
      <path d="M12 8.4V3.9M15.42 10.89l4.2-1.4M14.12 14.91l2.6 3.6M9.88 14.91l-2.6 3.6M8.58 10.89l-4.2-1.4" />
    </>
  ),
  basketball: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17M3.6 12h16.8" />
      <path d="M5.6 6.1a9.4 9.4 0 0 1 0 11.8M18.4 6.1a9.4 9.4 0 0 0 0 11.8" />
    </>
  ),
  cricket: (
    <>
      <path d="M5.5 7.5v12.5M9.5 7.5v12.5M13.5 7.5v12.5" />
      <path d="M4 7.5h11" />
      <circle cx="18.8" cy="16.6" r="2.7" />
    </>
  ),
  padel: (
    <>
      <path d="M12 2.6c3.9 0 6.9 3.2 6.9 7.2S15.9 17 12 17s-6.9-3.2-6.9-7.2S8.1 2.6 12 2.6Z" />
      <path d="M12 17v4.4" />
      <circle cx="9.6" cy="8.2" r=".85" fill="currentColor" stroke="none" />
      <circle cx="14.4" cy="8.2" r=".85" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12.2" r=".85" fill="currentColor" stroke="none" />
    </>
  ),
  tennis: (
    <>
      <ellipse cx="10" cy="9.4" rx="5.2" ry="6.6" transform="rotate(-38 10 9.4)" />
      <path d="M13.9 13.8 19.4 20.4" />
      <path d="M6.4 6.1 13.9 12.4M6.1 11.1l7-6.4" />
    </>
  ),
  badminton: (
    <>
      <path d="M9 15.6 6.6 6.2 12 3l5.4 3.2-2.4 9.4Z" />
      <path d="M9 15.6a3 3 0 0 0 6 0" />
      <path d="M12 3v12.6M7.6 10.1h8.8" />
    </>
  ),
  volleyball: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5c-2.6 3.6-2.6 13.4 0 17M4 9.6c4.3 1.4 11-.9 14.6-4.6M4.6 16.2c4.6-1.9 11.6-.4 15 3.1" />
    </>
  ),
};

export function SportIcon({ sport, title, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : "presentation"}
      aria-hidden={title ? undefined : true}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {PATHS[sport]}
    </svg>
  );
}
