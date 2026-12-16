import { useCallback, useMemo, useState } from "react";
import { createFileRoute, Link, Navigate, useHydrated } from "@tanstack/react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronRight, Music, Pencil, Play } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { BottomDock } from "@/components/app/BottomDock";
import { ErrorState, TileGridSkeleton } from "@/components/app/States";
import { chipBase, chipOff, chipOn, igButton } from "@/components/app/ui-classes";
import { QuickSheet } from "@/components/reel/QuickSheet";
import { ReelsMode } from "@/components/reel/ReelsMode";
import { ReelTile } from "@/components/reel/ReelTile";
import { Skeleton } from "@/components/ui/skeleton";
import { feedQuery, type Feedback, type FeedItem } from "@/lib/api";
import { useReact } from "@/lib/feedback";
import { fmtCount, humanise } from "@/lib/format";
import { cleanProfile, profileStore, useProfile, type TimeWindow } from "@/lib/local";

const WINDOWS: TimeWindow[] = [7, 30, 90];

export const Route = createFileRoute("/feed")({
  validateSearch: (s: Record<string, unknown>): { play?: true } => (s["play"] ? { play: true } : {}),
  head: () => ({
    meta: [
      { title: "Your Reels — ReelRaga" },
      { name: "description", content: "Singing Reels in your lane that broke out, from creators like you." },
      { property: "og:title", content: "Your Reels — ReelRaga" },
      { property: "og:description", content: "Singing Reels in your lane that broke out, from creators like you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Feed,
});

const plural = (n: number, one: string, many: string) => `${fmtCount(n)} ${n === 1 ? one : many}`;

function Feed() {
  const hydrated = useHydrated();
  const profile = useProfile();
  const { play } = Route.useSearch();
  const navigate = Route.useNavigate();
  const feed = useQuery({ ...feedQuery(profile), placeholderData: keepPreviousData });
  const react = useReact();
  const [openId, setOpenId] = useState<string | null>(null);

  const all = useMemo(() => feed.data?.items ?? [], [feed.data]);
  const visible = useMemo(() => all.filter((i) => !i.mine.includes("not_my_style")), [all]);
  const playlist = useMemo(() => [...visible.filter((i) => i.is_breakout), ...visible.filter((i) => !i.is_breakout)], [visible]);
  const openItem = openId ? (visible.find((i) => i.video_id === openId) ?? null) : null;

  const onReact = useCallback(
    (item: FeedItem, kind: Feedback) => {
      if (kind === "not_my_style" && !item.mine.includes("not_my_style")) setOpenId(null);
      void react(item, kind);
    },
    [react],
  );
  const closePlay = useCallback(() => void navigate({ to: ".", search: {}, replace: true }), [navigate]);

  if (hydrated && !profile?.genre) return <Navigate to="/lane" replace />;

  const win = profile?.time_window ?? 30;
  const setWindow = (w: TimeWindow) => profileStore.set(cleanProfile({ ...(profile ?? {}), time_window: w }));
  const header = feed.data?.header;
  const hiddenCount = feed.data?.hidden_not_my_style ?? 0;
  const genreName = humanise(profile?.genre);
  const empty = feed.data !== undefined && all.length === 0;

  return (
    <>
      <AppHeader step={2} back>
        <div className="space-y-2 border-t border-border px-4 py-2">
          <div className="flex gap-2">
            <Link to="/lane" aria-label="Edit lane" className="inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-[13px] font-semibold active:scale-[0.98]">
              <span className="truncate">{header?.niche.label ?? genreName}</span>
              <Pencil className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
            <Link to="/about" className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border bg-card px-3 text-[13px] font-semibold text-primary-strong active:scale-[0.98]">
              Edit me
            </Link>
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Time window">
            {WINDOWS.map((w) => (
              <button key={w} type="button" aria-pressed={win === w} onClick={() => setWindow(w)} className={`${chipBase} min-h-11 py-1.5 text-[13px] ${win === w ? chipOn : chipOff}`}>
                Last {w} days
              </button>
            ))}
          </div>
        </div>
      </AppHeader>

      <main className={`space-y-3 px-3 pb-40 pt-3 transition-opacity ${feed.isPlaceholderData ? "opacity-60" : ""}`}>
        {feed.isError && !feed.data && <ErrorState what="your Reels" onRetry={() => void feed.refetch()} />}
        {!feed.data && !feed.isError && (
          <>
            <Skeleton className="h-20 w-full rounded-xl" />
            <TileGridSkeleton />
          </>
        )}

        {header && (
          <section className="rounded-xl border border-border bg-card px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground" data-testid="feed-header">
            <p className="text-[14px] font-bold tabular-nums text-foreground">
              {plural(header.reels_matching, "Reel matches", "Reels match")} you · {fmtCount(header.breakouts_shown)} broke out · from{" "}
              {plural(header.creators_shown, "creator", "creators")}
            </p>
            {header.honesty && <p>{header.honesty}</p>}
            {header.loosened.length > 0 && <p>We widened: {header.loosened.join("; ")}.</p>}
            {header.filters_applied.length > 0 && <p>Hidden for you: {header.filters_applied.map((f) => f.replace(/^hides\s+/i, "")).join(" · ")}</p>}
            {hiddenCount > 0 && <p className="tabular-nums">{fmtCount(hiddenCount)} hidden because you said not your style</p>}
            {header.data_as_of && (
              <p>
                Updated{" "}
                {new Date(header.data_as_of).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
              </p>
            )}
          </section>
        )}

        <Link
          to="/songs"
          className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 transition-transform active:scale-[0.99]"
          data-testid="songs-entry"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-ig-gradient text-primary-foreground">
            <Music className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14.5px] font-bold leading-tight">Songs to cover this week</span>
            <span className="block truncate text-[12.5px] text-muted-foreground">What creators like you are covering, with previews</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </Link>

        <Link
          to="/style"
          className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 transition-transform active:scale-[0.99]"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-[20px]" aria-hidden>
            👗
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14.5px] font-bold leading-tight">Fashion & GRWM Reels</span>
            <span className="block truncate text-[12.5px] text-muted-foreground">What's working, and a plan to shoot yours</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </Link>

        {playlist.length > 0 && (
          <Link
            to="/feed"
            search={{ play: true }}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-ink text-[15px] font-semibold text-ink-foreground transition-transform active:scale-[0.98]"
          >
            <Play className="size-4 fill-current" aria-hidden /> Play breakouts
          </Link>
        )}

        {all.length > 0 && (
          <div className="grid grid-cols-2 items-start gap-x-2 gap-y-3">
            {all.map((item, i) => (
              <ReelTile key={item.video_id} item={item} eager={i < 4} onOpen={() => setOpenId(item.video_id)} onLove={() => onReact(item, "love")} />
            ))}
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

      <QuickSheet item={openItem} onClose={() => setOpenId(null)} onReact={onReact} />
      {play && feed.data && <ReelsMode items={playlist} onClose={closePlay} onReact={onReact} />}

      <BottomDock>
        <Link to="/plan" className={igButton}>
          ✨ Build my shoot plan
        </Link>
      </BottomDock>
    </>
  );
}
