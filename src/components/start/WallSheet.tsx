import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { igButton } from "@/components/app/ui-classes";
import { Cover } from "@/components/reel/Cover";
import { ReelPlayer } from "@/components/reel/ReelPlayer";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import type { StartWallReel } from "@/lib/api";
import { fmtCount, fmtVsFollowers } from "@/lib/format";
import { isStyleNiche } from "@/lib/landing";

/**
 * Quick view for a Reel on the first-screen wall: play it here, then ONE way forward - "See why this Reel broke out".
 * No "Open on Instagram" here on purpose (it lives on the Why-it-worked page), so people stay in Riyaz.
 */
export function WallSheet({ reel, onClose }: { reel: StartWallReel | null; onClose: () => void }) {
  const style = isStyleNiche(reel?.niche);
  return (
    <Sheet open={reel !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="mx-auto max-h-[92dvh] w-full max-w-[430px] gap-0 overflow-y-auto rounded-t-2xl border-border bg-card p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        {reel && (
          <div className="space-y-3">
            <ReelPlayer
              key={reel.video_id}
              link={reel.link}
              handle={reel.handle}
              showOpenLink={false}
              className="pr-8"
              poster={
                <div className="relative mx-auto aspect-[9/16] h-[46dvh] max-h-[420px] overflow-hidden rounded-xl bg-secondary">
                  <Cover src={reel.thumb} alt={`Cover of a Reel by @${reel.handle}`} eager />
                  <span className="absolute left-2 top-2 rounded-lg bg-opportunity-strong px-2 py-1 text-[15px] font-extrabold tabular-nums text-primary-foreground shadow">
                    {fmtVsFollowers(reel.reach_x)}
                  </span>
                </div>
              }
            />
            <div className="text-center">
              <SheetTitle className="text-[16px] font-bold">@{reel.handle}</SheetTitle>
              <SheetDescription className="mt-0.5 text-[14px] font-semibold tabular-nums text-foreground">
                {reel.followers != null && <>{fmtCount(reel.followers)} followers</>}
                {reel.views != null && (
                  <>
                    {" "}
                    → <span className="text-opportunity-strong">{fmtCount(reel.views)} views</span>
                  </>
                )}
              </SheetDescription>
            </div>
            {style ? (
              <Link to="/style/$id" params={{ id: reel.video_id }} className={`${igButton} gap-1.5`}>
                See why this Reel broke out <ArrowRight className="size-4" aria-hidden />
              </Link>
            ) : (
              <Link to="/reel/$id" params={{ id: reel.video_id }} className={`${igButton} gap-1.5`}>
                See why this Reel broke out <ArrowRight className="size-4" aria-hidden />
              </Link>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
