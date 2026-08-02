export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-brand text-brand-ink shadow-[0_0_0_1px_var(--brand-glow),0_8px_24px_-12px_var(--brand-glow)]">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3v18M3 12h18" strokeOpacity=".55" />
          <circle cx="12" cy="12" r="3.4" />
        </svg>
      </span>
      <span className="font-display text-[1.0625rem] font-semibold leading-none tracking-tight">
        Koora<span className="text-brand"> Central</span>
      </span>
    </span>
  );
}
