import { Link } from "@tanstack/react-router";
import { AgeBadge } from "@/components/reel/AgeBadge";
import { Cover } from "@/components/reel/Cover";
import type { CreatorReel } from "@/lib/creators";
import { fmtCount, fmtReach } from "@/lib/format";
import { logEvent } from "@/lib/landing";

/** One Reel on a creator's page. Opens "Why it worked". */
export function CreatorReelTile({ r, showHandle = false }: { r: CreatorReel; showHandle?: boolean }) {
  const title = r.line ? `“${r.line}”` : r.song;
  return (
    <Link
      to={r.page === "style" ? "/style/$id" : "/reel/$id"}
      params={{ id: r.video_id }}
      onClick={() => logEvent("pick_open", { from: "creator", video_id: r.video_id })}
      className="block overflow-hidden rounded-xl border border-border bg-card transition-transform active:scale-[0.98]"
    >
      <div className="relative aspect-[9/16]">
        <Cover src={r.thumb} alt={`Reel by @${r.handle}`} />
        <span className="absolute bottom-1.5 left-1.5 flex flex-col items-start gap-1">
          <AgeBadge postedAt={r.posted_at} />
          <span className="rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">{fmtCount(r.views)} views</span>
        </span>
      </div>
      <div className="space-y-0.5 p-2">
        {showHandle && <p className="truncate text-[12.5px] font-semibold">@{r.handle}</p>}
        {r.reach_x != null && r.reach_x >= 2 && <p className="truncate text-[11.5px] font-semibold text-rising-strong">{fmtReach(r.reach_x)} their followers</p>}
        {title && <p className="line-clamp-2 text-[12px] leading-snug">{title}</p>}
      </div>
    </Link>
  );
}
