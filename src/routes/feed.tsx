import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, Navigate, useHydrated } from "@tanstack/react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Bookmark, ChevronRight } from "lucide-react";
import { NicheBar } from "@/components/app/NicheBar";
import { TopBar } from "@/components/app/TopBar";
import { ErrorState, TileGridSkeleton } from "@/components/app/States";
import { chipBase, chipOff, chipOn } from "@/components/app/ui-classes";
import { AddHandleCard } from "@/components/explore/AddHandleCard";
import { CreatorsBlock } from "@/components/creators/CreatorsBlock";
import { ReelsMode } from "@/components/reel/ReelsMode";
import { ReelTile } from "@/components/reel/ReelTile";
import { useWatchBadges } from "@/components/reel/WatchBadge";
import { feedQuery, lanesQuery, type Feedback, type FeedItem } from "@/lib/api";
import { useReact } from "@/lib/feedback";
import { fmtCount, humanise } from "@/lib/format";
import { appNiche, fillGenre, startAnswersStore } from "@/lib/landing";
import { cleanProfile, profileStore, savedStore, useLocal, useProfile } from "@/lib/local";

export const Route = createFileRoute("/feed")({
  validateSearch: (s: Record<string, unknown>): { play?: true } => (s["play"] ? { play: true } : {}),
  head: () => ({
    meta: [
      { title: "Your Reels — Riyaz" },
      { name: "description", content: "Singing Reels in your lane that broke out, from creators like you." },
      { property: "og:title", content: "Your Reels — Riyaz" },
      { property: "og:description", content: "Singing Reels in your lane that broke out, from creators like you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Feed,
});

function Feed() {
  const hydrated = useHydrated();
  const profile = useProfile();
  const { play } = Route.useSearch();
  const navigate = Route.useNavigate();
  const react = useReact();
  const [playAt, setPlayAt] = useState<number | null>(null);
  const saved = useLocal(savedStore);
  const answers = useLocal(startAnswersStore);
  const musicNiche = appNiche(answers, profile) === "guitar" ? "guitar" : "singing";
  const feed = useQuery({ ...feedQuery(profile, musicNiche), placeholderData: keepPreviousData });

  const all = useMemo(() => feed.data?.items ?? [], [feed.data]);
  const visible = useMemo(() => all.filter((i) => !i.mine.includes("not_my_style")), [all]);
  const playlist = useMemo(() => [...visible.filter((i) => i.is_breakout), ...visible.filter((i) => !i.is_breakout)], [visible]);
  const badges = useWatchBadges(all.map((i) => i.video_id));

  const onReact = useCallback(
    (item: FeedItem, kind: Feedback) => {
      void react(item, kind);
    },
    [react],
  );
  const closePlay = useCallback(() => void navigate({ to: ".", search: {}, replace: true }), [navigate]);

  // Someone who came in without the questions has no genre yet: take the first one we have Reels for.
  const needsGenre = hydrated && Boolean(answers.done) && !profile?.genre;
  const lanes = useQuery({ ...lanesQuery, enabled: needsGenre });
  const firstGenre = lanes.data?.genres.find((g) => g.ready)?.genre;
  useEffect(() => {
    if (needsGenre) fillGenre(firstGenre);
  }, [needsGenre, firstGenre]);
  const noGenre = lanes.isError || (lanes.data !== undefined && !firstGenre);

  if (hydrated && !profile?.genre && (!answers.done || noGenre)) return <Navigate to="/start" replace />;

  const win = profile?.time_window ?? 30;
  const setWindow = (w: 7 | 30 | 90) => profileStore.set(cleanProfile({ ...(profile ?? {}), time_window: w }));
  const genreName = humanise(profile?.genre);
  const empty = feed.data !== undefined && all.length === 0;

  return (
    <>
      <TopBar>
        <NicheBar active={musicNiche} />
      </TopBar>

      <main className={`space-y-3 px-2 pb-28 pt-1 transition-opacity ${feed.isPlaceholderData ? "opacity-60" : ""}`}>
        {feed.isError && !feed.data && <ErrorState what="your Reels" onRetry={() => void feed.refetch()} />}
        {!feed.data && !feed.isError && <TileGridSkeleton />}

        {visible.length > 0 && (
          <div className="grid grid-cols-2 items-start gap-x-2 gap-y-3">
            {visible.map((item, i) => (
              <Fragment key={item.video_id}>
                {i === 4 && saved.length >= 3 && (
                  <Link to="/ready" className="col-span-2 flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 active:scale-[0.99]">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-strong">
                      <Bookmark className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-bold">You saved {fmtCount(saved.length)} Reels to shoot</span>
                      <span className="block text-[12.5px] text-muted-foreground">Pick one and make your plan</span>
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                )}
                {i === 10 && <AddHandleCard className="col-span-2" />}
                {i === 6 && <CreatorsBlock key={musicNiche} niche={musicNiche} />}
                <ReelTile item={item} eager={i < 4} onOpen={() => setPlayAt(i)} onLove={() => onReact(item, "love")} watch={badges[item.video_id]} />
              </Fragment>
            ))}
            {visible.length <= 6 && <CreatorsBlock key={musicNiche} niche={musicNiche} />}
          </div>
        )}

        {empty && (
          <div className="rounded-xl border border-border bg-card p-6 text-center" data-testid="feed-empty">
            <p className="text-[15px] font-semibold leading-snug">
              We're still collecting Reels for this lane — try 90 days or All {genreName}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {win !== 90 && (
                <button type="button" onClick={() => setWindow(90)} className={`${chipBase} min-h-11 ${chipOn}`}>
                  Try 90 days
                </button>
              )}
              {profile?.sub_style && (
                <button
                  type="button"
                  onClick={() => {
                    const { sub_style: _drop, ...rest } = profile;
                    profileStore.set(cleanProfile(rest));
                  }}
                  className={`${chipBase} min-h-11 ${chipOff}`}
                >
                  All {genreName}
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      {playAt !== null && feed.data && <ReelsMode items={visible} startAt={playAt} onClose={() => setPlayAt(null)} onReact={onReact} />}
      {play && feed.data && playAt === null && <ReelsMode items={playlist} onClose={closePlay} onReact={onReact} />}
    </>
  );
}
