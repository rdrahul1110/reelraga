import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Pencil } from "lucide-react";
import { LogoMark } from "@/components/app/Logo";
import { chipBase, chipOff, chipOn, igButton } from "@/components/app/ui-classes";
import { Cover } from "@/components/reel/Cover";
import { WallSheet } from "@/components/start/WallSheet";
import { Skeleton } from "@/components/ui/skeleton";
import { lanesQuery, startWallQuery, type StartNiche, type StartWallReel } from "@/lib/api";
import { SIZE_FOLLOWERS } from "@/lib/checkin";
import { fmtCount, fmtReach, fmtVsFollowers } from "@/lib/format";
import { isStyleNiche, landingNicheStore, logEvent, startAnswersStore, type StartAnswers } from "@/lib/landing";
import { cleanProfile, profileStore, useLocal } from "@/lib/local";

export const Route = createFileRoute("/start")({
  head: () => ({
    meta: [
      { title: "Riyaz — See Reels that broke out, then shoot yours" },
      { name: "description", content: "Real breakout Reels from creators your size, why each one worked, and a shoot plan you can film today." },
      { property: "og:title", content: "Riyaz — See Reels that broke out" },
      { property: "og:description", content: "Real breakout Reels from creators your size, and a shoot plan you can film today." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Start,
});

type Size = NonNullable<StartAnswers["size"]>;
type Goal = NonNullable<StartAnswers["goal"]>;
type Answers = StartAnswers;

const NICHE_OPTS: { id: StartNiche; label: string }[] = [
  { id: "singing", label: "🎤 Singing" },
  { id: "guitar", label: "🎸 Guitar" },
  { id: "fashion", label: "👗 Fashion" },
  { id: "grwm", label: "💄 GRWM" },
  { id: "fitness", label: "🏋️ Fitness" },
];
const SIZE_OPTS: { id: Size; label: string; max: number | null }[] = [
  { id: "new", label: "Just starting", max: 1000 },
  { id: "under1k", label: "Under 1K", max: 1000 },
  { id: "1k10k", label: "1K–10K", max: 10000 },
  { id: "10kplus", label: "10K+", max: null },
];
const GOAL_OPTS: { id: Goal; label: string }[] = [
  { id: "ideas", label: "Ideas for what to post" },
  { id: "views", label: "More views" },
  { id: "shooting", label: "Help shooting" },
];

const nicheWord: Record<StartNiche, string> = { singing: "singing", guitar: "guitar", fashion: "fashion", grwm: "GRWM", fitness: "fitness" };

function Start() {
  const answers = useLocal(startAnswersStore);
  const navigate = useNavigate();
  const lanes = useQuery(lanesQuery);
  const [open, setOpen] = useState<StartWallReel | null>(null);
  const size = SIZE_OPTS.find((s) => s.id === answers.size);
  const wall = useQuery(startWallQuery(answers.niche ?? null, size?.max ?? null));
  const step = !answers.niche ? 0 : !answers.size ? 1 : !answers.goal ? 2 : 3;
  const done = Boolean(answers.done) || step === 3;

  useEffect(() => logEvent("hero_view", { screen: "start" }), []);

  const set = (patch: { [K in keyof Answers]?: Answers[K] | undefined }) => {
    const next = { ...startAnswersStore.get(), ...patch };
    startAnswersStore.set(next as Answers);
    // Keep the app profile in step, so the feed and shot plans fit the answers.
    const prev = profileStore.get() ?? {};
    // A size only stands in for followers we don't know; it never replaces their real number.
    const followers = prev.followers_exact || !next.size ? prev.followers : SIZE_FOLLOWERS[next.size];
    const genre = prev.genre ?? lanes.data?.genres.find((g) => g.ready)?.genre;
    if (next.niche === "singing" || next.niche === "guitar") {
      profileStore.set(
        cleanProfile({ ...prev, genre, followers, instrument: next.niche === "guitar" ? "guitar" : prev.instrument === "guitar" ? undefined : prev.instrument }),
      );
    } else if (isStyleNiche(next.niche)) {
      landingNicheStore.set(next.niche);
      if (next.size) profileStore.set(cleanProfile({ ...prev, followers }));
    }
    if (patch.niche) logEvent("niche_tap", { niche: patch.niche, screen: "start" });
  };

  const openFeed = () => {
    logEvent("try_click", { niche: answers.niche ?? "none", screen: "start" });
    if (isStyleNiche(answers.niche)) void navigate({ to: "/style" });
    else void navigate({ to: profileStore.get()?.genre ? "/feed" : "/lane" });
  };

  const reels = wall.data?.reels ?? [];
  const cols = useMemo(() => {
    const c: StartWallReel[][] = [[], [], []];
    reels.forEach((r, i) => c[i % 3]!.push(r));
    return c;
  }, [reels]);

  return (
    <main className="flex h-[calc(100dvh-56px-env(safe-area-inset-bottom))] flex-col overflow-hidden">
      {/* Questions: about a quarter of the screen, the wall keeps moving below. */}
      <section className="shrink-0 border-b border-border bg-card px-4 pb-3 pt-3" aria-label="Tell us about you">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <LogoMark className="size-6" />
            <span className="text-[16px] font-extrabold tracking-tight">Riyaz</span>
          </span>
          {!done ? (
            <button type="button" onClick={() => set({ done: true })} className="min-h-9 px-1 text-[13px] font-semibold text-muted-foreground">
              Skip
            </button>
          ) : (
            <button type="button" onClick={() => startAnswersStore.set({})} className="inline-flex min-h-9 items-center gap-1 px-1 text-[13px] font-semibold text-muted-foreground">
              <Pencil className="size-3.5" aria-hidden /> Edit
            </button>
          )}
        </div>

        {!done ? (
          <div key={step} className="animate-rise">
            <h1 className="mt-2 text-[18px] font-extrabold leading-tight tracking-tight">
              {step === 0 ? "What do you create?" : step === 1 ? "How many followers do you have?" : "What do you want most?"}
            </h1>
            <div className="mt-2.5 flex flex-wrap gap-2" role="group">
              {step === 0 &&
                NICHE_OPTS.map((o) => (
                  <button key={o.id} type="button" onClick={() => set({ niche: o.id })} className={`${chipBase} min-h-10 ${answers.niche === o.id ? chipOn : chipOff}`}>
                    {o.label}
                  </button>
                ))}
              {step === 1 &&
                SIZE_OPTS.map((o) => (
                  <button key={o.id} type="button" onClick={() => set({ size: o.id })} className={`${chipBase} min-h-10 ${chipOff}`}>
                    {o.label}
                  </button>
                ))}
              {step === 2 &&
                GOAL_OPTS.map((o) => (
                  <button key={o.id} type="button" onClick={() => set({ goal: o.id, done: true })} className={`${chipBase} min-h-10 ${chipOff}`}>
                    {o.label}
                  </button>
                ))}
            </div>
            <div className="mt-3 flex items-center gap-1.5" aria-label={`Question ${step + 1} of 3`}>
              {[0, 1, 2].map((i) => (
                <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? "w-5 bg-primary" : i < step ? "w-1.5 bg-primary/60" : "w-1.5 bg-border"}`} />
              ))}
              {step > 0 && (
                <button type="button" onClick={() => set(step === 1 ? { niche: undefined } : { size: undefined })} className="ml-auto min-h-8 text-[12px] font-semibold text-muted-foreground">
                  Back
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-2">
            <p className="text-[14px] font-bold leading-snug">
              {answers.niche ? `${nicheWord[answers.niche][0]!.toUpperCase()}${nicheWord[answers.niche].slice(1)} Reels that broke out` : "Reels that broke out"}
              {size && wall.data?.sized ? ` · creators ${size.label === "10K+" ? "10K+" : size.label.toLowerCase()}` : ""}
            </p>
            <button type="button" onClick={openFeed} className={`${igButton} mt-2 h-11 gap-1.5`}>
              Open my feed <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </section>

      {/* The breakout wall: 3 slowly drifting columns of real breakouts. Pauses on touch; still for reduced motion. */}
      <section className="group relative min-h-0 flex-1 overflow-hidden bg-background px-2" aria-label="Reels that broke out">
        {wall.isPending && !wall.data ? (
          <div className="grid grid-cols-3 gap-2 pt-2">
            {Array.from({ length: 9 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[9/16] rounded-xl" />
            ))}
          </div>
        ) : reels.length === 0 ? (
          <p className="p-6 text-center text-[14px] text-muted-foreground">We're still collecting Reels here. Check back soon.</p>
        ) : (
          <div className="grid h-full grid-cols-3 gap-2">
            {cols.map((col, ci) => (
              <div key={ci} className="min-w-0 overflow-hidden">
                <div
                  className={`flex flex-col gap-2 pt-2 group-hover:[animation-play-state:paused] group-active:[animation-play-state:paused] motion-reduce:animate-none ${ci === 1 ? "animate-drift-down" : "animate-drift-up"}`}
                  style={{ animationDuration: `${34 + ci * 7}s` }}
                >
                  {[...col, ...col].map((r, i) => (
                    <WallTile key={`${r.video_id}-${i}`} r={r} hidden={i >= col.length} onOpen={() => setOpen(r)} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-linear-to-b from-background to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-background to-transparent" />
      </section>

      <WallSheet reel={open} onClose={() => setOpen(null)} />
    </main>
  );
}

function WallTile({ r, hidden, onOpen }: { r: StartWallReel; hidden: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : 0}
      aria-label={`Reel by @${r.handle}: ${fmtReach(r.reach_x)} their followers`}
      className="relative block aspect-[9/16] w-full overflow-hidden rounded-xl bg-secondary text-left active:scale-[0.98]"
    >
      <Cover src={r.thumb} alt="" />
      <span className="absolute left-1.5 top-1.5 rounded-md bg-opportunity-strong px-1.5 py-0.5 text-[12px] font-extrabold tabular-nums text-primary-foreground shadow">
        {fmtVsFollowers(r.reach_x)}
      </span>
      <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 to-transparent px-1.5 pb-1.5 pt-8 text-primary-foreground">
        <span className="block truncate text-[11px] font-bold">@{r.handle}</span>
        {r.followers != null && r.views != null && (
          <span className="block truncate text-[10px] font-medium tabular-nums opacity-90">
            {fmtCount(r.followers)} → {fmtCount(r.views)}
          </span>
        )}
      </span>
    </button>
  );
}
