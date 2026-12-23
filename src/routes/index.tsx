import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Camera,
  ChevronDown,
  Crown,
  Gift,
  HelpCircle,
  Lock,
  MessageCircle,
  Rocket,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { LogoMark } from "@/components/app/Logo";
import { Landing } from "@/components/landing/Landing";
import { JoinForm } from "@/components/waitlist/JoinForm";
import { Quiz, Reveal, Showcase, StatsBand, StudiedStrip } from "@/components/waitlist/Engage";
import { StoryPhone } from "@/components/waitlist/StoryPhone";
import { AccountDemo } from "@/components/waitlist/AccountDemo";
import { MainAction, NicheHero } from "@/components/waitlist/NicheHero";
import { logEvent, nicheById, useLandingNiche } from "@/lib/landing";
import { getCount } from "@/lib/waitlist";
import { NicheFinderTest, useNicheTestFlag } from "@/components/waitlist/NicheFinderTest";
import { EvalReview, QuickTagReview, useEvalReviewFlag } from "@/components/waitlist/EvalReview";
import { QuickWatchReview, useQuickWatchFlag } from "@/components/waitlist/QuickWatchReview";
import { ShotListPreview, useShotListFlag } from "@/components/waitlist/ShotListPreview";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Riyaz.ai: small accounts, big views, and how to make yours" },
      {
        name: "description",
        content:
          "Real Reels by small creators that took off. See why each one worked, then get a script and shot list for your own. Free, no sign-up.",
      },
      { property: "og:title", content: "Riyaz.ai: small accounts, big views, and how to make yours" },
      { property: "og:description", content: "Real Reels by small creators that took off, why each one worked, and a script and shot list for your own." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const wrap = "mx-auto w-full max-w-6xl px-5 sm:px-8";

function Accent({ children }: { children: ReactNode }) {
  return <span className="font-display text-[1.12em] font-normal italic text-ig-gradient">{children}</span>;
}

/** "Part 1 / Part 2" label that separates what's free from what needs Instagram connected. */
function PartLabel({ n, text }: { n: number; text: string }) {
  return (
    <p className="inline-flex items-center gap-2 rounded-full border border-border bg-background py-1 pl-1 pr-3 text-[12px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
      <span className="grid size-6 place-items-center rounded-full bg-ig-gradient text-[12px] text-primary-foreground">{n}</span>
      Part {n} · {text}
    </p>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{children}</p>;
}

function JoinButton({ label = "Join the waitlist" }: { label?: string }) {
  return (
    <a
      href="#join"
      className="inline-flex h-12 items-center justify-center rounded-full bg-ig-gradient px-7 text-[15px] font-bold text-primary-foreground shadow-ig transition-transform hover:scale-[1.02] active:scale-[0.98]"
    >
      {label}
    </a>
  );
}

function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className={`${wrap} flex h-16 items-center justify-between gap-4`}>
        <a href="#top" className="flex items-center gap-2">
          <LogoMark className="size-8" />
          <span className="text-[18px] font-extrabold tracking-tight">Riyaz.ai</span>
        </a>
        <nav aria-label="Page sections" className="hidden items-center gap-7 md:flex">
          {[
            ["#free", "Free to use"],
            ["#audit", "After you connect"],
            ["#how", "How it works"],
            ["#perks", "Early perks"],
            ["#faq", "FAQ"],
          ].map(([h, l]) => (
            <a key={h} href={h} className="text-[14px] font-medium text-muted-foreground transition-colors hover:text-foreground">
              {l}
            </a>
          ))}
        </nav>
          <a href="#join" className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-[14px] font-bold text-background transition-transform hover:scale-[1.03]">
            Join waitlist
          </a>
      </div>
    </header>
  );
}

function Hero() {
  const count = useQuery({ queryKey: ["waitlist-count"], queryFn: getCount, staleTime: 60_000 });
  useEffect(() => logEvent("hero_view"), []);
  return (
    <section id="top" className="relative overflow-hidden">
      <div className="pointer-events-none absolute -left-32 top-10 size-[460px] rounded-full bg-ig-pink/15 blur-[120px]" aria-hidden />
      <div className="pointer-events-none absolute -right-24 top-40 size-[420px] rounded-full bg-ig-purple/15 blur-[120px]" aria-hidden />
      <div className={`${wrap} relative grid items-start gap-12 py-10 lg:grid-cols-[1.1fr_1fr] lg:py-16`}>
        <div className="animate-rise">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-[12px] font-semibold text-muted-foreground">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-ig-pink opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-ig-pink" />
            </span>
            Free to use · no login
          </p>
          <h1 className="mt-5 text-[38px] font-extrabold leading-[1.05] tracking-tight sm:text-[56px]">
            See what's <Accent>breaking out</Accent> in your niche this week, and how to make your own.
          </h1>
          <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-muted-foreground sm:text-[18px]">
            Real Reels from creators your size that took off · why each one worked · a step-by-step plan to shoot and edit yours.
          </p>

          <NicheHero />

          <div id="join" className="mt-8 scroll-mt-24">
            <p className="mb-2 text-[14px] font-bold">Get the full product and a free audit of your own Reels first</p>
            <JoinForm />
          </div>
          {count.data?.count ? (
            <p className="mt-4 flex items-center gap-2 text-[14px] font-semibold tabular-nums">
              <Users className="size-4 text-pink-strong" aria-hidden /> {count.data.count.toLocaleString("en-IN")} creators are already waiting
            </p>
          ) : null}
        </div>
        <div className="hidden justify-center lg:flex">
          <StoryPhone />
        </div>
      </div>
    </section>
  );
}

const PAINS = [
  { Icon: HelpCircle, title: "Not sure what to post", body: "Which song, which trend, which idea? You end up guessing every time." },
  { Icon: Search, title: "No idea why some Reels work", body: "You see someone's Reel blow up, but nobody tells you what they did differently." },
  { Icon: Camera, title: "Shot it, but stuck on editing", body: "Lyrics, text, trimming, sound… you don't know which buttons to press, on just a phone." },
];

function Pains() {
  return (
    <section className="py-20">
      <div className={wrap}>
        <Eyebrow>Sound familiar?</Eyebrow>
        <h2 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight sm:text-[44px]">
          Posting and <Accent>hoping</Accent> isn't a plan.
        </h2>
        <Reveal className="mt-10 grid gap-4 md:grid-cols-3">
          {PAINS.map(({ Icon, title, body }) => (
            <article key={title} className="rounded-2xl border border-border bg-card p-6 transition-transform hover:-translate-y-1">
              <span className="grid size-11 place-items-center rounded-xl bg-pink-soft text-pink-strong">
                <Icon className="size-6" aria-hidden />
              </span>
              <h3 className="mt-4 text-[18px] font-bold">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
            </article>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section id="free" className="scroll-mt-16 bg-card py-20">
      <div className={wrap}>
        <Reveal>
          <PartLabel n={1} text="Free to use, no login needed" />
          <h2 className="mt-3 text-[32px] font-extrabold leading-tight tracking-tight sm:text-[44px]">
            Find it. Plan it. <Accent>Make</Accent> it.
          </h2>
          <p className="mt-3 max-w-2xl text-[16px] text-muted-foreground">
            Browse Reels from creators your size that took off, see why they worked, and get a beginner's plan to shoot and edit your own version.
            Real screens with real Reels we studied. Tap a tab, or just watch.
          </p>
        </Reveal>
        <Reveal className="mt-8" delay={100}>
          <Showcase />
        </Reveal>
      </div>
    </section>
  );
}

function AuditSection() {
  return (
    <section id="audit" className="scroll-mt-16 py-20">
      <div className={wrap}>
        <Reveal className="max-w-3xl">
          <PartLabel n={2} text="Connect your Instagram for a free audit" />
          <h2 className="mt-3 text-[32px] font-extrabold leading-tight tracking-tight sm:text-[44px]">
            Your Reels, finally <Accent>explained</Accent>.
          </h2>
          <p className="mt-3 text-[16px] text-muted-foreground sm:text-[17px]">
            Connect your Instagram once. Riyaz reads every Reel with the numbers only you can see, compares them with creators your size who took
            off, and tells you exactly what to change. Tap a feature, or just watch.
          </p>
        </Reveal>
        <Reveal className="mt-12" delay={100}>
          <AccountDemo />
        </Reveal>
      </div>
    </section>
  );
}

function QuizSection() {
  return (
    <section id="quiz" className="scroll-mt-16 py-20">
      <div className={wrap}>
        <Reveal className="text-center">
          <Eyebrow>Quick game</Eyebrow>
          <h2 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight sm:text-[44px]">
            Which one did <Accent>better</Accent>?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[16px] text-muted-foreground">Guess, then see what really happened across the Reels we studied.</p>
        </Reveal>
        <Reveal className="mt-10" delay={100}>
          <Quiz />
        </Reveal>
      </div>
    </section>
  );
}

const STEPS = [
  { title: "Find a Reel that took off", body: "Browse breakout Reels from creators your size and see why they worked. No login needed." },
  { title: "Get your shot plan and edit guide", body: "A beginner's plan to shoot your version, plus the exact editing steps in Instagram or Edits, with short tutorials." },
  { title: "Connect Instagram for your audit", body: "Through Instagram's official login, read-only. See why your own Reels work or don't, and what to change next." },
];

function How() {
  return (
    <section id="how" className="scroll-mt-16 py-20">
      <div className={wrap}>
        <Eyebrow>How it works</Eyebrow>
        <h2 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight sm:text-[44px]">
          Three steps. <Accent>Zero</Accent> guesswork.
        </h2>
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl border border-border bg-card p-6">
              <span className="text-[56px] font-extrabold leading-none text-ig-gradient">{i + 1}</span>
              <h3 className="mt-3 text-[19px] font-bold">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-14">
          <StatsBand />
        </div>
      </div>
    </section>
  );
}

const FOR_YOU = [
  "You post Reels on Instagram",
  "You shoot on your phone",
  "You have under 50K followers",
  "You sing 🎤",
  "You play guitar 🎸",
  "You make fashion or GRWM Reels 👗",
  "You make fitness or mindset Reels 🏋️",
  "You want more people to see your work",
  "You post in Hindi, Urdu, Punjabi or English",
];

function ForYou() {
  return (
    <section className="bg-card py-20">
      <div className={`${wrap} text-center`}>
        <Eyebrow>Made for you if…</Eyebrow>
        <div className="mx-auto mt-8 flex max-w-4xl flex-wrap justify-center gap-3">
          {FOR_YOU.map((t, i) => (
            <span key={t} className="animate-rise rounded-full border border-border bg-background px-5 py-3 text-[15px] font-semibold" style={{ animationDelay: `${i * 80}ms` }}>
              {t}
            </span>
          ))}
        </div>
        <p className="mx-auto mt-8 max-w-xl text-[15px] text-muted-foreground">
          We're starting with singers, guitarists, fashion, GRWM and fitness creators. Dancers, comedy and food are next. Tell us what you
          create when you join.
        </p>
      </div>
    </section>
  );
}

function Testers() {
  return (
    <section className="py-20">
      <div className={wrap}>
        <Eyebrow>What creators are telling us</Eyebrow>
        <h2 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight sm:text-[44px]">
          Help us build it <Accent>with</Accent> you.
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-[1.3fr_1fr]">
          <div className="rounded-3xl bg-ig-gradient p-[2px]">
            <div className="h-full rounded-[22px] bg-card p-8">
              <span className="grid size-12 place-items-center rounded-2xl bg-pink-soft text-pink-strong">
                <MessageCircle className="size-6" aria-hidden />
              </span>
              <h3 className="mt-5 text-[24px] font-extrabold">Be one of our first 100 testers</h3>
              <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">
                We're opening early access to a small group first. Testers get Riyaz.ai free, talk directly with the team, and shape what we
                build. Your words could be the first ones on this page.
              </p>
              <div className="mt-6">
                <JoinButton label="I want to test it" />
              </div>
            </div>
          </div>
          <div className="space-y-4">
            {[
              { Icon: Lock, t: "We never ask for your Instagram password." },
              { Icon: Sparkles, t: "Every tip comes from real Reels we studied, not guesses." },
              { Icon: MessageCircle, t: "WhatsApp only when it's your turn. No spam." },
            ].map(({ Icon, t }) => (
              <div key={t} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-strong">
                  <Icon className="size-5" aria-hidden />
                </span>
                <p className="text-[15px] font-semibold">{t}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const PERKS = [
  { Icon: Rocket, title: "Your audit first", body: "Early members get their account audit before anyone else, in small batches." },
  { Icon: Crown, title: "Founding member price", body: "A special price, locked for as long as you stay." },
  { Icon: Gift, title: "Invite 3, skip the line", body: "Share your link. When 3 friends join, you move to the front." },
];

function Perks() {
  return (
    <section id="perks" className="scroll-mt-16 bg-card py-20">
      <div className={wrap}>
        <Eyebrow>Early perks</Eyebrow>
        <h2 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight sm:text-[44px]">
          Join early, get <Accent>more</Accent>.
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PERKS.map(({ Icon, title, body }) => (
            <article key={title} className="rounded-2xl border border-border bg-background p-6">
              <span className="grid size-12 place-items-center rounded-2xl bg-ig-gradient text-primary-foreground">
                <Icon className="size-6" aria-hidden />
              </span>
              <h3 className="mt-4 text-[19px] font-bold">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const FAQS = [
  { q: "When does Riyaz.ai launch?", a: "We're opening early access in small batches soon. Join the waitlist and we'll message you when it's your turn." },
  { q: "Is it free?", a: "Early access is free. Later there will be a paid plan with extra features, and people who join early get a founding member price." },
  { q: "Do I need to give my Instagram password?", a: "No. You connect through Instagram's own official login screen, so your password never reaches us." },
  { q: "Why do I need to connect Instagram?", a: "Connecting lets us see the numbers only you can see: where viewers swipe away in the first 3 seconds, how long they watch, and what they share and save. That's what makes the advice specific to you." },
  { q: "What do I need to connect?", a: "A Creator or Business Instagram account linked to a Facebook Page. It takes about 2 minutes, and we'll walk you through it." },
  { q: "Can you post or message from my account?", a: "No. Connecting is read-only: we can see your Reel stats, nothing else. You can disconnect any time and we'll delete your data." },
  { q: "Can other people see my audit?", a: "No. Your audit is only for you." },
  { q: "Who is it for?", a: "Creators who post Reels, starting with singers and guitarists. Fashion and GRWM creators are joining early access soon, and other kinds of creators come next. Add your Instagram handle when you join and we'll start finding Reels from creators like you, so your feed is ready on day 1." },
  { q: "Do I have to connect Instagram?", a: "No. Finding Reels that took off, seeing why they worked, and getting a shot plan and editing guide are free without logging in. Connecting Instagram adds your personal audit of your own Reels." },
  { q: "Will you spam me on WhatsApp?", a: "No. We'll message you when it's your turn, and with important updates only. You can ask us to stop any time." },
  { q: "Can it guarantee my Reel goes viral?", a: "No tool can promise that. We show you what has worked for creators like you, so every Reel you post is a better bet." },
];

function Faq() {
  return (
    <section id="faq" className="scroll-mt-16 bg-card py-20">
      <div className={`${wrap} max-w-3xl`}>
        <Eyebrow>FAQ</Eyebrow>
        <h2 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight sm:text-[44px]">
          Questions, <Accent>answered</Accent>.
        </h2>
        <div className="mt-8 divide-y divide-border rounded-2xl border border-border bg-background">
          {FAQS.map((f) => (
            <details key={f.q} className="group px-5 py-1 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-bold">
                {f.q}
                <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <p className="pb-4 text-[15px] leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="relative overflow-hidden py-24">
      <div className="pointer-events-none absolute left-1/2 top-1/2 size-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ig-pink/15 blur-[130px]" aria-hidden />
      <div className={`${wrap} relative flex flex-col items-center text-center`}>
        <h2 className="text-[36px] font-extrabold leading-tight tracking-tight sm:text-[54px]">
          Stop guessing. Start <Accent>growing</Accent>.
        </h2>
        <p className="mt-4 max-w-lg text-[17px] text-muted-foreground">Join the waitlist and get your free account audit first when we open.</p>
        <div className="mt-8 w-full max-w-lg">
          <JoinForm compact />
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border py-10">
      <div className={`${wrap} flex flex-col items-center justify-between gap-4 sm:flex-row`}>
        <div className="flex items-center gap-2">
          <LogoMark className="size-7" />
          <span className="font-extrabold">Riyaz.ai</span>
        </div>
        <p className="text-[13px] text-muted-foreground">Made in India for creators. Not affiliated with Instagram or Meta.</p>
      </div>
    </footer>
  );
}

/** Phone-only bar after the hero: the main action for their niche, plus Join. */
function StickyJoin() {
  const niche = useLandingNiche();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 700);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (!show) return null;
  const n = nicheById(niche);
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-border bg-background/95 p-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
      {n && n.mode !== "waitlist" ? (
        <MainAction niche={n.id} compact />
      ) : (
        <a
          href="#top"
          onClick={() => logEvent("sticky_click", { to: "pick" })}
          className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-ig-gradient text-[15px] font-bold text-primary-foreground shadow-ig"
        >
          Try it free
        </a>
      )}
      <a
        href="#join"
        onClick={() => logEvent("sticky_click", { to: "join" })}
        className="inline-flex h-12 items-center justify-center rounded-xl border border-border bg-card px-5 text-[15px] font-bold"
      >
        Join
      </a>
    </div>
  );
}

/** The earlier waitlist page, kept so we can compare: open the site with ?page=waitlist. */
function useOldPageFlag(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(new URLSearchParams(window.location.search).get("page") === "waitlist"), []);
  return on;
}

function Home() {
  const nicheTest = useNicheTestFlag();
  const evalFlag = useEvalReviewFlag();
  const quickWatchKey = useQuickWatchFlag();
  const shotList = useShotListFlag();
  const oldPage = useOldPageFlag();
  if (shotList) return <ShotListPreview id={shotList.id} reviewKey={shotList.key} />;
  if (quickWatchKey !== null) return <QuickWatchReview reviewKey={quickWatchKey} />;
  if (evalFlag) return evalFlag.set.startsWith("qt-") ? <QuickTagReview reviewKey={evalFlag.key} setId={evalFlag.set} /> : <EvalReview reviewKey={evalFlag.key} />;
  if (!oldPage && !nicheTest) return <Landing />;
  return (
    <div className="min-h-screen bg-background pb-[76px] text-foreground md:pb-0">
      <Nav />
      <main>
        {nicheTest && <NicheFinderTest initialJob={nicheTest.job} />}
        <Hero />
        <StudiedStrip />
        <Pains />
        <Features />
        <AuditSection />
        <QuizSection />
        <How />
        <ForYou />
        <Testers />
        <Perks />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <StickyJoin />
    </div>
  );
}
