import { useEffect, useRef, useState } from "react";
import { Heart } from "lucide-react";
import type { FeedItem } from "@/lib/api";
import { fmtCount, reelAge } from "@/lib/format";
import { AgeBadge } from "./AgeBadge";
import { Cover } from "./Cover";
import { ReachBadge } from "./ReachBadge";
import { WatchBadge } from "./WatchBadge";
import type { WatchKind } from "@/lib/api";

interface Props {
  item: FeedItem;
  eager?: boolean;
  onOpen: () => void;
  onLove: () => void;
}

const DOUBLE_TAP_MS = 250;

/** One cover in the feed grid. Tap opens the quick view; double-tap loves it. */
export function ReelTile({ item, eager = false, onOpen, onLove, watch }: Props & { watch?: WatchKind | undefined }) {
  const hidden = item.mine.includes("not_my_style");
  const loved = item.mine.includes("love");
  const [collapsed, setCollapsed] = useState(false);
  const [burst, setBurst] = useState(0);
  const [bump, setBump] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!hidden) setCollapsed(false);
  }, [hidden]);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const tap = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
      setBurst((b) => b + 1);
      if (!loved) onLove();
      return;
    }
    timer.current = setTimeout(() => {
      timer.current = null;
      onOpen();
    }, DOUBLE_TAP_MS);
  };

  if (hidden && collapsed) return null;
  const tags = item.like_you_tags.slice(0, 2);
  const loves = item.counts.love;
  const age = reelAge(item.posted_at);

  return (
    <article
      data-testid="reel-tile"
      className={hidden ? "animate-tile-out" : ""}
      onAnimationEnd={(e) => {
        if (hidden && e.target === e.currentTarget) setCollapsed(true);
      }}
    >
      <div className="relative aspect-[9/16] overflow-hidden rounded-xl bg-secondary">
        <button
          type="button"
          onClick={tap}
          aria-label={`Open Reel by @${item.handle}${item.views != null ? `, ${fmtCount(item.views)} views` : ""}${age ? `, ${age.label.toLowerCase()}` : ""}`}
          className="absolute inset-0 block text-left transition-transform active:scale-[0.98]"
        >
          <Cover src={item.thumbnail_url} alt={`Cover of a Reel by @${item.handle}`} eager={eager} />
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-black/85 to-transparent" />
          <span className="pointer-events-none absolute inset-x-0 top-0 h-1/5 bg-linear-to-b from-black/45 to-transparent" />
          <span className="absolute left-2 top-2 right-12">
            <ReachBadge reach={item.reach_x} tooNew={item.too_new_to_judge} climbing={item.still_climbing} artist={item.creator_kind === "artist"} short />
          </span>
          <WatchBadge kind={watch} className="absolute bottom-2 right-2" />
          <span className="absolute inset-x-2.5 bottom-2 text-primary-foreground">
            <AgeBadge postedAt={item.posted_at} className="mb-1" />
            <span className="block truncate text-[13px] font-bold">@{item.handle}</span>
            {item.views != null && <span className="block text-[12px] font-medium tabular-nums">{fmtCount(item.views)} views</span>}
          </span>
          {burst > 0 && (
            <span key={burst} className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
              <Heart className="size-20 animate-heart-burst fill-primary-foreground text-primary-foreground drop-shadow-lg" />
            </span>
          )}
        </button>
        <button
          type="button"
          aria-label={loved ? `Unlove Reel by @${item.handle}` : `Love Reel by @${item.handle}`}
          aria-pressed={loved}
          onClick={() => {
            setBump((b) => b + 1);
            onLove();
          }}
          className="absolute right-0 top-0 grid size-11 place-items-center active:scale-90"
        >
          <Heart
            key={bump}
            className={`size-6 drop-shadow ${bump > 0 ? "animate-pop" : ""} ${loved ? "fill-ig-pink text-ig-pink" : "text-primary-foreground"}`}
          />
        </button>
      </div>
      {(tags.length > 0 || loves > 0) && (
        <div className="mt-1.5 space-y-1 px-0.5">
          {tags.length > 0 && (
            <p className="flex gap-1 overflow-hidden">
              {tags.map((t) => (
                <span key={t} className="truncate rounded-full bg-primary-soft px-2 py-0.5 text-[10.5px] font-semibold text-primary-strong">
                  {t}
                </span>
              ))}
            </p>
          )}
          {loves > 0 && (
            <p className="text-[11px] font-medium tabular-nums text-muted-foreground">
              {fmtCount(loves)} {loves === 1 ? "singer" : "singers"} loved this
            </p>
          )}
        </div>
      )}
    </article>
  );
}
