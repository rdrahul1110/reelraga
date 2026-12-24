import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Mic } from "lucide-react";
import { igButton } from "@/components/app/ui-classes";
import type { WrittenScript } from "@/lib/api";
import { reelClock } from "@/lib/format";

/** Big scrolling text at the script's timing, with a 3-2-1 countdown and beat ticks. */
export function Teleprompter({ script, total }: { script: WrittenScript; total: number }) {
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
