import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { Cover } from "@/components/reel/Cover";
import { Skeleton } from "@/components/ui/skeleton";
import { guessRoundsQuery, type GuessRound } from "@/lib/explore";
import { fmtCount } from "@/lib/format";
import { logEvent } from "@/lib/landing";

/** Which side the winner is on: fixed per round so it never jumps, mixed so it can't be guessed from the position. */
const winnerFirst = (n: number) => n % 2 === 0;

/** Two real Reels by one creator. Guess which went further, then see the views and what the winner did differently. */
export function GuessGame({ onExplore, onHandle }: { onExplore: () => void; onHandle: () => void }) {
  const q = useQuery(guessRoundsQuery);
  const rounds = q.data ?? [];
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<"win" | "lose" | null>(null);
  const [score, setScore] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  if (q.isPending) return <Skeleton className="h-[540px] w-full rounded-[28px]" />;
  const r: GuessRound | undefined = rounds[at];
  if (!rounds.length) return null;

  const next = () => {
    if (at + 1 >= rounds.length) logEvent("game_done", { score });
    setAt(at + 1);
    setPicked(null);
    heading.current?.focus({ preventScroll: true });
  };

  return (
    <section aria-label="Guess which Reel took off" className="rounded-[28px] border border-border bg-card p-4 sm:p-6">
      {r ? (
        <>
          <p className="text-[14px] text-muted-foreground">
            Round {at + 1} of {rounds.length}
          </p>
          <h2 ref={heading} tabIndex={-1} className="text-balance text-[20px] font-extrabold leading-tight tracking-tight outline-none sm:text-[22px]">
            Same creator, {fmtCount(r.followers)} followers. Which got more views?
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {(winnerFirst(r.n) ? (["win", "lose"] as const) : (["lose", "win"] as const)).map((side) => {
              const s = r[side];
              const right = picked !== null && side === "win";
              return (
                <button
                  key={side}
                  type="button"
                  aria-disabled={picked !== null}
                  aria-label={picked ? `${s.line} ${fmtCount(s.views)} views` : `Pick: ${s.line}`}
                  onClick={() => {
                    if (picked) return;
                    setPicked(side);
                    if (side === "win") setScore((x) => x + 1);
                    logEvent("game_answer", { round: r.n, right: side === "win" });
                  }}
                  className={`relative aspect-[3/4] min-w-0 overflow-hidden rounded-2xl bg-secondary text-left outline-offset-2 transition-transform ${picked ? "" : "active:scale-[0.98]"} ${right ? "ring-4 ring-opportunity-strong ring-offset-2 ring-offset-card" : ""}`}
                >
                  <Cover src={s.thumb} alt="" eager />
                  <span className="absolute inset-0 bg-linear-to-t from-black/90 via-black/35 to-black/5" />
                  <span className="absolute inset-x-0 bottom-0 p-3 text-white sm:p-4">
                    {picked && (
                      <span className="mb-1 flex animate-rise items-center gap-1.5 text-[26px] font-extrabold leading-none tracking-tight tabular-nums sm:text-[32px]">
                        {right && <Check className="size-6 rounded-full bg-opportunity-strong p-1" strokeWidth={4} aria-hidden />}
                        {fmtCount(s.views)}
                      </span>
                    )}
                    <span className="block text-[14px] font-semibold leading-snug sm:text-[15px]">{s.line}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div aria-live="polite" className="mt-4 flex min-h-[84px] flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 flex-[1_1_220px] text-[15px] leading-snug">
              {picked ? (
                <>
                  <strong>{picked === "win" ? "You got it." : "Not this time."}</strong> {r.why}
                </>
              ) : (
                "Tap the one you think did better."
              )}
            </p>
            {picked && (
              <button type="button" onClick={next} className="min-h-12 rounded-xl bg-foreground px-6 text-[16px] font-bold text-background active:scale-[0.98]">
                {at + 1 < rounds.length ? "Next" : "See my score"}
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="flex min-h-[480px] animate-rise flex-col justify-center gap-3">
          <p className="text-[64px] font-extrabold leading-none tracking-tighter tabular-nums">
            {score} of {rounds.length}
          </p>
          <h2 ref={heading} tabIndex={-1} className="text-balance text-[25px] font-extrabold leading-tight tracking-tight outline-none">
            Look at the first line of each winner. That's where to start.
          </h2>
          <p className="mb-2 text-[16px] text-muted-foreground">Now find one worth making yours.</p>
          <button type="button" onClick={onExplore} className="min-h-13 rounded-xl bg-foreground text-[16px] font-bold text-background active:scale-[0.98]">
            Let me explore
          </button>
          <button type="button" onClick={onHandle} className="min-h-13 rounded-xl border border-foreground text-[16px] font-bold active:scale-[0.98]">
            Pick Reels for me
          </button>
          <button
            type="button"
            onClick={() => {
              setAt(0);
              setScore(0);
              setPicked(null);
            }}
            className="min-h-11 text-[15px] font-semibold underline underline-offset-4"
          >
            Play again
          </button>
        </div>
      )}
    </section>
  );
}
