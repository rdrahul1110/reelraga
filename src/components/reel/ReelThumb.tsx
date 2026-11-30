import { Play } from "lucide-react";
import type { Video } from "@/data/mockData";
import { fmtCount, fmtDuration } from "@/lib/discovery";
import { THUMBS } from "./thumbs";

export function ReelThumb({ video, className = "w-[112px]", eager = false }: { video: Video; className?: string; eager?: boolean }) {
  return (
    <div className={`relative aspect-[9/16] shrink-0 overflow-hidden rounded-xl bg-secondary ${className}`}>
      <img
        src={THUMBS[video.thumbnail]}
        alt={`@${video.handle} singing ${video.song}`}
        width={608}
        height={1088}
        loading={eager ? "eager" : "lazy"}
        className="size-full object-cover"
      />
      <div className="absolute inset-0 bg-linear-to-t from-scrim via-transparent to-transparent" />
      <span className="absolute right-1.5 top-1.5 rounded-md bg-scrim px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-primary-foreground">
        {fmtDuration(video.duration_sec)}
      </span>
      <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 text-[11px] font-semibold tabular-nums text-primary-foreground">
        <Play className="size-3 fill-current" />
        {fmtCount(video.views)}
      </span>
    </div>
  );
}
