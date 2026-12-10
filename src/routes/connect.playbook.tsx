import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight, ExternalLink, Users } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { Skeleton } from "@/components/ui/skeleton";
import { fmtCount, fmtPercent } from "@/lib/format";
import { myTrendGapQuery, type IgGapRow } from "@/lib/igAuth";

export const Route = createFileRoute("/connect/playbook")({
  head: () => ({ meta: [{ title: "This week's playbook — Riyaz.ai" }] }),
  component: Playbook,
});

function Playbook() {
  const q = useQuery(myTrendGapQuery);
  const g = q.data;
  return (
    <>
      <AppHeader back title="This week's playbook" />
      <main className="space-y-5 px-5 pb-28 pt-5">
        {q.isPending ? (
          <Skeleton className="h-72 rounded-2xl" />
        ) : !g?.ready ? (
          <section className="space-y-3 text-center">
            <p className="text-[18px] font-extrabold">Your playbook is being prepared</p>
            <p className="text-[14px] text-muted-foreground">We need to finish reading your Reels first. Check back in a little while.</p>
            <Link to="/connect/me" className={secondaryButton}>
              Back
            </Link>
          </section>
        ) : (
          <>
            <section>
              <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-primary-strong">
                <Users className="size-4" aria-hidden /> Creators like you vs you
              </p>
              <h1 className="mt-1 text-[24px] font-extrabold leading-tight">What breakout Reels do that yours don't</h1>
              <p className="mt-1.5 text-[14px] text-muted-foreground">
                From {fmtCount(g.peer_breakouts)} breakout Reels by {g.peer_creators} guitar creators near your size, compared with your last {g.my_reels} Reels. Only
                things that are more common in breakouts than in their normal Reels make the list.
              </p>
            </section>

            {(g.rows ?? []).length === 0 ? (
              <p className="rounded-2xl bg-secondary p-4 text-[14px]">
                Nice: you already do what breakout Reels in your niche do. We'll tell you when the pattern shifts.
              </p>
            ) : (
              <ol className="space-y-3">
                {(g.rows ?? []).map((r, i) => (
                  <GapCard key={`${r.field}-${r.value}`} r={r} n={i + 1} />
                ))}
              </ol>
            )}

            {(g.skipped_for_you ?? []).length ? (
              <section className="rounded-2xl bg-secondary p-4">
                <p className="text-[13px] font-bold">Not for you, even though peers do it</p>
                <ul className="mt-1.5 space-y-1 text-[13px] text-muted-foreground">
                  {(g.skipped_for_you ?? []).map((s) => (
                    <li key={`${s.label}-${s.value}`}>
                      {s.label}: {s.value.toLowerCase()} ({fmtPercent(s.peers_pct)} of breakouts). Your Reels like this averaged {fmtCount(s.my_views_with)} views vs{" "}
                      {fmtCount(s.my_views_without)}, so we left it out.
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <Link to="/connect/me" className={igButton}>
              Back to my plan
            </Link>
          </>
        )}
      </main>
    </>
  );
}

function Bar({ label, pct, strong }: { label: string; pct: number; strong?: boolean }) {
  return (
    <div className="grid grid-cols-[88px_1fr_40px] items-center gap-2 text-[12px]">
      <span className={strong ? "font-bold" : "text-muted-foreground"}>{label}</span>
      <span className="h-2.5 overflow-hidden rounded-full bg-secondary">
        <span className={`block h-full rounded-full ${strong ? "bg-ig-gradient" : "bg-muted-foreground/50"}`} style={{ width: `${Math.max(pct, 2)}%` }} />
      </span>
      <span className="text-right font-extrabold tabular-nums">{fmtPercent(pct)}</span>
    </div>
  );
}

function GapCard({ r, n }: { r: IgGapRow; n: number }) {
  const trend = r.trend_pts ?? 0;
  return (
    <li className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[12px] font-bold text-muted-foreground">
            {n}. {r.label}
          </p>
          <p className="text-[17px] font-extrabold leading-snug">{r.value}</p>
        </div>
        {Math.abs(trend) >= 10 ? (
          <span
            className={`flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${trend > 0 ? "bg-opportunity-soft text-opportunity-strong" : "bg-secondary text-muted-foreground"}`}
          >
            {trend > 0 ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
            {trend > 0 ? "Rising" : "Cooling"}
          </span>
        ) : null}
      </div>
      <div className="space-y-1.5">
        <Bar label="Breakouts" pct={r.peers_pct} strong />
        <Bar label="Their normal" pct={r.normal_pct} />
        <Bar label="You" pct={r.my_pct} />
      </div>
      <p className="rounded-xl bg-ink px-3 py-2.5 text-[14px] font-semibold text-ink-foreground">Fix: {r.fix}</p>
      {r.examples.length ? (
        <div className="flex gap-2">
          {r.examples.map((e) => (
            <a
              key={e.permalink ?? e.handle}
              href={e.permalink ?? undefined}
              target="_blank"
              rel="noreferrer"
              className="group relative h-28 w-20 overflow-hidden rounded-xl bg-secondary"
            >
              {e.thumb ? <img src={e.thumb} alt="" className="size-full object-cover" referrerPolicy="no-referrer" /> : null}
              <span className="absolute inset-x-0 bottom-0 flex items-center gap-0.5 truncate bg-black/60 px-1.5 py-0.5 text-[10px] font-bold text-white">
                @{e.handle} <ExternalLink className="size-3 shrink-0" aria-hidden />
              </span>
            </a>
          ))}
          <p className="self-end text-[12px] text-muted-foreground">Breakouts doing this</p>
        </div>
      ) : null}
    </li>
  );
}
