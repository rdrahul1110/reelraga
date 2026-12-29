import { useQuery } from "@tanstack/react-query";
import { ScanEye, Zap } from "lucide-react";
import { watchBadgesQuery, type WatchKind } from "@/lib/api";

/** Which analysis each Reel on screen has ("deep" = deep watch, "medium" = quick watch). One small request per list. */
export function useWatchBadges(ids: string[]): Record<string, WatchKind> {
  const q = useQuery(watchBadgesQuery(ids));
  return q.data ?? {};
}

/** Tiny pill on a Reel thumbnail: "Deep watch" or "Quick watch". Renders nothing when the Reel has neither. */
export function WatchBadge({ kind, className = "" }: { kind?: WatchKind | null | undefined; className?: string }) {
  if (!kind) return null;
  const deep = kind === "deep";
  return (
    <span
      className={`pointer-events-none inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none shadow-sm ${
        deep ? "bg-pink-strong text-white" : "bg-white/90 text-foreground"
      } ${className}`}
    >
      {deep ? <ScanEye className="size-3" aria-hidden /> : <Zap className="size-3" aria-hidden />}
      {deep ? "Deep watch" : "Quick watch"}
    </span>
  );
}
