import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Mic, Pause, Play, RotateCcw } from "lucide-react";
import { StoryFrame } from "@/components/style/Moments";
import { igButton } from "@/components/app/ui-classes";
import type { ScriptBeat, TweakStyle, WrittenScript } from "@/lib/api";
import { beatWordFit, reelClock } from "@/lib/format";
import { frameFor } from "@/lib/moments";

const COLORS = ["#e1306c", "#f58529", "#8134af", "#515bd4", "#dd2a7b", "#16a34a", "#0891b2"];
const color = (i: number) => COLORS[i % COLORS.length];
const TWEAKS: { style: TweakStyle; label: string }[] = [
  { style: "shorter", label: "✂️ Shorter" },
  { style: "funnier", label: "😂 Funnier" },
  { style: "hindi", label: "🇮🇳 More Hindi" },
  { style: "emotional", label: "❤️ More emotional" },
];
type Tab = "board" | "play" | "tp";

/** Storyboard + animated "play my script" preview + teleprompter for a written script. */
export function ScriptPlayer({ script, wps, onTweak }: { script: WrittenScript; wps: number; onTweak: (beat: number, style: TweakStyle) => Promise<void> }) {
  const [tab, setTab] = useState<Tab>("board");
  const total = script.beats.at(-1)?.t1 ?? 30;
  return (
    <div>
      <div className="flex gap-1.5">
        {([["board", "Storyboard"], ["play", "▶ Play my script"], ["tp", "Teleprompter"]] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`flex-1 rounded-full py-2 text-[13px] font-bold ${tab === k ? "bg-foreground text-background" : "bg-muted"}`}>
            {l}
          </button>
        ))}
      </div>
      <div className="mt-3">
        {tab === "board" && <Storyboard script={script} wps={wps} total={total} onTweak={onTweak} />}
        {tab === "play" && <PlayPreview script={script} wps={wps} total={total} />}
        {tab === "tp" && <Teleprompter script={script} total={total} />}
      </div>
    </div>
  );
}

function Timeline({ beats, total, upto }: { beats: ScriptBeat[]; total: number; upto?: number }) {
  return (
    <div>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        {beats.map((b, i) => (
          <span key={i} style={{ width: `${((b.t1 - b.t0) / total) * 100}%`, background: color(i), opacity: upto === undefined || b.t0 < upto ? 1 : 0.3 }} className="transition-opacity" />
        ))}
      </div>
      <div className="mt-1 flex text-[10.5px] text-muted-foreground">
        {beats.map((b, i) => (
          <span key={i} style={{ width: `${((b.t1 - b.t0) / total) * 100}%` }} className="truncate">{b.name}</span>
        ))}
      </div>
    </div>
  );
}

function Storyboard({ script, wps, total, onTweak }: { script: WrittenScript; wps: number; total: number; onTweak: (beat: number, style: TweakStyle) => Promise<void> }) {
  const [cur, setCur] = useState(0);
  const [busy, setBusy] = useState<TweakStyle | null>(null);
  const b = script.beats[cur];
  const fit = beatWordFit(b.lines, b.t1 - b.t0, wps);
  const pauses = b.lines.reduce((n, l) => n + l.pause_after, 0);
  return (
    <div>
      <div className="mb-2 flex gap-3 text-[11.5px] text-muted-foreground">
        <span><i className="mr-1 inline-block size-2 rounded-full bg-pink-strong" />Say</span>
        <span><i className="mr-1 inline-block size-2 rounded-full bg-violet-600" />On screen</span>
        <span><i className="mr-1 inline-block size-2 rounded-full bg-zinc-400" />Film</span>
      </div>
      <Timeline beats={script.beats} total={total} />
      <div className="mt-3 flex snap-x gap-2.5 overflow-x-auto pb-2">
        {script.beats.map((x, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setCur(i)}
            className={`w-[120px] shrink-0 snap-start rounded-xl border-[1.5px] p-1.5 text-left transition-transform active:scale-[0.98] ${i === cur ? "border-pink-strong" : "border-border"}`}
          >
            <StoryFrame kind={frameFor(x.film.join(" "), null, null)} text={x.on_screen || null} label="" />
            <p className="mt-1 text-[11px] font-extrabold tabular-nums text-pink-strong">{reelClock(x.t0)}–{reelClock(x.t1)}</p>
            <p className="truncate text-[13px] font-extrabold">{x.name}</p>
            <span className="mt-1 block h-1 rounded" style={{ width: `${Math.min(100, ((x.t1 - x.t0) / 12) * 100)}%`, background: color(i) }} />
          </button>
        ))}
      </div>

      <div key={`${cur}-${b.lines.map((l) => l.text).join("|")}`} className="mt-2 animate-in fade-in slide-in-from-bottom-1 overflow-hidden rounded-xl border border-border">
        <div className="flex items-center justify-between border-b border-border bg-muted/40 px-3 py-2">
          <b className="text-[14.5px]">{b.name}</b>
          <span className="text-[12px] font-bold tabular-nums text-muted-foreground">{reelClock(b.t0)}–{reelClock(b.t1)} · {b.t1 - b.t0}s</span>
        </div>
        <div className="border-l-4 border-pink-strong bg-pink-soft px-3 py-2.5">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-pink-strong">🎙️ Say</p>
          {b.lines.length ? (
            b.lines.map((l, i) => (
              <p key={i} className="text-[16px] font-semibold leading-snug">
                <Stressed text={l.text} stress={l.stress} />
                {l.pause_after > 0 && <PauseDots secs={l.pause_after} />}
              </p>
            ))
          ) : (
            <p className="text-[14px] text-muted-foreground">No talking here: let the shot and the text do the work.</p>
          )}
          <div className="mt-2 flex items-center gap-2 text-[11.5px] text-muted-foreground">
            <span className="h-1.5 flex-1 overflow-hidden rounded bg-white/70">
              <span className="block h-full bg-pink-strong" style={{ width: `${Math.min(100, (fit.words / fit.max) * 100)}%` }} />
            </span>
            {fit.words} of ~{fit.max} words{pauses > 0 ? ` · hold ${pauses.toFixed(1)}s` : ""}
          </div>
        </div>
        <div className="border-l-4 border-violet-600 bg-violet-50 px-3 py-2.5">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-violet-700">🎬 Show &amp; film</p>
          <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-[13.5px] leading-snug">
            {b.on_screen && <li><b>On screen:</b> “{b.on_screen}”</li>}
            {b.film.map((f, i) => <li key={i}>{f}</li>)}
          </ul>
        </div>
        <div className="flex flex-wrap gap-1.5 border-t border-border p-2.5">
          {TWEAKS.map((t) => (
            <button
              key={t.style}
              type="button"
              disabled={busy !== null}
              onClick={async () => { setBusy(t.style); await onTweak(cur, t.style); setBusy(null); }}
              className="rounded-full bg-muted px-3 py-1.5 text-[12.5px] font-bold active:scale-[0.97] disabled:opacity-50"
            >
              {busy === t.style ? "Rewriting…" : t.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Stressed({ text, stress }: { text: string; stress: string[] }) {
  const words = text.split(/\s+/);
  return (
    <>
      {words.map((w, i) => (
        <span key={i}>
          {stress.some((s) => s && w.replace(/[^\p{L}\p{N}']/gu, "").toLowerCase() === s.replace(/[^\p{L}\p{N}']/gu, "").toLowerCase()) ? (
            <b className="underline decoration-pink-strong decoration-2 underline-offset-[3px]">{w}</b>
          ) : (
            w
          )}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
}

function PauseDots({ secs }: { secs: number }) {
  return (
    <span className="ml-1.5 inline-flex items-center gap-[3px] align-middle" aria-label={`pause ${secs} seconds`}>
      {[0, 1, 2].map((i) => <i key={i} className="size-1.5 animate-pulse rounded-full bg-pink-strong" style={{ animationDelay: `${i * 150}ms` }} />)}
      <span className="ml-1 text-[11px] font-bold text-pink-strong">{secs}s</span>
    </span>
  );
}

/** Plays the script as a storyboard: scenes change per beat, on-screen text pops, words light up at the pace. */
function PlayPreview({ script, wps: baseWps, total }: { script: WrittenScript; wps: number; total: number }) {
  const [pace, setPace] = useState(baseWps);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const raf = useRef<number | null>(null);
  const start = useRef(0);

  // word timings for every beat at this pace, compressed if a beat runs long
  const timing = useMemo(
    () =>
      script.beats.map((b) => {
        const words = b.lines.flatMap((l, li) => l.text.split(/\s+/).filter(Boolean).map((w) => ({ w, li, stress: l.stress.some((s) => s && w.toLowerCase().includes(s.toLowerCase())) })));
        const pauses = b.lines.reduce((n, l) => n + l.pause_after, 0);
        const step = Math.min(1 / pace, Math.max(0.15, (b.t1 - b.t0 - pauses - 0.2) / Math.max(1, words.length)));
        let at = b.t0 + 0.2;
        let li = 0;
        const out = words.map((x) => {
          if (x.li !== li) { at += b.lines[li]?.pause_after ?? 0; li = x.li; }
          const r = { ...x, at };
          at += step;
          return r;
        });
        return { words: out, pauseAt: at, pause: b.lines.at(-1)?.pause_after ?? 0 };
      }),
    [script, pace],
  );

  useEffect(() => {
    if (!playing) return;
    start.current = performance.now() - t * 1000;
    const tick = () => {
      const now = (performance.now() - start.current) / 1000;
      if (now >= total) { setT(total); setPlaying(false); return; }
      setT(now);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  const bi = Math.max(0, script.beats.findIndex((b) => t >= b.t0 && t < b.t1));
  const beat = script.beats[bi];
  const tm = timing[bi];
  const inPause = tm.pause > 0 && t >= tm.pauseAt && t < tm.pauseAt + tm.pause;

  return (
    <div>
      <Timeline beats={script.beats} total={total} upto={t} />
      <div className="mt-3 flex justify-center">
        <div className="w-[250px] rounded-[30px] bg-zinc-900 p-2 shadow-xl">
          <div className="relative h-[430px] overflow-hidden rounded-[23px]">
            <div key={bi} className="absolute inset-0 animate-in fade-in duration-300 [&>div]:h-full [&>div]:rounded-none">
              <StoryFrame kind={frameFor(beat.film.join(" "), null, null)} text={null} label="" />
            </div>
            <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-extrabold" style={{ color: color(bi) }}>{beat.name}</span>
            <span className="absolute right-2.5 top-2.5 rounded-full bg-black/50 px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-white">{reelClock(t)}</span>
            {beat.on_screen && (
              <p key={`pop-${bi}`} className="absolute inset-x-4 top-[14%] animate-in zoom-in-50 fade-in text-center text-[20px] font-black leading-tight text-white duration-500 [text-shadow:0_2px_8px_rgba(0,0,0,.6)]">
                {beat.on_screen}
              </p>
            )}
            <div className="absolute inset-x-2 bottom-3 min-h-[48px] rounded-xl bg-black/55 px-2.5 py-2 text-[14px] font-semibold leading-snug text-white">
              {tm.words.length ? (
                tm.words.map((w, i) => (
                  <span key={i} className={`inline-block transition-all duration-100 ${t >= w.at ? "opacity-100" : "opacity-35"} ${w.stress && t >= w.at ? "scale-110 text-pink-200" : ""}`}>
                    {w.w}&nbsp;
                  </span>
                ))
              ) : (
                <span className="opacity-70">(no talking: let the visuals play)</span>
              )}
              {inPause && (
                <span className="ml-1 inline-flex gap-1 align-middle">
                  {[0, 1, 2].map((i) => <i key={i} className="size-1.5 animate-pulse rounded-full bg-white" style={{ animationDelay: `${i * 150}ms` }} />)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 flex justify-center gap-2">
        <button type="button" onClick={() => { if (t >= total) setT(0); setPlaying(!playing); }} className={`${igButton} w-auto px-6`}>
          {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />} {playing ? "Pause" : t > 0 && t < total ? "Resume" : "Play"}
        </button>
        <button type="button" onClick={() => { setPlaying(false); setT(0); }} className="rounded-lg bg-muted px-4 text-[14px] font-bold" aria-label="Restart">
          <RotateCcw className="size-4" aria-hidden />
        </button>
        <button type="button" onClick={() => setPace((p) => (p >= baseWps + 0.5 ? Math.max(2, baseWps - 1) : Math.round((p + 0.5) * 10) / 10))} className="rounded-lg bg-muted px-3 text-[13px] font-bold tabular-nums">
          Pace {pace.toFixed(1)} w/s
        </button>
      </div>
      <p className="mt-2 text-center text-[12px] text-muted-foreground">Words light up at the breakout's pace. Dots = hold the pause. Pink words = stress them.</p>
    </div>
  );
}

/** Big scrolling text at the script's timing, with a 3-2-1 countdown and beat ticks. */
function Teleprompter({ script, total }: { script: WrittenScript; total: number }) {
  const [count, setCount] = useState<number | null>(null);
  const [t, setT] = useState(-1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const lines = useRef<(HTMLDivElement | null)[]>([]);
  const reset = () => { timers.current.forEach(clearTimeout); timers.current = []; setCount(null); setT(-1); };
  useEffect(() => reset, []);
  const startTake = () => {
    reset();
    [3, 2, 1].forEach((n, i) => timers.current.push(setTimeout(() => setCount(n), i * 700)));
    timers.current.push(setTimeout(() => {
      setCount(null);
      for (let s = 0; s <= total; s++) timers.current.push(setTimeout(() => setT(s), s * 1000));
    }, 2100));
  };
  const cur = t < 0 ? -1 : script.beats.findIndex((b) => t >= b.t0 && t < b.t1);
  const offset = cur >= 0 && lines.current[cur] ? lines.current[cur]!.offsetTop - 150 : 0;
  return (
    <div>
      <div ref={box} className="relative h-[420px] overflow-hidden rounded-2xl bg-zinc-950 text-white">
        <div className="absolute inset-x-0 top-[150px] h-0.5 bg-pink-300/60" aria-hidden />
        <div className="absolute inset-x-0 px-5 pb-60 pt-[160px] transition-transform duration-300 ease-linear" style={{ transform: `translateY(${-offset}px)` }}>
          {script.beats.map((b, i) => (
            <div key={i} ref={(el) => { lines.current[i] = el; }} className={`mb-6 transition-opacity ${i === cur ? "opacity-100" : "opacity-35"}`}>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-pink-300">{reelClock(b.t0)} · {b.name}</p>
              <p className="text-[23px] font-extrabold leading-snug">{b.lines.map((l) => l.text + (l.pause_after ? " …" : "")).join(" ") || <span className="opacity-60">(shot only, no talking)</span>}</p>
            </div>
          ))}
        </div>
        {count !== null && <div className="absolute inset-0 grid place-items-center bg-black/60 text-[84px] font-black text-pink-300">{count}</div>}
        {t >= total && <div className="absolute inset-x-0 bottom-4 text-center text-[14px] font-bold text-pink-200">✅ Take done!</div>}
      </div>
      <div className="mt-2.5 flex justify-center gap-1.5">
        {script.beats.map((b, i) => (
          <span key={i} className={`grid size-6 place-items-center rounded-full border-2 text-[11px] font-black ${t >= b.t1 ? "border-green-600 bg-green-600 text-white" : "border-border"}`}>{i + 1}</span>
        ))}
      </div>
      <div className="mt-3 flex justify-center gap-2">
        <button type="button" onClick={startTake} className={`${igButton} w-auto px-6`}><Mic className="size-4" aria-hidden /> Start take</button>
        <button type="button" onClick={() => { reset(); toast("Reset"); }} className="rounded-lg bg-muted px-4 text-[14px] font-bold">Reset</button>
      </div>
      <p className="mt-2 text-center text-[12px] text-muted-foreground">Scrolls with your script's timing after a 3-2-1. Prop your phone and read along.</p>
    </div>
  );
}
