import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, ChevronDown, Lock, ScanEye, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { LogoMark } from "@/components/app/Logo";
import { Skeleton } from "@/components/ui/skeleton";
import { homeStatsQuery, lanesQuery, voteForLane } from "@/lib/api";
import { fmtCount, humanise } from "@/lib/format";
import { Container, Eyebrow, Heading, StartButton } from "./shared";

export function Honest() {
  const stats = useQuery(homeStatsQuery);
  const s = stats.data;
  const items = [
    { Icon: BadgeCheck, title: "Real Reels, real numbers", body: "Every number comes from public Reels we track. No made-up trends, no fake stats." },
    { Icon: ScanEye, title: "We say when data is thin", body: "Lanes stay 'coming soon' until we have enough Reels to be honest. Early signals are labelled as early." },
    { Icon: Smartphone, title: "Built for phone singers", body: "We tell you when phone audio works, when no instrument is needed, and what you can film at home." },
    { Icon: Lock, title: "No Instagram login", body: "We never ask for your password or account. Your answers stay on your device." },
  ];
  return (
    <section className="bg-background py-20">
      <Container>
        <Eyebrow>Why trust it</Eyebrow>
        <Heading before="Honest data," accent="not" after=" hype." />
        {s && (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [fmtCount(s.reels_tracked), "Reels tracked"],
              [fmtCount(s.breakouts), "broke out"],
              [fmtCount(s.creators), "creators"],
              [fmtCount(s.small_creator_breakouts), "breakouts by creators under 10K"],
            ].map(([n, l]) => (
              <div key={l} className="rounded-2xl border border-border bg-card p-5">
                <p className="text-[34px] font-extrabold tabular-nums text-ig-gradient">{n}</p>
                <p className="text-[13px] font-semibold text-muted-foreground">{l}</p>
              </div>
            ))}
          </div>
        )}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {items.map(({ Icon, title, body }) => (
            <div key={title} className="flex gap-4 rounded-2xl border border-border bg-card p-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-strong">
                <Icon className="size-6" aria-hidden />
              </span>
              <div>
                <h3 className="text-[17px] font-bold">{title}</h3>
                <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

export function Lanes() {
  const lanes = useQuery(lanesQuery);
  const [votes, setVotes] = useState<Record<string, number>>({});
  const vote = async (genre: string) => {
    try {
      const r = await voteForLane(genre);
      setVotes((v) => ({ ...v, [genre]: r.votes }));
      toast(`Thanks! ${humanise(genre)} has ${r.votes} vote${r.votes === 1 ? "" : "s"}`);
    } catch {
      toast("Couldn't save your vote. Try again.");
    }
  };
  return (
    <section className="bg-ink py-20 text-ink-foreground">
      <Container>
        <Eyebrow dark>Lanes</Eyebrow>
        <Heading dark before="Open now, and" accent="coming" after=" next." />
        <p className="mt-3 max-w-xl text-[16px] text-ink-muted">Vote for the lane you want next. We open it once there are enough real Reels.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lanes.data
            ? lanes.data.genres.map((g) => (
                <article key={g.genre} className={`rounded-2xl border p-5 ${g.ready ? "border-transparent bg-ig-gradient" : "border-ink-line bg-ink-line/30"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[20px] font-bold">{humanise(g.genre)}</h3>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${g.ready ? "bg-ink text-ink-foreground" : "bg-ink-line text-ink-muted"}`}>
                      {g.ready ? "Open" : "Coming soon"}
                    </span>
                  </div>
                  <p className={`mt-1 text-[14px] tabular-nums ${g.ready ? "text-primary-foreground" : "text-ink-muted"}`}>
                    {g.reels} Reels · {g.breakouts} broke out
                  </p>
                  {g.ready ? (
                    <Link to="/start" className="mt-5 inline-flex h-11 items-center rounded-full bg-ink px-5 text-[14px] font-bold text-ink-foreground">
                      Open this lane →
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void vote(g.genre)}
                      disabled={votes[g.genre] != null}
                      className="mt-5 inline-flex h-11 items-center rounded-full border border-ink-line px-5 text-[14px] font-bold transition-colors hover:bg-ink-line disabled:opacity-70"
                    >
                      {votes[g.genre] != null ? `Voted · ${votes[g.genre]}` : "Vote for this next"}
                    </button>
                  )}
                </article>
              ))
            : Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl bg-ink-line" />)}
        </div>
      </Container>
    </section>
  );
}

const FAQS = [
  {
    q: "What counts as a breakout?",
    a: "A Reel whose views are at least 5 times its creator's followers. A singer with 1,000 followers who gets 5,000 views has a breakout. It's a fair bar at any size.",
  },
  {
    q: "Do I need to log in with Instagram?",
    a: "No. We only look at public Reels. You tell us a few things about yourself, and those answers stay on your device.",
  },
  {
    q: "Where does the data come from?",
    a: "We track public singing Reels every night, measure how far each one travelled compared with its creator's size, and study what the breakouts had in common.",
  },
  {
    q: "Which songs and genres are covered?",
    a: "Bollywood covers are open now, with unplugged and romantic styles. Other lanes open once we have enough real Reels. Vote above for the one you want next.",
  },
  {
    q: "Will this guarantee my Reel goes viral?",
    a: "No tool can promise that. We show you what has worked for singers like you, so each Reel you post is a better bet.",
  },
  { q: "Is it free?", a: "Yes, while we're in early access." },
];

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-16 bg-background py-20">
      <Container className="max-w-3xl">
        <Eyebrow>FAQ</Eyebrow>
        <Heading before="Questions," accent="answered" after="." />
        <div className="mt-8 divide-y divide-border rounded-2xl border border-border bg-card">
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
      </Container>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-ink py-24 text-center text-ink-foreground">
      <div className="pointer-events-none absolute left-1/2 top-1/2 size-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ig-pink/20 blur-[140px]" aria-hidden />
      <Container className="relative">
        <h2 className="text-[38px] font-extrabold leading-tight tracking-tight sm:text-[56px]">
          Your next Reel deserves a <span className="font-display font-normal italic text-ig-gradient">plan</span>.
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-[17px] text-ink-muted">Free · No Instagram login · About 1 minute</p>
        <StartButton className="mt-8">Find my breakout Reels</StartButton>
      </Container>
    </section>
  );
}

export function HomeFooter() {
  return (
    <footer className="border-t border-ink-line bg-ink py-10 text-ink-muted">
      <Container className="flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="flex items-center gap-2 text-ink-foreground">
          <LogoMark className="size-7" />
          <span className="font-extrabold">ReelRaga</span>
        </div>
        <p className="text-[13px]">Breakout singing Reels, explained. Not affiliated with Instagram or Meta.</p>
        <Link to="/start" className="text-[13px] font-semibold text-ink-foreground hover:underline">
          Open the app
        </Link>
      </Container>
    </footer>
  );
}

/** Mobile-only sticky CTA that shows after the hero. */
export function StickyCta() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-line bg-ink/95 p-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
      <StartButton className="w-full">Find my breakout Reels</StartButton>
    </div>
  );
}
