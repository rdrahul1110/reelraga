import type { Counts, Feedback } from "@/lib/api";
import { fmtCount } from "@/lib/format";
import { REACTIONS, SAVE_REACTION } from "./reactions";

interface Props {
  mine: Feedback[];
  counts: Counts;
  onReact: (kind: Feedback) => void;
  withSave?: boolean;
}

/** The quick reaction row: text labels, lucide icons, live counts. */
export function ReactionRow({ mine, counts, onReact, withSave = false }: Props) {
  const defs = withSave ? [...REACTIONS, SAVE_REACTION] : REACTIONS;
  return (
    <div className={`grid gap-1 ${withSave ? "grid-cols-5" : "grid-cols-4"}`} role="group" aria-label="React to this Reel">
      {defs.map(({ id, label, Icon, count }) => {
        const on = mine.includes(id);
        const n = count ? counts[count] : 0;
        const tone = !on ? "text-foreground" : id === "love" ? "text-pink-strong" : "text-primary-strong";
        return (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            onClick={() => onReact(id)}
            className={`flex min-h-14 min-w-0 flex-col items-center justify-start gap-1 rounded-xl px-0.5 py-2 text-center text-[11px] font-semibold leading-tight transition-colors active:scale-95 ${on ? "bg-secondary" : ""} ${tone}`}
          >
            <span className="relative">
              <Icon key={on ? "on" : "off"} className={`size-6 ${on ? "animate-pop" : ""} ${on && (id === "love" || id === "saved") ? "fill-current" : ""}`} aria-hidden />
            </span>
            <span>{label}</span>
            {count && n > 0 && <span className="tabular-nums text-muted-foreground">{fmtCount(n)}</span>}
          </button>
        );
      })}
    </div>
  );
}
