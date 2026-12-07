import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Cover } from "@/components/reel/Cover";
import type { WallReel } from "@/lib/api";
import { fmtCount, fmtReach } from "@/lib/format";

/** Width wrapper used by every homepage section. */
export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-5 sm:px-8 ${className}`}>{children}</div>;
}

/** Small uppercase label above a section heading. */
export function Eyebrow({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <p className={`text-[12px] font-bold uppercase tracking-[0.14em] ${dark ? "text-ink-muted" : "text-muted-foreground"}`}>{children}</p>
  );
}

/** Section heading with one word in the italic serif accent. */
export function Heading({ before, accent, after = "", dark = false }: { before: string; accent: string; after?: string; dark?: boolean }) {
  return (
    <h2 className={`mt-2 text-[32px] font-extrabold leading-[1.08] tracking-tight sm:text-[44px] ${dark ? "text-ink-foreground" : "text-foreground"}`}>
      {before} <span className="font-display text-[1.12em] font-normal italic text-ig-gradient">{accent}</span>
      {after}
    </h2>
  );
}

/** The main call to action: opens the app. */
export function StartButton({ children = "Find my breakout Reels", className = "" }: { children?: ReactNode; className?: string }) {
  return (
    <Link
      to="/start"
      className={`inline-flex h-13 items-center justify-center gap-2 rounded-full bg-ig-gradient px-7 text-[16px] font-bold text-primary-foreground shadow-ig transition-transform hover:scale-[1.02] active:scale-[0.98] ${className}`}
    >
      {children} <ArrowRight className="size-5" aria-hidden />
    </Link>
  );
}

/** A 9:16 Reel cover with its reach stamp; used on the wall, the strip and the calculator. */
export function CoverCard({ r, className = "", eager = false, showMeta = true }: { r: WallReel; className?: string; eager?: boolean; showMeta?: boolean }) {
  return (
    <div className={`relative aspect-[9/16] overflow-hidden rounded-2xl bg-ink-line ${className}`}>
      <Cover src={r.thumbnail_url} alt={`Cover of a breakout Reel by @${r.handle}`} eager={eager} />
      {r.reach_x != null && (
        <span className="absolute right-2 top-2 rotate-[-6deg] rounded-lg bg-opportunity-strong px-2 py-0.5 text-[15px] font-extrabold tabular-nums text-primary-foreground shadow-lg">
          {fmtReach(r.reach_x)}
        </span>
      )}
      {showMeta && (
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 to-transparent px-2.5 pb-2.5 pt-10 text-primary-foreground">
          <p className="truncate text-[12px] font-bold">@{r.handle}</p>
          <p className="truncate text-[11px] font-medium tabular-nums opacity-90">
            {fmtCount(r.followers)} followers → {fmtCount(r.views)} views
          </p>
        </div>
      )}
    </div>
  );
}

/** "Updated 3:44 am today" style label for a timestamp. */
export function updatedLabel(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  const time = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }).toLowerCase();
  const sameDay = d.toDateString() === now.toDateString();
  const yesterday = new Date(now.getTime() - 86_400_000).toDateString() === d.toDateString();
  const day = sameDay ? "today" : yesterday ? "yesterday" : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return `Updated ${time} ${day}`;
}
