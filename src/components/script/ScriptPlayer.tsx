import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Mic } from "lucide-react";
import { igButton } from "@/components/app/ui-classes";
import type { TweakStyle, WrittenScript } from "@/lib/api";
import { beatWordFit, reelClock } from "@/lib/format";

const TWEAKS: { style: TweakStyle; label: string }[] = [
  { style: "shorter", label: "✂️ Shorter" },
  { style: "funnier", label: "😂 Funnier" },
  { style: "hindi", label: "🇮🇳 More Hindi" },
  { style: "emotional", label: "❤️ More emotional" },
];
type Tab = "shots" | "edit" | "tp";

/** Shot list (passed in) + line editing + teleprompter for a written script. */
export function ScriptPlayer({ script, wps, onTweak, shotList }: { script: WrittenScript; wps: number; onTweak: (beat: number, style: TweakStyle) => Promise<void>; shotList: ReactNode }) {
  const [tab, setTab] = useState<Tab>("shots");
  const total = script.beats.at(-1)?.t1 ?? 30;
  return (
    <div>
      <div className="flex gap-1.5" role="tablist">
        {([["shots", "Shot list"], ["edit", "Edit lines"], ["tp", "Teleprompter"]] as const).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-11 flex-1 rounded-full text-[13px] font-bold ${tab === k ? "bg-foreground text-background" : "bg-muted"}`}>
            {l}
          </button>
        ))}
      </div>
      <div className="mt-3">
        {tab === "shots" && shotList}
        {tab === "edit" && <EditLines script={script} wps={wps} onTweak={onTweak} />}
        {tab === "tp" && <Teleprompter script={script} total={total} />}
      </div>
    </div>
  );
}

function EditLines({ script, wps, onTweak }: { script: WrittenScript; wps: number; onTweak: (beat: number, style: TweakStyle) => Promise<void> }) {
  const [busy, setBusy] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <p className="text-[12.5px] text-muted-foreground">Underlined words: say them stronger. Dots: hold the pause.</p>
      {script.beats.map((b, i) => {
        const fit = beatWordFit(b.lines, b.t1 - b.t0, wps);
        return (
          <section key={i} className="rounded-xl border border-border bg-card p-3">
            <div className="flex items-baseline justify-between gap-2">
              <b className="text-[14.5px]">{b.name}</b>
              {fit.words > 0 && <span className="text-[12px] tabular-nums text-muted-foreground">{fit.words} words</span>}
            </div>
            {b.lines.length ? (
              b.lines.map((l, j) => (
                <p key={j} className="mt-1 text-[16px] font-semibold leading-snug">
                  <Stressed text={l.text} stress={l.stress} />
                  {l.pause_after > 0 && <PauseDots secs={l.pause_after} />}
                </p>
              ))
            ) : (
              <p className="mt-1 text-[14px] text-muted-foreground">No talking here: let the shot and the text do the work.</p>
            )}
            {b.lines.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {TWEAKS.map((t) => (
                  <button
                    key={t.style}
                    type="button"
                    disabled={busy !== null}
                    onClick={async () => { setBusy(`${i}-${t.style}`); await onTweak(i, t.style); setBusy(null); }}
                    className="min-h-9 rounded-full bg-muted px-3 text-[12.5px] font-bold active:scale-[0.97] disabled:opacity-50"
                  >
                    {busy === `${i}-${t.style}` ? "Rewriting…" : t.label}
                  </button>
                ))}
              </div>
            )}
          </section>
        );
      })}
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
