import { Link } from "@tanstack/react-router";
import { Cover } from "@/components/reel/Cover";
import { fmtCount } from "@/lib/format";
import { logEvent } from "@/lib/landing";
import type { PickReel } from "@/lib/explore";

/** One recommended Reel: cover, how far it went, and why it was picked. Opens "Why it worked". */
export function PickCard({ r, from, main = false }: { r: PickReel; from: "handle" | "taste"; main?: boolean }) {
  const title = r.line ?? r.song;
  return (
    <Link
      to={r.page === "style" ? "/style/$id" : "/reel/$id"}
      params={{ id: r.video_id }}
      onClick={() => logEvent("pick_open", { from, video_id: r.video_id })}
      className={`flex items-center gap-3.5 rounded-2xl bg-card p-3 transition-transform active:scale-[0.99] ${main ? "border-2 border-foreground" : "border border-border"}`}
    >
      <span className="relative block aspect-[9/16] w-[84px] shrink-0 overflow-hidden rounded-xl bg-secondary">
        <Cover src={r.thumb} alt="" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[21px] font-extrabold leading-tight tracking-tight tabular-nums">{fmtCount(r.views)} views</span>
        <span className="block truncate text-[13px] text-muted-foreground tabular-nums">
          @{r.handle}
          {r.followers != null ? ` · ${fmtCount(r.followers)} followers` : ""}
        </span>
        {title && <span className="mt-1.5 line-clamp-2 block text-[13.5px] leading-snug">{r.line ? `“${title}”` : title}</span>}
        {r.why && <span className="mt-1.5 block text-[13px] font-semibold leading-snug text-pink-strong">{r.why}</span>}
      </span>
    </Link>
  );
}
