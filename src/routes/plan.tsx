import { useState } from "react";
import { createFileRoute, Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, Copy, ExternalLink } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { BottomDock } from "@/components/app/BottomDock";
import { CardSkeletons, ErrorState } from "@/components/app/States";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { Cover } from "@/components/reel/Cover";
import { useCopy } from "@/hooks/use-copy";
import { planQuery, type ShootPlan } from "@/lib/api";
import { fmtCount, fmtReach, strongBasics, topBasics } from "@/lib/format";
import { planPickStore, planReelsStore, useLocal, useProfile, type PlanPick } from "@/lib/local";

export const Route = createFileRoute("/plan")({
  head: () => ({
    meta: [
      { title: "Your shoot plan — ReelRaga" },
      { name: "description", content: "Pick an opening, add one twist and follow the basics that worked for breakout Reels in your lane." },
      { property: "og:title", content: "Your shoot plan — ReelRaga" },
      { property: "og:description", content: "Pick an opening, add one twist and follow the basics that worked." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlanPage,
});

const H2 = "text-[17px] font-extrabold tracking-tight";
const confChip = (c: string | null | undefined) =>
  c ? (
    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${c === "strong" ? "bg-opportunity-soft text-opportunity-strong" : "bg-rising-soft text-rising-strong"}`}>
      {c === "strong" ? "Strong" : "Early sign"}
    </span>
  ) : null;

function PlanPage() {
  const hydrated = useHydrated();
  const profile = useProfile();
  const q = useQuery(planQuery(profile));
  const noLane = hydrated && !profile?.genre;

  return (
    <>
      <AppHeader step={3} back />
      <main className="space-y-5 px-4 pb-40 pt-4">
        <h1 className="sr-only">Your shoot plan</h1>
        {noLane && (
          <div className="rounded-xl border border-border bg-card p-6 text-center">
            <p className="text-[15px] font-semibold">Pick your lane first</p>
            <p className="mt-1 text-[13px] text-muted-foreground">Your plan is built from Reels in the lane you choose.</p>
            <Link to="/lane" className={`${igButton} mt-4`}>
              Pick my lane
            </Link>
          </div>
        )}
        {!noLane && !q.data && !q.isError && <CardSkeletons count={4} />}
        {q.isError && <ErrorState what="your plan" onRetry={() => void q.refetch()} />}
        {q.data && !q.data.available && (
          <div className="rounded-xl border border-border bg-card p-6 text-center" data-testid="plan-thin">
            <p className="text-[15px] font-semibold leading-snug">There aren't enough Reels in this lane yet for an honest plan</p>
            <p className="mt-1 text-[13px] text-muted-foreground">We'd rather show nothing than guess. Try a wider lane.</p>
            <Link to="/lane" className={`${secondaryButton} mt-4 h-11`}>
              Change my lane
            </Link>
          </div>
        )}
        {q.data?.available && <Plan plan={q.data} />}
      </main>
    </>
  );
}

function Plan({ plan }: { plan: ShootPlan }) {
  const navigate = useNavigate();
  const { copy, copiedKey } = useCopy();
  const added = useLocal(planReelsStore);
  const savedPick = useLocal(planPickStore);
  const hooks = plan.hooks ?? [];
  const twists = plan.twists ?? [];
  const basics = strongBasics(plan.blueprint?.items ?? []);
  const hashtags = plan.blueprint?.hashtags ?? [];
  const captions = plan.blueprint?.caption_examples ?? [];
  const posting = plan.blueprint?.posting_window;
  const target = plan.your_target;

  const [hookKey, setHookKey] = useState<string | null>(null);
  const [twistTitle, setTwistTitle] = useState<string | null | undefined>(undefined);
  const chosenHook = hooks.find((h) => h.key === (hookKey ?? savedPick?.hook.key)) ?? hooks[0];
  const chosenTwist = twists.find((t) => t.title === (twistTitle === undefined ? savedPick?.twist?.title : twistTitle));

  const ready = () => {
    if (!chosenHook) return;
    const pick: PlanPick = {
      niche_label: plan.niche?.label ?? "",
      hook: { key: chosenHook.key, title: chosenHook.title, how: chosenHook.how },
      ...(chosenTwist ? { twist: { title: chosenTwist.title, action: chosenTwist.action } } : {}),
      // The opening is the hook the user just chose, so the generic opening row would contradict it.
      basics: topBasics((plan.blueprint?.items ?? []).filter((b) => b.field !== "hook_type")).map((b) => ({ label: b.label, action: b.action, proof: b.proof })),
      ...(target?.breakout_views != null ? { target: { breakout_views: target.breakout_views, text: target.text ?? "" } } : {}),
      ...(posting?.window ? { posting_window: posting.window } : {}),
      hook_titles: hooks.slice(0, 3).map((h) => h.title),
      saved_at: new Date().toISOString(),
    };
    planPickStore.set(pick);
    void navigate({ to: "/ready" });
  };

  return (
    <>
      {(plan.personalisation_notes ?? []).map((n) => (
        <p key={n} className="rounded-xl bg-rising-soft px-3.5 py-2.5 text-[13px] font-medium leading-snug text-rising-strong">
          {n}
        </p>
      ))}

      <section className="rounded-2xl bg-ink p-5 text-ink-foreground">
        <p className="text-[12px] font-bold uppercase tracking-wide text-ink-muted">Your target{plan.niche?.label ? ` · ${plan.niche.label}` : ""}</p>
        {target?.breakout_views != null ? (
          <>
            <p className="mt-1 text-[44px] font-extrabold leading-none tabular-nums">
              <span className="text-ig-gradient">{fmtCount(target.breakout_views)}</span> <span className="text-[17px] font-bold">views</span>
            </p>
            {target.text && <p className="mt-2 text-[13px] leading-snug text-ink-muted">{target.text}</p>}
          </>
        ) : (
          <>
            <p className="mt-1 text-[15px] font-semibold leading-snug">{target?.text ?? "Tell us your followers and we'll set your breakout target."}</p>
            <Link to="/about" className="mt-2 inline-flex min-h-11 items-center text-[14px] font-semibold underline underline-offset-4">
              Add my numbers
            </Link>
          </>
        )}
      </section>

      {added.length > 0 && (
        <section>
          <h2 className="text-[13px] font-bold uppercase tracking-wide text-muted-foreground">From Reels you added</h2>
          <ul className="mt-2 space-y-2">
            {added.map((r) => (
              <li key={r.video_id}>
                <Link to="/reel/$id" params={{ id: r.video_id }} className="flex items-center gap-3 rounded-xl border border-border bg-card p-2.5 active:scale-[0.99]">
                  <span className="aspect-[9/16] w-11 shrink-0 overflow-hidden rounded-lg bg-secondary">
                    <Cover src={r.thumbnail_url} alt="" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-bold">
                      @{r.handle} {r.reach_x != null && <span className="tabular-nums text-opportunity-strong">· {fmtReach(r.reach_x)}</span>}
                    </span>
                    {r.tip && <span className="line-clamp-2 text-[12px] leading-snug text-muted-foreground">{r.tip}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {hooks.length > 0 && (
        <section className="space-y-2.5">
          <h2 className={H2}>1. Pick your opening</h2>
          {hooks.map((h) => {
            const on = chosenHook?.key === h.key;
            return (
              <div key={h.key} className={`overflow-hidden rounded-xl border bg-card ${on ? "border-primary ring-1 ring-primary" : "border-border"}`} data-testid="hook-card">
                <button type="button" aria-pressed={on} onClick={() => setHookKey(h.key)} className="flex w-full items-start gap-3 p-4 text-left active:scale-[0.99]">
                  <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${on ? "border-primary bg-primary text-primary-foreground" : "border-border"}`} aria-hidden>
                    {on && <Check className="size-3" strokeWidth={4} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-bold leading-snug">{h.title}</span>
                    <span className="mt-1 block text-[13px] leading-snug text-muted-foreground">{h.how}</span>
                    <span className="mt-1.5 block text-[12px] font-bold tabular-nums text-opportunity-strong">{h.proof}</span>
                  </span>
                </button>
                {h.references.length > 0 && (
                  <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-4">
                    {h.references.map((r) => (
                      <a key={r.link} href={r.link} target="_blank" rel="noreferrer" aria-label={`Open @${r.handle} on Instagram`} className="w-[104px] shrink-0 active:scale-[0.98]">
                        <span className="relative block aspect-[9/16] overflow-hidden rounded-lg bg-secondary">
                          <Cover src={r.thumbnail_url} alt={`Cover of a Reel by @${r.handle}`} />
                          {r.reach_x != null && (
                            <span className="absolute left-1.5 top-1.5 rounded-full bg-opportunity-strong px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-primary-foreground">
                              {fmtReach(r.reach_x)}
                            </span>
                          )}
                          <ExternalLink className="absolute right-1.5 top-1.5 size-3.5 text-primary-foreground drop-shadow" aria-hidden />
                        </span>
                        <span className="mt-1 block truncate text-[11px] font-bold">@{r.handle}</span>
                        {r.first_3s_text && <span className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">“{r.first_3s_text}”</span>}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {twists.length > 0 && (
        <section className="space-y-2.5">
          <h2 className={H2}>2. Add one twist</h2>
          {twists.map((t) => {
            const on = chosenTwist?.title === t.title;
            return (
              <button
                key={t.title}
                type="button"
                aria-pressed={on}
                onClick={() => setTwistTitle(on ? null : t.title)}
                className={`block w-full rounded-xl border bg-card p-4 text-left active:scale-[0.99] ${on ? "border-primary ring-1 ring-primary" : "border-border"}`}
                data-testid="twist-card"
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="text-[15px] font-bold leading-snug">{t.title}</span>
                  {confChip(t.confidence)}
                </span>
                <span className="mt-1 block text-[13px] leading-snug">{t.action}</span>
                <span className="mt-1.5 block text-[12px] font-semibold tabular-nums text-opportunity-strong">{t.proof}</span>
              </button>
            );
          })}
        </section>
      )}

      {basics.length > 0 && (
        <section>
          <h2 className={H2}>3. The basics that worked</h2>
          <ul className="mt-2.5 divide-y divide-border rounded-xl border border-border bg-card">
            {basics.map((b) => (
              <li key={b.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3" data-testid="basic-row">
                <span className="min-w-0">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{b.label}</span>
                  <span className="block text-[14px] font-medium leading-snug">{b.action}</span>
                </span>
                <span className="max-w-[92px] text-right text-[12px] font-bold tabular-nums text-opportunity-strong">{b.proof}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(posting?.window || hashtags.length > 0 || captions.length > 0) && (
        <section className="space-y-4 rounded-xl border border-border bg-card p-4">
          <h2 className={H2}>Post it</h2>
          {posting?.window && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Best time to post</p>
              <p className="mt-0.5 flex items-center gap-2 text-[17px] font-extrabold tabular-nums">
                {posting.window} {confChip(posting.confidence)}
              </p>
              {posting.breakouts_in_window != null && posting.breakouts_with_time != null && (
                <p className="text-[12px] tabular-nums text-muted-foreground">
                  {fmtCount(posting.breakouts_in_window)} of {fmtCount(posting.breakouts_with_time)} breakouts were posted then
                </p>
              )}
            </div>
          )}
          {hashtags.length > 0 && (
            <div>
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Hashtags · tap to copy</p>
                <button type="button" onClick={() => void copy("all-tags", hashtags.join(" "))} className="inline-flex min-h-11 items-center gap-1 text-[13px] font-semibold text-primary-strong">
                  <Copy className="size-3.5" aria-hidden /> {copiedKey === "all-tags" ? "Copied!" : "Copy all"}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {hashtags.map((h) => (
                  <button key={h} type="button" onClick={() => void copy(h, h)} className="min-h-11 rounded-full bg-primary-soft px-3 text-[13px] font-semibold text-primary-strong active:scale-95">
                    {copiedKey === h ? "Copied!" : h}
                  </button>
                ))}
              </div>
            </div>
          )}
          {captions.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Captions that worked</p>
              <ul className="mt-1.5 space-y-2">
                {captions.map((c) => (
                  <li key={c.text} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg bg-background p-3">
                    <span className="min-w-0">
                      <span className="block text-[14px] font-medium leading-snug">“{c.text}”</span>
                      <span className="text-[12px] text-muted-foreground">@{c.handle}</span>
                    </span>
                    <button type="button" aria-label={`Copy caption by @${c.handle}`} onClick={() => void copy(`cap:${c.text}`, c.text)} className="grid size-11 place-items-center rounded-full text-primary-strong active:scale-90">
                      {copiedKey === `cap:${c.text}` ? <Check className="size-5" /> : <Copy className="size-5" />}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {(plan.proofs ?? []).length > 0 && (
        <section className="rounded-xl bg-opportunity-soft p-4">
          <h2 className="text-[15px] font-extrabold text-opportunity-strong">You can do this</h2>
          <ul className="mt-2 space-y-2">
            {(plan.proofs ?? []).map((p) => (
              <li key={p.key} className="flex gap-2 text-[13px] font-medium leading-snug">
                <Check className="mt-0.5 size-4 shrink-0 text-opportunity-strong" aria-hidden />
                {p.text}
              </li>
            ))}
          </ul>
        </section>
      )}

      {plan.trust?.text && <p className="text-center text-[12px] tabular-nums text-muted-foreground">{plan.trust.text}</p>}

      <BottomDock>
        <button type="button" onClick={ready} disabled={!chosenHook} className={igButton}>
          I'm ready to shoot
        </button>
      </BottomDock>
    </>
  );
}
