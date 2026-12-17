import { useEffect, useRef, useState, type ReactNode } from "react";
import { ExternalLink, Play } from "lucide-react";
import { igEmbedUrl, igMeasuredHeight } from "@/lib/igEmbed";

/**
 * Plays a public Reel inside Riyaz with Instagram's official embed. Nothing loads until the person taps play
 * (the embed is heavy on phones). If the Reel can't be embedded (deleted / private), "Open on Instagram" stays below.
 * `poster` is what shows before play (usually the cover + badges); the iframe replaces it at full width.
 */
export function ReelPlayer({
  link,
  handle,
  poster,
  className = "",
  showOpenLink = true,
  onPlay,
}: {
  link: string | null | undefined;
  handle: string;
  poster: ReactNode;
  className?: string;
  showOpenLink?: boolean;
  onPlay?: () => void;
}) {
  const src = igEmbedUrl(link);
  const [playing, setPlaying] = useState(false);
  const [height, setHeight] = useState(640);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!playing) return;
    const onMsg = (e: MessageEvent) => {
      let host = "";
      try {
        host = new URL(e.origin).hostname;
      } catch {
        return;
      }
      if (!/(^|\.)instagram\.com$/.test(host)) return;
      if (frame.current && e.source !== frame.current.contentWindow) return;
      const h = igMeasuredHeight(e.data);
      if (h) setHeight(h);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [playing]);

  return (
    <div className={className}>
      {playing && src ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <iframe
            ref={frame}
            src={src}
            title={`Reel by @${handle}`}
            className="block w-full"
            style={{ height }}
            allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"
            allowFullScreen
            loading="eager"
          />
        </div>
      ) : (
        <div className="relative">
          {poster}
          {src && (
            <button
              type="button"
              onClick={() => {
                setPlaying(true);
                onPlay?.();
              }}
              aria-label={`Play the Reel by @${handle} here`}
              className="absolute inset-0 grid place-items-center"
            >
              <span className="grid size-14 place-items-center rounded-full bg-black/55 text-white shadow-lg backdrop-blur-sm transition-transform active:scale-95">
                <Play className="ml-0.5 size-7 fill-white" aria-hidden />
              </span>
            </button>
          )}
        </div>
      )}
      {showOpenLink && link && (
        <a href={link} target="_blank" rel="noreferrer" className="mx-auto mt-1 flex min-h-10 w-fit items-center gap-1 text-[12.5px] font-semibold text-muted-foreground">
          {playing ? "Doesn't play? Open on Instagram" : "Open on Instagram"} <ExternalLink className="size-3.5" aria-hidden />
        </a>
      )}
    </div>
  );
}
