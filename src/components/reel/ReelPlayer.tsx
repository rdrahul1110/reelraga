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
  instagramOnly = false,
}: {
  link: string | null | undefined;
  handle: string;
  poster: ReactNode;
  className?: string;
  showOpenLink?: boolean;
  onPlay?: () => void;
  /** Licensed-song Reels can't play outside Instagram: ▶ opens Instagram instead of an embed that dead-ends. */
  instagramOnly?: boolean;
}) {
  const src = igEmbedUrl(link);
  const [playing, setPlaying] = useState(false);
  const [height, setHeight] = useState(640);
  const [loaded, setLoaded] = useState(false);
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
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
          {!loaded && (
            <div className="absolute inset-0 z-10 grid place-items-center bg-card" aria-label="Loading the Reel">
              <span className="size-8 animate-spin rounded-full border-[3px] border-border border-t-primary" />
            </div>
          )}
          <iframe
            ref={frame}
            onLoad={() => setLoaded(true)}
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
          {instagramOnly && link ? (
            <a
              href={link}
              target="_blank"
              rel="noreferrer"
              onClick={() => onPlay?.()}
              aria-label={`Watch the Reel by @${handle} on Instagram`}
              className="absolute inset-0 grid place-items-center"
            >
              <span className="grid justify-items-center gap-2">
                <span className="grid size-14 place-items-center rounded-full bg-black/55 text-white shadow-lg backdrop-blur-sm">
                  <Play className="ml-0.5 size-7 fill-white" aria-hidden />
                </span>
                <span className="rounded-full bg-black/60 px-3 py-1 text-[12px] font-semibold text-white">Plays on Instagram · licensed song</span>
              </span>
            </a>
          ) : src && (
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
      {playing && link ? (
        <div className="mt-2 rounded-xl bg-secondary px-3 py-2.5">
          <p className="text-[12.5px] leading-snug text-muted-foreground">
            Only a white box with "View more on Instagram"? Instagram doesn't let some Reels play outside its app, usually ones that use a licensed song.
          </p>
          <a href={link} target="_blank" rel="noreferrer" className="mt-2 flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-card text-[13px] font-bold text-foreground">
            Watch it on Instagram <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>
      ) : (
        showOpenLink &&
        link && (
          <a href={link} target="_blank" rel="noreferrer" className="mx-auto mt-1 flex min-h-10 w-fit items-center gap-1 text-[12.5px] font-semibold text-muted-foreground">
            Open on Instagram <ExternalLink className="size-3.5" aria-hidden />
          </a>
        )
      )}
    </div>
  );
}
