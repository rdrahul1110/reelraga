import { Fragment, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Pencil } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { BottomDock } from "@/components/app/BottomDock";
import { chipBase, chipOff, chipOn, igButton } from "@/components/app/ui-classes";
import { ReelCard } from "@/components/reel/ReelCard";
import { logDemand, logThinNicheOnce, type DemandContext } from "@/lib/demandLog";
import {
  capSongRepeats,
  clusterFeed,
  DEFAULT_BENCHMARK,
  fmtCount,
  matchNiche,
  nicheSummary,
  rankFeed,
  stageInsight,
  styleShort,
  userTier,
  type FeedSegment,
  type FeedSort,
  type MatchedVideo,
} from "@/lib/discovery";
import { LANGUAGES, useUserPrefs } from "@/lib/prefs";
import { actions, useAppState } from "@/lib/store";

const SORTS: { id: FeedSort; label: string }[] = [
  { id: "stage", label: "Best for My Stage" },
  { id: "breakout", label: "Highest Breakout" },
  { id: "phone", label: "Phone-Shot Only" },
];

export const Route = createFileRoute("/feed")({
  validateSearch: (s: Record<string, unknown>): { sort?: FeedSort } => {
    const v = s["sort"];
    return v === "breakout" || v === "phone" || v === "stage" ? { sort: v } : {};
  },
  head: () => ({
    meta: [
      { title: "Your niche feed — ReelRaga" },
      { name: "description", content: "Breakout singing Reels in your exact niche, ranked for your creator stage." },
      { property: "og:title", content: "Your niche feed — ReelRaga" },
      { property: "og:description", content: "Breakout singing Reels in your exact niche, ranked for your stage." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Feed,
});

function Feed() {
  const { sort = "stage" } = Route.useSearch();
  const { niche, benchmark, cardFeedback } = useAppState();
  const { language } = useUserPrefs();
  const b = benchmark ?? DEFAULT_BENCHMARK;
  const tier = userTier(b);
  const { exact, close } = matchNiche(niche);
  // Never more than 2 cards of the same song in one render.
  const visible = capSongRepeats([...rankFeed(exact, sort, b), ...rankFeed(close, sort, b)]);
  const exactList = visible.filter((m) => m.kind === "exact");
  const closeList = visible.filter((m) => m.kind === "close");
  const eagerId = (exactList[0] ?? closeList[0])?.video.id;
  const isThin = visible.length === 0;
  const stylesKey = niche.subStyles.join("+");
  const ctx: DemandContext = {
    genre: niche.genre,
    selected_styles: niche.subStyles,
    time_window: niche.window,
    follower_tier: tier,
    setup: b.setup,
    exact_match_count: exactList.length,
  };

  // One silent thin-niche row per filter combo.
  useEffect(() => {
    if (!isThin) return;
    logThinNicheOnce(
      { genre: niche.genre, selected_styles: niche.subStyles, time_window: niche.window, follower_tier: tier, setup: b.setup, exact_match_count: 0 },
      sort,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isThin, niche.genre, stylesKey, niche.window, tier, b.setup, sort]);

  const renderCard = (m: MatchedVideo) => (
    <ReelCard
      key={m.video.id}
      video={m.video}
      tier={tier}
      note={m.note}
      eager={m.video.id === eagerId}
      feedback={{
        value: cardFeedback[m.video.id] ?? null,
        onPick: (f) => {
          const next = actions.toggleCardFeedback(m.video.id, f);
          if (next) logDemand({ ...ctx, event_type: "card_feedback", video_id: m.video.id, feedback: next });
        },
      }}
    />
  );
  const renderSegments = (segs: FeedSegment<MatchedVideo>[]) =>
    segs.map((seg) =>
      seg.kind === "single" ? (
        renderCard(seg.item)
      ) : (
        <Fragment key={`cluster-${seg.style}`}>
          <div className="pt-1" data-testid="cluster-header">
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              <span className="text-ig-gradient">▶ Play</span> · {seg.items.length} reels
            </p>
            <h3 className="mt-0.5 text-[14px] font-bold leading-snug">{seg.header}</h3>
          </div>
          {seg.items.map(renderCard)}
        </Fragment>
      ),
    );

  const languageLabel = language && language !== "mix" ? LANGUAGES.find((l) => l.id === language)?.label : undefined;
  const thinTags = [languageLabel, ...niche.subStyles.map(styleShort)].filter(Boolean).join(" · ");
  const all = [...exact, ...close];
  const creators = new Set(all.map((m) => m.video.handle)).size;
  const insight = stageInsight(niche.genre, tier);
  const n = niche.subStyles.length;
  const closeLabel =
    n >= 2 && close.every((m) => m.matchedTags === n - 1) ? `Close Matches (${n - 1} of ${n} tags)` : "Close Matches";
  const setupIcon = b.setup === "phone" ? "📱 Phone" : "🎙️ Mic";

  return (
    <>
      <AppHeader step={2} back>
      <div className="space-y-2 border-t border-border px-4 py-2.5">
        <div className="flex flex-wrap gap-2">
          <Link
            to="/"
            className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[12px] font-semibold active:scale-[0.98]"
          >
            <span className="truncate">{nicheSummary(niche)}</span>
            <Pencil className="size-3 shrink-0 text-muted-foreground" aria-label="Edit niche" />
          </Link>
          <Link
            to="/benchmark"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[12px] font-semibold active:scale-[0.98]"
          >
            {benchmark ? `${setupIcon} · ${tier.replace("<", "< ")}` : "📱 Set your stage"}
            <span className="text-primary">Edit</span>
          </Link>
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" aria-label="Feed filters">
          {SORTS.map((s) => (
            <Link
              key={s.id}
              to="/feed"
              search={s.id === "stage" ? {} : { sort: s.id }}
              replace
              aria-current={sort === s.id ? "true" : undefined}
              className={`${chipBase} py-1.5 text-[13px] ${sort === s.id ? chipOn : chipOff}`}
            >
              {s.label}
            </Link>
          ))}
        </div>
      </div>
      </AppHeader>

      <main className="space-y-3 px-4 pb-40 pt-4">
        <section className="rounded-xl border border-border bg-card p-4">
          <p className="text-[12px] font-semibold tabular-nums text-muted-foreground">
            Based on {all.length} tracked reels from {creators} creators
          </p>
          <p className="mt-1.5 text-[14px] font-medium leading-snug">
            Creators around <span className="font-bold">{tier.replace("<", "< ")}</span> usually average ~
            <span className="font-bold tabular-nums">{fmtCount(insight.avgUsual)}</span> views here — these winning formats hit{" "}
            <span className="font-bold tabular-nums">
              {fmtCount(insight.low)}–{fmtCount(insight.high)}
            </span>
            .
          </p>
          {!benchmark && (
            <Link to="/benchmark" className="mt-2 inline-block text-[13px] font-semibold text-primary">
              Set your stage for sharper picks →
            </Link>
          )}
        </section>

        {exactList.length > 0 && (
          <h2 className="pt-1 text-[13px] font-bold uppercase tracking-wide text-muted-foreground">
            Exact Matches · {exactList.length}
          </h2>
        )}
        {renderSegments(clusterFeed(exactList, tier))}

        {closeList.length > 0 && (
          <div className="flex items-center gap-3 pt-2">
            <span className="h-px flex-1 bg-border" />
            <h2 className="text-[12px] font-semibold text-muted-foreground">
              {closeLabel}
            </h2>
            <span className="h-px flex-1 bg-border" />
          </div>
        )}
        {renderSegments(clusterFeed(closeList, tier))}

        {isThin && (
          <div className="rounded-xl border border-border bg-card p-6 text-center" data-testid="thin-niche">
            <p className="text-[28px]" aria-hidden>
              🌱
            </p>
            <p className="mt-1 text-[15px] font-semibold leading-snug">
              We're finding more {thinTags} videos — come back tomorrow
            </p>
            <p className="mt-1 text-[13px] text-muted-foreground">Fewer Reels here means less competition for yours.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {(niche.window === "latest" || niche.window === "7d") && (
                <button
                  type="button"
                  onClick={() => actions.setWindow("30d")}
                  className={`${chipBase} py-1.5 text-[13px] ${chipOn}`}
                >
                  Try 30 days
                </button>
              )}
              {sort !== "stage" && (
                <Link to="/feed" search={{}} replace className={`${chipBase} py-1.5 text-[13px] ${chipOff}`}>
                  Show all setups
                </Link>
              )}
              <Link to="/" className={`${chipBase} py-1.5 text-[13px] ${chipOff}`}>
                Reset filters
              </Link>
            </div>
          </div>
        )}
      </main>

      <BottomDock>
        <Link to="/plan" className={igButton}>
          ✨ Build My Video Plan →
        </Link>
      </BottomDock>
    </>
  );
}
