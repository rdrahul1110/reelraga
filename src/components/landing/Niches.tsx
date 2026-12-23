import { useNavigate } from "@tanstack/react-router";
import { Cover } from "@/components/reel/Cover";
import { APP_NICHES, enterNiche, type LandingWall } from "@/lib/explore";
import { logEvent } from "@/lib/landing";

/** The way in without a handle: five niches, one cover each. Swipes sideways on a phone. */
export function Niches({ wall }: { wall: LandingWall | undefined }) {
  const navigate = useNavigate();
  return (
    <section id="explore" aria-labelledby="niche-h" className="mx-auto w-full max-w-[1080px] scroll-mt-16 py-12 sm:py-16">
      <h2 id="niche-h" className="px-5 text-center text-[28px] font-medium leading-tight tracking-[-0.025em] sm:px-6 sm:text-[38px]">
        What do you make?
      </h2>
      <ul className="no-scrollbar mt-8 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 pb-1 sm:grid sm:grid-cols-5 sm:gap-5 sm:px-6">
        {APP_NICHES.map((n) => {
          const cover = wall?.reels.find((r) => r.niche === n.id && !r.hero);
          const c = wall?.niches[n.id];
          return (
            <li key={n.id} className="w-[42%] shrink-0 snap-start sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  logEvent("niche_tap", { niche: n.id });
                  enterNiche(n.id);
                  void navigate({ to: "/explore" });
                }}
                className="group block w-full rounded-[18px] text-left outline-offset-4"
              >
                <span className="block aspect-[3/4] overflow-hidden rounded-[18px] bg-dusk/5">
                  {cover && (
                    <span className="block size-full transition-transform duration-500 group-hover:scale-[1.04]">
                      <Cover src={cover.thumb} alt="" />
                    </span>
                  )}
                </span>
                <span className="mt-3 block text-[17px] font-medium tracking-tight">{n.label}</span>
                <span className="block min-h-6 text-[15px] text-dusk/75">{c ? `${c.reels} Reels` : ""}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
