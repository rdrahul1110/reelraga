import { useState } from "react";
import { PlayCircle, Target } from "lucide-react";
import type { SongHook } from "@/lib/api";
import { bestPartLine } from "@/lib/format";

/** "Sing the chorus · 1:56–2:20 in the original · 5 of 5 creators sing this part" + play just that part. */
export function BestPart({ hook, title, className = "" }: { hook: SongHook | null | undefined; title: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const b = bestPartLine(hook);
  if (!b || !hook) return null;
  const canPlay = Boolean(hook.youtube_id && hook.start_sec != null && hook.end_sec != null);
  return (
    <div className={`rounded-lg bg-primary-soft px-2.5 py-2 ${className}`}>
      <div className="flex items-start gap-2">
        <Target className="mt-0.5 size-4 shrink-0 text-primary-strong" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold leading-tight text-primary-strong">Best part to sing: {b.line.replace(/^Sing /, "")}</p>
          {b.detail && <p className="mt-0.5 text-[11.5px] leading-snug text-foreground/75">{b.detail}</p>}
        </div>
        {canPlay && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-card px-2.5 text-[12px] font-bold text-primary-strong"
          >
            <PlayCircle className="size-3.5" aria-hidden /> {open ? "Close" : "Play it"}
          </button>
        )}
      </div>
      {open && canPlay && (
        <div className="mt-2 overflow-hidden rounded-md bg-black">
          <div className="relative aspect-video">
            <iframe
              className="absolute inset-0 size-full"
              src={`https://www.youtube-nocookie.com/embed/${hook.youtube_id}?start=${hook.start_sec}&end=${hook.end_sec}&autoplay=1&rel=0&playsinline=1`}
              title={`The best part of ${title} to sing`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  );
}
