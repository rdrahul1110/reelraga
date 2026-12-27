import { Clock } from "lucide-react";
import { reelAge } from "@/lib/format";

/** How long ago a Reel was posted: pink for its first 7 days, dark after that. Renders nothing without a date. */
export function AgeBadge({
  postedAt,
  className = "",
}: {
  postedAt: string | null | undefined;
  className?: string;
}) {
  const age = reelAge(postedAt);
  if (!age) return null;
  return (
    <span
      className={`inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold leading-4 tabular-nums text-white ${
        age.fresh ? "bg-pink-strong" : "bg-scrim ring-1 ring-inset ring-white/35"
      } ${className}`}
    >
      {age.days > 0 && <Clock className="size-3" strokeWidth={2.6} aria-hidden />}
      {age.label}
    </span>
  );
}
