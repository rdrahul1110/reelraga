import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Pause, Play } from "lucide-react";
import { HandleForm } from "@/components/explore/HandleForm";
import { useInView, useStill } from "@/components/landing/motion";
import { Cover } from "@/components/reel/Cover";
import { APP_NICHES, enterNiche, type WallReel } from "@/lib/explore";
import { fmtCount } from "@/lib/format";
import { logEvent, type AppNiche } from "@/lib/landing";
import { SUPABASE_URL } from "@/lib/supabase";

const STEP_MS = 3600;

/**
 * The first covers, written into the page itself so they start loading before any code runs (same order as the database's list).
 * Pictures only: the numbers always come live, and these are replaced as soon as they do.
 */
const FIRST: WallReel[] = (
  "4055250106747117074 3786673054937137477 4041812321587490479 4042069577851826061 4031608952603739166 4007694063158592196 " +
  "4054893451902953566 4051228702112743597 4047524533271144214 4029538326254902225 4051117498287152069 4045817522791186716 " +
  "3983859405847331594 4051689279423029427 4037526051789327463 4055913521357453821 4051384778991403896 4041821307258124265"
)
  .split(" ")
  .map((id, i) => ({ video_id: id, handle: "", niche: "fitness", page: "style", views: 0, followers: 0, hero: i < 6, thumb: `${SUPABASE_URL}/storage/v1/object/public/reel-thumbs/small/${id}.jpg` }));

/** A number whose digits roll in from below each time it changes. */
function Roll({ text }: { text: string }) {
  return (
    <span className="inline-flex overflow-hidden pb-[0.06em] tabular-nums">
      {[...text].map((c, i) => (
        <span key={`${text}-${i}`} className="inline-block" style={{ animation: `roll-in 0.5s cubic-bezier(0.2,0.9,0.25,1) ${i * 45}ms both` }}>
          {c}
        </span>
      ))}
    </span>
  );
}

export function useOpenNiche() {
  const navigate = useNavigate();
  return useCallback(
    (n: AppNiche) => {
      logEvent("niche_tap", { niche: n });
      enterNiche(n);
      void navigate({ to: "/explore" });
    },
    [navigate],
  );
}

/**
 * A small feed that swipes itself up, one Reel at a time, the way people really watch.
 * The middle column holds the featured Reel; the columns beside it slide the other way.
 */
function SwipingFeed({ heroes, sides, pos, slide, onSettled }: { heroes: WallReel[]; sides: WallReel[]; pos: number; slide: boolean; onSettled: () => void }) {
  const n = heroes.length;
  const around = [heroes[(n - 2) % n]!, heroes[n - 1]!, ...heroes, heroes[0]!, heroes[1 % n]!];
  const half = Math.min(n, Math.floor(sides.length / 2));
  const left = sides.slice(0, half);
  const right = sides.slice(half, half * 2);
  const move = slide ? "transform 0.75s cubic-bezier(0.3,0.9,0.25,1)" : "none";
  const cell = "h-[var(--h)] w-[var(--w)] shrink-0 overflow-hidden rounded-[18px] bg-pop-ink/20";
  const col = "flex flex-col gap-[var(--g)] will-change-transform";
  // Side columns repeat exactly after n steps, so the jump back to the start can't be seen.
  const side = (list: WallReel[], dir: 1 | -1) => (
    <div className={col} style={{ transition: move, transform: `translateY(calc((var(--h) + var(--g)) * ${dir === 1 ? pos * (half / n) - half : -pos * (half / n)}))` }}>
      {[...list, ...list, ...list].map((r, i) => (
        <div key={i} className={cell}>
          <Cover src={r.thumb} alt="" eager={i < half * 2} />
        </div>
      ))}
    </div>
  );
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 flex justify-center gap-[var(--g)] overflow-hidden lg:rotate-[4deg] lg:scale-[1.12]">
      <div className="-mt-[calc(var(--h)*0.2)]">{side(left, 1)}</div>
      <div className="mt-[calc((var(--box)-var(--h))/2)]">
        <div
          className={col}
          style={{ transition: move, transform: `translateY(calc((var(--h) + var(--g)) * ${-(pos + 2)}))` }}
          onTransitionEnd={(e) => e.target === e.currentTarget && onSettled()}
        >
          {around.map((r, i) => {
            const on = i === pos + 2;
            return (
              <div key={i} className={`${cell} ${on ? "ring-[5px] ring-white" : ""}`}>
                <Cover src={r.thumb} alt="" eager />
              </div>
            );
          })}
        </div>
      </div>
      <div className="-mt-[calc(var(--h)*0.55)]">{side(right, -1)}</div>
    </div>
  );
}

export function Hero({ reels }: { reels: WallReel[] | undefined }) {
  const live = Boolean(reels?.length);
  const shown = live ? reels! : FIRST;
  const heroes = shown.filter((r) => r.hero);
  const sides = shown.filter((r) => !r.hero);
  const n = heroes.length;
  const still = useStill();
  const [ref, seen] = useInView<HTMLElement>(0.2);
  const [pos, setPos] = useState(0);
  const [slide, setSlide] = useState(true);
  const [paused, setPaused] = useState(false);
  const navigate = useNavigate();
  const openNiche = useOpenNiche();
  const now = live && n ? heroes[pos % n] : undefined;

  // Never swipe to a cover that hasn't arrived yet: on a slow phone the feed simply waits for it.
  const ready = useRef(new Set<string>());
  useEffect(() => {
    for (const r of reels ?? []) {
      if (!r.hero) continue;
      const img = new Image();
      img.onload = img.onerror = () => ready.current.add(r.thumb);
      img.src = r.thumb;
    }
  }, [reels]);
  const next = n ? heroes[(pos + 1) % n]?.thumb : undefined;

  useEffect(() => {
    if (!live || !n || paused || still || !seen) return;
    const t = window.setInterval(() => {
      if (next && !ready.current.has(next)) return;
      setSlide(true);
      setPos((p) => (p >= n ? 0 : p + 1));
    }, STEP_MS);
    return () => window.clearInterval(t);
  }, [live, n, next, paused, still, seen]);

  const openReel = () => {
    if (!now) return;
    logEvent("door_click", { door: "hero_reel", from: "hero" });
    enterNiche(now.niche);
    void navigate({ to: now.page === "style" ? "/style/$id" : "/reel/$id", params: { id: now.video_id } });
  };

  return (
    <section id="top" ref={ref} className="relative overflow-hidden bg-pop-pink text-pop-ink">
      <div className="mx-auto grid w-full max-w-[1240px] lg:min-h-[min(660px,calc(100svh-64px))] lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:gap-10">
        <div className="relative z-10 min-w-0 px-5 pt-5 sm:px-6 lg:self-end lg:pt-6">
          <h1>
            <span className="sr-only">Small accounts. Big views. See how they did it, then make your own Reel.</span>
            <span aria-hidden className="block">
              <span className="type-wide flex items-baseline gap-[0.28em] whitespace-nowrap text-[30px] sm:text-[42px]">
                {now ? <Roll text={fmtCount(now.followers)} /> : <span>Small</span>} {now ? "followers." : "account."}
              </span>
              <span className="type-wide mt-1 flex items-baseline gap-[0.12em] whitespace-nowrap">
                <span className="text-[min(17.6vw,92px)] leading-[0.9] sm:text-[124px] lg:text-[clamp(90px,9.3vw,121px)]">{now ? <Roll text={fmtCount(now.views)} /> : "Wild"}</span>
                <span className="text-[min(6.2vw,30px)] sm:text-[42px] lg:text-[clamp(32px,3.2vw,40px)]">views.</span>
              </span>
            </span>
          </h1>
          <p className="mt-3 max-w-[30ch] text-[18px] font-semibold leading-snug sm:text-[21px]">One Reel did that. See why it worked, then make your own.</p>
        </div>

        <div className="relative mt-5 h-[var(--box)] [--box:286px] [--g:10px] [--h:235px] [--w:132px] sm:max-lg:[--box:430px] sm:max-lg:[--h:356px] sm:max-lg:[--w:200px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:h-auto lg:[--box:min(660px,calc(100svh-64px))] lg:[--g:16px] lg:[--h:384px] lg:[--w:216px]">
          {n > 1 && sides.length >= 2 && (
            <SwipingFeed
              heroes={heroes}
              sides={sides}
              pos={pos}
              slide={slide}
              onSettled={() => {
                if (pos !== n) return;
                setSlide(false);
                setPos(0);
              }}
            />
          )}
          {now && (
            <div className="absolute inset-x-0 bottom-3 z-10 flex items-center justify-center gap-2 lg:bottom-9">
              <button type="button" onClick={openReel} className="min-h-12 rounded-full bg-white px-5 text-[15px] font-bold text-pop-ink outline-offset-2 transition-transform hover:scale-[1.03] active:scale-[0.98]">
                <span className="sm:hidden">See why it took off</span>
                <span className="hidden sm:inline">See why @{now.handle} took off</span>
              </button>
              {!still && (
                <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play the Reels" : "Pause the Reels"} className="grid size-12 shrink-0 place-items-center rounded-full bg-pop-ink text-white">
                  {paused ? <Play className="size-5 fill-current" aria-hidden /> : <Pause className="size-5 fill-current" aria-hidden />}
                </button>
              )}
            </div>
          )}
        </div>

        <div id="start" className="relative z-10 min-w-0 scroll-mt-20 px-5 pb-9 pt-6 sm:px-6 lg:self-start lg:pb-7 lg:pt-5">
          <div id="handle-door" className="max-w-[520px]">
            <HandleForm from="landing" pop />
          </div>
          <div id="explore" className="mt-3">
            <p className="text-[15px] font-semibold">No handle? Pick what you make.</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {APP_NICHES.map((x) => (
                <button key={x.id} type="button" onClick={() => openNiche(x.id)} className="min-h-11 rounded-full border-2 border-pop-ink px-4 text-[15px] font-bold transition-colors hover:bg-pop-ink hover:text-white active:scale-[0.98]">
                  {x.label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[14px] font-medium">Free. No sign-up, and we never ask for your password.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
