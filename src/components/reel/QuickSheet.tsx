import { Link } from "@tanstack/react-router";
import { Check, ExternalLink, Music2 } from "lucide-react";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import type { Feedback, FeedItem } from "@/lib/api";
import { fmtCount } from "@/lib/format";
import { Cover } from "./Cover";
import { ReelPlayer } from "./ReelPlayer";
import { ReachBadge } from "./ReachBadge";
import { ReactionRow } from "./ReactionRow";

interface Props {
  item: FeedItem | null;
  onClose: () => void;
  onReact: (item: FeedItem, kind: Feedback) => void;
}

/** Bottom sheet quick view of one Reel. */
export function QuickSheet({ item, onClose, onReact }: Props) {
  return (
    <Sheet open={item !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[92dvh] w-full max-w-[430px] gap-0 overflow-y-auto rounded-t-2xl border-border bg-card p-4 pb-[calc(16px+env(safe-area-inset-bottom))]"
      >
        {item && (
          <div className="space-y-4">
            <ReelPlayer
              key={item.video_id}
              link={item.link}
              handle={item.handle}
              showOpenLink={false}
              className="pr-8"
              poster={
                <div className="relative mx-auto aspect-[9/16] h-[40dvh] max-h-[380px] overflow-hidden rounded-xl bg-secondary">
                  <Cover src={item.thumbnail_url} alt={`Cover of a Reel by @${item.handle}`} eager />
                  <span className="absolute left-1.5 top-1.5">
                    <ReachBadge reach={item.reach_x} tooNew={item.too_new_to_judge} climbing={item.still_climbing} />
                  </span>
                </div>
              }
            />
            <div className="flex gap-3 pr-8">
              <div className="min-w-0 flex-1">
                <SheetTitle className="truncate text-[15px] font-bold">@{item.handle}</SheetTitle>
                {item.song && (
                  <p className="flex items-center gap-1 text-[13px] font-medium" data-testid="sheet-song">
                    <Music2 className="size-3.5 shrink-0" aria-hidden />
                    <span className="truncate">{item.song}</span>
                  </p>
                )}
                <p className="text-[12px] tabular-nums text-muted-foreground">
                  {item.views != null && <>{fmtCount(item.views)} views</>}
                  {item.followers != null && <> · {fmtCount(item.followers)} followers</>}
                </p>
                {item.one_line && <SheetDescription className="mt-2 text-[13px] leading-snug text-foreground">{item.one_line}</SheetDescription>}
                <ul className="mt-2 space-y-1.5">
                  {item.top_reasons.slice(0, 2).map((r) => (
                    <li key={r} className="flex gap-1.5 text-[13px] font-medium leading-snug">
                      <Check className="mt-0.5 size-4 shrink-0 text-opportunity-strong" aria-hidden />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <ReactionRow mine={item.mine} counts={item.counts} onReact={(k) => onReact(item, k)} />
            <div className="grid grid-cols-2 gap-2">
              <Link to="/reel/$id" params={{ id: item.video_id }} className={`${igButton} whitespace-nowrap px-2 text-[13px]`}>
                See why it worked
              </Link>
              <a href={item.link} target="_blank" rel="noreferrer" className={`${secondaryButton} gap-1 whitespace-nowrap px-1 text-[13px]`}>
                Open on Instagram <ExternalLink className="size-4" aria-hidden />
              </a>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
