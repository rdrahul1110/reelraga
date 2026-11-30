export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rr-g" x1="0" y1="32" x2="32" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--ig-orange)" />
          <stop offset="0.5" stopColor="var(--ig-pink)" />
          <stop offset="1" stopColor="var(--ig-purple)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#rr-g)" />
      <path
        d="M7 17h2.5l2-5 3 10 3-14 3 12 2-3H25"
        fill="none"
        stroke="var(--primary-foreground)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
