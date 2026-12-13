import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Clapperboard, Compass, Lightbulb, ListChecks, Scissors, Trophy } from "lucide-react";
import { useCountUp } from "@/hooks/use-count-up";
import { homeStatsQuery, wallQuery } from "@/lib/api";
import { fmtCount } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { EditKitScreen, FeedScreen, LiveCover, MasterPlanScreen, Phone, ReelScreen, ShotPlanScreen } from "./AppScreens";

/** Fades a block in the first time it scrolls into view. */
export function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${shown ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/** Endless strip of real Reels we studied, in plain words. */
export function StudiedStrip() {
  const wall = useQuery(wallQuery);
  const items = wall.data ?? [];
  if (!items.length) return null;
  return (
    <section aria-label="Real Reels we studied" className="overflow-hidden border-y border-border bg-card py-6">
      <p className="mb-4 text-center text-[12px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Real Reels we studied this month</p>
      <div className="flex w-max animate-marquee gap-4 hover:[animation-play-state:paused]">
        {[...items, ...items].map((r, i) => (
          <a
            key={`${r.video_id}-${i}`}
            href={`https://www.instagram.com/${r.handle}/`}
            target="_blank"
            rel="noreferrer"
            aria-hidden={i >= items.length}
            tabIndex={i >= items.length ? -1 : 0}
            className="flex w-[260px] shrink-0 items-center gap-3 rounded-2xl border border-border bg-background p-2 pr-4 transition-transform hover:-translate-y-0.5"
          >
            <LiveCover r={r} className="h-20 w-[45px] shrink-0 rounded-lg" />
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-bold">@{r.handle}</span>
              {r.song && <span className="block truncate text-[12px] text-muted-foreground">♪ {r.song}</span>}
              <span className="mt-0.5 block text-[12px] font-semibold tabular-nums">
                {fmtCount(r.followers)} followers → <span className="text-opportunity-strong">{fmtCount(r.views)} views</span>
              </span>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  const v = useCountUp(value, 1400);
  return (
    <div className="text-center">
      <p className="text-[40px] font-extrabold leading-none tabular-nums text-ig-gradient sm:text-[52px]">{Math.round(v).toLocaleString("en-IN")}</p>
      <p className="mt-2 text-[14px] font-semibold text-muted-foreground">{label}</p>
    </div>
  );
}

/** Live counts from the database, in plain words. */
export function StatsBand() {
  const s = useQuery(homeStatsQuery).data;
  if (!s) return null;
  return (
    <Reveal>
      <div className="mx-auto grid max-w-4xl grid-cols-3 gap-6 rounded-3xl border border-border bg-card px-6 py-8">
        <Stat value={s.reels_tracked} label="Reels studied" />
        <Stat value={s.creators} label="Creators tracked" />
        <Stat value={s.breakouts} label="Reels that took off" />
      </div>
    </Reveal>
  );
}

interface QuizItem {
  question: string;
  a: { label: string; in_ten: number; reels: number };
  b: { label: string; in_ten: number; reels: number };
}

/** "Which did better?" mini game, with real answers from the Reels we studied. */
export function Quiz() {
  const q = useQuery({
    queryKey: ["home-quiz"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_home_quiz");
      if (error) throw new Error(error.message);
      return (data ?? []) as QuizItem[];
    },
    staleTime: 5 * 60_000,
  });
  const items = q.data ?? [];
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<"a" | "b" | null>(null);
  const [score, setScore] = useState(0);
  if (!items.length) return null;
  const done = i >= items.length;
  const item = items[Math.min(i, items.length - 1)];
  if (!item) return null;
  // Show the two options in a fixed but mixed order so the right answer isn't always first.
  const order: ("a" | "b")[] = i % 2 === 0 ? ["b", "a"] : ["a", "b"];

  const choose = (k: "a" | "b") => {
    if (picked) return;
    setPicked(k);
    if (k === "a") setScore((s) => s + 1);
  };
  const next = () => {
    setPicked(null);
    setI((x) => x + 1);
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-border bg-card p-6 shadow-xl sm:p-8">
      {done ? (
        <div className="animate-rise text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-ig-gradient text-primary-foreground">
            <Trophy className="size-7" aria-hidden />
          </span>
          <p className="mt-4 text-[26px] font-extrabold">
            You got {score} of {items.length} right!
          </p>
          <p className="mx-auto mt-2 max-w-md text-[15px] text-muted-foreground">
            Riyaz.ai gives you answers like these for every Reel you make, based on creators like you.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href="#join" className="inline-flex h-12 items-center gap-2 rounded-full bg-ig-gradient px-6 text-[15px] font-bold text-primary-foreground shadow-ig">
              Join the waitlist <ArrowRight className="size-4" aria-hidden />
            </a>
            <button
              type="button"
              onClick={() => {
                setI(0);
                setScore(0);
                setPicked(null);
              }}
              className="h-12 rounded-full border border-border px-6 text-[15px] font-semibold"
            >
              Play again
            </button>
          </div>
        </div>
      ) : (
        <div key={i} className="animate-rise">
          <p className="text-[12px] font-bold uppercase tracking-wide text-muted-foreground">
            Question {i + 1} of {items.length}
          </p>
          <p className="mt-2 text-[22px] font-extrabold leading-snug">{item.question}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {order.map((k) => {
              const o = item[k];
              const win = k === "a";
              const state = !picked ? "idle" : win ? "win" : picked === k ? "wrong" : "lose";
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => choose(k)}
                  disabled={Boolean(picked)}
                  className={`relative overflow-hidden rounded-2xl border-2 p-4 text-left transition-all ${
                    state === "idle"
                      ? "border-border hover:-translate-y-0.5 hover:border-primary"
                      : state === "win"
                        ? "border-opportunity-strong bg-opportunity-soft"
                        : state === "wrong"
                          ? "border-pink-strong bg-pink-soft"
                          : "border-border opacity-70"
                  }`}
                >
                  <span className="block text-[16px] font-bold">{o.label}</span>
                  {picked && (
                    <span className="mt-3 block animate-rise">
                      <span className="flex gap-1" aria-hidden>
                        {Array.from({ length: 10 }).map((_, d) => (
                          <span key={d} className={`h-3 flex-1 rounded-full ${d < o.in_ten ? (win ? "bg-opportunity-strong" : "bg-muted-foreground/60") : "bg-secondary"}`} />
                        ))}
                      </span>
                      <span className="mt-2 block text-[13px] font-semibold">
                        {o.in_ten} in 10 took off <span className="font-normal text-muted-foreground">({o.reels} Reels)</span>
                      </span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {picked && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[15px] font-bold">{picked === "a" ? "Spot on! 🎯" : "Not quite, but now you know!"}</p>
              <button type="button" onClick={next} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-[14px] font-bold text-primary-foreground">
                {i + 1 < items.length ? "Next question" : "See my score"} <ArrowRight className="size-4" aria-hidden />
              </button>
            </div>
          )}
          <p className="mt-5 text-[12px] text-muted-foreground">Answers come from real Reels we studied. "Took off" means far more views than the creator usually gets.</p>
        </div>
      )}
    </div>
  );
}

const SHOWCASE = [
  {
    key: "find",
    Icon: Compass,
    tab: "Find",
    title: "Find Reels like yours that took off",
    body: "Every day we track new Reels and pick out the ones that did far better than usual, from creators your size, with your kind of setup.",
    points: ["Creators with a following like yours", "A Breakout badge on every Reel that took off", "Phone-shot, at home, no studio"],
    Screen: FeedScreen,
  },
  {
    key: "understand",
    Icon: Lightbulb,
    tab: "Why it worked",
    title: "See exactly why they worked",
    body: "We take each Reel apart in plain words, split into what you see and what you hear.",
    points: ["Visuals: background, light, text on screen, length", "Audio: the song, the opening, the ending", "The hashtags they used, ready to copy"],
    Screen: ReelScreen,
  },
  {
    key: "shoot",
    Icon: Clapperboard,
    tab: "Shot plan",
    title: "Get a shot plan made for beginners",
    body: "Tap any Reel that took off and get a step-by-step plan to make your own version, with a singing or guitar version picked for you.",
    points: ["Song, setup and light, with the why", "What to show, second by second", "Add any step to your plan with one tap"],
    Screen: ShotPlanScreen,
  },
  {
    key: "edit",
    Icon: Scissors,
    tab: "Edit it",
    title: "Edit it, step by step",
    body: "Pick the app you edit in, Instagram or Edits, and get the exact steps for this Reel: trimming, text, lyrics, sound and cover.",
    points: ["Steps for the app you already use", "A short tutorial video that starts at the right second", "Tell us if a video helped, so we keep the best ones"],
    Screen: EditKitScreen,
  },
  {
    key: "master",
    Icon: ListChecks,
    tab: "My plan",
    title: "One plan for your next Reel",
    body: "Everything you saved from different Reels comes together as one checklist, in the order you'll actually shoot it.",
    points: ["Duplicates merged, clashes shown as a simple choice", "Prepare, set up, shoot, edit, post", "Tick things off as you film"],
    Screen: MasterPlanScreen,
  },
] as const;

/** Feature tabs, each with the real app screen beside it. Rotates on its own until tapped. */
export function Showcase() {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => setActive((a) => (a + 1) % SHOWCASE.length), 6000);
    return () => clearTimeout(t);
  }, [active, auto]);
  const f = SHOWCASE[active] ?? SHOWCASE[0];
  const Screen = f.Screen;
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="What you'll get">
        {SHOWCASE.map((x, i) => (
          <button
            key={x.key}
            type="button"
            role="tab"
            aria-selected={active === i}
            onClick={() => {
              setActive(i);
              setAuto(false);
            }}
            className={`relative inline-flex h-11 items-center gap-2 overflow-hidden rounded-full px-5 text-[14px] font-semibold transition-colors ${active === i ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground hover:bg-border"}`}
          >
            <x.Icon className="size-4" aria-hidden /> {x.tab}
            {active === i && auto && <span key={active} className="absolute inset-x-0 bottom-0 h-0.5 origin-left animate-[grow_6s_linear_both] bg-primary-foreground/70" aria-hidden />}
          </button>
        ))}
      </div>
      <div key={f.key} role="tabpanel" className="mt-8 grid animate-rise items-center gap-10 rounded-3xl border border-border bg-background p-6 sm:p-10 lg:grid-cols-[1fr_auto]">
        <div>
          <span className="grid size-14 place-items-center rounded-2xl bg-ig-gradient text-primary-foreground">
            <f.Icon className="size-7" aria-hidden />
          </span>
          <h3 className="mt-5 text-[28px] font-extrabold leading-tight">{f.title}</h3>
          <p className="mt-3 max-w-lg text-[16px] leading-relaxed text-muted-foreground">{f.body}</p>
          <ul className="mt-6 space-y-3">
            {f.points.map((p, i) => (
              <li key={p} className="flex animate-rise items-center gap-3 text-[15px] font-semibold" style={{ animationDelay: `${150 + i * 120}ms` }}>
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-opportunity-soft text-[13px] font-extrabold text-opportunity-strong">{i + 1}</span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex justify-center">
          <Phone>
            <Screen />
          </Phone>
        </div>
      </div>
    </div>
  );
}
