import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Flame, PenLine, Sparkles, TrendingUp } from "lucide-react";
import { TopBar } from "@/components/app/TopBar";
import { CardSkeletons, ErrorState } from "@/components/app/States";
import { Cover } from "@/components/reel/Cover";
import { earlyLookQuery, styleFeedQuery, type StyleFeedReel, type StyleNiche } from "@/lib/api";
import { fmtCount, lifestyleFinding, styleNicheWord } from "@/lib/format";
import { landingNicheStore, useLandingNiche } from "@/lib/landing";
import { styleLabelText, styleReachLine } from "@/lib/stylePlan";

export const Route = createFileRoute("/style/")({
  head: () => ({ meta: [{ title: "Fashion, GRWM & fitness Reels that work · Riyaz" }] }),
  component: StyleFeedPage,
});

function StyleFeedPage() {
  const picked = useLandingNiche();
  const niche: StyleNiche = picked === "grwm" || picked === "fitness" ? picked : "fashion";
  const feed = useQuery(styleFeedQuery(niche));
  const look = useQuery(earlyLookQuery(niche));
  const d = feed.data;
  const findings = (look.data?.findings ?? []).map(lifestyleFinding).filter((x): x is string => Boolean(x)).slice(0, 3);
  const word = styleNicheWord(niche);

  const tabBtn = (n: StyleNiche, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={niche === n}
      onClick={() => landingNicheStore.set(n)}
      className={`min-h-11 flex-1 rounded-full text-[13px] font-semibold transition-colors ${niche === n ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
    >
      {label}
    </button>
  );

  return (
    <>
      <TopBar>
        <div className="px-3 pb-2">
          <div className="flex rounded-full bg-secondary p-1" role="tablist" aria-label="Niche">
            {tabBtn("fashion", "👗 Fashion")}
            {tabBtn("grwm", "💄 GRWM")}
            {tabBtn("fitness", "🏋️ Fitness")}
          </div>
        </div>
      </TopBar>

      <main className="space-y-4 px-3 pb-28 pt-3">
        {d && (
          <p className="px-1 text-[12.5px] leading-snug text-muted-foreground tabular-nums">
            {fmtCount(d.reels_studied)} recent {word} Reels from {fmtCount(d.creators)} creators.{" "}
            {d.breakouts > 0 ? `${fmtCount(d.breakouts)} broke out, ${fmtCount(d.above_usual)} beat their usual.` : "No breakouts yet: showing Reels that beat their usual first."} Early data, growing every week.
          </p>
        )}

        {findings.length > 0 && (
          <section className="rounded-xl border border-border bg-card p-3.5">
            <h2 className="flex items-center gap-1.5 text-[14px] font-bold">
              <Sparkles className="size-4 text-pink-strong" aria-hidden /> What {word} Reels do
            </h2>
            <ul className="mt-2 space-y-1.5">
              {findings.map((f) => (
                <li key={f} className="text-[13px] leading-snug">
                  {f}
                </li>
              ))}
            </ul>
          </section>
        )}

        {niche === "fitness" && (
          <Link to="/scripts" className="flex items-center gap-3 rounded-xl border border-border bg-card p-3.5 active:scale-[0.99]">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10">
              <PenLine className="size-5 text-primary-strong" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-bold">Scripts that broke out</span>
              <span className="block text-[12.5px] text-muted-foreground">Preview · why the words worked, then write yours</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        )}

        {feed.isError && !d && <ErrorState what="these Reels" onRetry={() => void feed.refetch()} />}
        {!d && !feed.isError && <CardSkeletons count={3} />}

        {d && d.reels.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5">
            {d.reels.map((r) => (
              <StyleTile key={r.video_id} r={r} />
            ))}
          </div>
        )}
        {d && d.reels.length === 0 && (
          <div className="rounded-xl border border-border bg-card p-6 text-center text-[14px] text-muted-foreground">No {word} Reels yet. Check back tomorrow.</div>
        )}
      </main>
    </>
  );
}

function StyleTile({ r }: { r: StyleFeedReel }) {
  const label = styleLabelText(r.label);
  const reach = styleReachLine(r);
  return (
    <Link to="/style/$id" params={{ id: r.video_id }} className="block overflow-hidden rounded-xl border border-border bg-card transition-transform active:scale-[0.98]">
      <div className="relative aspect-[9/16]">
        <Cover src={r.thumb} alt={`Reel by @${r.handle}`} />
        {label && (
          <span
            className={`absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
              r.label === "breakout" ? "bg-rising-strong text-white" : r.label === "above_usual" ? "bg-white/90 text-rising-strong" : "bg-black/60 text-white"
            }`}
          >
            {r.label === "breakout" ? <Flame className="size-3" aria-hidden /> : r.label === "above_usual" ? <TrendingUp className="size-3" aria-hidden /> : null}
            {label}
          </span>
        )}
        {r.views != null && (
          <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">{fmtCount(r.views)} views</span>
        )}
      </div>
      <div className="space-y-0.5 p-2">
        <p className="truncate text-[12.5px] font-semibold">@{r.handle}</p>
        {reach && <p className="truncate text-[11.5px] font-semibold text-rising-strong">{reach}</p>}
        {r.hook && <p className="truncate text-[11.5px] text-muted-foreground">Opens: {r.hook.toLowerCase()}</p>}
      </div>
    </Link>
  );
}
