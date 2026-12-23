import { useEffect, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { LogoMark } from "@/components/app/Logo";
import { HandleForm } from "@/components/explore/HandleForm";
import { GuessGame } from "@/components/landing/GuessGame";
import { APP_NICHES, enterNiche } from "@/lib/explore";
import { logEvent } from "@/lib/landing";

const wrap = "mx-auto w-full max-w-[1160px] px-5 sm:px-6";
const H2 = "text-balance text-[29px] font-extrabold leading-[1.12] tracking-tight sm:text-[40px]";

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

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[250px] flex-col gap-2.5 rounded-[20px] bg-secondary p-5">
      <p className="text-[13px] font-semibold text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}
const Row = ({ children }: { children: ReactNode }) => <p className="rounded-xl bg-card px-3.5 py-3 text-[14px] leading-snug">{children}</p>;

export function Landing() {
  const navigate = useNavigate();
  useEffect(() => logEvent("hero_view", { page: "v2" }), []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className={`${wrap} flex h-16 items-center justify-between gap-4`}>
          <a href="#top" className="flex items-center gap-2.5">
            <LogoMark className="size-8" />
            <span className="text-[18px] font-extrabold tracking-tight">Riyaz.ai</span>
          </a>
          <nav aria-label="Page sections" className="flex items-center gap-5">
            <a href="#how" className="inline-flex min-h-11 items-center text-[14px] font-medium">
              How it works
            </a>
            <a href="#questions" className="inline-flex min-h-11 items-center text-[14px] font-medium">
              Questions
            </a>
          </nav>
        </div>
      </header>

      <main>
        <section id="top" className={`${wrap} grid items-center gap-9 pb-10 pt-9 lg:grid-cols-[1fr_1.12fr] lg:gap-12 lg:pb-12 lg:pt-12`}>
          <div className="min-w-0">
            <h1 className="text-balance text-[42px] font-extrabold leading-[1.02] tracking-[-0.035em] sm:text-[62px]">
              Guess which Reel took off. <span className="font-display text-[1.1em] font-normal italic tracking-[-0.01em] text-pink-strong">Then make yours.</span>
            </h1>
            <p className="mt-5 max-w-[440px] text-[17px] leading-relaxed text-muted-foreground sm:text-[18px]">Real Reels by small creators. See why they worked, then get a script and shot list for your own.</p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <button type="button" onClick={() => goTo("explore", "hero")} className="min-h-[52px] rounded-xl bg-foreground px-6 text-[16px] font-bold text-background transition-transform active:scale-[0.98]">
                Let me explore
              </button>
              <button type="button" onClick={() => goTo("handle-door", "hero")} className="min-h-[52px] rounded-xl border border-foreground bg-card px-6 text-[16px] font-bold transition-transform active:scale-[0.98]">
                Pick Reels for me
              </button>
            </div>
            <p className="mt-3.5 text-[14px] text-muted-foreground">Free. No sign-up.</p>
          </div>
          <div className="min-w-0">
            <GuessGame onExplore={() => goTo("explore", "game")} onHandle={() => goTo("handle-door", "game")} />
          </div>
        </section>

        <section className={`${wrap} pb-16 pt-4 sm:pb-20`} aria-labelledby="doors-h">
          <h2 id="doors-h" className={H2}>
            Two ways in. Same app.
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div id="explore" className="flex scroll-mt-6 flex-col gap-5 rounded-3xl bg-pink-soft p-6 sm:p-8">
              <div>
                <h3 className="text-[25px] font-extrabold tracking-tight">Let me explore</h3>
                <p className="mt-1.5 text-[16px] leading-relaxed text-foreground/80">Pick what you make. Like a few Reels, and we learn your taste.</p>
              </div>
              <div className="mt-auto flex flex-wrap gap-2">
                {APP_NICHES.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      logEvent("niche_tap", { niche: n.id });
                      enterNiche(n.id);
                      void navigate({ to: "/explore" });
                    }}
                    className="min-h-12 rounded-full border border-foreground/40 bg-card px-5 text-[15px] font-semibold transition-colors hover:border-foreground active:scale-[0.98]"
                  >
                    {n.label}
                  </button>
                ))}
              </div>
              <p className="text-[14px] text-foreground/75">No handle needed.</p>
            </div>
            <div id="handle-door" className="flex scroll-mt-6 flex-col gap-5 rounded-3xl bg-primary-soft p-6 sm:p-8">
              <div>
                <h3 className="text-[25px] font-extrabold tracking-tight">Pick Reels for me</h3>
                <p className="mt-1.5 text-[16px] leading-relaxed text-foreground/80">We read your public Reels and choose three that fit you.</p>
              </div>
              <div className="mt-auto">
                <HandleForm from="landing" />
                <p className="mt-1 text-[14px] text-foreground/75">We never ask for your password.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="scroll-mt-4 border-y border-border bg-card">
          <div className={`${wrap} py-16 sm:py-20`}>
            <h2 className={`${H2} max-w-[620px]`}>From “what do I post?” to a posted Reel</h2>
            <ol className="mt-10 grid gap-x-8 gap-y-10 md:grid-cols-3">
              <li>
                <Panel label="Why it worked (example)">
                  <Row>
                    <strong>Opening:</strong> one line that talks to you
                  </Row>
                  <Row>
                    <strong>Look:</strong> one still shot, facing the mountains
                  </Row>
                  <Row>
                    <strong>Easy to copy:</strong> 12 seconds, no talking
                  </Row>
                </Panel>
                <h3 className="mt-5 text-[20px] font-bold tracking-tight">1. Pick a Reel you like</h3>
                <p className="mt-1 text-[16px] text-muted-foreground">See what made it work, in plain words.</p>
              </li>
              <li>
                <Panel label="Your script (example)">
                  <Row>
                    <strong>0 to 3s:</strong> “I quit every January.”
                  </Row>
                  <Row>
                    <strong>3 to 8s:</strong> “This time I told nobody.”
                  </Row>
                  <Row>
                    <strong>8 to 12s:</strong> “Day 40. Still here.”
                  </Row>
                </Panel>
                <h3 className="mt-5 text-[20px] font-bold tracking-tight">2. Get your own script</h3>
                <p className="mt-1 text-[16px] text-muted-foreground">Built from your story, not a copy of theirs.</p>
              </li>
              <li>
                <Panel label="Your shot list (example)">
                  <Row>
                    <strong>Shot 1:</strong> close-up, tying your shoes
                  </Row>
                  <Row>
                    <strong>Shot 2:</strong> walk into the gym, from behind
                  </Row>
                  <Row>
                    <strong>Shot 3:</strong> look up at the mirror, then stop
                  </Row>
                </Panel>
                <h3 className="mt-5 text-[20px] font-bold tracking-tight">3. Film it on your phone</h3>
                <p className="mt-1 text-[16px] text-muted-foreground">Shot by shot, with a teleprompter if you talk.</p>
              </li>
            </ol>
          </div>
        </section>

        <section id="questions" className="mx-auto w-full max-w-[760px] scroll-mt-4 px-5 py-16 sm:px-6 sm:py-20">
          <h2 className={H2}>Questions</h2>
          <div className="mt-6 divide-y divide-border border-y border-border">
            {FAQS.map((f, i) => (
              <details key={f.q} open={i === 0} className="group [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex min-h-15 cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-bold">
                  {f.q}
                  <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="pb-5 text-[16px] leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="border-t border-border bg-card">
          <div className={`${wrap} flex flex-wrap items-center justify-between gap-6 py-14`}>
            <h2 className={H2}>Found your next Reel yet?</h2>
            <button type="button" onClick={() => goTo("explore", "end")} className="min-h-[52px] rounded-xl bg-foreground px-7 text-[16px] font-bold text-background active:scale-[0.98]">
              Let me explore
            </button>
          </div>
        </section>
      </main>
      <footer className="border-t border-border">
        <p className={`${wrap} py-6 text-[14px] text-muted-foreground`}>Made in India for creators. Not affiliated with Instagram or Meta.</p>
      </footer>
    </div>
  );
}
