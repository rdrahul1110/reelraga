import { fmtCount, fmtReach } from "@/lib/format";
import { plainReason } from "@/lib/take";

export interface Missed {
  sentence: string;
  this_reel: string | null;
  lift: number | null;
  reels_with_trait: number | null;
  creators_with_trait: number | null;
  confidence: string | null;
}
export interface KindInfo {
  kind?: "breakout" | "not_breakout" | "too_new";
  verdict?: string | null;
  missed?: Missed[];
}

const H2 = "text-[13px] font-bold uppercase tracking-wide text-muted-foreground";

/** Honest verdict for Reels that did not break out (or are too new). */
export function ReelVerdict({ d }: { d: KindInfo }) {
  if (!d.kind || d.kind === "breakout" || !d.verdict) return null;
  return (
    <section className="rounded-xl border border-rising-strong/30 bg-rising-soft p-4" data-testid="verdict">
      <h2 className="text-[13px] font-bold uppercase tracking-wide text-rising-strong">
        {d.kind === "too_new" ? "Too new to judge" : "Not a breakout"}
      </h2>
      <p className="mt-1 text-[15px] font-semibold leading-snug">{d.verdict}</p>
    </section>
  );
}

/** "What the breakouts did differently": winning traits this Reel did not have. */
export function MissedTraits({ d }: { d: KindInfo }) {
  const missed = d.missed ?? [];
  if (missed.length === 0) return null;
  return (
    <section className="space-y-2.5" data-testid="missed">
      <h2 className={H2}>What the breakouts did differently</h2>
      {missed.map((m, i) => (
        <article key={m.sentence} className="rounded-xl border border-border bg-card p-4">
          <div className="flex gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ig-gradient text-[13px] font-extrabold text-primary-foreground">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              {m.this_reel && <p className="text-[12px] font-semibold text-muted-foreground">This one: {m.this_reel}</p>}
              <h3 className="mt-0.5 text-[15px] font-bold leading-snug">Breakouts: {plainReason(m.sentence)}</h3>
              {m.lift != null && (
                <div className="mt-2">
                  <div className="h-2 rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-ig-gradient" style={{ width: `${Math.min(100, Math.max(8, (m.lift / 2) * 100))}%` }} />
                  </div>
                  <p className="mt-1 text-[12px] font-semibold tabular-nums">Broke out {fmtReach(m.lift)} as often</p>
                </div>
              )}
              {m.reels_with_trait != null && m.creators_with_trait != null && (
                <p className="mt-1 text-[12px] tabular-nums text-foreground/80">
                  Seen in {fmtCount(m.reels_with_trait)} Reels from {fmtCount(m.creators_with_trait)} creators
                </p>
              )}
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
