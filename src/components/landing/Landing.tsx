import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Pause, Play } from "lucide-react";
import { LogoMark } from "@/components/app/Logo";
import { HERO_INPUT, HandleBox, HandleProvider, useTypedHandle } from "@/components/landing/HandleBox";
import { ExampleTag, FilmScene, IdeasScene, ResultScene, ScriptScene, TrendingScene, WatchScene } from "@/components/landing/Scenes";
import { MotionProvider, useMotion } from "@/components/landing/scene";
import { AgeBadge } from "@/components/reel/AgeBadge";
import { Cover } from "@/components/reel/Cover";
import { Skeleton } from "@/components/ui/skeleton";
import { fmtLakh } from "@/lib/format";
import { HOME_FAQ, NEXT_REELS, WALL, homeShowcaseQuery } from "@/lib/homeShowcase";
import { logEvent, startBrowsing } from "@/lib/landing";

const wrap = "mx-auto w-full max-w-[1160px] px-5";
const h2 = "text-balance text-[clamp(36px,4.6vw,56px)] font-extrabold leading-[1.03] tracking-[-0.04em]";
const serif = "font-display text-[1.1em] font-normal italic tracking-[-0.015em] text-pink-strong";

function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className={`${wrap} flex h-[68px] items-center justify-between`}>
        <a href="#top" className="flex min-h-11 items-center gap-2.5 text-[19px] font-extrabold tracking-tight">
          <LogoMark className="size-8" />
          Riyaz.ai
        </a>
        <button
          type="button"
          onClick={() => {
            logEvent("sticky_click", { to: "handle" });
            document.getElementById("top")?.scrollIntoView();
            document.getElementById(HERO_INPUT)?.focus({ preventScroll: true });
          }}
          className="min-h-11 rounded-xl bg-ink px-[18px] text-[15px] font-bold text-ink-foreground active:scale-[0.98]"
        >
          Get my ideas
        </button>
      </div>
    </header>
  );
}

/** What someone gets, before they type anything. */
function NextReels() {
  return (
    <div className="absolute inset-x-4 top-1/2 mx-auto max-w-[400px] -translate-y-1/2 -rotate-2 rounded-[22px] bg-card px-5 pb-2 pt-4 shadow-[0_18px_50px_rgb(0_0_0/0.35)]">
      <div className="flex items-center justify-between gap-3 pb-2">
        <b className="text-[21px] tracking-tight">Your next Reels</b>
        <ExampleTag />
      </div>
      <ol>
        {NEXT_REELS.map((n) => (
          <li key={n.title} className="border-t border-border py-2.5">
            <span className="text-[14px] font-semibold text-pink-strong">{n.title}</span>
            <p className="text-[17px] font-bold leading-[1.3] tracking-tight">{n.line}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Wall() {
  const reels = useQuery(homeShowcaseQuery).data?.reels;
  const { playing, still } = useMotion();
  const [run, setRun] = useState(true);
  const moving = run && playing;
  return (
    <div className="relative">
      <div role="img" aria-label="Real Reels from creators we have studied, with their views and age" className="grid h-[clamp(420px,48vw,620px)] grid-cols-3 gap-2.5 overflow-hidden rounded-3xl">
        {WALL.map((ids, c) => (
          <div key={c} className="min-w-0 overflow-hidden">
            <div className={`motion-reduce:animate-none ${c === 1 ? "animate-drift-down" : "animate-drift-up"}`} style={{ animationDuration: `${44 + c * 8}s`, animationPlayState: moving ? "running" : "paused" }}>
              {[...ids, ...ids].map((id, i) => {
                const r = reels?.[id];
                return (
                  <div key={i} className="relative mb-2.5 aspect-[3/4] overflow-hidden rounded-[14px] bg-ink">
                    {r ? <Cover src={r.thumb} alt="" eager={i < ids.length} /> : <Skeleton className="size-full rounded-none" />}
                    <AgeBadge postedAt={r?.posted_at} className="absolute left-2 top-2" />
                    {r && <span className="absolute inset-x-0 bottom-0 whitespace-nowrap bg-ink/80 px-[9px] py-[7px] text-[14px] font-bold text-ink-foreground">{fmtLakh(r.views)}</span>}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <NextReels />
      {!still && (
        <button type="button" onClick={() => setRun((x) => !x)} aria-label={run ? "Pause the moving Reels" : "Play the moving Reels"} className="absolute bottom-3 right-3 grid size-11 place-items-center rounded-full bg-card text-foreground">
          {run ? <Pause className="size-[18px] fill-current" aria-hidden /> : <Play className="size-[18px] fill-current" aria-hidden />}
        </button>
      )}
    </div>
  );
}

function Hero({ onNoReels }: { onNoReels: () => void }) {
  useEffect(() => logEvent("hero_view"), []);
  return (
    <section id="top" className={`${wrap} grid scroll-mt-[68px] items-center gap-x-16 gap-y-9 pb-[72px] pt-5 lg:grid-cols-2`}>
      <div className="flex flex-col gap-[22px]">
        <h1 className="text-[clamp(46px,6.4vw,82px)] font-extrabold leading-[0.98] tracking-[-0.045em]">
          Know what to <em className={serif}>film next.</em>
        </h1>
        <p className="mb-2 max-w-[460px] text-[19px] leading-normal text-foreground/80">3 Reel ideas, made from what already works on your own Instagram.</p>
        <HandleBox hero onNoReels={onNoReels} />
      </div>
      <Wall />
    </section>
  );
}

const Step = ({ n, name, dark = false }: { n: number; name: string; dark?: boolean }) => (
  <p className={`text-[15px] font-bold ${dark ? "text-pink-bright" : "text-pink-strong"}`}>
    {String(n).padStart(2, "0")} / {name}
  </p>
);

/** One feature: the promise on one side, the feature playing by itself on the other. */
function Feature({ n, name, title, text, label, tone, flip = false, children }: { n: number; name: string; title: string; text: string; label: string; tone: "ink" | "pink" | "card" | "plain"; flip?: boolean; children: ReactNode }) {
  const bg = { ink: "bg-ink text-ink-foreground", pink: "bg-pink-soft", card: "bg-card", plain: "" }[tone];
  return (
    <section className={bg}>
      <div className={`${wrap} flex flex-wrap items-center gap-x-[60px] gap-y-9 py-16 md:py-[84px] ${flip ? "flex-row-reverse" : ""}`}>
        <div className="flex flex-[1_1_min(340px,100%)] flex-col gap-[18px]">
          <Step n={n} name={name} dark={tone === "ink"} />
          <h2 className={h2}>{title}</h2>
          <p className={`max-w-[420px] text-[18px] leading-normal ${tone === "ink" ? "text-ink-foreground/80" : "text-foreground/80"}`}>{text}</p>
        </div>
        <div role="img" aria-label={label} className="min-w-0 flex-[1.75_1_min(520px,100%)]">
          {children}
        </div>
      </div>
    </section>
  );
}

function Trending() {
  return (
    <section className="border-t border-border bg-card">
      <div className={`${wrap} flex flex-col gap-[34px] py-16 md:py-[84px]`}>
        <div>
          <Step n={6} name="Discover" />
          <h2 className={`${h2} mt-[18px] max-w-[640px]`}>Catch it before everyone copies it.</h2>
          <p className="mt-4 text-[18px] leading-normal text-foreground/80">See the Reels taking off in five niches, and which part of a song to use.</p>
        </div>
        <div role="img" aria-label="Reels taking off in Fitness, Fashion, GRWM, Singing and Guitar, shown one niche after another">
          <TrendingScene />
        </div>
      </div>
    </section>
  );
}

const WAITING = [
  { title: "Repeat your best idea", width: "72%" },
  { title: "Your hidden winner", width: "55%" },
  { title: "Make a weaker Reel better", width: "64%" },
];
function FinalStep({ onNoReels }: { onNoReels: () => void }) {
  const handle = useTypedHandle();
  return (
    <section className="bg-pink-soft">
      <div className={`${wrap} grid items-center gap-x-16 gap-y-11 py-16 md:py-20 lg:grid-cols-2`}>
        <div className="flex flex-col gap-6">
          <h2 className="text-[clamp(38px,5.4vw,64px)] font-extrabold leading-none tracking-[-0.04em]">
            Your 3 Reels are <em className={serif}>one handle</em> away.
          </h2>
          <HandleBox onNoReels={onNoReels} />
        </div>
        <div className="flex flex-col gap-3 rounded-3xl bg-card p-[22px]">
          <p className="mb-1 text-[21px] font-extrabold tracking-tight [overflow-wrap:anywhere]">Film next for @{handle || "your_handle"}</p>
          {WAITING.map((w, i) => (
            <div key={w.title} className="flex items-center gap-3.5 rounded-2xl border border-border p-4">
              <b className="grid size-[34px] shrink-0 place-items-center rounded-full bg-pink-soft text-pink-strong">{i + 1}</b>
              <div className="flex flex-1 flex-col gap-2">
                <b className="text-[16px]">{w.title}</b>
                <span aria-hidden className="h-[9px] rounded bg-border" />
                <span aria-hidden className="h-[9px] rounded bg-border" style={{ width: w.width }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className={`${wrap} flex scroll-mt-[68px] flex-wrap gap-x-[60px] gap-y-6 py-16 md:py-[84px]`}>
      <h2 className={`${h2} flex-[1_1_280px]`}>Quick answers.</h2>
      <div className="flex-[2_1_min(520px,100%)] border-t border-border">
        {HOME_FAQ.map((f) => (
          <details key={f.q} className="group border-b border-border [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex min-h-[66px] cursor-pointer list-none items-center justify-between gap-4 py-2 text-[18px] font-bold">
              {f.q}
              <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <p className="max-w-[620px] pb-5 text-[17px] leading-normal text-foreground/80">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function Footer() {
  const { playing, still, toggle } = useMotion();
  return (
    <footer className={`${wrap} flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-6 text-[14px] text-muted-foreground`}>
      <span>Made in India for creators.</span>
      <span>Not affiliated with Instagram or Meta.</span>
      {!still && (
        <button type="button" onClick={toggle} className="min-h-11 underline underline-offset-4">
          {playing ? "Pause animations" : "Play animations"}
        </button>
      )}
    </footer>
  );
}

/** The public homepage: one promise, each feature playing by itself, and one thing to do: type a handle. */
export function Landing() {
  const navigate = useNavigate();
  const browse = () => {
    logEvent("door_click", { door: "no_reels" });
    void navigate({ to: startBrowsing() });
  };
  return (
    <MotionProvider>
      <HandleProvider>
        <div className="min-h-screen bg-background text-foreground">
          <Header />
          <main>
            <Hero onNoReels={browse} />
            <Feature
              n={1}
              name="Ideas"
              tone="pink"
              title="Your best Reel already knows your next one."
              text="We find what worked on your page and turn it into lines you can film."
              label="A real account's best Reels, each with a first line made from it"
            >
              <IdeasScene />
            </Feature>
            <Feature
              n={2}
              name="Script"
              tone="card"
              flip
              title="One line in. Full script out."
              text="In Hinglish, Hindi or English. Talking scripts can go longer or shorter."
              label="A four part script appearing line by line, then getting shorter"
            >
              <ScriptScene />
            </Feature>
            <Feature
              n={3}
              name="Shot list"
              tone="ink"
              title="Your phone is the whole film crew."
              text="A drawing for every shot, with your words on screen as you practise."
              label="A shot list playing one shot at a time beside a phone preview"
            >
              <FilmScene />
            </Feature>
            <Feature
              n={4}
              name="Result"
              tone="plain"
              flip
              title="Flop, hit or breakout? Now you’ll know."
              text="Post your Reel, then type in its views. A breakout is 5× your followers."
              label="Views typed in for a real Reel, which turns out to be a breakout"
            >
              <ResultScene />
            </Feature>
            <Feature
              n={5}
              name="Breakdown"
              tone="ink"
              title="Know exactly why it blew up."
              text="Quick watch gives you the short version. Deep watch goes part by part, on the Reels we’ve studied."
              label="A real Reel being explained, first with Quick watch and then with Deep watch"
            >
              <WatchScene />
            </Feature>
            <Trending />
            <FinalStep onNoReels={browse} />
            <Faq />
          </main>
          <Footer />
        </div>
      </HandleProvider>
    </MotionProvider>
  );
}
