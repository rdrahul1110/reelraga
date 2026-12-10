import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  Ban,
  Bookmark,
  Check,
  Clock3,
  Dna,
  GitCompareArrows,
  Loader2,
  Lock,
  LockOpen,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { wallQuery, type WallReel } from "@/lib/api";
import { LiveCover, Phone } from "./AppScreens";

/**
 * "Your account audit" demo for the waitlist page: an animated phone that walks through what a
 * creator gets after connecting Instagram. Reel covers come live from the database; everything
 * else is shown as shapes and words, never made-up numbers.
 */

const SCENE_MS = 4200;

const SCENES: { caption: string; Screen: (p: { reels: WallReel[] }) => ReactNode }[] = [
  { caption: "Connect Instagram, the official way.", Screen: ConnectScreen },
  { caption: "See why your best Reel worked.", Screen: BestReelScreen },
  { caption: "See exactly where viewers swipe away.", Screen: HookScreen },
  { caption: "Get a step-by-step plan for your next Reel.", Screen: PlanScreen },
  { caption: "See what creators like you do that you don't.", Screen: PlaybookScreen },
  { caption: "Your Reel vs its twin that blew up.", Screen: TwinScreen },
  { caption: "Share your Reel DNA.", Screen: DnaScreen },
  { caption: "72 hours later: did it work?", Screen: TrendsScreen },
];

const FEATURES: { label: string; body: string; Icon: typeof Check }[] = [
  { label: "Why your best Reel worked", body: "The song, the opening, the light: what you did, in plain words", Icon: Sparkles },
  { label: "Where viewers swipe away", body: "Skip rate in the first 3 seconds, and what's causing it", Icon: Zap },
  { label: "Your next-Reel plan", body: "5 clear steps from your own winners, with a target to beat", Icon: Target },
  { label: "Creators like you vs you", body: "What breakout Reels do that yours don't, and what to stop doing", Icon: Users },
  { label: "Twin Reels", body: "Your quieter Reel next to a near-identical one that blew up, and what was different", Icon: GitCompareArrows },
  { label: "Your Reel DNA card", body: "Your winning formula as a Story you can share", Icon: Dna },
  { label: "Watch time, shares and saves", body: "The numbers only you can see, for every Reel", Icon: Clock3 },
  { label: "72-hour check-up", body: "After you post, see if the fix worked", Icon: ShieldCheck },
];

export function AccountDemo() {
  const wall = useQuery(wallQuery);
  const reels = wall.data ?? [];
  const [n, setN] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setN((x) => (x + 1) % SCENES.length), SCENE_MS);
    return () => clearTimeout(t);
  }, [n, paused]);

  const scene = SCENES[n] ?? SCENES[0]!;
  const Screen = scene.Screen;

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[auto_1fr] lg:gap-16" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="flex flex-col items-center gap-5">
        <div className="relative">
          <div className="pointer-events-none absolute -inset-6 rounded-[60px] bg-ig-gradient opacity-25 blur-2xl" aria-hidden />
          <Phone className="relative">
            <div className="flex gap-1 bg-card px-3 pt-1" aria-hidden>
              {SCENES.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  tabIndex={-1}
                  onClick={() => setN(i)}
                  className="h-1 flex-1 overflow-hidden rounded-full bg-pink-soft"
                >
                  <span
                    key={`${n}-${i}`}
                    className={`block h-full origin-left rounded-full bg-ig-gradient ${i < n ? "w-full" : i === n ? "w-full animate-[grow_4.2s_linear_both]" : "w-0"}`}
                  />
                </button>
              ))}
            </div>
            <div key={n} className="h-full animate-rise" aria-hidden>
              <Screen reels={reels} />
            </div>
          </Phone>
        </div>

        <p key={`c${n}`} className="min-h-[64px] max-w-xs animate-rise text-center text-[20px] font-extrabold leading-tight tracking-tight sm:text-[22px]" aria-live="polite">
          {scene.caption}
        </p>
      </div>

      <div>
        <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Connect once</p>
        <h3 className="mt-2 text-[26px] font-extrabold leading-tight tracking-tight sm:text-[32px]">Everything you need to make your next Reel better.</h3>
        <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-muted-foreground">
          Log in through Instagram's official screen. We can only read your stats. We can't post, message or see your password, and you can disconnect any time.
        </p>

        <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
          {FEATURES.map(({ label, body, Icon }, i) => (
            <li key={label}>
              <button
                type="button"
                onClick={() => setN(Math.min(i + 1, SCENES.length - 1))}
                className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-all duration-300 ${
                  n === i + 1 ? "border-ig-pink bg-card ring-2 ring-ig-pink/40" : "border-border bg-card hover:-translate-y-0.5"
                }`}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ig-gradient text-primary-foreground">
                  <Icon className="size-4.5" aria-hidden />
                </span>
                <span>
                  <span className="block text-[14px] font-bold leading-snug">{label}</span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-muted-foreground">{body}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-7 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          <a
            href="#join"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ig-gradient px-7 text-[15px] font-bold text-primary-foreground shadow-ig transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            Get my free audit first <ArrowUpRight className="size-4" aria-hidden />
          </a>
          <p className="text-[13px] text-muted-foreground">Early members get their audit before anyone else.</p>
        </div>
      </div>
    </div>
  );
}

// ---- Phone screens ------------------------------------------------------------------------

function Bar({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border bg-card px-3 py-2.5">
      <span className="text-[13px] font-extrabold">{title}</span>
      {right ?? <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-muted-foreground">Riyaz.ai</span>}
    </div>
  );
}

const ExamplePill = () => <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-muted-foreground">Example</span>;

function Thumbs({ reels, count, from = 0, six = false }: { reels: WallReel[]; count: number; from?: number; six?: boolean }) {
  const grid = six ? "grid grid-cols-6 gap-2" : "grid grid-cols-3 gap-1.5";
  if (!reels.length) return <div className={grid}>{Array.from({ length: count }).map((_, i) => <Skeleton key={i} className="aspect-[9/16] rounded-lg" />)}</div>;
  return (
    <div className={grid}>
      {Array.from({ length: count }, (_, i) => reels[(from + i) % reels.length]!).map((r, i) => (
        <div key={`${r.video_id}-${i}`} className="animate-rise" style={{ animationDelay: `${i * 90}ms` }}>
          <LiveCover r={r} className="aspect-[9/16] rounded-lg" />
        </div>
      ))}
    </div>
  );
}

function ConnectScreen() {
  const [stage, setStage] = useState(0);
  useEffect(() => {
    const t = [setTimeout(() => setStage(1), 900), setTimeout(() => setStage(2), 1700), setTimeout(() => setStage(3), 2500), setTimeout(() => setStage(4), 3200)];
    return () => t.forEach((x) => clearTimeout(x));
  }, []);
  const steps = ["Connected to Instagram", "Found your Reels", "Reading your stats", "Writing your tips"];
  return (
    <div className="flex h-full flex-col bg-background">
      <Bar title="Connect Instagram" />
      <div className="flex flex-1 flex-col justify-center gap-4 p-4">
        <div className="text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-ig-gradient text-primary-foreground shadow-ig">
            <LockOpen className="size-7" />
          </span>
          <p className="mt-3 text-[17px] font-extrabold leading-tight">See the numbers only you can see</p>
        </div>
        <button
          type="button"
          tabIndex={-1}
          className={`h-11 w-full rounded-xl text-[14px] font-bold text-primary-foreground transition-all ${stage >= 1 ? "animate-pop bg-opportunity-strong" : "bg-ig-gradient shadow-ig"}`}
        >
          {stage >= 1 ? "Connected ✓" : "Connect Instagram"}
        </button>
        <ul className="space-y-1.5">
          {steps.map((s, i) => (
            <li key={s} className={`flex items-center gap-2 text-[12px] font-semibold transition-opacity ${stage > i ? "opacity-100" : "opacity-35"}`}>
              {stage > i ? <Check className="size-4 text-opportunity-strong" /> : stage === i ? <Loader2 className="size-4 animate-spin text-muted-foreground" /> : <span className="size-4 rounded-full border border-border" />}
              {s}
            </li>
          ))}
        </ul>
        <div className="space-y-1 rounded-xl bg-secondary p-2.5 text-[10px] font-semibold text-muted-foreground">
          <p className="flex items-center gap-1.5">
            <ShieldCheck className="size-3" /> Read-only. We can't post or message.
          </p>
          <p className="flex items-center gap-1.5">
            <Lock className="size-3" /> We never see your password.
          </p>
        </div>
      </div>
    </div>
  );
}

/** Bar heights for the hook chart (shapes only, no numbers): lower = fewer people swiped away. */
const SKIPS = ["h-[30%]", "h-[78%]", "h-[42%]", "h-[88%]", "h-[24%]", "h-[60%]"];

function HookScreen({ reels }: { reels: WallReel[] }) {
  return (
    <div className="flex h-full flex-col bg-background">
      <Bar title="Your hook" right={<ExamplePill />} />
      <div className="space-y-3 p-3">
        <div>
          <p className="text-[15px] font-extrabold leading-tight">Who swiped away in the first 3 seconds</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Shorter bar = better opening</p>
        </div>
        <div className="flex h-36 items-end gap-2 rounded-2xl border border-border bg-card px-3 pb-2 pt-3">
          {SKIPS.map((h, i) => {
            const best = i === 4;
            const worst = i === 3;
            return (
              <div key={i} className="flex h-full flex-1 flex-col justify-end">
                <div
                  className={`${h} w-full origin-bottom animate-[grow-y_0.8s_ease-out_both] rounded-t-md ${best ? "bg-opportunity" : worst ? "bg-crowded" : "bg-border"}`}
                  style={{ animationDelay: `${150 + i * 110}ms` }}
                />
              </div>
            );
          })}
        </div>
        <Thumbs reels={reels} count={6} from={6} six />
        <div className="grid grid-cols-2 gap-2">
          <div className="animate-rise rounded-xl bg-opportunity-soft p-2.5" style={{ animationDelay: "900ms" }}>
            <p className="text-[10px] font-bold text-opportunity-strong">Best opening</p>
            <p className="mt-0.5 text-[11px] font-semibold leading-snug">Chorus straight away</p>
          </div>
          <div className="animate-rise rounded-xl bg-crowded-soft p-2.5" style={{ animationDelay: "1050ms" }}>
            <p className="text-[10px] font-bold text-foreground">Weakest opening</p>
            <p className="mt-0.5 text-[11px] font-semibold leading-snug">Talking before singing</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function TrendsScreen() {
  const tiles = [
    { label: "Watch time", Icon: Clock3 },
    { label: "Shares", Icon: Send },
    { label: "Saves", Icon: Bookmark },
  ];
  return (
    <div className="flex h-full flex-col bg-background">
      <Bar title="Your progress" right={<ExamplePill />} />
      <div className="space-y-3 p-3">
        <div className="grid grid-cols-3 gap-1.5">
          {tiles.map(({ label, Icon }, i) => (
            <div key={label} className="animate-rise rounded-xl border border-border bg-card p-2 text-center" style={{ animationDelay: `${i * 120}ms` }}>
              <Icon className="mx-auto size-4 text-pink-strong" />
              <p className="mt-1 text-[10px] font-bold">{label}</p>
              <p className="mt-0.5 flex items-center justify-center gap-0.5 text-[10px] font-extrabold text-opportunity-strong">
                <TrendingUp className="size-3" /> Up
              </p>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-border bg-card p-3">
          <p className="text-[12px] font-extrabold">Your hook, last 8 weeks</p>
          <svg viewBox="0 0 240 110" className="mt-2 w-full" role="presentation">
            <path d="M0 100H240M0 66H240M0 33H240" stroke="var(--border)" strokeWidth="1" fill="none" />
            <path
              d="M4 86 L36 80 L68 84 L100 64 L132 58 L164 46 L196 38 L236 22"
              pathLength={1}
              strokeDasharray="1"
              className="animate-[draw_1.6s_ease-out_both]"
              fill="none"
              stroke="var(--ig-pink)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="236" cy="22" r="5" fill="var(--ig-pink)" className="animate-[pop_0.4s_ease-out_1.5s_both]" />
          </svg>
          <p className="mt-1 text-[10px] text-muted-foreground">Fewer people swiping away, week after week</p>
        </div>
        <div className="animate-rise rounded-2xl bg-ink p-3 text-ink-foreground" style={{ animationDelay: "1.2s" }}>
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
            <Sparkles className="size-3" /> 72-hour check-up
          </p>
          <p className="mt-1 text-[12px] font-semibold leading-snug">Your new Reel kept people watching longer than any of your last 10.</p>
        </div>
      </div>
    </div>
  );
}

function BestReelScreen({ reels }: { reels: WallReel[] }) {
  const r = reels[0];
  return (
    <div className="flex h-full flex-col bg-background">
      <Bar title="Your best Reel" right={<ExamplePill />} />
      <div className="space-y-3 p-3">
        <div className="mx-auto w-28">{r ? <LiveCover r={r} className="aspect-[9/16] rounded-xl" /> : <Skeleton className="aspect-[9/16] rounded-xl" />}</div>
        <div className="animate-rise rounded-2xl bg-ig-gradient p-3 text-primary-foreground" style={{ animationDelay: "300ms" }}>
          <p className="text-[10px] font-bold uppercase tracking-wider opacity-90">Why it worked</p>
          <p className="mt-1 text-[13px] font-extrabold leading-snug">A famous classic, on the chorus, opened with a playful line, shot in daylight.</p>
        </div>
        <div className="animate-rise rounded-2xl border border-border bg-card p-3" style={{ animationDelay: "700ms" }}>
          <p className="text-[10px] font-bold text-muted-foreground">It's a pattern, not luck</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {["Famous classic", "The chorus", "Text line first"].map((t) => (
              <span key={t} className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-primary-strong">
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PlanScreen() {
  const steps = ["Open with a playful line", "Play the chorus, not the solo", "Shoot in daylight", "Add synced lyrics", "Pick a famous classic"];
  return (
    <div className="flex h-full flex-col bg-background">
      <Bar title="Your next Reel" right={<ExamplePill />} />
      <div className="space-y-2 p-3">
        {steps.map((t, i) => (
          <div key={t} className="flex animate-rise items-center gap-2.5 rounded-2xl border border-border bg-card p-2.5" style={{ animationDelay: `${i * 220}ms` }}>
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ig-gradient text-[11px] font-extrabold text-primary-foreground">{i + 1}</span>
            <span className="text-[12px] font-bold leading-snug">{t}</span>
          </div>
        ))}
        <div className="animate-rise rounded-2xl bg-ink p-2.5 text-ink-foreground" style={{ animationDelay: "1300ms" }}>
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
            <Target className="size-3" /> Target
          </p>
          <p className="mt-0.5 text-[12px] font-semibold">Fewer people swiping away than your usual. We check after 72 hours.</p>
        </div>
      </div>
    </div>
  );
}

const PB_ROWS = [
  { label: "Synced lyrics", peers: "w-[83%]", you: "w-[30%]" },
  { label: "A text line first", peers: "w-[60%]", you: "w-[8%]" },
];

function PlaybookScreen() {
  return (
    <div className="flex h-full flex-col bg-background">
      <Bar title="Creators like you vs you" right={<ExamplePill />} />
      <div className="space-y-2.5 p-3">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold">
          <Sparkles className="size-3.5 text-pink-strong" /> Do more of this
        </p>
        {PB_ROWS.map((r, i) => (
          <div key={r.label} className="animate-rise space-y-1.5 rounded-2xl border border-border bg-card p-2.5" style={{ animationDelay: `${i * 300}ms` }}>
            <p className="text-[12px] font-extrabold">{r.label}</p>
            {[
              ["Breakouts", r.peers, true],
              ["You", r.you, false],
            ].map(([l, w, strong]) => (
              <div key={String(l)} className="grid grid-cols-[52px_1fr] items-center gap-2 text-[9px] font-bold">
                <span className={strong ? "" : "text-muted-foreground"}>{l}</span>
                <span className="h-2 overflow-hidden rounded-full bg-secondary">
                  <span className={`block h-full ${w} origin-left animate-[grow_0.9s_ease-out_both] rounded-full ${strong ? "bg-ig-gradient" : "bg-muted-foreground/50"}`} />
                </span>
              </div>
            ))}
          </div>
        ))}
        <p className="flex animate-rise items-center gap-1.5 text-[12px] font-extrabold" style={{ animationDelay: "700ms" }}>
          <Ban className="size-3.5 text-pink-strong" /> Stop doing this
        </p>
        <div className="animate-rise rounded-2xl bg-secondary p-2.5 text-[11px] font-semibold" style={{ animationDelay: "850ms" }}>
          A song-title card on screen. Breakouts skip it.
        </div>
      </div>
    </div>
  );
}

function TwinScreen({ reels }: { reels: WallReel[] }) {
  const a = reels[5];
  const b = reels[1];
  return (
    <div className="flex h-full flex-col bg-background">
      <Bar title="Twin Reels" right={<ExamplePill />} />
      <div className="space-y-2.5 p-3">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="mb-1 text-[9px] font-bold uppercase text-muted-foreground">Yours</p>
            {a ? <LiveCover r={a} className="aspect-[9/16] rounded-xl" /> : <Skeleton className="aspect-[9/16] rounded-xl" />}
          </div>
          <div>
            <p className="mb-1 text-[9px] font-bold uppercase text-pink-strong">Theirs · broke out</p>
            {b ? <LiveCover r={b} className="aspect-[9/16] rounded-xl ring-2 ring-ig-pink" /> : <Skeleton className="aspect-[9/16] rounded-xl" />}
          </div>
        </div>
        <p className="text-[11px] font-extrabold">What was different</p>
        {[
          ["Song title", "Synced lyrics"],
          ["Straight on the guitar", "A text line first"],
        ].map(([m, t], i) => (
          <div key={m} className="flex animate-rise items-center gap-1.5 rounded-xl bg-secondary p-2 text-[11px]" style={{ animationDelay: `${300 + i * 250}ms` }}>
            <span className="text-muted-foreground line-through">{m}</span>
            <ArrowRight className="size-3 text-muted-foreground" />
            <b>{t}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

function DnaScreen() {
  const traits = ["Famous classics, on the chorus", "Opens with a playful line", "Shot in daylight"];
  return (
    <div className="flex h-full flex-col bg-background">
      <Bar title="Your Reel DNA" right={<ExamplePill />} />
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="w-[78%] animate-pop rounded-2xl bg-ig-gradient p-4 text-primary-foreground shadow-ig" style={{ aspectRatio: "9 / 16" }}>
          <p className="text-[9px] font-bold opacity-90">@yourpage</p>
          <p className="text-[18px] font-extrabold leading-tight">My Reel DNA</p>
          <div className="mt-3 space-y-1.5">
            {traits.map((t, i) => (
              <p key={t} className="flex animate-rise items-center gap-1.5 rounded-lg bg-white/15 px-2 py-1.5 text-[10px] font-bold" style={{ animationDelay: `${300 + i * 250}ms` }}>
                <Check className="size-3 shrink-0" /> {t}
              </p>
            ))}
          </div>
          <p className="mt-4 flex items-center gap-1 text-[9px] font-bold opacity-90">
            <Send className="size-3" /> Share to your Story
          </p>
        </div>
      </div>
    </div>
  );
}
