import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Heart, Lightbulb, Music2, X } from "lucide-react";
import type { Feedback, FeedItem } from "@/lib/api";
import { fmtCount, fmtReach, isBreakout } from "@/lib/format";
import { Cover } from "./Cover";
import { REACTIONS, SAVE_REACTION } from "./reactions";

interface Props {
  items: FeedItem[];
  onClose: () => void;
  onReact: (item: FeedItem, kind: Feedback) => void;
}

const RAIL = [...REACTIONS, SAVE_REACTION];

/** Full-screen, swipe-through Reels mode. Not a modal trap, so toasts stay tappable. */
export function ReelsMode({ items, onClose, onReact }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);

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
        <div className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto overscroll-contain" data-testid="reels-scroller">
          {items.map((item, i) => (
            <Slide key={item.video_id} item={item} eager={i < 2} onReact={(k) => onReact(item, k)} />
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

function Slide({ item, eager, onReact }: { item: FeedItem; eager: boolean; onReact: (kind: Feedback) => void }) {
  const [burst, setBurst] = useState(0);
  const lastTap = useRef(0);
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
      <div className="absolute inset-0" onClick={tap}>
        <Cover src={item.thumbnail_url} alt={`Cover of a Reel by @${item.handle}`} eager={eager} />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-black/90 via-black/40 to-transparent" />
      {burst > 0 && (
        <span key={burst} className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
          <Heart className="size-28 animate-heart-burst fill-primary-foreground text-primary-foreground drop-shadow-lg" />
        </span>
      )}

      <div className="pointer-events-none absolute bottom-[calc(20px+env(safe-area-inset-bottom))] left-4 right-[76px] text-primary-foreground">
        {item.reach_x != null && (
          <p className={`mb-2 inline-block origin-left -rotate-3 rounded-lg px-2.5 py-1 text-[34px] font-extrabold leading-none tabular-nums ${breakout ? "bg-opportunity-strong" : "bg-scrim"}`}>
            {fmtReach(item.reach_x)}
          </p>
        )}
        <p className="truncate text-[15px] font-bold">@{item.handle}</p>
        {item.song && (
          <p className="flex items-center gap-1 text-[13px] font-medium" data-testid="slide-song">
            <Music2 className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{item.song}</span>
          </p>
        )}
        <p className="text-[12px] font-medium tabular-nums opacity-90">
          {item.views != null && <>{fmtCount(item.views)} views</>}
          {item.followers != null && <> · {fmtCount(item.followers)} followers</>}
          {item.too_new_to_judge && <> · Too new to judge</>}
          {item.still_climbing && <> · Still climbing</>}
        </p>
        {item.one_line && <p className="mt-1.5 line-clamp-2 text-[13px] leading-snug">{item.one_line}</p>}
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
