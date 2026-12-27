import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { loadingSlides, nextSlide, reportCoversQuery, thinkingLines, type EarlyFacts, type LoadingMe, type ReportNumbers } from "@/lib/report";
import { CARD } from "./FirstLook";

const STEPS = ["Reading your Reels", "Watching the best ones", "Writing 3 ideas"];
const SLIDE_MS = 4200;

/**
 * The first half minute: one Reel cover and one fact about this creator at a time, always in motion.
 * Nothing in it can be tapped, so nobody leaves the page by accident.
 */
export function ReportLoader({ me, code, early }: { me: LoadingMe; code: string; early: EarlyFacts | undefined }) {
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
  const step = early?.covers ? 1 : 0;
  return (
    <div className="pt-1">
      <h1 className="text-[22px] font-extrabold tracking-tight">Getting to know @{me.handle}</h1>
      <p role="status" className="mt-0.5 text-[15px] text-muted-foreground">{STEPS[step]}. About a minute in all.</p>
      <div aria-hidden className="mt-2.5 grid grid-cols-3 gap-1.5">
        {STEPS.map((s, i) => (
          <span key={s} className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
            {i <= step && <span className={`block h-full rounded-full bg-pink-strong ${i === step ? "animate-pulse" : ""}`} />}
          </span>
        ))}
      </div>
      {/* Screen readers get the status line above, not a new sentence every few seconds. */}
      {now && (
        <div aria-hidden className="pointer-events-none relative mt-4 h-[calc(100dvh-19rem)] max-h-[560px] min-h-[380px] select-none overflow-hidden rounded-3xl bg-ig-gradient">
          {now.img && <img key={`img-${now.id}`} src={now.img} alt="" draggable={false} className="absolute inset-0 size-full animate-[kenburns_5s_ease-out_both] object-cover" />}
          <div className={`absolute inset-0 ${now.img ? "bg-gradient-to-t from-black/90 via-black/40 to-transparent" : "bg-black/30"}`} />
          <div key={`text-${now.id}`} className="absolute inset-x-0 bottom-0 animate-rise p-5 text-white">
            <p className="text-[14px] font-bold">{now.label}</p>
            <p className="mt-1 text-balance text-[30px] font-extrabold leading-[1.1] tracking-tight">{now.big}</p>
            <p className="mt-2 text-[15.5px] leading-snug">{now.small}</p>
          </div>
        </div>
      )}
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
      <p role="status" className="sr-only">Writing 3 ideas. About half a minute.</p>
      {covers.length > 0 && (
        <div aria-hidden className="pointer-events-none mb-3 flex select-none gap-2">
          {covers.slice(0, 5).map((c, k) => (
            <img key={c.n} src={c.img} alt="" draggable={false} className={`aspect-[3/4] min-w-0 flex-1 rounded-lg object-cover transition-all duration-500 ${k === i % Math.min(covers.length, 5) ? "scale-105" : "opacity-45"}`} />
          ))}
        </div>
      )}
      <p key={i} aria-hidden className="animate-rise text-[16px] font-bold leading-snug">{lines[i % lines.length]}…</p>
      <p aria-hidden className="mt-1 text-[14px] text-muted-foreground">Step 3 of 3. About half a minute.</p>
    </div>
  );
}
