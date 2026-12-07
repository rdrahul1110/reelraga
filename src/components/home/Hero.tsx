import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { LogoMark } from "@/components/app/Logo";
import { Cover } from "@/components/reel/Cover";
import { Skeleton } from "@/components/ui/skeleton";
import { homeStatsQuery, wallQuery, type WallReel } from "@/lib/api";
import { fmtCount, fmtReach } from "@/lib/format";
import { Container, CoverCard, StartButton, updatedLabel } from "./shared";

const NAV = [
  { href: "#how", label: "How it works" },
  { href: "#calculator", label: "Your breakout" },
  { href: "#inside", label: "Inside a breakout" },
  { href: "#faq", label: "FAQ" },
];

export function HomeNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-ink-line/60 bg-ink/85 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-4">
        <a href="#top" className="flex items-center gap-2 text-ink-foreground">
          <LogoMark className="size-8" />
          <span className="text-[18px] font-extrabold tracking-tight">ReelRaga</span>
        </a>
        <nav aria-label="Homepage sections" className="hidden items-center gap-7 md:flex">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="text-[14px] font-medium text-ink-muted transition-colors hover:text-ink-foreground">
              {n.label}
            </a>
          ))}
        </nav>
        <Link
          to="/start"
          className="inline-flex h-10 items-center rounded-full bg-ink-foreground px-5 text-[14px] font-bold text-ink transition-transform hover:scale-[1.03] active:scale-[0.97]"
        >
          Open the app
        </Link>
      </Container>
    </header>
  );
}

/** Three columns of real breakout covers drifting in opposite directions, tilted like a wall. */
function CoverWall({ items }: { items: WallReel[] }) {
  const cols: WallReel[][] = [[], [], []];
  items.forEach((r, i) => cols[i % 3]?.push(r));
  const anim = ["animate-drift-up", "animate-drift-down", "animate-drift-up"];
  return (
    <div className="pointer-events-none relative h-[560px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_12%,black_88%,transparent)] lg:h-[640px]" aria-hidden>
      <div className="grid h-full rotate-[8deg] scale-110 grid-cols-3 gap-3 sm:gap-4">
        {cols.map((col, c) => (
          <div key={c} className={`${anim[c]} flex flex-col gap-3 sm:gap-4 ${c === 1 ? "mt-[-40px]" : ""}`}>
            {[...col, ...col].map((r, i) => (
              <CoverCard key={`${r.video_id}-${i}`} r={r} eager={i < 2} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Hero() {
  const stats = useQuery(homeStatsQuery);
  const wall = useQuery(wallQuery);
  const s = stats.data;
  const updated = updatedLabel(s?.data_as_of);
  const best = s?.best_reach_x;

  return (
    <section id="top" className="relative overflow-hidden bg-ink text-ink-foreground">
      <div className="pointer-events-none absolute -left-40 top-20 size-[520px] rounded-full bg-ig-pink/25 blur-[120px]" aria-hidden />
      <div className="pointer-events-none absolute -right-20 bottom-0 size-[420px] rounded-full bg-ig-purple/30 blur-[120px]" aria-hidden />
      <Container className="relative grid items-center gap-10 py-14 lg:grid-cols-[1.05fr_1fr] lg:py-20">
        <div className="animate-rise">
          <p className="inline-flex items-center gap-2 rounded-full border border-ink-line bg-ink-line/40 px-3 py-1.5 text-[12px] font-semibold text-ink-muted">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-opportunity opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-opportunity" />
            </span>
            For singers who post covers on Instagram
          </p>
          <h1 className="mt-5 text-[44px] font-extrabold leading-[1.02] tracking-tight sm:text-[64px]">
            Your next cover could do{" "}
            <span className="font-display text-[1.1em] font-normal italic text-ig-gradient">
              {best ? fmtReach(best) : "5×+"}
            </span>{" "}
            your followers.
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-ink-muted sm:text-[19px]">
            ReelRaga finds singing Reels that got 5× or more of their creator's followers, shows you why they worked, and turns it into a
            shoot plan you can film on your phone today.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <StartButton />
            <a
              href="#inside"
              className="inline-flex h-13 items-center gap-2 rounded-full border border-ink-line px-6 text-[15px] font-semibold text-ink-foreground transition-colors hover:bg-ink-line/50"
            >
              <Play className="size-4" aria-hidden /> See a breakout taken apart
            </a>
          </div>
          <div className="mt-8 min-h-6 text-[14px] tabular-nums text-ink-muted">
            {s ? (
              <p>
                <span className="font-bold text-ink-foreground">{fmtCount(s.reels_tracked)}</span> Reels tracked ·{" "}
                <span className="font-bold text-ink-foreground">{fmtCount(s.breakouts)}</span> broke out ·{" "}
                <span className="font-bold text-ink-foreground">{fmtCount(s.creators)}</span> creators
                {updated && <span className="block sm:inline"> · {updated}</span>}
              </p>
            ) : (
              stats.isPending && <Skeleton className="h-5 w-72 rounded-full bg-ink-line" />
            )}
          </div>
          <p className="mt-2 text-[13px] text-ink-muted">Free · No Instagram login · About 1 minute</p>
        </div>
        <div className="relative">
          {wall.data && wall.data.length > 0 ? (
            <CoverWall items={wall.data.slice(0, 18)} />
          ) : (
            <div className="grid h-[560px] grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[9/16] rounded-2xl bg-ink-line" />
              ))}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}

/** Endless strip of real "followers → views" cards. */
export function BreakoutStrip() {
  const wall = useQuery(wallQuery);
  const items = wall.data ?? [];
  if (items.length === 0) return null;
  return (
    <section aria-label="Recent breakouts" className="overflow-hidden border-y border-ink-line bg-ink py-5">
      <div className="flex w-max animate-marquee gap-3 hover:[animation-play-state:paused]">
        {[...items, ...items].map((r, i) => (
          <Link
            key={`${r.video_id}-${i}`}
            to="/reel/$id"
            params={{ id: r.video_id }}
            aria-hidden={i >= items.length}
            tabIndex={i >= items.length ? -1 : 0}
            className="flex shrink-0 items-center gap-3 rounded-full border border-ink-line bg-ink-line/40 py-1.5 pl-1.5 pr-4 text-ink-foreground transition-colors hover:bg-ink-line"
          >
            <span className="block size-9 shrink-0 overflow-hidden rounded-full bg-ink-line">
              <Cover src={r.thumbnail_url} alt="" />
            </span>
            <span className="text-[13px] font-semibold tabular-nums">
              @{r.handle} <span className="text-ink-muted">·</span> {fmtCount(r.followers)} → {fmtCount(r.views)}
            </span>
            <span className="text-[13px] font-extrabold tabular-nums text-opportunity">{fmtReach(r.reach_x)}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
