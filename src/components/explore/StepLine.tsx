const STEPS = ["Pick", "Why", "Script", "Film"] as const;

/** Where they are on the way from a Reel they like to a Reel of their own. */
export function StepLine({ at, className = "" }: { at: 0 | 1 | 2 | 3; className?: string }) {
  return (
    <ol aria-label="Your steps" className={`flex gap-1.5 ${className}`}>
      {STEPS.map((s, i) => (
        <li key={s} aria-current={i === at ? "step" : undefined} className={`flex-1 border-t-4 pt-1.5 text-[12.5px] ${i <= at ? "border-pink-strong text-foreground" : "border-border text-muted-foreground"} ${i === at ? "font-bold" : "font-medium"}`}>
          {s}
        </li>
      ))}
    </ol>
  );
}
