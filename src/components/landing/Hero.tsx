import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Pause, Play } from "lucide-react";
import { HandleForm } from "@/components/explore/HandleForm";
import { useInView, useStill } from "@/components/landing/motion";
import { Cover } from "@/components/reel/Cover";
import { enterNiche, type WallReel } from "@/lib/explore";
import { fmtCount } from "@/lib/format";
import { logEvent } from "@/lib/landing";
import { SUPABASE_URL } from "@/lib/supabase";

const STEP_MS = 4500;

/**
 * The first covers, written into the page itself so they start loading before any code runs (same order as the database's list).
 * Pictures only: the numbers always come live.
 */
const FIRST: Pick<WallReel, "video_id" | "thumb">[] = ["4041812321587490479", "4055250106747117074", "4007694063158592196", "4042069577851826061", "3786673054937137477", "4031608952603739166"].map((id) => ({
  video_id: id,
  thumb: `${SUPABASE_URL}/storage/v1/object/public/reel-thumbs/small/${id}.jpg`,
}));

/** One idea, one box to fill in, and one real Reel at a time. */
export function Hero({ reels, onExplore }: { reels: WallReel[] | undefined; onExplore: () => void }) {
  const live = reels?.filter((r) => r.hero) ?? [];
  const covers = live.length ? live : FIRST;
  const n = covers.length;
  const still = useStill();
  const [ref, seen] = useInView<HTMLElement>(0.2);
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const navigate = useNavigate();
  const now = live[at % n];

  // Never move to a cover that hasn't arrived yet: on a slow phone it simply waits.
  const ready = useRef(new Set<string>());
  useEffect(() => {
    for (const r of reels ?? []) {
      if (!r.hero) continue;
      const img = new Image();
      img.onload = img.onerror = () => ready.current.add(r.thumb);
      img.src = r.thumb;
    }
  }, [reels]);
  const next = live[(at + 1) % n]?.thumb;
  useEffect(() => {
    if (!next || paused || still || !seen) return;
    const t = window.setInterval(() => {
      if (ready.current.has(next)) setAt((x) => (x + 1) % n);
    }, STEP_MS);
    return () => window.clearInterval(t);
  }, [n, next, paused, still, seen]);

  const openReel = () => {
    if (!now) return;
    logEvent("door_click", { door: "hero_reel", from: "hero" });
    enterNiche(now.niche);
    void navigate({ to: now.page === "style" ? "/style/$id" : "/reel/$id", params: { id: now.video_id } });
  };

  return (
    <section id="top" ref={ref} className="mx-auto grid w-full max-w-[1080px] items-center gap-10 px-5 pb-12 pt-8 sm:px-6 lg:min-h-[min(640px,calc(100svh-64px))] lg:grid-cols-2 lg:gap-12 lg:py-8">
      <div className="min-w-0">
        <h1 className="text-balance text-[38px] font-medium leading-[1.1] tracking-[-0.03em] sm:text-[54px]">See why small accounts get big views</h1>
        <p className="mt-5 max-w-[40ch] text-[17px] leading-relaxed text-dusk/75 sm:text-[18px]">Find a Reel that worked, learn what made it work, and make your own version.</p>
        <div id="handle-door" className="mt-8 max-w-[440px] scroll-mt-24">
          <HandleForm from="landing" pop button="Show my 3 Reels" />
        </div>
        <p className="mt-4 text-[15px] text-dusk/75">
          Free, no password.{" "}
          <button type="button" onClick={onExplore} className="min-h-11 text-dusk underline underline-offset-4">
            Explore without a handle
          </button>
        </p>
      </div>

      <div className="min-w-0">
        <div aria-hidden className="relative mx-auto h-[360px] w-full max-w-[540px] overflow-hidden mask-x-from-80% mask-x-to-100% sm:h-[430px]">
          {covers.map((r, i) => {
            // Where this cover sits: 0 in the middle, 1 and -1 faded beside it, the rest out of sight.
            const d = ((i - (at % n) + n + Math.floor(n / 2)) % n) - Math.floor(n / 2);
            const place = d === 0 ? "z-10 opacity-100" : Math.abs(d) === 1 ? "opacity-40" : "opacity-0";
            return (
              <div
                key={r.video_id}
                className={`absolute left-1/2 top-0 aspect-[9/16] h-full overflow-hidden rounded-[20px] bg-dusk/10 transition-[transform,opacity] duration-700 ease-out ${place}`}
                style={{ transform: `translateX(calc(-50% + ${Math.max(-2, Math.min(2, d)) * 90}%)) scale(${d === 0 ? 1 : 0.82})` }}
              >
                <Cover src={r.thumb} alt="" eager />
              </div>
            );
          })}
        </div>
        <div className="mx-auto mt-5 flex min-h-[52px] w-full max-w-[340px] items-center justify-between gap-4">
          {now && (
            <>
              <p key={now.video_id} className="min-w-0 animate-rise">
                <span className="block text-[19px] font-medium tracking-tight">{fmtCount(now.views)} views</span>
                <span className="block text-[15px] text-dusk/75">from {fmtCount(now.followers)} followers</span>
              </p>
              <span className="flex shrink-0 items-center gap-1">
                <button type="button" onClick={openReel} aria-label={`See why @${now.handle}'s Reel worked`} className="min-h-11 rounded-full border border-dusk/30 px-5 text-[15px] font-medium transition-colors hover:border-dusk">
                  See why
                </button>
                {!still && (
                  <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play the Reels" : "Pause the Reels"} className="grid size-11 place-items-center rounded-full text-dusk/65 hover:text-dusk">
                    {paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
                  </button>
                )}
              </span>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
