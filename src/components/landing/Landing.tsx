import { useEffect, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { LogoMark } from "@/components/app/Logo";
import { GuessGame } from "@/components/landing/GuessGame";
import { Hero } from "@/components/landing/Hero";
import { Niches } from "@/components/landing/Niches";
import { StoryDemo } from "@/components/landing/StoryDemo";
import { landingWallQuery } from "@/lib/explore";
import { logEvent } from "@/lib/landing";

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

/** The logo in the page's one dark colour instead of the gradient. */
const ONE_COLOUR = { "--ig-orange": "var(--dusk)", "--ig-pink": "var(--dusk)", "--ig-purple": "var(--dusk)" } as CSSProperties;

/** One light colour, one dark colour, medium-weight type. The Reels bring the colour. */
export function Landing() {
  const { data: wall } = useQuery(landingWallQuery);
  useEffect(() => logEvent("hero_view", { page: "v4" }), []);

  return (
    <div className="min-h-screen bg-paper text-dusk [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-dusk">
      <header className="sticky top-0 z-40 bg-paper">
        <div className="mx-auto flex h-16 w-full max-w-[1080px] items-center justify-between gap-4 px-5 sm:px-6">
          <a href="#top" className="flex items-center gap-2.5" style={ONE_COLOUR}>
            <LogoMark className="size-7" />
            <span className="text-[18px] font-medium tracking-tight">Riyaz.ai</span>
          </a>
          <nav aria-label="Page sections" className="flex items-center gap-6 text-[15px]">
            <a href="#how" className="inline-flex min-h-11 items-center">
              How it works
            </a>
            <a href="#questions" className="hidden min-h-11 items-center sm:inline-flex">
              Questions
            </a>
          </nav>
        </div>
      </header>

      <main>
        <Hero reels={wall?.reels} onExplore={() => goTo("explore", "hero")} />
        <StoryDemo reels={wall?.reels} />
        <GuessGame onExplore={() => goTo("explore", "game")} onHandle={() => goTo("handle-door", "game")} />
        <Niches wall={wall} />

        <section id="questions" className="mx-auto w-full max-w-[680px] scroll-mt-16 px-5 py-12 sm:px-6 sm:py-16">
          <h2 className="text-center text-[28px] font-medium leading-tight tracking-[-0.025em] sm:text-[38px]">Questions</h2>
          <div className="mt-8 divide-y divide-dusk/15 border-y border-dusk/15">
            {FAQS.map((f) => (
              <details key={f.q} className="group [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[17px]">
                  {f.q}
                  <ChevronDown className="size-5 shrink-0 text-dusk/65 transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="pb-5 text-[16px] leading-relaxed text-dusk/75">{f.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-10 text-center">
            <button type="button" onClick={() => goTo("handle-door", "end")} className="min-h-12 rounded-full bg-dusk px-7 text-[16px] font-medium text-paper transition-transform active:scale-[0.98]">
              Show my 3 Reels
            </button>
          </div>
        </section>
      </main>
      <footer className="border-t border-dusk/15">
        <p className="mx-auto w-full max-w-[1080px] px-5 py-7 text-[14px] text-dusk/75 sm:px-6">Made in India for creators. Not affiliated with Instagram or Meta.</p>
      </footer>
    </div>
  );
}
