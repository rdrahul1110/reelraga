import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  AtSign,
  BarChart3,
  Bookmark,
  Check,
  Clock3,
  Lightbulb,
  Loader2,
  Lock,
  LockOpen,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { wallQuery, type WallReel } from "@/lib/api";
import { fmtCount, fmtReach } from "@/lib/format";
import { LiveCover, Phone } from "./AppScreens";

/**
 * "Your account audit" demo for the waitlist page: an animated phone that plays the two ways a
 * creator will use Riyaz — just their handle, or connecting Instagram for the numbers only they can
 * see. Reels, views and "x their usual" come live from the database; everything else is shown as
 * shapes and words, never made-up numbers.
 */

type Mode = "handle" | "login";

const SCENE_MS = 4200;

const SCENES: { mode: Mode; caption: string; Screen: (p: { reels: WallReel[] }) => ReactNode }[] = [
  { mode: "handle", caption: "Type your handle. That's it.", Screen: HandleScreen },
  { mode: "handle", caption: "See which of your Reels worked, and why.", Screen: ReportScreen },
  { mode: "handle", caption: "Get 3 fixes and your next Reel idea.", Screen: FixesScreen },
  { mode: "login", caption: "Or connect Instagram, the official way.", Screen: ConnectScreen },
  { mode: "login", caption: "See exactly where viewers swipe away.", Screen: HookScreen },
  { mode: "login", caption: "Watch your Reels get better, week by week.", Screen: TrendsScreen },
];

const FEATURES: { label: string; Icon: typeof Check; login: boolean }[] = [
  { label: "Your best and weakest Reels, side by side", Icon: BarChart3, login: false },
  { label: "What your best Reels have in common", Icon: Sparkles, login: false },
  { label: "You vs creators your size who took off", Icon: TrendingUp, login: false },
  { label: "3 fixes + exactly what to shoot next", Icon: Lightbulb, login: false },
  { label: "Where viewers swipe away in the first 3 seconds", Icon: Zap, login: true },
  { label: "How long people actually watch each Reel", Icon: Clock3, login: true },
  { label: "Shares, saves and reach for every Reel", Icon: Send, login: true },
  { label: "A 72-hour check-up on every new Reel", Icon: ShieldCheck, login: true },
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
  const mode = scene.mode;
  const Screen = scene.Screen;
  const jump = (m: Mode) => setN(SCENES.findIndex((s) => s.mode === m));

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[auto_1fr] lg:gap-16" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="flex flex-col items-center gap-5">
        <div className="inline-flex rounded-full border border-border bg-card p-1 shadow-sm" role="group" aria-label="Two ways to use Riyaz">
          {(
            [
              ["handle", "Just my handle", AtSign],
              ["login", "Connect Instagram", LockOpen],
            ] as const
          ).map(([m, label, Icon]) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => jump(m)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold transition-all ${
                mode === m ? "bg-ig-gradient text-primary-foreground shadow-ig" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="size-4" aria-hidden /> {label}
            </button>
          ))}
        </div>

        <div className="relative">
          <div className={`pointer-events-none absolute -inset-6 rounded-[60px] bg-ig-gradient blur-2xl transition-opacity duration-700 ${mode === "login" ? "opacity-30" : "opacity-15"}`} aria-hidden />
          <Phone className="relative">
            <div className="flex gap-1 bg-card px-3 pt-1" aria-hidden>
              {SCENES.map((s, i) => (
                <span key={i} className={`h-1 flex-1 overflow-hidden rounded-full ${s.mode === "login" ? "bg-pink-soft" : "bg-secondary"}`}>
                  <span
                    key={`${n}-${i}`}
                    className={`block h-full origin-left rounded-full bg-ig-gradient ${i < n ? "w-full" : i === n ? "w-full animate-[grow_4.2s_linear_both]" : "w-0"}`}
                  />
                </span>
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
        <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{mode === "handle" ? "With just your handle" : "With Instagram connected"}</p>
        <h3 key={`h${mode}`} className="mt-2 animate-rise text-[26px] font-extrabold leading-tight tracking-tight sm:text-[32px]">
          {mode === "handle" ? "A clear read on your Reels in about 3 minutes." : "Everything, plus the numbers only you can see."}
        </h3>
        <p key={`p${mode}`} className="mt-3 max-w-xl animate-rise text-[16px] leading-relaxed text-muted-foreground">
          {mode === "handle"
            ? "No password, nothing to install. We study your public Reels next to Reels by creators your size that took off."
            : "Log in through Instagram's official screen. We can only read your stats. We can't post, message or see your password, and you can disconnect any time."}
        </p>

        <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
          {FEATURES.map(({ label, Icon, login }) => {
            const on = !login || mode === "login";
            return (
              <li
                key={label}
                className={`flex items-start gap-3 rounded-2xl border p-3.5 transition-all duration-500 ${
                  on ? "border-border bg-card" : "border-dashed border-border bg-transparent opacity-60"
                } ${login && on ? "ring-2 ring-ig-pink/40" : ""}`}
              >
                <span
                  key={`${label}-${on}`}
                  className={`grid size-9 shrink-0 place-items-center rounded-xl ${on ? (login ? "animate-pop bg-ig-gradient text-primary-foreground" : "bg-primary-soft text-primary-strong") : "bg-secondary text-muted-foreground"}`}
                >
                  {on ? <Icon className="size-4.5" aria-hidden /> : <Lock className="size-4" aria-hidden />}
                </span>
                <span className="pt-1.5 text-[14px] font-semibold leading-snug">
                  {label}
                  {login && !on ? <span className="mt-0.5 block text-[12px] font-medium text-muted-foreground">Unlocks when you connect Instagram</span> : null}
                </span>
              </li>
            );
          })}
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

/** Types out a handle one letter at a time. */
function useTyped(text: string, stepMs = 85) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= text.length) return;
    const t = setTimeout(() => setN((x) => x + 1), stepMs);
    return () => clearTimeout(t);
  }, [n, text, stepMs]);
  return { shown: text.slice(0, n), done: n >= text.length };
}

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

function HandleScreen({ reels }: { reels: WallReel[] }) {
  const { shown, done } = useTyped("@yoursinging.page");
  return (
    <div className="flex h-full flex-col bg-background">
      <Bar title="Your account audit" />
      <div className="space-y-3 p-4">
        <p className="text-[18px] font-extrabold leading-tight">What's your Instagram handle?</p>
        <div className="flex h-11 items-center rounded-xl border-2 border-primary bg-card px-3 text-[14px] font-semibold">
          {shown}
          <span className="ml-0.5 inline-block h-5 w-0.5 animate-[blink_1s_steps(1)_infinite] bg-primary" />
        </div>
        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
          <Lock className="size-3" /> No password. We only look at public Reels.
        </p>
        {done ? (
          <div className="animate-rise space-y-2.5 pt-1">
            <div className="flex items-center gap-2 rounded-xl bg-opportunity-soft px-3 py-2 text-[12px] font-bold text-opportunity-strong">
              <Check className="size-4" /> Found you. Reading your Reels…
            </div>
            <Thumbs reels={reels} count={6} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

const SCORES = [
  { label: "Posting rhythm", w: "w-[62%]", note: "Room to grow" },
  { label: "Reels that beat your usual", w: "w-[48%]", note: "Room to grow" },
  { label: "Style match with winners", w: "w-[82%]", note: "Strong" },
  { label: "Recent trend", w: "w-[71%]", note: "Going up" },
];

function ReportScreen({ reels }: { reels: WallReel[] }) {
  const best = reels.slice(0, 3);
  return (
    <div className="flex h-full flex-col bg-background">
      <Bar title="Your report" right={<ExamplePill />} />
      <div className="space-y-3 overflow-hidden p-3">
        <div className="rounded-2xl bg-ig-gradient p-3 text-primary-foreground">
          <p className="text-[10px] font-bold uppercase tracking-wider opacity-90">The short version</p>
          <p className="mt-1 text-[14px] font-extrabold leading-snug">Your acoustic covers are your strength. Your intros are losing people.</p>
        </div>
        <div className="space-y-2 rounded-2xl border border-border bg-card p-3">
          {SCORES.map((s, i) => (
            <div key={s.label}>
              <div className="flex justify-between text-[10px] font-bold">
                <span>{s.label}</span>
                <span className="text-muted-foreground">{s.note}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                <div className={`h-full ${s.w} origin-left animate-[grow_0.9s_ease-out_both] rounded-full bg-ig-gradient`} style={{ animationDelay: `${200 + i * 150}ms` }} />
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] font-extrabold">Your best Reels</p>
        <div className="grid grid-cols-3 gap-1.5">
          {best.length
            ? best.map((r, i) => (
                <div key={r.video_id} className="animate-rise" style={{ animationDelay: `${600 + i * 120}ms` }}>
                  <LiveCover r={r} className="aspect-[9/16] rounded-lg">
                    <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 to-transparent px-1 pb-1 pt-5 text-primary-foreground">
                      <span className="block text-[10px] font-extrabold tabular-nums">{fmtReach(r.reach_x)}</span>
                      <span className="block text-[8px] font-medium tabular-nums">{fmtCount(r.views)} views</span>
                    </span>
                  </LiveCover>
                </div>
              ))
            : Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="aspect-[9/16] rounded-lg" />)}
        </div>
      </div>
    </div>
  );
}

const FIXES = [
  { t: "Start singing in the first second", why: "Your best Reels skip the intro.", tag: "Easy" },
  { t: "Film where it's quiet and close", why: "Bedroom-style covers win at your size.", tag: "Easy" },
  { t: "Post on a steady rhythm", why: "Long gaps slow you down.", tag: "Medium" },
];

function FixesScreen({ reels }: { reels: WallReel[] }) {
  return (
    <div className="flex h-full flex-col bg-background">
      <Bar title="Your 3 fixes" right={<ExamplePill />} />
      <div className="space-y-2 p-3">
        {FIXES.map((f, i) => (
          <div key={f.t} className="animate-rise rounded-2xl border border-border bg-card p-3" style={{ animationDelay: `${i * 260}ms` }}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-[13px] font-extrabold leading-snug">{f.t}</p>
              <span className="shrink-0 rounded-full bg-opportunity-soft px-2 py-0.5 text-[9px] font-bold text-opportunity-strong">{f.tag}</span>
            </div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{f.why}</p>
          </div>
        ))}
        <div className="animate-rise rounded-2xl bg-ink p-3 text-ink-foreground" style={{ animationDelay: "900ms" }}>
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
            <Lightbulb className="size-3" /> Shoot this next
          </p>
          <div className="mt-2 flex gap-2.5">
            <div className="w-14 shrink-0">{reels[3] ? <LiveCover r={reels[3]} className="aspect-[9/16] rounded-lg" /> : <Skeleton className="aspect-[9/16] rounded-lg" />}</div>
            <p className="text-[12px] font-semibold leading-snug">A slow acoustic cover, just you and your phone, chorus in the first second.</p>
          </div>
        </div>
      </div>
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
