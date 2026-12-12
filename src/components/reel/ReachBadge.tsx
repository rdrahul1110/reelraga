import { breakoutLabel, fmtReach, isBreakout } from "@/lib/format";

interface Props {
  reach: number | null;
  tooNew?: boolean;
  climbing?: boolean;
  /** Professional artist (concerts, own releases): shown, but kept out of the stats. */
  artist?: boolean;
}

const pill = "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums leading-4";

/** Reach pill for covers: green when it broke out, grey otherwise. */
export function ReachBadge({ reach, tooNew = false, climbing = false, artist = false }: Props) {
  return (
    <span className="flex flex-wrap items-center gap-1">
      {reach != null && (
        <span className={`${pill} ${isBreakout(reach) ? "bg-opportunity-strong text-primary-foreground" : "bg-scrim text-primary-foreground"}`}>
          {tooNew ? fmtReach(reach) : `${breakoutLabel(reach)} · ${fmtReach(reach)}`}
        </span>
      )}
      {tooNew && <span className={`${pill} bg-scrim font-semibold text-primary-foreground`}>Too new</span>}
      {artist && <span className={`${pill} bg-ink font-semibold text-ink-foreground`}>Artist</span>}
      {climbing && <span className={`${pill} bg-rising-strong font-semibold text-primary-foreground`}>Still climbing</span>}
    </span>
  );
}
