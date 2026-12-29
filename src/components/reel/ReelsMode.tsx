import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, ChevronUp, Heart, Lightbulb, Music2, Play, X } from "lucide-react";
import type { Feedback, FeedItem } from "@/lib/api";
import { fmtCount, fmtVsFollowers, isBreakout } from "@/lib/format";
import { igEmbedUrl } from "@/lib/igEmbed";
import { AgeBadge } from "./AgeBadge";
import { Cover } from "./Cover";
import { REACTIONS, SAVE_REACTION } from "./reactions";

interface Props {
  items: FeedItem[];
  /** Index of the Reel to open on (the tile that was tapped). */
  startAt?: number;
  onClose: () => void;
  onReact: (item: FeedItem, kind: Feedback) => void;
}

// Watching mode keeps the rail short: love, save for later, not my style.
const RAIL = [REACTIONS[0]!, { ...SAVE_REACTION, label: "Shoot later" }, REACTIONS[1]!];

/** Full-screen, swipe-through Reels mode. Not a modal trap, so toasts stay tappable. */
export function ReelsMode({ items, startAt = 0, onClose, onReact }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(startAt);
  const [settled, setSettled] = useState(-1);

  // Which Reel is on screen; after it stays ~0.5s, pre-load its player (and the next one's) behind the cover.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const onScroll = () => setActive(Math.round(el.scrollTop / Math.max(1, el.clientHeight)));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => setSettled(active), 500);
    return () => clearTimeout(t);
  }, [active]);

  useEffect(() => {
    const el = scroller.current;
    if (el && startAt > 0) el.scrollTo({ top: startAt * el.clientHeight, behavior: "instant" as ScrollBehavior });
    // Only on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Play breakouts" className="fixed inset-0 z-50 bg-black">
      <div className="relative mx-auto h-dvh w-full max-w-[430px]">
        <button
          ref={closeRef}
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute left-2 top-[calc(8px+env(safe-area-inset-top))] z-10 grid size-11 place-items-center rounded-full bg-scrim text-primary-foreground active:scale-90"
        >
          <X className="size-6" />
        </button>
        <div ref={scroller} className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto overscroll-contain" data-testid="reels-scroller">
          {items.map((item, i) => (
            <Slide key={item.video_id} item={item} eager={Math.abs(i - active) < 2} warm={settled >= 0 && (i === settled || i === settled + 1)} onReact={(k) => onReact(item, k)} />
          ))}
          {items.length === 0 && (
            <div className="grid h-full place-items-center px-8 text-center text-[15px] font-semibold text-primary-foreground">
              No more Reels here. Close to go back to your feed.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Slide({ item, eager, warm, onReact }: { item: FeedItem; eager: boolean; warm: boolean; onReact: (kind: Feedback) => void }) {
  const [burst, setBurst] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [mounted, setMounted] = useState(false);
  // Once warmed, keep the player mounted so scrolling back is instant too.
  useEffect(() => {
    if (warm) setMounted(true);
  }, [warm]);
  const [more, setMore] = useState(false);
  const lastTap = useRef(0);
  const embed = igEmbedUrl(item.link);
  const loved = item.mine.includes("love");
  const breakout = isBreakout(item.reach_x);

  const tap = () => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      setBurst((b) => b + 1);
      if (!loved) onReact("love");
      lastTap.current = 0;
    } else lastTap.current = now;
  };

  return (
    <section className="relative h-dvh snap-start snap-always overflow-hidden" data-testid="reel-slide" aria-label={`Reel by @${item.handle}`}>
      {/* Double-tap anywhere on the cover to love it; the heart button does the same for keyboards. */}
      {embed && (mounted || playing) && (
        <iframe
          src={embed}
          title={`Reel by @${item.handle}`}
          onLoad={() => setLoaded(true)}
          className={`absolute inset-x-0 top-12 bottom-40 w-full bg-black transition-opacity ${playing && loaded ? "opacity-100" : "pointer-events-none opacity-0"}`}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          tabIndex={playing ? 0 : -1}
          aria-hidden={!playing}
        />
      )}
      {!(playing && loaded) && (
        <div className="absolute inset-0" onClick={tap}>
          <Cover src={item.thumbnail_url} alt={`Cover of a Reel by @${item.handle}`} eager={eager} />
          {embed && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPlaying(true);
              }}
              aria-label={`Play the Reel by @${item.handle}`}
              disabled={playing}
              className="absolute left-1/2 top-[40%] grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm active:scale-95"
            >
              {playing ? (
                <span className="size-7 animate-spin rounded-full border-[3px] border-white/40 border-t-white" aria-label="Loading" />
              ) : (
                <Play className="ml-1 size-8 fill-white" aria-hidden />
              )}
            </button>
          )}
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-black/90 via-black/40 to-transparent" />
      {burst > 0 && (
        <span key={burst} className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
          <Heart className="size-28 animate-heart-burst fill-primary-foreground text-primary-foreground drop-shadow-lg" />
        </span>
      )}

      <div className="absolute bottom-[calc(16px+env(safe-area-inset-bottom))] left-3 right-[72px] text-primary-foreground">
        <AgeBadge postedAt={item.posted_at} className="mb-1" />
        <p className="truncate text-[15px] font-bold drop-shadow">@{item.handle}</p>
        {item.song && (
          <p className="flex items-center gap-1 text-[13px] font-medium drop-shadow" data-testid="slide-song">
            <Music2 className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{item.song}</span>
          </p>
        )}
        <button
          type="button"
          onClick={() => setMore((m) => !m)}
          aria-expanded={more}
          className="mt-2 block w-full rounded-2xl bg-black/55 p-3 text-left backdrop-blur-md active:scale-[0.99]"
        >
          <span className="flex items-center gap-2">
            {item.reach_x != null && (
              <span className={`rounded-md px-1.5 py-0.5 text-[14px] font-extrabold tabular-nums ${breakout ? "bg-opportunity-strong" : "bg-scrim"}`}>{fmtVsFollowers(item.reach_x)}</span>
            )}
            <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold tabular-nums">
              {item.followers != null && <>{fmtCount(item.followers)} followers</>}
              {item.views != null && <> → {fmtCount(item.views)} views</>}
              {item.too_new_to_judge && <> · too new to judge</>}
            </span>
            <ChevronUp className={`size-4 shrink-0 transition-transform ${more ? "" : "rotate-180"}`} aria-hidden />
          </span>
          {!more && (item.one_line || item.top_reasons[0]) && <span className="mt-1.5 line-clamp-2 block text-[13px] leading-snug">{item.one_line ?? item.top_reasons[0]}</span>}
          {more && (
            <span className="mt-2 block">
              <span className="block text-[12px] font-bold uppercase tracking-wide opacity-80">Why it broke out</span>
              <span className="mt-1 block space-y-1">
                {(item.top_reasons.length ? item.top_reasons : item.one_line ? [item.one_line] : []).slice(0, 4).map((r) => (
                  <span key={r} className="flex gap-1.5 text-[13px] leading-snug">
                    <Check className="mt-0.5 size-4 shrink-0 text-opportunity" aria-hidden />
                    {r}
                  </span>
                ))}
              </span>
            </span>
          )}
        </button>
        {more && (
          <Link to="/reel/$id" params={{ id: item.video_id }} className="mt-2 flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary-foreground text-[14px] font-bold text-foreground">
            See the full story <ArrowRight className="size-4" aria-hidden />
          </Link>
        )}
      </div>

      <div className="absolute bottom-[calc(16px+env(safe-area-inset-bottom))] right-2 flex w-[60px] flex-col items-center gap-2 text-primary-foreground">
        {RAIL.map(({ id, label, Icon, count }) => {
          const on = item.mine.includes(id);
          const n = count ? item.counts[count] : 0;
          return (
            <button
              key={id}
              type="button"
              aria-label={label}
              aria-pressed={on}
              onClick={() => onReact(id)}
              className="flex min-h-11 w-full flex-col items-center justify-center gap-0.5 active:scale-90"
            >
              <Icon
                key={on ? "on" : "off"}
                className={`size-7 drop-shadow ${on ? "animate-pop" : ""} ${on && id === "love" ? "fill-ig-pink text-ig-pink" : on ? "fill-current" : ""}`}
                aria-hidden
              />
              <span className="text-[10px] font-semibold leading-tight tabular-nums drop-shadow">{count && n > 0 ? fmtCount(n) : label}</span>
            </button>
          );
        })}
        <Link
          to="/reel/$id"
          params={{ id: item.video_id }}
          aria-label="Why this Reel worked"
          className="flex min-h-11 w-full flex-col items-center justify-center gap-0.5 active:scale-90"
        >
          <Lightbulb className="size-7 drop-shadow" aria-hidden />
          <span className="text-[10px] font-semibold drop-shadow">Why</span>
        </Link>
      </div>
    </section>
  );
}
