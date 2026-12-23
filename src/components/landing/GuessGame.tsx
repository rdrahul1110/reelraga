import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { Cover } from "@/components/reel/Cover";
import { guessRoundsQuery, type GuessRound } from "@/lib/explore";
import { fmtCount } from "@/lib/format";
import { logEvent } from "@/lib/landing";

/** Which side the winner is on: fixed per round so it never jumps, mixed so it can't be guessed from the position. */
const winnerFirst = (n: number) => n % 2 === 0;
const cta = "min-h-13 rounded-xl px-6 text-[16px] font-bold transition-transform active:scale-[0.98]";

/** Two real Reels by one creator. Guess which went further, then see the views and what the winner did differently. */
export function GuessGame({ onExplore, onHandle }: { onExplore: () => void; onHandle: () => void }) {
  const q = useQuery(guessRoundsQuery);
  const rounds = q.data ?? [];
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<"win" | "lose" | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);

  if (!q.isPending && !rounds.length) return null;
  const r: GuessRound | undefined = rounds[at];
  const score = results.filter(Boolean).length;
  const done = !q.isPending && !r;

  const next = () => {
    if (at + 1 >= rounds.length) logEvent("game_done", { score });
    setAt(at + 1);
    setPicked(null);
    heading.current?.focus({ preventScroll: true });
  };

  return (
    <section id="game" aria-label="Guess which Reel took off" className="scroll-mt-16 overflow-hidden bg-pop-plum text-white">
      <div className="mx-auto grid w-full max-w-[1240px] gap-x-14 gap-y-6 px-5 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:grid-rows-[1fr_auto]">
        <div className="min-w-0 lg:self-end">
          <h2 ref={heading} tabIndex={-1} className="type-wide text-balance text-[38px] outline-none sm:text-[56px]">
            {done ? `You got ${score} of ${rounds.length}` : "One of these took off. Which one?"}
          </h2>
          <p className="mt-4 max-w-[42ch] text-[17px] leading-relaxed text-white/85 sm:text-[19px]">
            {done
              ? "Look at the first line of each winner. That's where to start. Now find one worth making yours."
              : r
                ? `Same creator, same ${fmtCount(r.followers)} followers. Tap the Reel you think got more views.`
                : "Same creator, same followers. Tap the Reel you think got more views."}
          </p>

          <ol aria-label="Your rounds" className="mt-5 flex gap-2.5">
            {(rounds.length ? rounds : [1, 2, 3]).map((_, i) => (
              <li
                key={i}
                aria-label={`Round ${i + 1}: ${results[i] === undefined ? (i === at ? "now" : "to play") : results[i] ? "right" : "wrong"}`}
                className={`grid size-11 place-items-center rounded-full text-[16px] font-extrabold ${results[i] === true ? "bg-pop-orange text-pop-ink" : results[i] === false ? "bg-white/20 text-white" : i === at ? "bg-white text-pop-ink" : "border-2 border-white/35 text-white/80"}`}
              >
                {results[i] === true ? <Check className="size-5" strokeWidth={3.5} aria-hidden /> : i + 1}
              </li>
            ))}
          </ol>

        </div>

        {done ? (
          <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
            {rounds.map((x, i) => (
              <figure key={x.n} className="min-w-0 animate-rise" style={{ animationDelay: `${i * 110}ms` }}>
                <div className="aspect-[9/16] overflow-hidden rounded-2xl">
                  <Cover src={x.win.thumb} alt="" />
                </div>
                <figcaption className="mt-2.5 text-[14px] font-semibold leading-snug sm:text-[16px]">
                  <span className="type-wide block text-[20px] text-pop-orange sm:text-[30px]">{fmtCount(x.win.views)}</span>
                  {x.win.line}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="relative mx-auto grid w-full max-w-[600px] grid-cols-2 gap-3 sm:gap-5 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-[clamp(420px,calc((100svh-190px)*1.24),600px)] lg:self-center">
            {(r ? (winnerFirst(r.n) ? (["win", "lose"] as const) : (["lose", "win"] as const)) : (["win", "lose"] as const)).map((side, i) => {
              const tilt = i === 0 ? "-rotate-[2.5deg]" : "rotate-[2.5deg]";
              if (!r) return <div key={side} className={`aspect-[9/15] rounded-[22px] bg-white/10 ${tilt}`} />;
              const s = r[side];
              const top = Math.max(r.win.views, r.lose.views);
              return (
                <button
                  key={`${r.n}-${side}`}
                  type="button"
                  aria-disabled={picked !== null}
                  aria-label={picked ? `${s.line} ${fmtCount(s.views)} views` : `Pick: ${s.line}`}
                  onClick={() => {
                    if (picked) return;
                    setPicked(side);
                    setResults((x) => [...x, side === "win"]);
                    logEvent("game_answer", { round: r.n, right: side === "win" });
                  }}
                  className={`relative aspect-[9/15] min-w-0 overflow-hidden rounded-[22px] bg-white/10 text-left outline-offset-4 transition-transform duration-300 focus-visible:outline-4 focus-visible:outline-white ${
                    picked ? (side === "win" ? "z-10 scale-[1.03] ring-[5px] ring-pop-orange" : `scale-[0.94] ${tilt}`) : `cursor-pointer ${tilt} hover:rotate-0 hover:scale-[1.02] active:scale-[0.98]`
                  }`}
                >
                  <span className={`absolute inset-0 transition-[filter] duration-300 ${picked && side === "lose" ? "grayscale" : ""}`}>
                    <Cover src={s.thumb} alt="" />
                  </span>
                  <span className="absolute inset-0 bg-linear-to-t from-black/90 via-black/30 to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 block p-3.5 sm:p-5">
                    <span className="block text-[15px] font-bold leading-snug sm:text-[18px]">{s.line}</span>
                    {picked && (
                      <span className="mt-2.5 block">
                        <span className={`type-wide block animate-rise text-[28px] sm:text-[44px] ${side === "win" ? "text-pop-orange" : "text-white"}`}>{fmtCount(s.views)}</span>
                        <span className="mt-1.5 block h-2.5 overflow-hidden rounded-full bg-white/25">
                          <span
                            className={`block h-full origin-left rounded-full ${side === "win" ? "bg-pop-orange" : "bg-white"}`}
                            style={{ width: `${Math.max(2, (s.views / top) * 100)}%`, animation: "grow 0.9s cubic-bezier(0.2,0.8,0.2,1) both" }}
                          />
                        </span>
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
            {!picked && r && (
              <span aria-hidden className="type-wide pointer-events-none absolute left-1/2 top-[42%] z-10 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-pop-pink text-[20px] text-pop-ink sm:size-20 sm:text-[28px]">
                or
              </span>
            )}
          </div>
        )}
          <div aria-live="polite" className="min-h-[124px] lg:col-start-1 lg:row-start-2 lg:min-h-[190px]">
            {picked && r && (
              <div className="animate-rise">
                <p className="text-[18px] leading-snug sm:text-[20px]">
                  <strong>{picked === "win" ? "You got it." : "Not this time."}</strong> {r.why}
                </p>
                <button type="button" onClick={next} className={`${cta} mt-4 bg-pop-pink text-pop-ink`}>
                  {at + 1 < rounds.length ? "Next round" : "See my score"}
                </button>
              </div>
            )}
            {done && (
              <div className="flex animate-rise flex-wrap gap-2.5">
                <button type="button" onClick={onHandle} className={`${cta} bg-pop-pink text-pop-ink`}>
                  Pick Reels for me
                </button>
                <button type="button" onClick={onExplore} className={`${cta} border-2 border-white`}>
                  Let me explore
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAt(0);
                    setResults([]);
                    setPicked(null);
                  }}
                  className="min-h-13 px-3 text-[16px] font-bold underline underline-offset-4"
                >
                  Play again
                </button>
              </div>
            )}
          </div>
      </div>
    </section>
  );
}
