import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Cover } from "@/components/reel/Cover";
import { useOpenNiche } from "@/components/landing/Hero";
import { APP_NICHES, type LandingWall } from "@/lib/explore";

const FAN = ["-rotate-[9deg] -translate-x-[44%] translate-y-[5%] group-hover:-translate-x-[54%] group-hover:-rotate-[13deg]", "rotate-[9deg] translate-x-[44%] translate-y-[5%] group-hover:translate-x-[54%] group-hover:rotate-[13deg]", "z-10 group-hover:-translate-y-[3%]"];

/** Five niches as piles of real Reels. Swipe, use the arrows, or tap one to start. */
export function NicheCarousel({ wall }: { wall: LandingWall | undefined }) {
  const row = useRef<HTMLUListElement>(null);
  const openNiche = useOpenNiche();
  const by = (dir: 1 | -1) => row.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  return (
    <section aria-labelledby="niche-h" className="overflow-hidden bg-pop-orange py-16 text-pop-ink sm:py-20">
      <div className="mx-auto flex w-full max-w-[1240px] items-end justify-between gap-4 px-5 sm:px-6">
        <h2 id="niche-h" className="type-wide text-[38px] sm:text-[60px]">
          What do you make?
        </h2>
        <div className="hidden shrink-0 gap-2 sm:flex">
          <button type="button" onClick={() => by(-1)} aria-label="Back" className="grid size-12 place-items-center rounded-full border-2 border-pop-ink">
            <ChevronLeft className="size-6" aria-hidden />
          </button>
          <button type="button" onClick={() => by(1)} aria-label="More" className="grid size-12 place-items-center rounded-full bg-pop-ink text-white">
            <ChevronRight className="size-6" aria-hidden />
          </button>
        </div>
      </div>
      <ul ref={row} className="no-scrollbar mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-[var(--edge)] px-[var(--edge)] pb-2 [--edge:20px] sm:gap-5 sm:[--edge:max(24px,calc((100vw-1240px)/2+24px))]">
        {APP_NICHES.map((n) => {
          // Three covers from three different creators, best-known first; the last one lies on top.
          const seen = new Set<string>();
          const covers = (wall?.reels ?? []).filter((r) => r.niche === n.id && !seen.has(r.handle) && seen.add(r.handle)).slice(0, 3).reverse();
          const c = wall?.niches[n.id];
          return (
            <li key={n.id} className="w-[270px] shrink-0 snap-start sm:w-[310px]">
              <button type="button" onClick={() => openNiche(n.id)} className="group flex h-[400px] w-full flex-col rounded-[28px] bg-white p-5 text-left outline-offset-4 transition-transform active:scale-[0.98] sm:h-[424px]">
                <span aria-hidden className="relative mt-3 block flex-1">
                  {covers.map((r, i) => (
                    <span key={r.video_id} className={`absolute inset-y-0 left-1/2 -ml-[62px] h-[220px] w-[124px] sm:-ml-[67px] sm:h-[238px] sm:w-[134px] overflow-hidden rounded-2xl ring-4 ring-white transition-transform duration-300 ${FAN[covers.length === 3 ? i : 2]}`}>
                      <Cover src={r.thumb} alt="" />
                    </span>
                  ))}
                </span>
                <span className="type-wide block text-[32px] sm:text-[38px]">{n.label}</span>
                <span className="mt-1.5 block min-h-5 text-[15px] font-medium">{c ? `${c.reels} Reels from ${c.creators} creators` : ""}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
