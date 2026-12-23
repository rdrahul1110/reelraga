import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Cover } from "@/components/reel/Cover";
import { guessRoundsQuery, type GuessRound } from "@/lib/explore";
import { fmtCount } from "@/lib/format";
import { logEvent } from "@/lib/landing";

/** Which side the winner is on: fixed per round so it never jumps, mixed so it can't be guessed from the position. */
const winnerFirst = (n: number) => n % 2 === 0;
const main = "min-h-12 rounded-full bg-dusk px-6 text-[16px] font-medium text-paper transition-transform active:scale-[0.98]";

/** Two real Reels by one creator. Guess which went further, then see the views and what the winner did differently. */
export function GuessGame({ onExplore, onHandle }: { onExplore: () => void; onHandle: () => void }) {
  const q = useQuery(guessRoundsQuery);
  const rounds = q.data ?? [];
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<"win" | "lose" | null>(null);
  const [score, setScore] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  if (!q.isPending && !rounds.length) return null;
  const r: GuessRound | undefined = rounds[at];
  const done = !q.isPending && !r;
  const next = () => {
    if (at + 1 >= rounds.length) logEvent("game_done", { score });
    setAt(at + 1);
    setPicked(null);
    heading.current?.focus({ preventScroll: true });
  };

  return (
    <section id="game" aria-label="Guess which Reel took off" className="mx-auto w-full max-w-[1080px] scroll-mt-16 px-5 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-[520px] text-center">
        <h2 ref={heading} tabIndex={-1} className="text-balance text-[28px] font-medium leading-tight tracking-[-0.025em] outline-none sm:text-[38px]">
          {done ? `You got ${score} of ${rounds.length}` : "Which one got more views?"}
        </h2>
        <p className="mt-3 text-[17px] leading-relaxed text-dusk/75">{done ? "Look at the first line of each winner. That's where to start." : "Two Reels, same creator. Tap your guess."}</p>
      </div>

      {!done && (
        <div className="mx-auto mt-7 grid max-w-[440px] grid-cols-2 gap-4 sm:gap-6">
          {(r && winnerFirst(r.n) ? (["win", "lose"] as const) : (["lose", "win"] as const)).map((side) => {
            if (!r) return <div key={side} className="aspect-[3/4] rounded-[18px] bg-dusk/5" />;
            const s = r[side];
            return (
              <button
                key={`${r.n}-${side}`}
                type="button"
                aria-disabled={picked !== null}
                aria-label={picked ? `${s.line} ${fmtCount(s.views)} views` : `Pick: ${s.line}`}
                onClick={() => {
                  if (picked) return;
                  setPicked(side);
                  if (side === "win") setScore((x) => x + 1);
                  logEvent("game_answer", { round: r.n, right: side === "win" });
                }}
                className={`flex min-w-0 flex-col rounded-[18px] text-left outline-offset-4 transition-opacity duration-300 ${picked && side === "lose" ? "opacity-50" : ""}`}
              >
                <span className={`block aspect-[3/4] w-full overflow-hidden rounded-[18px] bg-dusk/5 ${picked && side === "win" ? "ring-2 ring-dusk ring-offset-4 ring-offset-paper" : ""}`}>
                  <Cover src={s.thumb} alt="" />
                </span>
                <span className="mt-4 block text-[15px] leading-snug sm:text-[16px]">{s.line}</span>
                <span className="mt-1 block min-h-7 text-[19px] font-medium tracking-tight">{picked ? <span className="inline-block animate-rise">{fmtCount(s.views)} views</span> : ""}</span>
              </button>
            );
          })}
        </div>
      )}

      <div aria-live="polite" className="mx-auto mt-4 flex min-h-[96px] max-w-[520px] flex-col items-center text-center">
        {!done && !picked && r && (
          <p className="text-[15px] text-dusk/75">
            {at + 1} of {rounds.length}
          </p>
        )}
        {picked && r && (
          <div className="animate-rise">
            <p className="text-[16px] leading-relaxed">
              {picked === "win" ? "You got it." : "Not this time."} {r.why}
            </p>
            <button type="button" onClick={next} className={`${main} mt-4`}>
              {at + 1 < rounds.length ? "Next" : "See my score"}
            </button>
          </div>
        )}
        {done && (
          <div className="mt-4 flex animate-rise flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <button type="button" onClick={onHandle} className={main}>
              Pick Reels for me
            </button>
            <button type="button" onClick={onExplore} className="min-h-12 text-[16px] underline underline-offset-4">
              Let me explore
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
