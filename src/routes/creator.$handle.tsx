import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { CardSkeletons, ErrorState } from "@/components/app/States";
import { secondaryButton } from "@/components/app/ui-classes";
import { CreatorReelTile } from "@/components/creators/CreatorReelTile";
import { CreatorPic, CreatorRow, FollowButton } from "@/components/creators/CreatorRow";
import { creatorQuery, creatorsQuery, hitLine, keepsWorking, nicheParam, type CreatorPage } from "@/lib/creators";
import { nicheLabel } from "@/lib/explore";
import { fmtCount } from "@/lib/format";
import type { AppNiche } from "@/lib/landing";

export const Route = createFileRoute("/creator/$handle")({
  validateSearch: (s: Record<string, unknown>): { n?: AppNiche } => {
    const n = nicheParam(s["n"]);
    return n ? { n } : {};
  },
  head: ({ params }) => ({ meta: [{ title: `@${params.handle} · Riyaz` }] }),
  component: CreatorPageView,
});

function CreatorPageView() {
  const { handle } = Route.useParams();
  const { n } = Route.useSearch();
  const q = useQuery(creatorQuery(handle.toLowerCase(), n ?? null));
  return (
    <>
      <AppHeader back title="Creator" />
      <main className="space-y-5 px-3 pb-28 pt-4">
        {q.isError && !q.data && <ErrorState what="this creator" onRetry={() => void q.refetch()} />}
        {!q.data && !q.isError && <CardSkeletons count={3} />}
        {q.data?.found === false && (
          <div className="rounded-xl border border-border bg-card p-6 text-center">
            <p className="text-[15px] font-semibold">We haven't studied @{handle} yet</p>
            <Link to="/creators" className={`${secondaryButton} mt-4 h-11`}>
              See creators we know
            </Link>
          </div>
        )}
        {q.data?.found && <Body key={q.data.creator.handle} d={q.data} />}
      </main>
    </>
  );
}

function Body({ d }: { d: Extract<CreatorPage, { found: true }> }) {
  const c = d.creator;
  const similar = (useQuery(creatorsQuery(d.niche, c.followers, 12)).data ?? []).filter((x) => x.handle !== c.handle).slice(0, 3);
  const works = keepsWorking(c);
  const best = d.reels.filter((r) => r.good);
  const reels = best.length ? best : d.reels.slice(0, 4);
  return (
    <>
      <section>
        <div className="flex items-center gap-4 px-1">
          <CreatorPic src={c.cover} handle={c.handle} className="size-20 text-[26px]" />
          <div className="min-w-0 flex-1">
            <h1 className="break-words text-[19px] font-extrabold leading-tight tracking-tight">@{c.handle}</h1>
            <p className="mt-0.5 text-[13.5px] text-muted-foreground tabular-nums">{c.followers != null ? `${fmtCount(c.followers)} followers` : nicheLabel(d.niche)}</p>
            {c.hits > 0 && <p className="text-[13.5px] font-semibold text-rising-strong">{hitLine(c)}</p>}
          </div>
        </div>
        <div className="mt-3.5 flex gap-2">
          <FollowButton c={c} big />
          <a
            href={`https://www.instagram.com/${encodeURIComponent(c.handle)}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full border border-border bg-card px-4 text-[14px] font-semibold active:scale-95"
          >
            Open Instagram <ExternalLink className="size-4" aria-hidden />
          </a>
        </div>
      </section>

      {works.length > 0 && (
        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="text-[15px] font-bold">{c.hits >= 2 ? "What keeps working for them" : "What they did in that Reel"}</h2>
          <ul className="mt-2 space-y-1.5">
            {works.map((w) => (
              <li key={w} className="flex gap-2 text-[14px] leading-snug">
                <span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full bg-primary" />
                {w}
              </li>
            ))}
          </ul>
          {c.hits >= 2 && <p className="mt-2.5 text-[12.5px] text-muted-foreground">From the {c.hits} Reels below that did better than usual.</p>}
        </section>
      )}

      {reels.length > 0 && (
        <section>
          <h2 className="px-1 text-[15px] font-bold">{best.length === 0 ? "Reels we've seen from them" : c.big === c.hits ? "Their Reels that took off" : "Their best Reels"}</h2>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            {reels.map((r) => (
              <CreatorReelTile key={r.video_id} r={r} />
            ))}
          </div>
        </section>
      )}

      {similar.length > 0 && (
        <section className="rounded-xl border border-border bg-card px-3.5 pb-1 pt-3.5">
          <h2 className="text-[15px] font-bold">More creators like this</h2>
          <ul className="mt-1 divide-y divide-border">
            {similar.map((x) => (
              <CreatorRow key={x.handle} c={x} from="similar" />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
