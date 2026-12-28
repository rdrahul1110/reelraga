import { Fragment, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { NicheBar } from "@/components/app/NicheBar";
import { ErrorState, TileGridSkeleton } from "@/components/app/States";
import { TopBar } from "@/components/app/TopBar";
import { AddHandleCard } from "@/components/explore/AddHandleCard";
import { AgeBadge } from "@/components/reel/AgeBadge";
import { Cover } from "@/components/reel/Cover";
import { ReachBadge } from "@/components/reel/ReachBadge";
import { lanesQuery } from "@/lib/api";
import { allReelsQuery, nicheLabel, type BrowseReel } from "@/lib/explore";
import { fmtCount } from "@/lib/format";
import { browseAllStore } from "@/lib/landing";

export const Route = createFileRoute("/browse")({
  head: () => ({ meta: [{ title: "Reels from every niche · Riyaz.ai" }, { name: "description", content: "Fitness, fashion, GRWM, singing and guitar Reels that worked, in one place." }] }),
  component: Browse,
});

function Browse() {
  const q = useQuery(allReelsQuery);
  const client = useQueryClient();
  useEffect(() => {
    // The Discover tab comes back here until they pick one niche.
    browseAllStore.set(true);
    // Singing and Guitar need it, and it's slow to load: have it ready before they tap.
    void client.prefetchQuery(lanesQuery);
  }, [client]);

  return (
    <>
      <TopBar>
        <NicheBar active="all" />
      </TopBar>
      <main className="px-2 pb-28 pt-1">
        <h1 className="sr-only">Reels from every niche</h1>
        {q.isError && !q.data && <ErrorState what="these Reels" onRetry={() => void q.refetch()} />}
        {!q.data && !q.isError && <TileGridSkeleton />}
        {q.data && (
          <div className="grid grid-cols-2 gap-x-2 gap-y-3">
            {q.data.map((r, i) => (
              <Fragment key={r.video_id}>
                {i === 10 && <AddHandleCard className="col-span-2" />}
                <BrowseTile r={r} eager={i < 4} />
              </Fragment>
            ))}
          </div>
        )}
      </main>
    </>
  );
}

function BrowseTile({ r, eager }: { r: BrowseReel; eager: boolean }) {
  return (
    <Link
      to={r.page === "style" ? "/style/$id" : "/reel/$id"}
      params={{ id: r.video_id }}
      data-testid="browse-tile"
      aria-label={`Open ${nicheLabel(r.niche)} Reel by @${r.handle}, ${fmtCount(r.views)} views`}
      className="relative block aspect-[9/16] overflow-hidden rounded-xl bg-secondary transition-transform active:scale-[0.98]"
    >
      <Cover src={r.thumb} alt="" eager={eager} />
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-black/85 to-transparent" />
      <span className="absolute left-2 right-2 top-2">
        <ReachBadge reach={r.reach_x} />
      </span>
      <span className="absolute inset-x-2.5 bottom-2 text-primary-foreground">
        <AgeBadge postedAt={r.posted_at} className="mb-1" />
        <span className="block truncate text-[13px] font-bold">@{r.handle}</span>
        <span className="block text-[12px] font-medium tabular-nums">
          {nicheLabel(r.niche)} · {fmtCount(r.views)} views
        </span>
      </span>
    </Link>
  );
}
