import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { loadingSlides, nextSlide, reportCoversQuery, thinkingLines, type EarlyFacts, type LoadingMe, type ReportNumbers } from "@/lib/report";
import { CARD } from "./FirstLook";

const STEPS = ["Reading your Reels", "Watching your best Reels", "Writing the first lines"] as const;
const SLIDE_MS = 4200;

/** Three steps, the running one pulsing. The numbers are already on the page, so this says where the ideas are. */
export function WaitBar({ step, className = "" }: { step: 0 | 1 | 2; className?: string }) {
  return (
    <div className={className}>
      <p role="status" className="text-[15px] text-muted-foreground">Your 3 ideas: {STEPS[step].toLowerCase()}…</p>
      <div aria-hidden className="mt-2 grid grid-cols-3 gap-1.5">
        {STEPS.map((s, i) => (
          <span key={s} className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
            {i <= step && <span className={`block h-full rounded-full bg-pink-strong ${i === step ? "animate-pulse" : ""}`} />}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * While the Reels are being watched: one Reel cover and one fact about this creator at a time, always in motion.
 * Nothing in it can be tapped, so nobody leaves the page by accident.
 */
export function ReportLoader({ me, code, early, className }: { me: LoadingMe; code: string; early: EarlyFacts | undefined; className: string }) {
  const covers = useQuery({ ...reportCoversQuery(me.handle, code), enabled: Boolean(early?.covers) });
  const slides = loadingSlides(me, early, covers.data ?? []);
  const latest = useRef(slides);
  latest.current = slides;
  const [shown, setShown] = useState<string[]>(() => nextSlide(slides, []));
  // New facts arrive while it runs. They wait for the next turn, so a slide never changes halfway.
  useEffect(() => {
    const t = setInterval(() => setShown((s) => nextSlide(latest.current, s)), SLIDE_MS);
    return () => clearInterval(t);
  }, []);
  const now = slides.find((s) => s.id === shown.at(-1)) ?? slides[0];
  if (!now) return null;
  // Screen readers get the status line of the WaitBar, not a new sentence every few seconds.
  return (
    <div aria-hidden className={`pointer-events-none relative select-none overflow-hidden rounded-3xl bg-ig-gradient ${className}`}>
      {now.img && <img key={`img-${now.id}`} src={now.img} alt="" draggable={false} className="absolute inset-0 size-full animate-[kenburns_5s_ease-out_both] object-cover" />}
      <div className={`absolute inset-0 ${now.img ? "bg-gradient-to-t from-black/90 via-black/40 to-transparent" : "bg-black/30"}`} />
      <div key={`text-${now.id}`} className="absolute inset-x-0 bottom-0 animate-rise p-5 text-white">
        <p className="text-[14px] font-bold">{now.label}</p>
        <p className="mt-1 text-balance text-[30px] font-extrabold leading-[1.1] tracking-tight">{now.big}</p>
        <p className="mt-2 text-[15.5px] leading-snug">{now.small}</p>
      </div>
    </div>
  );
}

/** The last half minute, under the numbers: one line that keeps changing, with the covers of the Reels being used. */
export function ThinkingCard({ handle, code, numbers }: { handle: string; code: string; numbers: ReportNumbers }) {
  const covers = useQuery({ ...reportCoversQuery(handle, code), enabled: false }).data ?? []; // only when the first half already has them
  const lines = thinkingLines(numbers);
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((k) => k + 1), SLIDE_MS);
    return () => clearInterval(t);
  }, []);
  return (
    <div className={`mt-3.5 ${CARD}`}>
      {covers.length > 0 && (
        <div aria-hidden className="pointer-events-none mb-3 flex select-none gap-2">
          {covers.slice(0, 5).map((c, k) => (
            <img key={c.n} src={c.img} alt="" draggable={false} className={`aspect-[3/4] min-w-0 flex-1 rounded-lg object-cover transition-all duration-500 ${k === i % Math.min(covers.length, 5) ? "scale-105" : "opacity-45"}`} />
          ))}
        </div>
      )}
      <p key={i} aria-hidden className="animate-rise text-[16px] font-bold leading-snug">{lines[i % lines.length]}…</p>
      <p aria-hidden className="mt-1 text-[14px] text-muted-foreground">About half a minute.</p>
    </div>
  );
}
