import { useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Camera,
  ChevronDown,
  Compass,
  Crown,
  Gift,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Lock,
  MessageCircle,
  Rocket,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { LogoMark } from "@/components/app/Logo";
import { JoinForm } from "@/components/waitlist/JoinForm";
import { StoryPhone } from "@/components/waitlist/StoryPhone";
import { getCount } from "@/lib/waitlist";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Riyaz.ai — Know what to post, how to shoot it, and why it works" },
      {
        name: "description",
        content:
          "Riyaz.ai shows you Reels by creators like you that took off, explains why they worked, and gives you a simple plan for your next one. Join the waitlist.",
      },
      { property: "og:title", content: "Riyaz.ai — Coming soon" },
      { property: "og:description", content: "See what made Reels like yours take off, and get a simple plan for your next one. Join the waitlist." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Waitlist,
});

const wrap = "mx-auto w-full max-w-6xl px-5 sm:px-8";

function Accent({ children }: { children: ReactNode }) {
  return <span className="font-display text-[1.12em] font-normal italic text-ig-gradient">{children}</span>;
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
            ["#how", "How it works"],
            ["#features", "What you'll get"],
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
  return (
    <section id="top" className="relative overflow-hidden">
      <div className="pointer-events-none absolute -left-32 top-10 size-[460px] rounded-full bg-ig-pink/15 blur-[120px]" aria-hidden />
      <div className="pointer-events-none absolute -right-24 top-40 size-[420px] rounded-full bg-ig-purple/15 blur-[120px]" aria-hidden />
      <div className={`${wrap} relative grid items-center gap-12 py-14 lg:grid-cols-[1.1fr_1fr] lg:py-20`}>
        <div className="animate-rise">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-[12px] font-semibold text-muted-foreground">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-ig-pink opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-ig-pink" />
            </span>
            Coming soon · Early access opening in batches
          </p>
          <h1 className="mt-5 text-[42px] font-extrabold leading-[1.04] tracking-tight sm:text-[60px]">
            Your next Reel deserves to be <Accent>seen</Accent>.
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted-foreground sm:text-[19px]">
            Riyaz.ai shows you Reels by creators like you that took off, explains why they worked, and gives you a simple plan for your next
            one. All on your phone.
          </p>
          <div id="join" className="mt-8 scroll-mt-24">
            <JoinForm />
          </div>
          {count.data?.count ? (
            <p className="mt-4 flex items-center gap-2 text-[14px] font-semibold tabular-nums">
              <Users className="size-4 text-pink-strong" aria-hidden /> {count.data.count.toLocaleString("en-IN")} creators are already waiting
            </p>
          ) : null}
        </div>
        <div className="flex justify-center">
          <StoryPhone />
        </div>
      </div>
    </section>
  );
}

const PAINS = [
  { Icon: HelpCircle, title: "Not sure what to post", body: "Which song, which trend, which idea? You end up guessing every time." },
  { Icon: Search, title: "No idea why some Reels work", body: "You see someone's Reel blow up, but nobody tells you what they did differently." },
  { Icon: Camera, title: "Just you and a phone", body: "No studio, no team. You need advice that works for how you actually shoot." },
];

function Pains() {
  return (
    <section className="py-20">
      <div className={wrap}>
        <Eyebrow>Sound familiar?</Eyebrow>
        <h2 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight sm:text-[44px]">
          Posting and <Accent>hoping</Accent> isn't a plan.
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PAINS.map(({ Icon, title, body }) => (
            <article key={title} className="rounded-2xl border border-border bg-card p-6 transition-transform hover:-translate-y-1">
              <span className="grid size-11 place-items-center rounded-xl bg-pink-soft text-pink-strong">
                <Icon className="size-6" aria-hidden />
              </span>
              <h3 className="mt-4 text-[18px] font-bold">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const FEATURES = [
  {
    key: "find",
    Icon: Compass,
    tab: "Find",
    title: "Find Reels like yours that took off",
    body: "We track Reels every day and pick out the ones that did far better than usual, from creators your size, in your style.",
    points: ["Creators with the same kind of following as you", "Same setup: phone, home, no studio", "Fresh every day"],
  },
  {
    key: "understand",
    Icon: Lightbulb,
    tab: "Understand",
    title: "See exactly why they worked",
    body: "For every Reel we break down what happened, in plain words, so you can learn from it in a minute.",
    points: ["What they did in the first second", "The words they put on screen", "Where and how they filmed it"],
  },
  {
    key: "plan",
    Icon: ListChecks,
    tab: "Plan",
    title: "Get a simple plan for your next Reel",
    body: "A short checklist built from what worked for creators like you. Open it, shoot, post.",
    points: ["How to open your Reel", "One twist that stands out", "Hashtags and the best time to post"],
  },
  {
    key: "track",
    Icon: BarChart3,
    tab: "Track",
    title: "See if it worked, and get better each time",
    body: "Check how your Reel did against your own normal, and what to change next time.",
    points: ["Your progress over time", "What to keep, what to drop", "Gentle reminders to stay consistent"],
  },
] as const;

function Features() {
  const [active, setActive] = useState(0);
  const f = FEATURES[active] ?? FEATURES[0];
  return (
    <section id="features" className="scroll-mt-16 bg-card py-20">
      <div className={wrap}>
        <Eyebrow>What you'll get</Eyebrow>
        <h2 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight sm:text-[44px]">
          One app. Four <Accent>superpowers</Accent>.
        </h2>
        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Features">
          {FEATURES.map((x, i) => (
            <button
              key={x.key}
              type="button"
              role="tab"
              aria-selected={active === i}
              onClick={() => setActive(i)}
              className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px] font-semibold transition-colors ${active === i ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground hover:bg-border"}`}
            >
              <x.Icon className="size-4" aria-hidden /> {x.tab}
            </button>
          ))}
        </div>
        <div key={f.key} role="tabpanel" className="mt-8 grid animate-rise gap-8 rounded-3xl border border-border bg-background p-6 sm:p-10 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="grid size-14 place-items-center rounded-2xl bg-ig-gradient text-primary-foreground">
              <f.Icon className="size-7" aria-hidden />
            </span>
            <h3 className="mt-5 text-[26px] font-extrabold leading-tight">{f.title}</h3>
            <p className="mt-3 text-[16px] leading-relaxed text-muted-foreground">{f.body}</p>
          </div>
          <ul className="space-y-3">
            {f.points.map((p, i) => (
              <li key={p} className="flex animate-rise items-center gap-3 rounded-2xl border border-border bg-card p-4 text-[15px] font-semibold" style={{ animationDelay: `${i * 120}ms` }}>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-opportunity-soft text-[14px] font-extrabold text-opportunity-strong">{i + 1}</span>
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  { title: "Tell us what you create", body: "Your style, your size, how you shoot. Takes a minute. No Instagram password needed." },
  { title: "See Reels that worked", body: "A feed of Reels by creators like you that did far better than usual, and why." },
  { title: "Shoot with a plan", body: "A short checklist for your next Reel. Then see how it did and keep improving." },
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
      </div>
    </section>
  );
}

const FOR_YOU = [
  "You post Reels on Instagram",
  "You shoot on your phone",
  "You have under 50K followers",
  "You sing, play or make music",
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
          We're starting with singers and musicians. Dancers, comedians, food, fashion and fitness creators are next. Tell us what you create
          when you join.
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
  { Icon: Rocket, title: "Early access", body: "Get in before everyone else, in small batches." },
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

function Founder() {
  return (
    <section className="py-20">
      <div className={`${wrap} max-w-3xl`}>
        <div className="rounded-3xl border border-border bg-card p-8 sm:p-10">
          <Eyebrow>Why we're building this</Eyebrow>
          <p className="mt-4 font-display text-[26px] italic leading-snug sm:text-[30px]">
            "Talented creators post every day and get ignored, while others blow up and nobody can explain why. We think the difference can be
            learned. Riyaz means practice, and we want to make every creator's practice count."
          </p>
          <p className="mt-6 text-[15px] font-bold">Rahul Das</p>
          <p className="text-[14px] text-muted-foreground">Founder, Riyaz.ai</p>
        </div>
      </div>
    </section>
  );
}

const FAQS = [
  { q: "When does Riyaz.ai launch?", a: "We're opening early access in small batches soon. Join the waitlist and we'll message you when it's your turn." },
  { q: "Is it free?", a: "Early access is free. Later there will be a paid plan with extra features, and people who join early get a founding member price." },
  { q: "Do I need to give my Instagram password?", a: "No. We never ask for your password. Later you'll be able to connect your account through Instagram's official login if you want deeper insights." },
  { q: "Who is it for?", a: "Creators who post Reels, starting with singers and musicians. Other kinds of creators are coming next." },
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
        <p className="mt-4 max-w-lg text-[17px] text-muted-foreground">Join the waitlist and be first in line when we open.</p>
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

function StickyJoin() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
      <a href="#join" className="flex h-12 w-full items-center justify-center rounded-xl bg-ig-gradient text-[16px] font-bold text-primary-foreground shadow-ig">
        Join the waitlist
      </a>
    </div>
  );
}

function Waitlist() {
  return (
    <div className="min-h-screen bg-background pb-[76px] text-foreground md:pb-0">
      <Nav />
      <main>
        <Hero />
        <Pains />
        <Features />
        <How />
        <ForYou />
        <Testers />
        <Perks />
        <Founder />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <StickyJoin />
    </div>
  );
}
