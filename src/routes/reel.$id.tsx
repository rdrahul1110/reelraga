import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, Clock, ExternalLink, Guitar, MapPin, Music, Plus, Sun, Type, type LucideIcon } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { BottomDock } from "@/components/app/BottomDock";
import { CardSkeletons, ErrorState } from "@/components/app/States";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { Cover } from "@/components/reel/Cover";
import { ReactionRow } from "@/components/reel/ReactionRow";
import { MissedTraits, ReelVerdict, type KindInfo } from "@/components/reel/ReelVerdict";
import { Skeleton } from "@/components/ui/skeleton";
import { useCountUp } from "@/hooks/use-count-up";
import { reelQuery, type Beat, type ReelDetail } from "@/lib/api";
import { useReact } from "@/lib/feedback";
import { fmtCount, fmtDuration, fmtPct, fmtReach, humanise, isBreakout } from "@/lib/format";
import { checksStore, planReelsStore, toggleCheck, useLocal, useProfile } from "@/lib/local";
import { toast } from "sonner";

export const Route = createFileRoute("/reel/$id")({
  head: () => ({
    meta: [
      { title: "Why this Reel worked — ReelRaga" },
      { name: "description", content: "What made this singing Reel break out, and what to copy in your next one." },
      { property: "og:title", content: "Why this Reel worked — ReelRaga" },
      { property: "og:description", content: "What made this singing Reel break out, and what to copy in your next one." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReelPage,
});

const H2 = "text-[13px] font-bold uppercase tracking-wide text-muted-foreground";
const TINTS = [
  { card: "bg-opportunity-soft", num: "bg-opportunity-strong", bar: "bg-opportunity-strong" },
  { card: "bg-rising-soft", num: "bg-rising-strong", bar: "bg-rising-strong" },
  { card: "bg-pink-soft", num: "bg-pink-strong", bar: "bg-pink-strong" },
] as const;
const BEAT_STYLE: Record<Beat["beat"], { dot: string; name: string }> = {
  hook: { dot: "bg-primary", name: "Hook" },
  peak: { dot: "bg-ig-pink", name: "Peak" },
  ending: { dot: "bg-ig-purple", name: "Ending" },
};

function ReelPage() {
  const { id } = Route.useParams();
  const profile = useProfile();
  const q = useQuery(reelQuery(id, profile));
  const d = q.data;

  return (
    <>
      <AppHeader step={2} back title="Why it worked" />
      <main className="space-y-4 px-4 pb-64 pt-4">
        {q.isPending && (
          <>
            <Skeleton className="mx-auto aspect-[9/16] h-[52vh] max-h-[460px] rounded-2xl" />
            <CardSkeletons />
          </>
        )}
        {q.isError && <ErrorState what="this Reel" onRetry={() => void q.refetch()} />}
        {d && !d.found && (
          <div className="rounded-xl border border-border bg-card p-6 text-center">
            <p className="text-[15px] font-semibold">We don't have this Reel any more</p>
            <Link to="/feed" className={`${secondaryButton} mt-4 h-11`}>
              Back to my Reels
            </Link>
          </div>
        )}
        {d?.found && <Detail id={id} d={d} />}
      </main>
    </>
  );
}

function ReachMeter({ d }: { d: ReelDetail }) {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(r);
  }, []);
  const reach = useCountUp(d.reach_x ?? 0);
  const followers = d.followers ?? 0;
  const views = d.views ?? 0;
  const max = Math.max(followers, views, 1);
  const pct = (v: number) => (grown ? `${Math.max(2, (v / max) * 100)}%` : "0%");
  const bar = "h-3 rounded-full transition-[width] duration-1000 ease-out";
  return (
    <section className="rounded-xl border border-border bg-card p-4" aria-label="Reach">
      <div className="flex items-end justify-between gap-3">
        <p className={H2}>Reach</p>
        {d.reach_x != null && (
          <p className={`text-[40px] font-extrabold leading-none tabular-nums ${isBreakout(d.reach_x) ? "text-opportunity-strong" : "text-foreground"}`} data-testid="reach-number">
            <span aria-hidden>{fmtReach(reach)}</span>
            <span className="sr-only">{fmtReach(d.reach_x)} their followers</span>
          </p>
        )}
      </div>
      <div className="mt-3 space-y-2.5 text-[13px] font-semibold tabular-nums">
        <div>
          <p className="mb-1 text-muted-foreground">Followers {fmtCount(d.followers)}</p>
          <div className={`${bar} bg-border`} style={{ width: pct(followers) }} />
        </div>
        <div>
          <p className="mb-1">Views {fmtCount(d.views)}</p>
          <div className={`${bar} bg-ig-gradient`} style={{ width: pct(views) }} />
        </div>
      </div>
    </section>
  );
}

function Timeline({ beats, duration }: { beats: Beat[]; duration: number | null }) {
  const dur = duration && duration > 0 ? duration : null;
  const at = (b: Beat): number => {
    if (b.beat === "hook") return 0;
    if (b.beat === "ending") return 100;
    if (b.position_pct != null) return b.position_pct;
    if (b.sec != null && dur) return (b.sec / dur) * 100;
    return 50;
  };
  const hook = beats.find((b) => b.beat === "hook");
  const hookWidth = hook?.to_sec != null && dur ? Math.max(4, ((hook.to_sec - (hook.from_sec ?? 0)) / dur) * 100) : 5;
  return (
    <div className="px-2 pb-1 pt-3" aria-hidden>
      <div className="relative h-2 rounded-full bg-secondary">
        {hook && <span className="absolute inset-y-0 left-0 rounded-full bg-primary/40" style={{ width: `${hookWidth}%` }} />}
        {beats.map((b) => (
          <span
            key={b.beat}
            className={`absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card ${BEAT_STYLE[b.beat].dot}`}
            style={{ left: `${Math.min(100, Math.max(0, at(b)))}%` }}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] font-semibold tabular-nums text-muted-foreground">
        <span>0s</span>
        {dur && <span>{fmtDuration(dur)}</span>}
      </div>
    </div>
  );
}

function Detail({ id, d }: { id: string; d: ReelDetail }) {
  const react = useReact();
  const checks = useLocal(checksStore)[`try:${id}`] ?? [];
  const inPlan = useLocal(planReelsStore).some((r) => r.video_id === id);
  const reasons = d.reasons ?? [];
  const beats = d.beats?.beats ?? [];
  const tryThis = d.try_this ?? [];
  const made = d.how_it_was_made;
  const k = d as ReelDetail & KindInfo;
  const ref = { video_id: id, handle: d.handle, thumbnail_url: d.thumbnail_url, reach_x: d.reach_x, link: d.link, mine: d.mine, counts: d.counts };

  const tiles: { Icon: LucideIcon; label: string; value: string; tone: string }[] = [
    { Icon: MapPin, label: "Setting", value: humanise(made?.setting), tone: "bg-primary-soft text-primary-strong" },
    { Icon: Sun, label: "Light", value: humanise(made?.lighting), tone: "bg-rising-soft text-rising-strong" },
    { Icon: Music, label: "Sound", value: made?.backing === "none" ? "Voice only" : humanise(made?.backing), tone: "bg-pink-soft text-pink-strong" },
    { Icon: Guitar, label: "Instrument", value: made?.instrument === "none" ? "No instrument" : humanise(made?.instrument), tone: "bg-opportunity-soft text-opportunity-strong" },
    { Icon: Type, label: "Text style", value: humanise(made?.text_style), tone: "bg-secondary text-foreground" },
    { Icon: Clock, label: "Length", value: fmtDuration(d.duration_sec), tone: "bg-primary-soft text-primary-strong" },
  ];

  const togglePlan = () => {
    planReelsStore.update((list) =>
      inPlan
        ? list.filter((r) => r.video_id !== id)
        : [{ video_id: id, handle: d.handle, thumbnail_url: d.thumbnail_url, reach_x: d.reach_x, ...(tryThis[0] ? { tip: tryThis[0] } : {}) }, ...list],
    );
    toast(inPlan ? "Removed from your plan" : "Added to your plan");
  };

  return (
    <>
      <div className="relative mx-auto aspect-[9/16] h-[52vh] max-h-[460px] overflow-hidden rounded-2xl bg-secondary">
        <Cover src={d.thumbnail_url} alt={`Cover of the Reel by @${d.handle}`} eager />
        {isBreakout(d.reach_x) && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-opportunity-strong px-2.5 py-1 text-[11px] font-extrabold tracking-wider text-primary-foreground">
            BREAKOUT
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 to-transparent px-3 pb-3 pt-14 text-primary-foreground">
          <h1 className="truncate text-[15px] font-bold">@{d.handle}</h1>
          {d.song && (
            <p className="truncate text-[12px] font-medium opacity-90">
              ♪ {d.song}
              {d.original_artist && ` · ${d.original_artist}`}
            </p>
          )}
        </div>
      </div>
      <a href={d.link} target="_blank" rel="noreferrer" className="mx-auto flex min-h-11 w-fit items-center gap-1 text-[13px] font-semibold text-primary-strong">
        Open on Instagram <ExternalLink className="size-3.5" aria-hidden />
      </a>

      <ReachMeter d={d} />

      <ReelVerdict d={k} />

      {d.for_you && (d.for_you.this_would_be || d.for_you.like_you_tags.length > 0) && (
        <section className="rounded-xl border border-primary/30 bg-primary-soft p-4">
          <h2 className="text-[13px] font-bold uppercase tracking-wide text-primary-strong">For you</h2>
          {d.for_you.this_would_be && <p className="mt-1 text-[15px] font-bold leading-snug">{d.for_you.this_would_be}</p>}
          {d.for_you.like_you_tags.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-1.5">
              {d.for_you.like_you_tags.map((t) => (
                <span key={t} className="rounded-full bg-card px-2.5 py-1 text-[12px] font-semibold text-primary-strong">
                  {t}
                </span>
              ))}
            </p>
          )}
        </section>
      )}

      {d.one_line && (
        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className={H2}>In one line</h2>
          <p className="mt-1 text-[15px] font-medium leading-snug">{d.one_line}</p>
        </section>
      )}

      {reasons.length > 0 && (
        <section className="space-y-2.5">
          <h2 className={H2}>{k.kind && k.kind !== "breakout" ? "What it got right" : "Why it worked"}</h2>
          {reasons.map((r, i) => {
            const t = TINTS[i % TINTS.length] ?? TINTS[0];
            return (
              <article key={r.sentence} className={`rounded-xl p-4 ${t.card}`}>
                <div className="flex gap-3">
                  <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-extrabold text-primary-foreground ${t.num}`}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[15px] font-bold leading-snug">{r.sentence}</h3>
                    {r.lift != null && (
                      <div className="mt-2">
                        <div className="h-2 rounded-full bg-card">
                          <div className={`h-full rounded-full ${t.bar}`} style={{ width: `${Math.min(100, Math.max(8, (r.lift / 2) * 100))}%` }} />
                        </div>
                        <p className="mt-1 text-[12px] font-semibold tabular-nums">Broke out {fmtReach(r.lift)} as often</p>
                      </div>
                    )}
                    {r.reels_with_trait != null && r.creators_with_trait != null && (
                      <p className="mt-1 text-[12px] tabular-nums text-foreground/80">
                        Seen in {fmtCount(r.reels_with_trait)} Reels from {fmtCount(r.creators_with_trait)} creators
                      </p>
                    )}
                    <p className="mt-2 flex flex-wrap gap-1.5">
                      {r.confidence && (
                        <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-bold">{r.confidence === "strong" ? "Strong" : "Early sign"}</span>
                      )}
                      {r.differs_from_creator && <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-semibold">Different from their usual Reels</span>}
                    </p>
                    {r.for_you && (
                      <p className="mt-2 flex items-center gap-1 text-[13px] font-bold text-opportunity-strong">
                        <Check className="size-4" aria-hidden /> {r.for_you}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <MissedTraits d={k} />

      {beats.length > 0 && (
        <section className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <h2 className={H2}>How the Reel plays out</h2>
            <span className="rounded-full bg-rising-soft px-2 py-0.5 text-[11px] font-bold text-rising-strong">Draft</span>
          </div>
          <Timeline beats={beats} duration={d.duration_sec} />
          <div className="mt-3 space-y-2.5">
            {beats.map((b) => (
              <article key={b.beat} className="rounded-lg bg-background p-3">
                <h3 className="flex items-center gap-2 text-[14px] font-bold">
                  <span className={`size-2.5 rounded-full ${BEAT_STYLE[b.beat].dot}`} aria-hidden />
                  {b.label}
                </h3>
                {b.what && <p className="mt-1 text-[13px] leading-snug">{b.what}</p>}
                {b.try && (
                  <p className="mt-1.5 text-[13px] font-semibold leading-snug text-opportunity-strong">
                    Try: <span className="font-medium text-foreground">{b.try}</span>
                  </p>
                )}
                {b.vs_niche && <p className="mt-1 text-[12px] text-muted-foreground">{b.vs_niche}</p>}
              </article>
            ))}
          </div>
        </section>
      )}

      {made && (
        <section className="space-y-2.5">
          <h2 className={H2}>How it was made</h2>
          <div className="grid grid-cols-2 gap-2">
            {tiles.map(({ Icon, label, value, tone }) => (
              <div key={label} className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-3">
                <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${tone}`}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
                  <p className="truncate text-[13px] font-bold">{value}</p>
                </div>
              </div>
            ))}
          </div>
          {made.first_3s_text && (
            <figure className="rounded-xl border border-border bg-card p-4">
              <figcaption className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Text on screen</figcaption>
              <blockquote className="mt-1 text-[16px] font-bold leading-snug">“{made.first_3s_text}”</blockquote>
            </figure>
          )}
          {(made.voice || d.observations?.sound_under_voice) && (
            <div className="rounded-xl border border-border bg-card p-4 text-[13px] leading-snug">
              {made.voice && (
                <p>
                  <span className="font-bold">Voice: </span>
                  {made.voice}
                </p>
              )}
              {d.observations?.sound_under_voice && (
                <p className="mt-1.5 text-muted-foreground">
                  <span className="font-bold text-foreground">Under the voice: </span>
                  {d.observations.sound_under_voice}
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {tryThis.length > 0 && (
        <section className="rounded-xl bg-ink p-4 text-ink-foreground">
          <h2 className="text-[15px] font-bold">Try this in your next Reel</h2>
          <ul className="mt-3 space-y-1">
            {tryThis.slice(0, 3).map((t, i) => {
              const on = checks.includes(String(i));
              return (
                <li key={t}>
                  <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
                    <input type="checkbox" className="peer sr-only" checked={on} onChange={() => toggleCheck(`try:${id}`, String(i))} />
                    <span
                      className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border-2 text-[12px] font-extrabold peer-focus-visible:ring-2 peer-focus-visible:ring-ring ${on ? "border-opportunity bg-opportunity text-ink" : "border-ink-line text-ink-muted"}`}
                      aria-hidden
                    >
                      {on ? <Check className="size-4" strokeWidth={3} /> : i + 1}
                    </span>
                    <span className={`text-[14px] leading-snug ${on ? "text-ink-muted line-through" : ""}`}>{t}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {d.trust && (
        <p className="text-center text-[12px] tabular-nums text-muted-foreground">
          Compared against {fmtCount(d.trust.niche_reels)} Reels in this niche; {fmtPct(d.trust.niche_breakout_rate)} broke out.
        </p>
      )}

      <BottomDock>
        <div className="rounded-2xl border border-border bg-card p-2 shadow-lg">
          <ReactionRow mine={d.mine} counts={d.counts} onReact={(k) => void react(ref, k)} withSave />
          <button type="button" onClick={togglePlan} aria-pressed={inPlan} className={`${inPlan ? `${secondaryButton} w-full` : igButton} mt-2 h-11`}>
            {inPlan ? (
              <>
                <Check className="size-4" aria-hidden /> In my plan
              </>
            ) : (
              <>
                <Plus className="size-4" aria-hidden /> Add to my plan
              </>
            )}
          </button>
        </div>
      </BottomDock>
    </>
  );
}
