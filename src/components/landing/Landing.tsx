import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { LogoMark } from "@/components/app/Logo";
import { HandleForm } from "@/components/explore/HandleForm";
import { GuessGame } from "@/components/landing/GuessGame";
import { Hero } from "@/components/landing/Hero";
import { LinesBand } from "@/components/landing/LinesBand";
import { NicheCarousel } from "@/components/landing/NicheCarousel";
import { StoryDemo } from "@/components/landing/StoryDemo";
import { useInView } from "@/components/landing/motion";
import { Cover } from "@/components/reel/Cover";
import { landingWallQuery, type WallReel } from "@/lib/explore";
import { logEvent } from "@/lib/landing";

const wrap = "mx-auto w-full max-w-[1240px] px-5 sm:px-6";

const FAQS = [
  { q: "Do I have to share my Instagram?", a: "No. Reels, scripts and shot lists all work without it. Your handle only helps us choose for you, and we never ask for your password." },
  { q: "What do you see when I type my handle?", a: "Only what anyone can see: your followers, captions and views. It works for Creator and Business accounts. We keep the numbers, not your captions." },
  { q: "What if you don't cover my niche?", a: "We'll tell you. Today we cover fitness, fashion, GRWM, singing and guitar." },
  { q: "Is it free?", a: "Yes. Scripts have a daily limit while we're small." },
  { q: "Will my Reel go viral?", a: "Nobody can promise that. We show what worked for others, so your next Reel starts from something real." },
];

/** Scrolls to one of the two ways in and puts the cursor on its first control. */
function goTo(id: "explore" | "handle-door", from: string) {
  logEvent("door_click", { door: id === "explore" ? "explore" : "handle", from });
  const el = document.getElementById(id);
  if (!el) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
  el.querySelector<HTMLElement>("input, button")?.focus({ preventScroll: true });
}

/** A slow row of real covers behind the last section. */
function CoverRow({ reels, back = false }: { reels: WallReel[]; back?: boolean }) {
  return (
    <div className="marquee-row flex w-max" style={{ ["--marquee-time" as string]: `${reels.length * 7}s`, animationDirection: back ? "reverse" : "normal" }}>
      {[...reels, ...reels].map((r, i) => (
        <span key={i} className="mr-3 block h-[213px] w-[120px] shrink-0 overflow-hidden rounded-2xl sm:mr-4 sm:h-[284px] sm:w-[160px]">
          <Cover src={r.thumb} alt="" />
        </span>
      ))}
    </div>
  );
}

export function Landing() {
  const { data: wall } = useQuery(landingWallQuery);
  useEffect(() => logEvent("hero_view", { page: "v3" }), []);
  const [startRef, startSeen] = useInView<HTMLDivElement>(0);
  const [gameRef, gameSeen] = useInView<HTMLDivElement>(0);
  const [endRef, endSeen] = useInView<HTMLElement>(0);
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    const on = () => setMoved(window.scrollY > 500);
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const reels = wall?.reels ?? [];

  return (
    <div className="min-h-screen bg-white text-pop-ink [&_:focus-visible]:outline-3 [&_:focus-visible]:outline-current">
      <header className="sticky top-0 z-40 bg-pop-ink text-white">
        <div className={`${wrap} flex h-16 items-center justify-between gap-4`}>
          <a href="#top" className="flex items-center gap-2.5">
            <LogoMark className="size-8" />
            <span className="type-wide text-[20px]">Riyaz.ai</span>
          </a>
          <nav aria-label="Page sections" className="flex items-center gap-1 sm:gap-3">
            <a href="#game" className="hidden min-h-11 items-center px-2 text-[15px] font-semibold sm:inline-flex">
              Play
            </a>
            <a href="#how" className="inline-flex min-h-11 items-center px-2 text-[15px] font-semibold">
              How it works
            </a>
            <a href="#questions" className="hidden min-h-11 items-center px-2 text-[15px] font-semibold sm:inline-flex">
              Questions
            </a>
            <button type="button" onClick={() => goTo("handle-door", "header")} className="ml-1 hidden min-h-11 rounded-full bg-pop-pink px-5 text-[15px] font-bold text-pop-ink sm:block">
              Start free
            </button>
          </nav>
        </div>
      </header>

      <main>
        <div ref={startRef}>
          <Hero reels={wall?.reels} />
        </div>
        <LinesBand />
        <div ref={gameRef}>
          <GuessGame onExplore={() => goTo("explore", "game")} onHandle={() => goTo("handle-door", "game")} />
        </div>
        <StoryDemo reels={wall?.reels} />
        <NicheCarousel wall={wall} />

        <section id="questions" className="scroll-mt-16 bg-white">
          <div className={`${wrap} grid gap-6 py-16 sm:py-24 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16`}>
            <h2 className="type-wide text-[38px] sm:text-[60px]">Good questions</h2>
            <div className="divide-y-2 divide-pop-ink border-y-2 border-pop-ink">
              {FAQS.map((f, i) => (
                <details key={f.q} open={i === 0} className="group [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[19px] font-extrabold tracking-tight">
                    {f.q}
                    <ChevronDown className="size-6 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
                  </summary>
                  <p className="max-w-[60ch] pb-6 text-[17px] leading-relaxed">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section ref={endRef} className="overflow-hidden bg-pop-pink pb-14 pt-10 sm:pb-20 sm:pt-14">
          <div aria-hidden className="-rotate-2">
            {reels.length > 3 && <CoverRow reels={reels} />}
          </div>
          <div className={`${wrap} mt-10 grid items-end gap-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-14`}>
            <h2 className="type-wide text-balance text-[46px] sm:text-[84px]">What will you post next?</h2>
            <div>
              <HandleForm from="landing" pop />
              <button type="button" onClick={() => goTo("explore", "end")} className="mt-3 min-h-11 text-[16px] font-bold underline underline-offset-4">
                Or explore without a handle
              </button>
            </div>
          </div>
        </section>
      </main>
      <footer className="bg-pop-ink text-white">
        <p className={`${wrap} py-7 text-[14px] text-white/85`}>Made in India for creators. Not affiliated with Instagram or Meta.</p>
      </footer>

      {moved && !startSeen && !gameSeen && !endSeen && (
        <div className="fixed inset-x-0 bottom-0 z-40 animate-rise bg-pop-ink p-3 pb-[calc(12px+env(safe-area-inset-bottom))] sm:hidden">
          <button
            type="button"
            onClick={() => {
              logEvent("sticky_click");
              goTo("handle-door", "sticky");
            }}
            className="min-h-13 w-full rounded-xl bg-pop-pink text-[17px] font-bold text-pop-ink"
          >
            Show my 3 Reels
          </button>
        </div>
      )}
    </div>
  );
}
