import { useEffect, useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Compass, HelpCircle, TrendingDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { nearSizeQuery } from "@/lib/api";
import { fmtCount } from "@/lib/format";
import { Container, CoverCard, Eyebrow, Heading, StartButton } from "./shared";

const PROBLEMS = [
  {
    Icon: TrendingDown,
    title: "Copying big creators doesn't carry over",
    body: "A singer with 500K followers gets views from their fans. Their numbers tell you nothing about what works at your size.",
  },
  {
    Icon: Compass,
    title: "Trending audio isn't a plan",
    body: "Knowing a song is popular doesn't tell you which part to sing, how to open, or where to film.",
  },
  {
    Icon: HelpCircle,
    title: "Nobody tells you why it worked",
    body: "You see a cover blow up, but not the first-second hook, the light, or the text on screen that made people stop.",
  },
];

export function Problems() {
  return (
    <section className="bg-background py-20">
      <Container>
        <Eyebrow>The problem</Eyebrow>
        <Heading before="Posting covers and" accent="hoping" after=" isn't working." />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PROBLEMS.map(({ Icon, title, body }) => (
            <article key={title} className="rounded-2xl border border-border bg-card p-6 transition-transform hover:-translate-y-1">
              <span className="grid size-11 place-items-center rounded-xl bg-pink-soft text-pink-strong">
                <Icon className="size-6" aria-hidden />
              </span>
              <h3 className="mt-4 text-[18px] font-bold leading-snug">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}

const PRESETS = [300, 1200, 5000, 20000];

function useDebounced<T>(value: T, ms = 350): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Type your follower count: see your breakout number and real breakouts from creators your size. */
export function Calculator() {
  const id = useId();
  const [raw, setRaw] = useState("1200");
  const parsed = Math.min(5_000_000, Math.max(0, Number(raw.replace(/[^0-9]/g, "")) || 0));
  const followers = useDebounced(parsed);
  const q = useQuery({ ...nearSizeQuery(followers), enabled: followers >= 50 });
  const d = q.data;

  return (
    <section id="calculator" className="scroll-mt-16 bg-ink py-20 text-ink-foreground">
      <Container className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div>
          <Eyebrow dark>Try it</Eyebrow>
          <Heading dark before="What's a" accent="breakout" after=" for you?" />
          <p className="mt-4 max-w-md text-[16px] leading-relaxed text-ink-muted">
            A breakout is a Reel that gets 5× or more of its creator's followers in views. Tell us your size and we'll show you real ones
            from creators like you.
          </p>
          <label htmlFor={id} className="mt-8 block text-[13px] font-bold uppercase tracking-wide text-ink-muted">
            Your followers
          </label>
          <input
            id={id}
            inputMode="numeric"
            autoComplete="off"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            className="mt-2 h-16 w-full max-w-sm rounded-2xl border border-ink-line bg-ink-line/40 px-5 text-[32px] font-extrabold tabular-nums text-ink-foreground outline-none transition-colors focus:border-ig-pink"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setRaw(String(p))}
                className={`h-10 rounded-full px-4 text-[13px] font-semibold tabular-nums transition-colors ${parsed === p ? "bg-ink-foreground text-ink" : "bg-ink-line/60 text-ink-foreground hover:bg-ink-line"}`}
              >
                {fmtCount(p)}
              </button>
            ))}
          </div>
          <div className="mt-8 rounded-2xl bg-ig-gradient p-[1.5px]">
            <div className="rounded-[15px] bg-ink px-5 py-4">
              <p className="text-[13px] font-semibold text-ink-muted">Your breakout number</p>
              <p className="text-[40px] font-extrabold leading-tight tabular-nums" aria-live="polite">
                {parsed >= 50 ? `${fmtCount(parsed * 5)} views` : "—"}
              </p>
              <p className="text-[13px] text-ink-muted">{parsed >= 50 ? `That's 5× your ${fmtCount(parsed)} followers.` : "Enter at least 50 followers."}</p>
            </div>
          </div>
        </div>

        <div>
          <p className="text-[14px] font-semibold text-ink-muted">Real breakouts from creators closest to your size</p>
          <div className="mt-4 grid grid-cols-3 gap-3 sm:gap-4">
            {d?.items.length
              ? d.items.map((r) => (
                  <Link key={r.video_id} to="/reel/$id" params={{ id: r.video_id }} className="group block transition-transform hover:-translate-y-1">
                    <CoverCard r={r} />
                    <p className="mt-2 text-[12px] font-semibold leading-snug text-ink-muted group-hover:text-ink-foreground">See why it worked →</p>
                  </Link>
                ))
              : Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="aspect-[9/16] rounded-2xl bg-ink-line" />)}
          </div>
          <StartButton className="mt-8 w-full sm:w-auto">Get my shoot plan</StartButton>
        </div>
      </Container>
    </section>
  );
}
