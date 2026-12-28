import { useEffect } from "react";
import { toast } from "sonner";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Clock, Target, X } from "lucide-react";
import { TopBar } from "@/components/app/TopBar";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { Cover } from "@/components/reel/Cover";
import { LineShape } from "@/components/style/PartsCard";
import { breakoutTarget, ownNumbers } from "@/lib/checkin";
import { fmtCount, fmtVsFollowers, isBreakout } from "@/lib/format";
import { fmtClock, savedMomentsStore } from "@/lib/moments";
import { flowsStore, flowTitle, isStarted, keepOldDrafts, removeFlow } from "@/lib/scriptFlow";
import { savedLinesStore, setSavedLine } from "@/lib/saves";
import { attemptsStore, checkinsStore, checksStore, planPickStore, savedStore, shotStepsStore, toggleCheck, useLocal, useProfile } from "@/lib/local";

export const Route = createFileRoute("/ready")({
  head: () => ({
    meta: [
      { title: "Saved & shoot card — Riyaz" },
      { name: "description", content: "Your shoot checklist, the Reels you saved and the ones you've tried." },
      { property: "og:title", content: "Saved & shoot card — Riyaz" },
      { property: "og:description", content: "Your shoot checklist, the Reels you saved and the ones you've tried." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Ready,
});

const H2 = "text-[13px] font-bold uppercase tracking-wide text-muted-foreground";

function Ready() {
  const pick = useLocal(planPickStore);
  const saved = useLocal(savedStore);
  const attempts = useLocal(attemptsStore);
  const notes = useLocal(savedMomentsStore);
  const lines = useLocal(savedLinesStore);
  const scripts = Object.entries(useLocal(flowsStore)).filter(([, f]) => isStarted(f)).sort(([, a], [, b]) => b.at.localeCompare(a.at));
  const checkins = useLocal(checkinsStore);
  const steps = useLocal(shotStepsStore);
  const reels = [...new Set(steps.map((s) => s.handle))];
  const stepsLine = `${steps.length} ${steps.length === 1 ? "step" : "steps"} from ${reels.length === 1 ? `@${reels[0]}'s Reel` : `${reels.length} creators' Reels`}`;
  // Worked out now, from their own numbers: an older plan can still hold a target we made up.
  const target = breakoutTarget(ownNumbers(useProfile()));
  useEffect(keepOldDrafts, []);
  const remove = (k: string, title: string) => {
    const undo = removeFlow(k);
    toast(`Deleted “${title.length > 40 ? `${title.slice(0, 40).trimEnd()}…` : title}”`, { duration: 10_000, action: { label: "Undo", onClick: () => void undo() } });
  };
  const ticked = useLocal(checksStore)["ready"] ?? [];

  const rows = pick
    ? [
        { id: "hook", tag: "Opening", title: pick.hook.title, text: pick.hook.how },
        ...(pick.twist ? [{ id: "twist", tag: "Twist", title: pick.twist.title, text: pick.twist.action }] : []),
        ...pick.basics.map((b, i) => ({ id: `basic-${i}`, tag: b.label, title: b.action, text: b.proof })),
      ]
    : [];
  const done = rows.filter((r) => ticked.includes(r.id)).length;

  return (
    <>
      <TopBar title="Plan" />
      <main className="space-y-6 px-4 pb-10 pt-4">
        <section className="rounded-2xl bg-ink p-4 text-ink-foreground" aria-label="Shoot card">
          <div className="flex items-baseline justify-between gap-2">
            <h1 className="text-[19px] font-extrabold tracking-tight">Your shoot card</h1>
            {pick && (
              <p className="text-[12px] font-semibold tabular-nums text-ink-muted">
                {done} of {rows.length} done
              </p>
            )}
          </div>
          {pick ? (
            <>
              {pick.niche_label && <p className="text-[12px] text-ink-muted">{pick.niche_label}</p>}
              <ul className="mt-3 space-y-1">
                {rows.map((r) => {
                  const on = ticked.includes(r.id);
                  return (
                    <li key={r.id}>
                      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg py-2">
                        <input type="checkbox" className="peer sr-only" checked={on} onChange={() => toggleCheck("ready", r.id)} />
                        <span
                          className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-ring ${on ? "border-opportunity bg-opportunity text-ink" : "border-ink-line"}`}
                          aria-hidden
                        >
                          {on && <Check key="on" className="size-4 animate-pop" strokeWidth={3} />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[11px] font-bold uppercase tracking-wide text-ink-muted">{r.tag}</span>
                          <span className={`block text-[14px] font-semibold leading-snug ${on ? "text-ink-muted line-through" : ""}`}>{r.title}</span>
                          <span className="block text-[12px] leading-snug text-ink-muted">{r.text}</span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              {(target !== null || pick.posting_window) && (
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-ink-line pt-3">
                  {target !== null && (
                    <div>
                      <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-ink-muted">
                        <Target className="size-3.5" aria-hidden /> Target
                      </p>
                      <p className="text-[19px] font-extrabold tabular-nums">{fmtCount(target)} views</p>
                    </div>
                  )}
                  {pick.posting_window && (
                    <div>
                      <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-ink-muted">
                        <Clock className="size-3.5" aria-hidden /> Post at
                      </p>
                      <p className="text-[19px] font-extrabold tabular-nums">{pick.posting_window}</p>
                    </div>
                  )}
                </div>
              )}
              <Link to="/plan" className="mt-3 inline-flex min-h-11 items-center text-[13px] font-semibold underline underline-offset-4">
                Change my plan
              </Link>
              {steps.length > 0 && <Link to="/plan" className={`${igButton} mt-2`}>Open my {steps.length} added {steps.length === 1 ? "step" : "steps"}</Link>}
            </>
          ) : steps.length > 0 ? (
            <>
              <p className="mt-2 text-[14px] leading-snug text-ink-muted">You added {stepsLine}.</p>
              <Link to="/plan" className={`${igButton} mt-4`}>
                Open my shoot plan
              </Link>
            </>
          ) : (
            <>
              <p className="mt-2 text-[14px] leading-snug text-ink-muted">Pick an opening and a twist, and your checklist appears here.</p>
              <Link to="/plan" className={`${igButton} mt-4`}>
                ✨ Build my shoot plan
              </Link>
            </>
          )}
        </section>

        {scripts.length > 0 && (
          <section>
            <h2 className={H2}>Your scripts · {scripts.length}</h2>
            <ul className="mt-2 space-y-2">
              {scripts.map(([k, f]) => (
                <li key={k} className="flex items-start gap-2.5 rounded-xl border border-border bg-card p-3">
                  <Link {...(f.video_id ? { to: "/script/$id" as const, params: { id: f.video_id } } : { to: "/script/new" as const, search: { k } })} className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-[14.5px] font-bold leading-snug">{flowTitle(f)}</span>
                    <span className="mt-0.5 block text-[12.5px] text-muted-foreground">{!f.script ? "Not finished yet. " : f.saved ? "" : "Not saved yet. "}{f.handle ? `Started from @${f.handle}'s Reel` : (f.tip_from ?? (f.tip ? "From an idea in your report" : "From your own thought"))}</span>
                  </Link>
                  <button type="button" aria-label={`Delete ${flowTitle(f)}`} onClick={() => remove(k, flowTitle(f))} className="grid size-11 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground">
                    <X className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2 className={H2}>Saved to shoot{saved.length > 0 && ` · ${saved.length}`}</h2>
          {saved.length === 0 ? (
            <p className="mt-2 rounded-xl border border-border bg-card p-5 text-center text-[13px] text-muted-foreground">
              Tap 🔖 on any Reel and it waits here until you're ready.
            </p>
          ) : (
            <ul className="mt-2 grid grid-cols-3 gap-2">
              {saved.map((r) => (
                <li key={r.video_id}>
                  <Link to={r.page === "style" ? "/style/$id" : "/reel/$id"} params={{ id: r.video_id }} aria-label={`Reel by @${r.handle}`} className="relative block aspect-[9/16] overflow-hidden rounded-xl bg-secondary active:scale-[0.98]">
                    <Cover src={r.thumbnail_url} alt={`Cover of a Reel by @${r.handle}`} />
                    <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 to-transparent px-2 pb-1.5 pt-8 text-primary-foreground">
                      <span className="block truncate text-[11px] font-bold">@{r.handle}</span>
                    </span>
                    {r.reach_x != null && (
                      <span className={`absolute left-1.5 top-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-primary-foreground ${isBreakout(r.reach_x) ? "bg-opportunity-strong" : "bg-scrim"}`}>
                        {fmtVsFollowers(r.reach_x)}
                      </span>
                    )}
                  </Link>
                  <Link to={r.page === "style" ? "/style/$id" : "/shoot/$id"} params={{ id: r.video_id }} className="mt-1 flex min-h-9 items-center justify-center rounded-lg bg-primary-soft text-[11.5px] font-bold text-primary-strong">
                    {r.page === "style" ? "Open the plan" : "Make my plan"}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {lines.length > 0 && (
          <section>
            <h2 className={H2}>First lines you saved · {lines.length}</h2>
            <ul className="mt-2 space-y-2">
              {lines.map((l) => (
                <li key={l.video_id} className="flex items-start gap-2.5 rounded-xl border border-border bg-card p-3">
                  <Link to="/style/$id" params={{ id: l.video_id }} className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold leading-relaxed"><LineShape shape={l.shape} /></span>
                    <span className="mt-0.5 block text-[12px] text-muted-foreground">Shape from @{l.handle}'s Reel</span>
                  </Link>
                  <button type="button" aria-label="Remove line" onClick={() => void setSavedLine(l, false)} className="grid size-11 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground">
                    <X className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {notes.length > 0 && (
          <section>
            <h2 className={H2}>Your notes · {notes.length}</h2>
            <ul className="mt-2 space-y-2">
              {[...notes].reverse().map((n) => (
                <li key={n.id} className="flex items-start gap-2.5 rounded-xl border border-border bg-card p-3">
                  <Link to="/style/$id" params={{ id: n.videoId }} className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-bold leading-snug">⭐ {n.title}</span>
                    <span className="block text-[12.5px] leading-snug text-muted-foreground">{n.copy}</span>
                    <span className="mt-0.5 block text-[11.5px] text-muted-foreground tabular-nums">
                      @{n.handle} · {fmtClock(n.start)}
                    </span>
                  </Link>
                  <button
                    type="button"
                    aria-label="Remove note"
                    onClick={() => savedMomentsStore.update((xs) => xs.filter((x) => x.id !== n.id))}
                    className="grid size-9 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2 className={H2}>Your attempts{attempts.length > 0 && ` · ${attempts.length}`}</h2>
          {attempts.length === 0 ? (
            <p className="mt-2 rounded-xl border border-border bg-card p-5 text-center text-[13px] text-muted-foreground">
              Tap “I made one” on a Reel and we'll help you check how yours did.
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {attempts.map((a) => {
                const result = checkins[a.video_id];
                return (
                  <li key={a.video_id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card p-2.5" data-testid="attempt-row">
                    <span className="aspect-[9/16] w-11 overflow-hidden rounded-lg bg-secondary">
                      <Cover src={a.thumbnail_url} alt="" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-bold">Like @{a.handle}</span>
                      <span className="block text-[12px] tabular-nums text-muted-foreground">
                        {result ? `${fmtCount(result.views)} views logged` : `Made ${new Date(a.date).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`}
                      </span>
                    </span>
                    <Link to="/checkin/$id" params={{ id: a.video_id }} className={`${secondaryButton} h-11 px-3 text-[13px]`}>
                      {result ? "Update" : "How did it do?"}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
