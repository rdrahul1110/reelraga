/** The way from an idea to a Reel. Singing and guitar go from a Reel straight to its shot plan, or through a plan of their own. */
export const WAY = {
  talk: ["Idea", "Script", "Film"],
  plan: ["Idea", "Plan", "Film"],
  shots: ["Idea", "Film"],
} as const;

/** The one progress bar of the app. With `onPick`, the steps they already have open again. */
export function StepLine({ at, way = "talk", open, onPick, className = "" }: { at: number; way?: keyof typeof WAY; open?: boolean[]; onPick?: (i: number) => void; className?: string }) {
  return (
    <ol aria-label="Your steps" className={`flex gap-1.5 ${className}`}>
      {WAY[way].map((s, i) => {
        const look = `block w-full border-t-4 pt-1.5 text-left text-[13px] ${i <= at ? "border-pink-strong text-foreground" : "border-border text-muted-foreground"} ${i === at ? "font-bold" : "font-medium"}`;
        return (
          <li key={s} aria-current={i === at ? "step" : undefined} className="flex-1">
            {onPick ? (
              <button type="button" disabled={!open?.[i]} onClick={() => onPick(i)} className={`${look} min-h-11 pb-4`}>
                {s}
              </button>
            ) : (
              <span className={look}>{s}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
