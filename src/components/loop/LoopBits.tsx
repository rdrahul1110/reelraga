import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Clock, Crosshair, Hourglass, Loader2, PartyPopper, TrendingDown, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Cover } from "@/components/reel/Cover";
import { answerMyPlan, myConnectionQuery, myLoopQuery, trackMyPlan, untrackMyPlan, type LoopPlan, type MyLoop } from "@/lib/igAuth";
import { FOCUS_TEXT, focusState, focusVerdict, hoursSince, progressLine, smallWin, usualFromSeries, type Metric } from "@/lib/loop";
import { reportFix, reportLines } from "@/lib/reportCard";

/** Loop data, only for creators who connected Instagram. */
export function useLoop() {
  const conn = useQuery(myConnectionQuery);
  const connected = Boolean(conn.data?.connected);
  const loop = useQuery({ ...myLoopQuery, enabled: connected });
  return { connected, loop };
}

/** "Your focus" — the one thing to work on in the next Reel, from your own last Reels. */
export function FocusBanner({ compact = false }: { compact?: boolean }) {
  const { connected, loop } = useLoop();
  if (!connected || !loop.data) return null;
  const usual = usualFromSeries(loop.data.series);
  const st = focusState(loop.data.series, usual);
  if (!st.focus) return null;
  const f = FOCUS_TEXT[st.focus];
  return (
    <section className="rounded-xl border-2 border-primary-strong/25 bg-primary-soft p-3.5" aria-label="Your focus">
      <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.08em] text-primary-strong">
        <Crosshair className="size-3.5" aria-hidden /> Your focus for this Reel
      </p>
      <p className="mt-1 text-[15px] font-bold">{f.title}</p>
      <p className="text-[13px] leading-snug text-foreground/80">{f.how}</p>
      {!compact && (
        <p className="mt-1.5 text-[11.5px] text-muted-foreground">
          From your last Reels. Meet it twice in a row and it becomes a habit{st.habits.length ? ` (habits so far: ${st.habits.map((h) => FOCUS_TEXT[h].title.toLowerCase()).join(", ")})` : ""}.
        </p>
      )}
    </section>
  );
}

/** On a shot plan: "Shooting this one? Track it" — then we find the posted Reel and judge it after 3 days. */
export function TrackPlanCard({ sourceVideoId, song }: { sourceVideoId: string; song: string | null }) {
  const { connected, loop } = useLoop();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  if (!connected || !loop.data) return null;
  const plan = loop.data.plans.find((p) => p.source_video_id === sourceVideoId);

  const track = async () => {
    setBusy(true);
    try {
      await trackMyPlan(sourceVideoId, song);
      await qc.invalidateQueries({ queryKey: ["ig-loop"] });
      toast("Tracking this plan. Post your Reel and we'll find it.");
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (plan) {
    return (
      <section className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-3">
        <Check className="size-4 shrink-0 text-opportunity-strong" aria-hidden />
        <p className="min-w-0 flex-1 text-[13px] leading-snug">
          {plan.status === "confirmed" ? "Your Reel from this plan is linked. " : "Tracking this plan. After you post, we'll find your Reel. "}
          <Link to="/connect/reels" className="font-semibold underline">
            See it
          </Link>
        </p>
      </section>
    );
  }
  return (
    <section className="rounded-xl border border-border bg-card p-3.5">
      <p className="text-[14px] font-bold">Shooting this one?</p>
      <p className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground">
        Track it. After you post, we'll find your Reel on Instagram and tell you how it did after 3 days, with one thing to improve next time.
      </p>
      <button
        type="button"
        onClick={() => void track()}
        disabled={busy}
        className="mt-2.5 inline-flex h-10 items-center gap-2 rounded-xl bg-pink-strong px-4 text-[13.5px] font-bold text-primary-foreground disabled:opacity-60"
      >
        {busy && <Loader2 className="size-4 animate-spin" aria-hidden />} Track this plan
      </button>
    </section>
  );
}

/** Your tracked plans: confirm the matched Reel, "don't judge yet", then the 72-hour verdict. */
export function PlanVerdicts({ loop }: { loop: MyLoop }) {
  if (!loop.plans.length) return null;
  const usual = usualFromSeries(loop.series);
  return (
    <section aria-labelledby="plans-h" className="space-y-2.5">
      <h2 id="plans-h" className="px-1 text-[16px] font-extrabold">
        Reels from your plans
      </h2>
      {loop.plans.map((p) => (
        <PlanCard key={p.id} p={p} loop={loop} usual={usual} />
      ))}
    </section>
  );
}

function PlanCard({ p, loop, usual }: { p: LoopPlan; loop: MyLoop; usual: ReturnType<typeof usualFromSeries> }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const act = async (fn: () => Promise<void>, msg?: string) => {
    setBusy(true);
    try {
      await fn();
      await qc.invalidateQueries({ queryKey: ["ig-loop"] });
      if (msg) toast(msg);
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const title = p.song_title ? `Your "${p.song_title}" plan` : "Your plan";

  // Waiting for the Reel to be posted.
  if (p.status === "waiting") {
    return (
      <div className="rounded-xl border border-border bg-card p-3.5">
        <p className="flex items-center gap-1.5 text-[14px] font-bold">
          <Clock className="size-4 text-muted-foreground" aria-hidden /> {title}
        </p>
        <p className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground">
          Waiting for you to post it. We check your Instagram every night and will ask you to confirm the Reel.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={() => setPicking((v) => !v)} className="h-9 rounded-lg bg-secondary px-3 text-[12.5px] font-semibold">
            I've posted it
          </button>
          <button type="button" disabled={busy} onClick={() => void act(() => untrackMyPlan(p.id), "Stopped tracking")} className="h-9 rounded-lg px-3 text-[12.5px] font-semibold text-muted-foreground">
            Stop tracking
          </button>
        </div>
        {picking && <PickReel loop={loop} onPick={(id) => void act(() => answerMyPlan(p.id, true, id), "Linked. We'll judge it after 3 days.")} />}
      </div>
    );
  }

  const r = p.reel;
  if (!r) return null;
  const hours = hoursSince(r.posted_at);

  // We found a likely Reel: one-tap confirm.
  if (p.status === "suggested") {
    return (
      <div className="rounded-xl border-2 border-pink-strong/30 bg-card p-3.5">
        <p className="text-[14px] font-bold">Is this the Reel from {p.song_title ? `your "${p.song_title}" plan` : "your plan"}?</p>
        <div className="mt-2 flex gap-3">
          <div className="relative aspect-[9/16] w-14 shrink-0 overflow-hidden rounded-md border border-border">
            <Cover src={r.thumbnail_url} alt="Your Reel" />
          </div>
          <p className="line-clamp-3 text-[12.5px] leading-snug text-muted-foreground">{(r.caption ?? "").split("\n")[0] || "Your Reel"}</p>
        </div>
        <div className="mt-2.5 flex gap-2">
          <button type="button" disabled={busy} onClick={() => void act(() => answerMyPlan(p.id, true), "Linked. We'll judge it after 3 days.")} className="h-10 flex-1 rounded-xl bg-pink-strong text-[13.5px] font-bold text-primary-foreground">
            Yes, that's it
          </button>
          <button type="button" disabled={busy} onClick={() => void act(() => answerMyPlan(p.id, false))} className="h-10 flex-1 rounded-xl bg-secondary text-[13.5px] font-bold">
            No
          </button>
        </div>
      </div>
    );
  }

  // Confirmed, but under 72 hours: don't judge yet.
  if (r.too_early) {
    const left = hours != null ? Math.max(1, 72 - hours) : null;
    return (
      <div className="rounded-xl border border-border bg-card p-3.5">
        <p className="flex items-center gap-1.5 text-[14px] font-bold">
          <Hourglass className="size-4 text-muted-foreground" aria-hidden /> {title}: posted ✔
        </p>
        <p className="mt-0.5 text-[13px] leading-snug">
          Don't judge it yet. Reels keep growing for 2–3 days{left ? `. Your verdict is ready in about ${left} hours` : ""}.
        </p>
        <p className="mt-1.5 text-[12px] text-muted-foreground">Meanwhile: reply to the first comments, and share it to your Story.</p>
      </div>
    );
  }

  // The 72-hour verdict.
  const lines = reportLines(r, usual);
  const st = focusState(loop.series.filter((x) => (x.posted_at ?? "") < (r.posted_at ?? "")), usual);
  const fv = focusVerdict(r, usual, st.focus);
  const win = smallWin(r, loop.series);
  const after = focusState(loop.series.filter((x) => (x.posted_at ?? "") <= (r.posted_at ?? "")), usual);
  return (
    <div className="rounded-xl border border-border bg-card p-3.5">
      <p className="text-[14px] font-bold">{title}: your 3-day verdict</p>
      {fv && (
        <p className={`mt-1.5 flex gap-1.5 text-[13px] font-semibold leading-snug ${fv.met ? "text-opportunity-strong" : "text-pink-strong"}`}>
          {fv.met ? <Check className="mt-0.5 size-4 shrink-0" aria-hidden /> : <Crosshair className="mt-0.5 size-4 shrink-0" aria-hidden />} {fv.text}
        </p>
      )}
      {win && (
        <p className="mt-1.5 flex gap-1.5 text-[13px] font-semibold text-rising-strong">
          <PartyPopper className="mt-0.5 size-4 shrink-0" aria-hidden /> {win}
        </p>
      )}
      <ul className="mt-2 space-y-1">
        {lines.map((l) => (
          <li key={l.id} className="text-[13px] leading-snug">
            <span className="font-semibold">{l.title}:</span> {l.text}
            {l.mark === "good" ? " 🟢" : l.mark === "low" ? " 🔴" : ""}
          </li>
        ))}
      </ul>
      <p className="mt-2 rounded-lg bg-primary-soft p-2.5 text-[13px] font-semibold leading-snug text-primary-strong">
        {after.focus ? `Next focus: ${FOCUS_TEXT[after.focus].title}. ${FOCUS_TEXT[after.focus].how}` : reportFix(r, lines)}
      </p>
    </div>
  );
}

function PickReel({ loop, onPick }: { loop: MyLoop; onPick: (id: string) => void }) {
  if (!loop.recent_reels.length) return <p className="mt-2 text-[12.5px] text-muted-foreground">We haven't synced a new Reel yet. Check back tomorrow.</p>;
  return (
    <div className="mt-2.5">
      <p className="text-[12.5px] font-semibold">Which one is it?</p>
      <div className="mt-1.5 grid grid-cols-3 gap-2">
        {loop.recent_reels.map((x) => (
          <button key={x.ig_media_id} type="button" onClick={() => onPick(x.ig_media_id)} className="overflow-hidden rounded-lg border border-border text-left">
            <div className="relative aspect-[9/16]">
              <Cover src={x.thumbnail_url} alt="Your Reel" />
            </div>
            <p className="truncate px-1.5 py-1 text-[10.5px] text-muted-foreground">{(x.caption ?? "").split("\n")[0] || "Reel"}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Your last Reels, three numbers, one line each, with a small trend chart. */
export function ProgressStrip({ loop }: { loop: MyLoop }) {
  const rows = (["hook", "watch", "spread"] as Metric[]).map((m) => ({ m, p: progressLine(loop.series, m) })).filter((x) => x.p);
  if (!rows.length) return null;
  return (
    <section className="rounded-xl border border-border bg-card p-4" aria-labelledby="prog-h">
      <h2 id="prog-h" className="text-[15px] font-bold">Your progress</h2>
      <p className="text-[12px] text-muted-foreground">Your first 3 vs your latest 3 Reels.</p>
      <ul className="mt-2.5 space-y-2.5">
        {rows.map(({ m, p }) => (
          <li key={m} className="flex items-center gap-3">
            <Spark values={p!.values} />
            <p className="min-w-0 flex-1 text-[13.5px] font-semibold leading-snug">{p!.text}</p>
            {p!.up === true ? <TrendingUp className="size-4 shrink-0 text-opportunity-strong" aria-label="Going up" /> : p!.up === false ? <TrendingDown className="size-4 shrink-0 text-pink-strong" aria-label="Going down" /> : null}
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-[11.5px] leading-snug text-muted-foreground">One below-usual Reel doesn't undo a trend. Look at the line, not one dot.</p>
    </section>
  );
}

function Spark({ values }: { values: number[] }) {
  const w = 72, h = 24;
  const lo = Math.min(...values), hi = Math.max(...values);
  const x = (i: number) => (values.length === 1 ? w / 2 : (i / (values.length - 1)) * (w - 4) + 2);
  const y = (v: number) => (hi === lo ? h / 2 : h - 3 - ((v - lo) / (hi - lo)) * (h - 6));
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0" aria-hidden>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.75" className="text-foreground/70" />
      <circle cx={x(values.length - 1)} cy={y(values[values.length - 1]!)} r="2.5" className="fill-pink-strong" />
    </svg>
  );
}
