import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { Cover } from "@/components/reel/Cover";
import { lanesQuery, wallQuery } from "@/lib/api";
import { fmtReach, humanise } from "@/lib/format";
import { Container, Eyebrow, Heading, StartButton } from "./shared";

const STEPS = [
  { title: "Pick your lane", body: "Choose your genre and one style. We only open lanes where we have enough real Reels to be honest with you." },
  { title: "Tell us about you", body: "Followers, phone or mic, your voice, where you can film. Every question is optional, and no Instagram login." },
  { title: "See breakouts like you", body: "A feed of real covers ranked by how close each creator is to you, with a heart, a 'not my style' and full-screen Reels mode." },
  { title: "Get your shoot plan", body: "Your target views, three openings that worked, one twist, the basics, hashtags and a posting time, all from real breakouts." },
];

function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-[280px] rounded-[44px] border-[10px] border-ink bg-background p-3 shadow-2xl">
      <div className="mx-auto mb-3 h-5 w-24 rounded-full bg-ink" aria-hidden />
      <div className="h-[460px] overflow-hidden rounded-[28px]">{children}</div>
    </div>
  );
}

function StepScreen({ step }: { step: number }) {
  const lanes = useQuery(lanesQuery);
  const wall = useQuery(wallQuery);
  const genre = lanes.data?.genres.find((g) => g.ready);
  const covers = wall.data?.slice(0, 4) ?? [];

  if (step === 0) {
    return (
      <div className="space-y-3 p-3">
        <p className="text-[16px] font-extrabold">What do you sing?</p>
        <div className="flex flex-wrap gap-1.5">
          {(lanes.data?.genres ?? []).slice(0, 4).map((g) => (
            <span key={g.genre} className={`rounded-full px-3 py-1.5 text-[12px] font-semibold ${g.ready ? "bg-primary text-primary-foreground" : "border border-dashed border-border text-muted-foreground"}`}>
              {humanise(g.genre)}
              {!g.ready && " · soon"}
            </span>
          ))}
        </div>
        {(genre?.styles ?? []).slice(0, 3).map((s, i) => (
          <div key={s.sub_style} className={`rounded-xl border p-3 ${i === 0 ? "border-2 border-primary bg-primary-soft" : "border-border bg-card"}`}>
            <p className="text-[13px] font-bold">{humanise(s.sub_style)}</p>
            <p className="text-[11px] tabular-nums text-muted-foreground">
              {s.reels} Reels · {s.breakouts} broke out
            </p>
          </div>
        ))}
      </div>
    );
  }
  if (step === 1) {
    const groups = [
      ["Phone only", "Phone + mic"],
      ["Female", "Male"],
      ["No instrument", "Guitar", "Keys"],
      ["Bedroom", "Home", "Outdoors"],
    ];
    return (
      <div className="space-y-4 p-3">
        <p className="text-[16px] font-extrabold">A bit about you</p>
        {groups.map((g, i) => (
          <div key={i} className="flex flex-wrap gap-1.5">
            {g.map((o, j) => (
              <span key={o} className={`rounded-full px-3 py-1.5 text-[12px] font-semibold ${j === 0 ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>
                {o}
              </span>
            ))}
          </div>
        ))}
        <span className="block rounded-lg bg-ig-gradient py-2.5 text-center text-[13px] font-bold text-primary-foreground">Show my Reels</span>
      </div>
    );
  }
  if (step === 2) {
    return (
      <div className="grid grid-cols-2 gap-2 p-2">
        {covers.map((r) => (
          <div key={r.video_id} className="relative aspect-[9/16] overflow-hidden rounded-xl bg-secondary">
            <Cover src={r.thumbnail_url} alt="" />
            <span className="absolute left-1.5 top-1.5 rounded-full bg-opportunity-strong px-1.5 py-0.5 text-[10px] font-extrabold text-primary-foreground">
              {fmtReach(r.reach_x)}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-3 p-3">
      <div className="rounded-xl bg-ink p-3 text-ink-foreground">
        <p className="text-[10px] font-bold uppercase tracking-wide text-ink-muted">Your target</p>
        <p className="text-[20px] font-extrabold">5× your followers</p>
      </div>
      {["Sing the hook at 0:00", "Add one short emoji line", "Voice only, near a window"].map((t) => (
        <div key={t} className="flex items-center gap-2 rounded-xl border border-border bg-card p-2.5 text-[12px] font-semibold">
          <span className="grid size-5 place-items-center rounded-md bg-primary text-primary-foreground">
            <Check className="size-3.5" strokeWidth={3} aria-hidden />
          </span>
          {t}
        </div>
      ))}
    </div>
  );
}

/** Scroll-driven steps with a pinned phone that follows the active step. */
export function HowItWorks() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const els = refs.current.filter(Boolean) as HTMLLIElement[];
    if (!("IntersectionObserver" in window) || els.length === 0) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset["step"]));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section id="how" className="scroll-mt-16 bg-background py-20">
      <Container>
        <Eyebrow>How it works</Eyebrow>
        <Heading before="From scrolling to" accent="shooting" after=" in four steps." />
        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_340px] lg:gap-16">
          <ol className="space-y-6 lg:space-y-[28vh] lg:py-[10vh]">
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                data-step={i}
                className={`rounded-2xl border p-6 transition-all duration-300 ${active === i ? "border-primary bg-card shadow-lg" : "border-border bg-card/60 lg:opacity-50"}`}
              >
                <span className={`grid size-9 place-items-center rounded-full text-[15px] font-extrabold ${active === i ? "bg-ig-gradient text-primary-foreground" : "bg-secondary"}`}>
                  {i + 1}
                </span>
                <h3 className="mt-3 text-[20px] font-bold">{s.title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{s.body}</p>
                <div className="mt-5 lg:hidden">
                  <Phone>
                    <StepScreen step={i} />
                  </Phone>
                </div>
              </li>
            ))}
          </ol>
          <div className="hidden lg:block">
            <div className="sticky top-24">
              <Phone>
                <div key={active} className="h-full animate-rise">
                  <StepScreen step={active} />
                </div>
              </Phone>
            </div>
          </div>
        </div>
        <div className="mt-12 text-center">
          <StartButton>Start with step 1</StartButton>
        </div>
      </Container>
    </section>
  );
}
