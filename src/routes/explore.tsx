import { useEffect } from "react";
import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/app/TopBar";
import { ErrorState } from "@/components/app/States";
import { AddHandleCard } from "@/components/explore/AddHandleCard";
import { PickCard } from "@/components/explore/PickCard";
import { StepLine } from "@/components/explore/StepLine";
import { Cover } from "@/components/reel/Cover";
import { Skeleton } from "@/components/ui/skeleton";
import { APP_NICHES, EMPTY_TASTE, enterNiche, exploreCardsQuery, nicheLabel, TASTE_CARDS, tasteLine, tastePicks, tasteStore } from "@/lib/explore";
import { fmtCount } from "@/lib/format";
import { lanesQuery } from "@/lib/api";
import { appNiche, discoverPath, fillGenre, isStyleNiche, logEvent, startAnswersStore } from "@/lib/landing";
import { useLocal, useProfile } from "@/lib/local";

export const Route = createFileRoute("/explore")({
  head: () => ({ meta: [{ title: "Explore · Riyaz.ai" }, { name: "description", content: "Like a few Reels and we learn your taste. No handle needed." }] }),
  component: Explore,
});

function Explore() {
  const hydrated = useHydrated();
  const answers = useLocal(startAnswersStore);
  const profile = useProfile();
  const niche = appNiche(answers, profile) ?? "fitness";
  const saved = useLocal(tasteStore);
  const q = useQuery(exploreCardsQuery(niche));
  const cards = q.data ?? [];
  // Answers belong to one niche: another niche starts fresh.
  const taste = saved.niche === niche ? saved : { ...EMPTY_TASTE, niche };
  const total = Math.min(TASTE_CARDS, cards.length);
  const at = taste.liked.length + taste.passed.length;
  const done = cards.length > 0 && at >= total;
  const card = cards[at];

  useEffect(() => {
    if (done && at === total) logEvent("taste_done", { niche, liked: taste.liked.length });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per finished round
  }, [done, niche]);

  // Someone who skipped the questions has no genre yet. Fill it here, so "See all" opens the Reels and not the questions.
  const needsGenre = hydrated && Boolean(answers.done) && !isStyleNiche(niche) && !profile?.genre;
  const lanes = useQuery({ ...lanesQuery, enabled: needsGenre });
  const firstGenre = lanes.data?.genres.find((g) => g.ready)?.genre;
  useEffect(() => {
    if (needsGenre) fillGenre(firstGenre);
  }, [needsGenre, firstGenre]);

  const vote = (yes: boolean) => {
    if (!card) return;
    logEvent("taste_vote", { niche, yes, video_id: card.video_id });
    tasteStore.set(
      yes
        ? { niche, liked: [...taste.liked, { id: card.video_id, taste: card.taste ?? "" }], passed: taste.passed }
        : { niche, liked: taste.liked, passed: [...taste.passed, card.video_id] },
    );
  };

  return (
    <>
      <TopBar title="Explore">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-3 pb-2" role="group" aria-label="What you make">
          {APP_NICHES.map((n) => (
            <button
              key={n.id}
              type="button"
              aria-pressed={niche === n.id}
              onClick={() => enterNiche(n.id)}
              className={`min-h-11 shrink-0 rounded-full px-4 text-[13.5px] font-semibold ${niche === n.id ? "bg-foreground text-background" : "border border-border bg-card"}`}
            >
              {n.label}
            </button>
          ))}
        </div>
      </TopBar>
      <main className="px-4 pb-10 pt-2">
        {!hydrated || q.isPending ? (
          <Skeleton className="mt-8 h-[440px] rounded-3xl" />
        ) : q.isError ? (
          <ErrorState what="these Reels" onRetry={() => void q.refetch()} />
        ) : !done && card ? (
          <>
            <div className="flex items-center justify-between py-1 text-[14px] text-muted-foreground">
              <h1 className="font-semibold">Teach us your taste</h1>
              <span className="tabular-nums" aria-live="polite">
                {at + 1} of {total}
              </span>
            </div>
            {/* The words sit under the cover, not on it: many covers already have text in the middle. */}
            <article key={card.video_id} className="mt-1 flex h-[min(58vh,490px)] min-h-[380px] animate-rise flex-col overflow-hidden rounded-3xl bg-foreground text-background">
              <div className="min-h-0 flex-1">
                <Cover src={card.thumb} alt={`Reel by @${card.handle}`} eager />
              </div>
              <div className="shrink-0 px-5 pb-2 pt-3.5">
                <p className="flex flex-wrap items-baseline gap-x-2.5">
                  <span className="text-[25px] font-extrabold leading-none tracking-tight tabular-nums">{fmtCount(card.views)} views</span>
                  <span className="min-w-0 truncate text-[13.5px] opacity-80 tabular-nums">
                    @{card.handle}
                    {card.followers != null ? ` · ${fmtCount(card.followers)} followers` : ""}
                  </span>
                </p>
                {(card.line ?? card.song) && <p className="mt-1.5 line-clamp-2 text-[15px] leading-snug">{card.line ? `“${card.line}”` : card.song}</p>}
                <Link to={card.page === "style" ? "/style/$id" : "/reel/$id"} params={{ id: card.video_id }} className="inline-flex min-h-11 items-center text-[14.5px] font-bold underline underline-offset-4">
                  See why it worked
                </Link>
              </div>
            </article>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => vote(false)} className="min-h-14 rounded-2xl border border-foreground/40 bg-card text-[16px] font-bold active:scale-[0.98]">
                Not for me
              </button>
              <button type="button" onClick={() => vote(true)} className="min-h-14 rounded-2xl bg-pink-strong text-[16px] font-bold text-primary-foreground active:scale-[0.98]">
                Like this
              </button>
            </div>
          </>
        ) : done ? (
          <div className="animate-rise space-y-4 pt-2">
            <StepLine at={0} way={niche === "singing" || niche === "guitar" ? "shots" : "talk"} />
            <section className="rounded-3xl bg-foreground p-5 text-background">
              <p className="text-[14px] opacity-80">What we noticed</p>
              <h1 className="mt-1 text-balance text-[26px] font-extrabold leading-tight tracking-tight">{tasteLine(niche, taste.liked)}</h1>
            </section>
            <h2 className="text-[19px] font-extrabold tracking-tight">So start with these</h2>
            <div className="space-y-2.5">
              {tastePicks(cards, taste).map((r, i) => (
                <PickCard key={r.video_id} r={r} from="taste" main={i === 0} />
              ))}
            </div>
            <Link to={discoverPath(niche, Boolean(profile?.genre))} className="flex min-h-13 items-center justify-center rounded-xl border border-foreground text-[15.5px] font-bold active:scale-[0.99]">
              See all {nicheLabel(niche)} Reels
            </Link>
            <AddHandleCard />
            <button type="button" onClick={() => tasteStore.set({ ...EMPTY_TASTE, niche })} className="min-h-11 w-full text-[14.5px] font-semibold underline underline-offset-4">
              Teach it again
            </button>
          </div>
        ) : (
          <p className="p-8 text-center text-[15px] text-muted-foreground">No Reels to show here right now. Try another niche above.</p>
        )}
      </main>
    </>
  );
}
