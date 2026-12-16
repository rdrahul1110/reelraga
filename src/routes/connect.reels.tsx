import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ExternalLink, Lightbulb, Users } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { CardSkeletons, ErrorState } from "@/components/app/States";
import { Cover } from "@/components/reel/Cover";
import { fmtCount } from "@/lib/format";
import { myConnectionQuery, myReelCardsQuery, type MyReelCards } from "@/lib/igAuth";
import { FocusBanner, PlanVerdicts, ProgressStrip, useLoop } from "@/components/loop/LoopBits";
import { NUMBER_MEANINGS, newPeopleLine, reportFix, reportLines, splitSummary, type CardLine, type Mark } from "@/lib/reportCard";

export const Route = createFileRoute("/connect/reels")({
  head: () => ({ meta: [{ title: "Your Reel report cards · Riyaz" }] }),
  component: ReelCardsPage,
});

const MARK: Record<Mark, { dot: string; word: string }> = {
  good: { dot: "bg-opportunity-strong", word: "Better than usual" },
  ok: { dot: "bg-muted-foreground/50", word: "About usual" },
  low: { dot: "bg-pink-strong", word: "Below usual" },
  none: { dot: "bg-muted", word: "" },
};

function ReelCardsPage() {
  const conn = useQuery(myConnectionQuery);
  const connected = Boolean(conn.data?.connected);
  const q = useQuery({ ...myReelCardsQuery, enabled: connected });
  const d = q.data;
  const split = splitSummary(d?.split ?? null);
  const { loop } = useLoop();

  return (
    <>
      <AppHeader back title="Your Reels" />
      <main className="space-y-4 px-3 pb-24 pt-3">
        {conn.data && !connected && (
          <div className="rounded-xl border border-border bg-card p-5 text-center">
            <p className="text-[15px] font-bold">Connect Instagram to see your report cards</p>
            <Link to="/connect" className="mt-3 inline-flex h-11 items-center rounded-xl bg-ig-gradient px-5 text-[14px] font-bold text-primary-foreground">
              Connect Instagram
            </Link>
          </div>
        )}
        {q.isError && !d && <ErrorState what="your Reels" onRetry={() => void q.refetch()} />}
        {connected && !d && !q.isError && <CardSkeletons count={3} />}

        {d && (
          <>
            <p className="px-1 text-[12.5px] leading-snug text-muted-foreground">
              The 3 numbers that decide how far a Reel goes, in plain words, each compared with your usual Reel
              {d.usual?.reels ? ` (your last ${d.usual.reels})` : ""}.
            </p>

            <FocusBanner />
            {loop.data && <PlanVerdicts loop={loop.data} />}
            {loop.data && <ProgressStrip loop={loop.data} />}

            {split && (
              <section className="rounded-xl border border-border bg-card p-4" aria-labelledby="who-h">
                <h2 id="who-h" className="flex items-center gap-1.5 text-[15px] font-bold">
                  <Users className="size-4 text-pink-strong" aria-hidden /> Who saw your Reels
                </h2>
                <p className="mt-1 text-[14px] font-semibold">{split.headline}</p>
                <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-secondary" role="img" aria-label={`${split.newPct}% new people, ${100 - split.newPct}% followers`}>
                  <span className="bg-pink-strong" style={{ width: `${split.newPct}%` }} />
                  <span className="bg-ink/70" style={{ width: `${100 - split.newPct}%` }} />
                </div>
                <p className="mt-1.5 flex justify-between text-[11.5px] text-muted-foreground tabular-nums">
                  <span>New people {split.newPct}%</span>
                  <span>Followers {100 - split.newPct}%</span>
                </p>
                <p className="mt-2 text-[13px] leading-snug text-muted-foreground">{split.meaning}</p>
                <p className="mt-1.5 text-[11px] text-muted-foreground">Last {d.split?.days ?? 28} days, all your posts. Instagram doesn't split this per Reel.</p>
              </section>
            )}

            {d.reels.length === 0 && (
              <div className="rounded-xl border border-border bg-card p-6 text-center text-[14px] text-muted-foreground">No Reels synced yet. Check back tomorrow.</div>
            )}
            <ul className="space-y-3">
              {d.reels.map((r) => (
                <ReelCard key={r.ig_media_id} r={r} d={d} />
              ))}
            </ul>
          </>
        )}
      </main>
    </>
  );
}

function ReelCard({ r, d }: { r: MyReelCards["reels"][number]; d: MyReelCards }) {
  const [open, setOpen] = useState(false);
  const lines = reportLines(r, d.usual);
  const fix = reportFix(r, lines);
  const newPeople = newPeopleLine(r.reach, d.followers);
  const date = r.posted_at ? new Date(r.posted_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : null;

  return (
    <li className="rounded-xl border border-border bg-card p-3.5">
      <div className="flex gap-3">
        <div className="relative aspect-[9/16] w-16 shrink-0 overflow-hidden rounded-lg border border-border">
          <Cover src={r.thumbnail_url} alt="Your Reel" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[13.5px] font-semibold leading-snug">{(r.caption ?? "").split("\n")[0] || "Your Reel"}</p>
          <p className="mt-0.5 text-[12px] text-muted-foreground tabular-nums">
            {[date, r.views != null ? `${fmtCount(r.views)} views` : null].filter(Boolean).join(" · ")}
          </p>
          {r.permalink && (
            <a href={r.permalink} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-[12px] font-semibold underline">
              Open on Instagram <ExternalLink className="size-3" aria-hidden />
            </a>
          )}
        </div>
      </div>

      {r.too_early ? (
        <p className="mt-3 rounded-lg bg-secondary p-2.5 text-[13px] leading-snug">{fix}</p>
      ) : (
        <>
          <ul className="mt-3 space-y-2.5">
            {lines.map((l) => (
              <Line key={l.id} l={l} />
            ))}
          </ul>
          <p className="mt-3 flex gap-2 rounded-lg bg-primary-soft p-2.5 text-[13px] font-semibold leading-snug text-primary-strong">
            <Lightbulb className="mt-0.5 size-4 shrink-0" aria-hidden /> {fix}
          </p>
          {newPeople && (
            <p className="mt-2 flex gap-2 text-[12.5px] leading-snug text-muted-foreground">
              <Users className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {newPeople}
            </p>
          )}
        </>
      )}

      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="mt-2 inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-muted-foreground">
        {open ? "Hide" : "See"} all numbers <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && (
        <dl className="mt-1 space-y-2 border-t border-border pt-2">
          {NUMBER_MEANINGS.map((n) => {
            const v = r[n.key];
            if (v == null || typeof v === "boolean") return null;
            const shown = n.key === "avg_watch_ms" ? `${(Number(v) / 1000).toFixed(1)}s` : n.key === "skip_rate" ? `${v}%` : fmtCount(Number(v));
            return (
              <div key={n.key}>
                <dt className="flex justify-between text-[13px] font-semibold">
                  <span>{n.label}</span>
                  <span className="tabular-nums">{shown}</span>
                </dt>
                <dd className="text-[12px] leading-snug text-muted-foreground">{n.meaning}</dd>
              </div>
            );
          })}
        </dl>
      )}
    </li>
  );
}

function Line({ l }: { l: CardLine }) {
  const m = MARK[l.mark];
  return (
    <li className="flex gap-2.5">
      <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${m.dot}`} aria-hidden />
      <div className="min-w-0">
        <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
          {l.title}
          {m.word && <span className="normal-case tracking-normal"> · {m.word}</span>}
        </p>
        <p className="text-[14px] leading-snug">{l.text}</p>
        {l.usual && <p className="text-[12px] text-muted-foreground">{l.usual}</p>}
      </div>
    </li>
  );
}
