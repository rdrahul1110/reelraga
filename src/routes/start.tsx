import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check } from "lucide-react";
import { LogoMark } from "@/components/app/Logo";
import { ErrorState } from "@/components/app/States";
import { igButton } from "@/components/app/ui-classes";
import { Cover } from "@/components/reel/Cover";
import { Skeleton } from "@/components/ui/skeleton";
import { heroQuery } from "@/lib/api";
import { fmtCount, fmtReach } from "@/lib/format";
import { useProfile } from "@/lib/local";

export const Route = createFileRoute("/start")({
  head: () => ({
    meta: [
      { title: "ReelRaga — Find singing Reels that broke out, then shoot yours" },
      { name: "description", content: "Real breakout singing Reels from creators your size, why each one worked, and a shoot plan you can film today." },
      { property: "og:title", content: "ReelRaga — Find singing Reels that broke out" },
      { property: "og:description", content: "Real breakout singing Reels from creators your size, and a shoot plan you can film today." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Welcome,
});

const BENEFITS = [
  "Real Reels from singers your size that broke out",
  "See exactly why each one worked",
  "Leave with a shoot plan you can film today",
];

function Welcome() {
  const hero = useQuery(heroQuery);
  const hasProfile = Boolean(useProfile()?.genre);
  const h = hero.data;

  return (
    <main className="px-5 pb-10 pt-5">
      <div className="flex items-center justify-center gap-2">
        <LogoMark className="size-7" />
        <span className="text-[19px] font-extrabold tracking-tight">ReelRaga</span>
      </div>

      <div className="relative mx-auto mt-5 w-[62%] max-w-[250px]">
        <div className="relative aspect-[9/16] overflow-hidden rounded-3xl bg-secondary shadow-ig">
          {hero.isPending && <Skeleton className="size-full rounded-none" />}
          {h && (
            <a href={h.link} target="_blank" rel="noreferrer" aria-label={`Open the Reel by @${h.handle} on Instagram`} className="block size-full">
              <Cover src={h.thumbnail_url} alt={`Cover of a Reel by @${h.handle}`} eager />
              <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 to-transparent px-3.5 pb-3.5 pt-16 text-primary-foreground">
                <span className="block truncate text-[15px] font-bold">@{h.handle}</span>
                {h.song && <span className="block truncate text-[12px] font-medium opacity-90">♪ {h.song}</span>}
              </span>
            </a>
          )}
        </div>
        {h && (
          <span
            data-testid="hero-stamp"
            className="absolute -right-9 -top-3 animate-stamp rounded-2xl border-4 border-card bg-opportunity-strong px-3 py-1.5 text-[38px] font-extrabold leading-none tabular-nums text-primary-foreground shadow-lg"
          >
            {fmtReach(h.reach_x)}
          </span>
        )}
      </div>

      {hero.isError && (
        <div className="mt-4">
          <ErrorState what="today's breakout" onRetry={() => void hero.refetch()} />
        </div>
      )}

      <div className="mt-5 min-h-[28px] text-center">
        {h ? (
          <p className="text-[19px] font-extrabold tabular-nums tracking-tight">
            {fmtCount(h.followers)} followers <ArrowRight className="mx-0.5 inline size-5 text-opportunity-strong" aria-label="to" />{" "}
            <span className="text-opportunity-strong">{fmtCount(h.views)} views</span>
          </p>
        ) : (
          hero.isPending && <Skeleton className="mx-auto h-6 w-56 rounded-full" />
        )}
      </div>
      <h1 className="sr-only">ReelRaga: find singing Reels that broke out</h1>

      <ul className="mx-auto mt-4 max-w-[320px] space-y-2">
        {BENEFITS.map((b) => (
          <li key={b} className="flex items-start gap-2 text-[14px] font-medium leading-snug">
            <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-opportunity-soft">
              <Check className="size-3.5 text-opportunity-strong" strokeWidth={3} aria-hidden />
            </span>
            {b}
          </li>
        ))}
      </ul>

      <Link to={hasProfile ? "/feed" : "/lane"} className={`${igButton} mt-6`}>
        {hasProfile ? "Open my feed" : "Find Reels like this for me"}
      </Link>
      <p className="mt-2.5 text-center text-[12px] text-muted-foreground">No Instagram login. 1 minute.</p>
    </main>
  );
}
