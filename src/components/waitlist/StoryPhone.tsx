import { useEffect, useState } from "react";
import { Check, Eye, Mic, Music2, Sparkles, Sun, TrendingUp, Type } from "lucide-react";

const SCENES = [
  { caption: "You post a Reel…", sub: "and only a handful of people see it." },
  { caption: "Creators just like you are taking off.", sub: "Same phone. Same room. Way more views." },
  { caption: "We show you what they did.", sub: "The first second, the words on screen, the light." },
  { caption: "You get a simple plan.", sub: "Shoot your next Reel today, on your phone." },
] as const;

const TILE_TONES = [
  "from-[oklch(0.8_0.12_54)] to-[oklch(0.62_0.2_0)]",
  "from-[oklch(0.75_0.12_250)] to-[oklch(0.55_0.18_300)]",
  "from-[oklch(0.82_0.1_160)] to-[oklch(0.6_0.12_200)]",
  "from-[oklch(0.8_0.13_80)] to-[oklch(0.65_0.18_30)]",
  "from-[oklch(0.7_0.15_330)] to-[oklch(0.5_0.18_290)]",
  "from-[oklch(0.78_0.1_200)] to-[oklch(0.58_0.15_250)]",
];

/** A made-up cover (no real creator): a gradient with a singer icon. */
function Tile({ i, className = "" }: { i: number; className?: string }) {
  return (
    <div className={`relative grid aspect-[9/16] place-items-center overflow-hidden rounded-xl bg-linear-to-br ${TILE_TONES[i % TILE_TONES.length]} ${className}`}>
      <span className="grid size-10 place-items-center rounded-full bg-white/25 backdrop-blur-sm">
        <Mic className="size-5 text-white" aria-hidden />
      </span>
    </div>
  );
}

function Scene({ n }: { n: number }) {
  if (n === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6">
        <Tile i={1} className="w-40 opacity-80 grayscale-[40%]" />
        <span className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-[13px] font-semibold text-muted-foreground">
          <Eye className="size-4" aria-hidden /> a few views
        </span>
      </div>
    );
  }
  if (n === 1) {
    return (
      <div className="grid h-full grid-cols-3 content-center gap-2 p-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="relative animate-rise" style={{ animationDelay: `${i * 140}ms` }}>
            <Tile i={i} />
            <span className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-opportunity-strong text-primary-foreground shadow">
              <TrendingUp className="size-3.5" aria-hidden />
            </span>
          </div>
        ))}
      </div>
    );
  }
  if (n === 2) {
    const spots = [
      { Icon: Music2, label: "Sang the best line first", cls: "left-2 top-10" },
      { Icon: Type, label: "Short words on screen", cls: "right-2 top-1/2" },
      { Icon: Sun, label: "Soft window light", cls: "left-3 bottom-12" },
    ];
    return (
      <div className="relative flex h-full items-center justify-center p-6">
        <Tile i={0} className="w-44" />
        {spots.map(({ Icon, label, cls }, i) => (
          <span
            key={label}
            className={`absolute ${cls} flex animate-rise items-center gap-1.5 rounded-full bg-card px-2.5 py-1.5 text-[11px] font-bold shadow-lg`}
            style={{ animationDelay: `${200 + i * 350}ms` }}
          >
            <span className="grid size-5 place-items-center rounded-full bg-ig-gradient text-primary-foreground">
              <Icon className="size-3" aria-hidden />
            </span>
            {label}
          </span>
        ))}
      </div>
    );
  }
  const steps = ["Pick a song people love", "Start with the best line", "Add one short line on screen", "Film near a window"];
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 p-5">
      <p className="flex items-center gap-1.5 text-[13px] font-extrabold">
        <Sparkles className="size-4 text-pink-strong" aria-hidden /> Your plan for today
      </p>
      {steps.map((t, i) => (
        <div key={t} className="flex animate-rise items-center gap-2.5 rounded-xl border border-border bg-card p-2.5 text-[12px] font-semibold" style={{ animationDelay: `${i * 300}ms` }}>
          <span className="grid size-5 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground">
            <Check className="size-3.5" strokeWidth={3} aria-hidden />
          </span>
          {t}
        </div>
      ))}
    </div>
  );
}

/** The four-scene story that explains the product, looping like a Reel. */
export function StoryPhone() {
  const [n, setN] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setN((x) => (x + 1) % SCENES.length), 3800);
    return () => clearTimeout(t);
  }, [n, paused]);

  const s = SCENES[n] ?? SCENES[0];
  return (
    <div className="flex flex-col items-center gap-5" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="w-[260px] rounded-[42px] border-[9px] border-ink bg-background shadow-2xl sm:w-[280px]">
        <div className="mx-auto mt-2 h-4 w-20 rounded-full bg-ink" aria-hidden />
        <div className="mx-2 mb-2 mt-2 flex gap-1" aria-hidden>
          {SCENES.map((_, i) => (
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-secondary">
              <span
                key={`${n}-${i}`}
                className={`block h-full rounded-full bg-ig-gradient ${i < n ? "w-full" : i === n ? "w-full origin-left animate-[grow_3.8s_linear_both]" : "w-0"}`}
              />
            </span>
          ))}
        </div>
        <div key={n} className="h-[400px] animate-rise sm:h-[440px]" aria-hidden>
          <Scene n={n} />
        </div>
      </div>
      <div className="min-h-[84px] max-w-sm text-center" aria-live="polite">
        <p key={`c${n}`} className="animate-rise text-[24px] font-extrabold leading-tight tracking-tight sm:text-[28px]">
          {s.caption}
        </p>
        <p key={`s${n}`} className="mt-1.5 animate-rise text-[15px] text-muted-foreground">
          {s.sub}
        </p>
      </div>
      <div className="flex gap-2">
        {SCENES.map((sc, i) => (
          <button
            key={sc.caption}
            type="button"
            onClick={() => setN(i)}
            aria-label={`Show step ${i + 1}: ${sc.caption}`}
            className={`h-2.5 rounded-full transition-all ${i === n ? "w-7 bg-ig-gradient" : "w-2.5 bg-border hover:bg-muted-foreground"}`}
          />
        ))}
      </div>
    </div>
  );
}
