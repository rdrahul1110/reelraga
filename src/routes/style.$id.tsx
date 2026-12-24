import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, Copy, ExternalLink, Eye, Flame, Hash, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app/AppHeader";
import { StepLine } from "@/components/explore/StepLine";
import { BottomDock } from "@/components/app/BottomDock";
import { CardSkeletons, ErrorState } from "@/components/app/States";
import { Cover } from "@/components/reel/Cover";
import { OfferCard } from "@/components/reel/OfferCard";
import { ReelPlayer } from "@/components/reel/ReelPlayer";
import { styleReelQuery } from "@/lib/api";
import { fmtCount, styleNicheWord } from "@/lib/format";
import { logEvent } from "@/lib/landing";
import { checksStore, toggleCheck, useLocal } from "@/lib/local";
import { RecipeChips, MomentsList } from "@/components/style/Moments";
import { Fold } from "@/components/app/Fold";
import { DeepWatch } from "@/components/style/DeepWatch";
import { MakeItMine } from "@/components/style/MakeItMine";
import { PartsCard } from "@/components/style/PartsCard";
import { SaveButton } from "@/components/style/SaveButton";
import { buildMoments, recipeChips } from "@/lib/moments";
import { buildStylePlan, deepStylePlan, styleLabelText, styleReachLine, styleWhyLines, type WhyLine } from "@/lib/stylePlan";

export const Route = createFileRoute("/style/$id")({
  head: () => ({ meta: [{ title: "Why it worked · Riyaz" }] }),
  component: StyleReelPage,
});

const GROUPS: WhyLine["group"][] = ["Opening", "Format", "Sound", "Look", "Text & caption"];

function StyleReelPage() {
  const { id } = Route.useParams();
  const q = useQuery(styleReelQuery(id));
  const checks = useLocal(checksStore);
  const [mine, setMine] = useState(false);
  const d = q.data;

  if (q.isError && !d)
    return (
      <>
        <AppHeader back title="Why it worked" />
        <main className="px-4 pt-4">
          <ErrorState what="this Reel" onRetry={() => void q.refetch()} />
        </main>
      </>
    );
  if (!d)
    return (
      <>
        <AppHeader back title="Why it worked" />
        <main className="px-4 pt-4">
          <CardSkeletons count={3} />
        </main>
      </>
    );
  if (!d.found)
    return (
      <>
        <AppHeader back title="Why it worked" />
        <main className="px-4 pt-8 text-center text-[14px] text-muted-foreground">
          This Reel isn't available any more. <Link to="/style" className="font-semibold text-foreground underline">See other Reels</Link>
        </main>
      </>
    );

  const why = styleWhyLines(d);
  const tagPlan = buildStylePlan(d);
  // Everything the creator said or wrote: our tips must not hand these sentences back as "your version".
  const theirs = [d.parts?.line?.real, d.first_3s_text, ...(d.deep_watch?.timeline ?? []).flatMap((r) => [r.screen_text, r.spoken])].filter((x): x is string => Boolean(x));
  const plan = d.deep_watch?.plan ? deepStylePlan(d.deep_watch.plan, tagPlan, theirs) : tagPlan;
  const done = checks[`style:${id}`] ?? [];
  const total = plan.reduce((n, s) => n + s.steps.length, 0);
  const scriptReady = Boolean(d.deep_watch?.plan && d.deep_watch.script_questions?.length);
  const label = styleLabelText(d.label);
  const reach = styleReachLine(d);
  const word = styleNicheWord(d.niche);
  // Fashion and GRWM get the watch-first layout (recipe + 3 moments); fitness gets it once a deep watch exists.
  const moments = d.niche === "fashion" || d.niche === "grwm" || (d.niche === "fitness" && d.deep_watch?.top_moments?.length) ? buildMoments(d) : null;

  const copyPlan = async () => {
    const idea = d.deep_watch?.plan?.idea ? `Idea: ${d.deep_watch.plan.idea}\n\n` : "";
    const text = idea + plan.map((s) => `${s.title}\n${s.steps.map((x) => `- ${x.title}${x.detail ? `: ${x.detail}` : ""}${x.fill ? ` (Your version: ${x.fill})` : ""}`).join("\n")}`).join("\n\n");
    try {
      await navigator.clipboard.writeText(`My shot plan (from @${d.handle}'s Reel)\n\n${text}`);
      toast("Plan copied");
    } catch {
      toast("Couldn't copy. Long-press to select instead.");
    }
  };

  const breakdown = (
    <>
        {d.deep_watch ? <DeepWatch dw={d.deep_watch} /> : null}

        {moments ? (
          <>
            <RecipeChips chips={recipeChips(d)} />
            <MomentsList moments={moments.moments} source={moments.source} videoId={d.video_id} handle={d.handle} />
            <Fold title="Full breakdown" summary="Every detail we noted, for the curious">
        <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="flex items-center gap-1.5 text-[16px] font-bold">
              <Sparkles className="size-4 text-pink-strong" aria-hidden /> What this Reel does
            </h2>
            <div className="mt-2 space-y-3">
              {GROUPS.map((g) => {
                const lines = why.filter((w) => w.group === g);
                if (!lines.length) return null;
                return (
                  <div key={g}>
                    <p className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-muted-foreground">{g}</p>
                    <ul className="mt-1 space-y-1.5">
                      {lines.map((l) => (
                        <li key={l.text} className="text-[14px] leading-snug">
                          {l.text}
                          {l.share && <span className="block text-[12px] text-muted-foreground">{l.share}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-[11.5px] leading-snug text-muted-foreground">Early data from recent {word} Reels: patterns, not guarantees.</p>
          </section>
        {d.hashtags.length > 0 && (
            <section className="rounded-xl border border-border bg-card p-4">
              <h2 className="flex items-center gap-1.5 text-[15px] font-bold">
                <Hash className="size-4" aria-hidden /> Hashtags used
              </h2>
              <p className="mt-1.5 flex flex-wrap gap-1.5">
                {d.hashtags.slice(0, 20).map((h) => (
                  <span key={h} className="rounded-full bg-secondary px-2 py-0.5 text-[12px] font-semibold">
                    #{h}
                  </span>
                ))}
              </p>
            </section>
          )}
            </Fold>
          </>
        ) : (
          <>
        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="flex items-center gap-1.5 text-[16px] font-bold">
            <Sparkles className="size-4 text-pink-strong" aria-hidden /> What this Reel does
          </h2>
          <div className="mt-2 space-y-3">
            {GROUPS.map((g) => {
              const lines = why.filter((w) => w.group === g);
              if (!lines.length) return null;
              return (
                <div key={g}>
                  <p className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-muted-foreground">{g}</p>
                  <ul className="mt-1 space-y-1.5">
                    {lines.map((l) => (
                      <li key={l.text} className="text-[14px] leading-snug">
                        {l.text}
                        {l.share && <span className="block text-[12px] text-muted-foreground">{l.share}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11.5px] leading-snug text-muted-foreground">Early data from recent {word} Reels: patterns, not guarantees.</p>
        </section>

        {d.hashtags.length > 0 && (
          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="flex items-center gap-1.5 text-[15px] font-bold">
              <Hash className="size-4" aria-hidden /> Hashtags used
            </h2>
            <p className="mt-1.5 flex flex-wrap gap-1.5">
              {d.hashtags.slice(0, 20).map((h) => (
                <span key={h} className="rounded-full bg-secondary px-2 py-0.5 text-[12px] font-semibold">
                  #{h}
                </span>
              ))}
            </p>
          </section>
        )}

          </>
        )}
    </>
  );
  const checklist = (
        <section aria-labelledby="plan-h">
          <div className="flex items-end justify-between px-1">
            <h2 id="plan-h" className="text-[18px] font-extrabold">Shoot your version</h2>
            <p className="text-[12px] font-semibold text-muted-foreground tabular-nums">
              {done.length}/{total} done
            </p>
          </div>
          {scriptReady && (
            <button type="button" onClick={() => void copyPlan()} className="mt-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-[13px] font-semibold text-primary-strong">
              <Copy className="size-4" aria-hidden /> Copy this plan
            </button>
          )}
          {d.deep_watch?.plan?.idea && (
            <p className="mt-1.5 rounded-xl bg-pink-soft p-3 text-[14px] font-semibold leading-snug">
              <span className="block text-[11.5px] font-bold uppercase tracking-[0.1em] text-pink-strong">The recipe</span>
              {d.deep_watch.plan.idea}
            </p>
          )}
          <div className="mt-2 space-y-3">
            {plan.map((stage, si) => (
              <div key={stage.id} className="rounded-xl border border-border bg-card p-3.5">
                <p className="text-[14.5px] font-bold">
                  {si + 1}. {stage.title}
                </p>
                <ul className="mt-2 space-y-2.5">
                  {stage.steps.map((s) => {
                    const on = done.includes(s.id);
                    return (
                      <li key={s.id}>
                        <button type="button" onClick={() => toggleCheck(`style:${id}`, s.id)} className="flex w-full items-start gap-2.5 text-left" aria-pressed={on}>
                          <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border ${on ? "border-transparent bg-opportunity-strong text-white" : "border-border"}`}>
                            {on && <Check className="size-3.5" aria-hidden />}
                          </span>
                          <span>
                            <span className={`block text-[14px] font-semibold ${on ? "text-muted-foreground line-through" : ""}`}>{s.title}</span>
                            {s.detail && <span className="block text-[13px] leading-snug text-muted-foreground">{s.detail}</span>}
                            {s.fill && (
                              <span className="mt-1 block rounded-md border border-violet-200 bg-violet-50 px-2 py-1 text-[12.5px] leading-snug">
                                <b className="text-violet-700">Your version: </b>
                                {s.fill}
                              </span>
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>
  );

  return (
    <>
      <AppHeader back title="Why it worked" />
      <main className="space-y-4 px-3 pb-40 pt-3">
        <StepLine at={1} />
        <ReelPlayer
          link={d.permalink}
          handle={d.handle}
          showOpenLink={false}
          instagramOnly={d.licensed_audio === true}
          poster={
            <div className="relative mx-auto aspect-[9/16] h-[46vh] max-h-[420px] overflow-hidden rounded-2xl border border-border bg-secondary">
              <Cover src={d.thumb} alt={`Reel by @${d.handle}`} eager />
            </div>
          }
        />
        <section className="flex gap-3">
          <div className="min-w-0 flex-1 space-y-1.5 pt-1">
            {label && (
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-bold ${d.label === "breakout" ? "bg-rising-strong text-white" : "bg-rising-soft text-rising-strong"}`}>
                {d.label === "breakout" ? <Flame className="size-3.5" aria-hidden /> : null} {label}
              </span>
            )}
            {!label && d.pinned && <span className="inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-[12px] font-bold">📌 Pinned by the creator</span>}
            <p className="text-[15px] font-bold">@{d.handle}</p>
            {reach && <p className="text-[14px] font-semibold text-rising-strong">{reach}</p>}
            <p className="flex items-center gap-1 text-[12.5px] text-muted-foreground tabular-nums">
              <Eye className="size-3.5" aria-hidden /> {fmtCount(d.views)} views · {fmtCount(d.followers)} followers
            </p>
            {d.usual_views ? <p className="text-[12.5px] text-muted-foreground tabular-nums">Their usual Reel: {fmtCount(d.usual_views)} views</p> : null}
          </div>
        </section>

        <OfferCard offer={d.offer} />

        {d.parts ? (
          <>
            <PartsCard parts={d.parts} videoId={d.video_id} handle={d.handle} />
            <Fold title="See the full breakdown" summary="Second by second, key checks, why it works" onToggle={(open) => open && logEvent("breakdown_open", { video_id: d.video_id, what: "watch" })}>
              <div className="space-y-4">{breakdown}</div>
            </Fold>
            <Fold title="Filming checklist" summary={`${done.length} of ${total} done`} onToggle={(open) => open && logEvent("breakdown_open", { video_id: d.video_id, what: "checklist" })}>
              {checklist}
            </Fold>
          </>
        ) : (
          <>
            {breakdown}
        {d.deep_watch?.plan && (
          <button type="button" onClick={() => setMine(true)} className="w-full rounded-xl border-[1.5px] border-pink-strong/40 bg-pink-soft p-3.5 text-left">
            <span className="block text-[15px] font-extrabold">✨ Make it mine</span>
            <span className="block text-[12.5px] text-muted-foreground">Your own version of this recipe: fitted to where and how you film, with your script.</span>
          </button>
        )}
        {d.deep_watch?.plan && d.deep_watch.script_questions?.length ? (
          <Link to="/script/$id" params={{ id: d.video_id }} className="block w-full rounded-xl border-[1.5px] border-violet-300 bg-violet-50 p-3.5 text-left">
            <span className="block text-[15px] font-extrabold">🎬 Write my script</span>
            <span className="block text-[12.5px] text-muted-foreground">Your word-for-word script, then a shot list: what to film, how to stand, what to say. Voice is optional.</span>
          </Link>
        ) : null}
        {d.deep_watch?.plan && <MakeItMine open={mine} onClose={() => setMine(false)} videoId={d.video_id} dw={d.deep_watch} />}
            {checklist}
          </>
        )}
        {d.permalink && (
          <a href={d.permalink} target="_blank" rel="noreferrer" className="mx-auto flex min-h-11 w-fit items-center gap-1 text-[13px] font-semibold text-muted-foreground">
            Open on Instagram <ExternalLink className="size-3.5" aria-hidden />
          </a>
        )}
      </main>

      {/* One main button: write my script when this Reel is ready for it, else take the plan along. */}
      <BottomDock>
        <div className="flex gap-2">
        <SaveButton variant="dock" from="reel" reel={{ video_id: d.video_id, handle: d.handle, thumbnail_url: d.thumb, reach_x: d.reach_x, link: d.permalink }} />
        {scriptReady ? (
          <Link to="/script/$id" params={{ id: d.video_id }} onClick={() => logEvent("make_mine", { video_id: d.video_id, card: Boolean(d.parts) })} className="inline-flex h-13 min-w-0 flex-1 items-center justify-center rounded-xl bg-ig-gradient text-[16px] font-bold text-primary-foreground shadow-ig">
            Make my version
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => void copyPlan()}
            className="inline-flex h-13 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-ig-gradient text-[15px] font-bold text-primary-foreground shadow-ig"
          >
            <Copy className="size-4" aria-hidden /> Copy my shot plan
          </button>
        )}
        </div>
      </BottomDock>
    </>
  );
}
