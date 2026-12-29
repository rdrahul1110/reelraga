import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Camera, Check, Clapperboard, Info, PlayCircle, ThumbsDown, ThumbsUp, ListChecks, Music, Plus, Scissors, Send, Type, type LucideIcon } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { BottomDock } from "@/components/app/BottomDock";
import { CardSkeletons, ErrorState } from "@/components/app/States";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { Cover } from "@/components/reel/Cover";
import { Fold, MoreLine } from "@/components/app/Fold";
import { BestPart } from "@/components/songs/BestPart";
import { StepLine } from "@/components/explore/StepLine";
import { HookPicker } from "@/components/hooks/HookPicker";
import { rateTutorial, reelQuery, tutorialsQuery, type ReelDetail, type Tutorial } from "@/lib/api";
import { editAppStore, shotStepsStore, toggleShotStep, useLocal, useProfile } from "@/lib/local";
import { buildEditKit, EDIT_APPS } from "@/lib/editKit";
import { buildShootPlan, roleForReel, type CardKey } from "@/lib/shootPlan";
import { appNiche, startAnswersStore } from "@/lib/landing";
import { toast } from "sonner";
import { FocusBanner, TrackPlanCard } from "@/components/loop/LoopBits";

export const Route = createFileRoute("/shoot/$id")({
  head: () => ({
    meta: [
      { title: "My shot plan — Riyaz" },
      { name: "description", content: "A step-by-step plan to shoot your own version of this Reel." },
    ],
  }),
  component: ShootPage,
});

const ICONS: Record<CardKey, LucideIcon> = { song: Music, setup: Camera, shots: Clapperboard, text: Type, post: Send };

function ShootPage() {
  const { id } = Route.useParams();
  const profile = useProfile();
  const q = useQuery(reelQuery(id, profile));
  return (
    <>
      <AppHeader back title="My shot plan" />
      <main className="space-y-4 px-4 pb-48 pt-4">
        {q.isPending && <CardSkeletons />}
        {q.isError && <ErrorState what="this shot plan" onRetry={() => void q.refetch()} />}
        {q.data && !q.data.found && (
          <div className="rounded-xl border border-border bg-card p-6 text-center">
            <p className="text-[15px] font-semibold">We don't have this Reel any more</p>
            <Link to="/feed" className={`${secondaryButton} mt-4 h-11`}>
              Back to Reels
            </Link>
          </div>
        )}
        {q.data?.found && (
          <>
            <StepLine at={1} way="shots" />
            <FocusBanner compact />
            <TrackPlanCard sourceVideoId={id} song={q.data.song ?? null} />
            <Plan id={id} d={q.data} />
          </>
        )}
      </main>
    </>
  );
}

function AddButton({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={on ? `Remove from my shoot plan: ${label}` : `Add to my shoot plan: ${label}`}
      className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[12px] font-bold transition-transform active:scale-95 ${on ? "bg-opportunity-strong text-primary-foreground" : "bg-secondary text-foreground"}`}
    >
      {on ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : <Plus className="size-3.5" aria-hidden />}
      {on ? "Added" : "Add"}
    </button>
  );
}

function Plan({ id, d }: { id: string; d: ReelDetail }) {
  const profile = useProfile();
  const role = roleForReel(d, appNiche(useLocal(startAnswersStore), profile));
  const editApp = useLocal(editAppStore);
  const plan = buildShootPlan(d, profile, role);
  const added = useLocal(shotStepsStore);
  const isOn = (key: string) => added.some((s) => s.key === key);
  const mineHere = added.filter((s) => s.video_id === id).length;

  const toggle = (card: string, stepId: string, text: string) =>
    toggleShotStep({ key: `${id}:${card}:${stepId}`, video_id: id, handle: d.handle, song: d.song, card, text, role });

  const addAll = (card: string, steps: { id: string; text: string }[]) => {
    const missing = steps.filter((s) => !isOn(`${id}:${card}:${s.id}`));
    (missing.length ? missing : steps).forEach((s) => toggle(card, s.id, s.text));
    toast(missing.length ? "Added to your shoot plan" : "Removed from your shoot plan");
  };
  const all = [
    ...plan.cards.flatMap((c) => c.steps.map((s) => ({ card: c.key, id: s.id, text: s.text }))),
    ...plan.shots.map((s) => ({ card: "shots", id: s.id, text: `${s.time} · ${s.title}: ${s.show}` })),
    ...(editApp ? buildEditKit(d, editApp).map((k) => ({ card: "edit", id: k.id, text: kitText(k.title, k.text, editApp) })) : []),
  ];
  const missing = all.filter((s) => !isOn(`${id}:${s.card}:${s.id}`));

  return (
    <>
      <section className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
        <div className="relative aspect-[9/16] w-14 shrink-0 overflow-hidden rounded-lg bg-secondary">
          <Cover src={d.thumbnail_url} alt={`Cover of the Reel by @${d.handle}`} />
        </div>
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">Your version of</p>
          <p className="truncate text-[16px] font-bold">{d.song ?? `@${d.handle}'s Reel`}</p>
          <p className="truncate text-[13px] text-muted-foreground">
            @{d.handle} · {role === "guitarist" ? "Guitar plan" : "Singing plan"}
          </p>
        </div>
      </section>

      <p className="text-[13px] leading-snug text-muted-foreground">
        Six short steps. Tap one to open it, and <span className="font-bold text-foreground">Add</span> what you want to keep.
      </p>

      {plan.cards.map((c, i) => {
        const Icon = ICONS[c.key];
        const stepsForAll = c.key === "shots" ? plan.shots.map((s) => ({ id: s.id, text: `${s.time} · ${s.title}: ${s.show}` })) : c.steps;
        const allOn = stepsForAll.length > 0 && stepsForAll.every((s) => isOn(`${id}:${c.key}:${s.id}`));
        return (
          <Fold
            key={c.key}
            defaultOpen={i === 0}
            title={`${i + 1}. ${c.title}`}
            summary={`${stepsForAll.length} ${stepsForAll.length === 1 ? "step" : "steps"} · about ${c.minutes} min${stepsForAll.filter((s) => isOn(`${id}:${c.key}:${s.id}`)).length ? ` · ${stepsForAll.filter((s) => isOn(`${id}:${c.key}:${s.id}`)).length} added` : ""}`}
            icon={
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-strong">
                <Icon className="size-5" aria-hidden />
              </span>
            }
            actions={
              <button type="button" onClick={() => addAll(c.key, stepsForAll)} className="h-8 shrink-0 rounded-full px-2 text-[12px] font-bold text-primary-strong">
                {allOn ? "Remove all" : "Add all"}
              </button>
            }
          >

            {c.key === "song" && role !== "guitarist" && <BestPart hook={d.song_preview?.hook} title={d.song ?? "this song"} className="mb-3" />}
            {c.key === "text" && <HookPicker niche={role === "guitarist" ? "guitar" : "singing"} kind="screen" song={d.song} className="mb-3" />}
            {c.key === "post" && <HookPicker niche={role === "guitarist" ? "guitar" : "singing"} kind="caption" song={d.song} className="mb-3" />}
            {c.key === "shots" ? (
              <ol className="space-y-2.5">
                {plan.shots.map((s) => {
                  const text = `${s.time} · ${s.title}: ${s.show}`;
                  return (
                    <li key={s.id} className="rounded-lg bg-background p-3">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[14px] font-bold">
                          <span className="mr-1.5 rounded bg-ink px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-ink-foreground">{s.time}</span>
                          {s.title}
                        </p>
                        <AddButton on={isOn(`${id}:shots:${s.id}`)} onClick={() => toggle("shots", s.id, text)} label={s.title} />
                      </div>
                      <p className="mt-1.5 text-[13px] leading-snug">{s.show}</p>
                      <MoreLine label="Tip">{s.tip}</MoreLine>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <ul className="divide-y divide-border">
                {c.steps.map((s) => (
                  <li key={s.id} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] leading-snug">{s.text}</p>
                      {s.why && <MoreLine>{s.why}</MoreLine>}
                    </div>
                    <AddButton on={isOn(`${id}:${c.key}:${s.id}`)} onClick={() => toggle(c.key, s.id, s.text)} label={s.text} />
                  </li>
                ))}
              </ul>
            )}
          </Fold>
        );
      })}

      <EditCard id={id} d={d} isOn={isOn} toggle={toggle} />

      <BottomDock>
        <div className="rounded-2xl border border-border bg-card p-3 shadow-lg">
          <p className="flex items-center gap-2 text-[13px] font-semibold">
            <ListChecks className="size-4 text-primary-strong" aria-hidden />
            {mineHere === 0 ? "Nothing added yet" : `${mineHere} ${mineHere === 1 ? "step" : "steps"} in your shoot plan`}
          </p>
          {mineHere > 0 && (
            <Link to="/plan" className={`${igButton} mt-2 h-11`}>
              Open my shoot plan
            </Link>
          )}
          {missing.length > 0 && <button
            type="button"
            className={`${mineHere > 0 ? secondaryButton : igButton} mt-2 h-11 w-full`}
            onClick={() => {
              missing.forEach((s) => toggle(s.card, s.id, s.text));
              toast("Whole plan added to your shoot plan");
            }}
          >
            <Plus className="size-4" aria-hidden /> Add the whole plan
          </button>}
        </div>
      </BottomDock>
    </>
  );
}

const kitText = (title: string, text: string, app: string) => `${title} (${app === "edits" ? "Edits" : "Instagram"}): ${text}`;

function EditCard({
  id,
  d,
  isOn,
  toggle,
}: {
  id: string;
  d: ReelDetail;
  isOn: (key: string) => boolean;
  toggle: (card: string, stepId: string, text: string) => void;
}) {
  const app = useLocal(editAppStore);
  const steps = app ? buildEditKit(d, app) : [];
  const tutorials = useQuery(tutorialsQuery(app)).data ?? {};
  const appName = EDIT_APPS.find((a) => a.key === app)?.name;
  const allOn = steps.length > 0 && steps.every((s) => isOn(`${id}:edit:${s.id}`));

  return (
    <Fold
      title={`6. Edit it${appName ? ` in ${appName}` : ""}`}
      summary={steps.length ? `${steps.length} steps · about 15 min` : "Pick your editing app"}
      icon={
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-strong">
          <Scissors className="size-5" aria-hidden />
        </span>
      }
      actions={
        steps.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const missing = steps.filter((s) => !isOn(`${id}:edit:${s.id}`));
              (missing.length ? missing : steps).forEach((s) => toggle("edit", s.id, kitText(s.title, s.text, app!)));
              toast(missing.length ? "Added to your shoot plan" : "Removed from your shoot plan");
            }}
            className="h-8 shrink-0 rounded-full px-2 text-[12px] font-bold text-primary-strong"
          >
            {allOn ? "Remove all" : "Add all"}
          </button>
        )
      }
    >
      <div role="radiogroup" aria-label="App you edit in">
        <p className="text-[13px] font-semibold">{app ? "Editing in" : "Which app do you edit in?"}</p>
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          {EDIT_APPS.map((a) => {
            const on = app === a.key;
            return (
              <button
                key={a.key}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => editAppStore.set(a.key)}
                className={`rounded-lg border px-3 py-2 text-left ${on ? "border-primary bg-primary-soft" : "border-border"}`}
              >
                <span className="block text-[14px] font-bold">{a.name}</span>
                <span className="block text-[11px] leading-snug text-muted-foreground">{a.note}</span>
              </button>
            );
          })}
        </div>
      </div>

      {steps.length > 0 && (
        <>
          <ol className="mt-3 space-y-2.5">
            {steps.map((s, i) => (
              <li key={s.id} className="rounded-lg bg-background p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[14px] font-bold">
                    {i + 1}. {s.title}
                  </p>
                  <AddButton on={isOn(`${id}:edit:${s.id}`)} onClick={() => toggle("edit", s.id, kitText(s.title, s.text, app!))} label={s.title} />
                </div>
                <p className="mt-1 text-[14px] leading-snug">{s.text}</p>
                <MoreLine label="How to do it">{s.how}</MoreLine>
                {s.why && <MoreLine>{s.why}</MoreLine>}
                {tutorials[s.id] && app && <WatchHow t={tutorials[s.id]!} title={s.title} app={app} step={s.id} />}
                {s.note && (
                  <p className="mt-1.5 flex gap-1.5 rounded-md bg-rising-soft px-2 py-1.5 text-[12px] leading-snug text-rising-strong">
                    <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {s.note}
                  </p>
                )}
              </li>
            ))}
          </ol>
          <p className="mt-2.5 text-[11.5px] leading-snug text-muted-foreground">Buttons can move a little between app versions. Look for the feature by its name.</p>
        </>
      )}
    </Fold>
  );
}

const fmtSec = (n: number) => `${Math.floor(n / 60)}:${String(Math.round(n % 60)).padStart(2, "0")}`;

/** Plays the checked tutorial in place, starting at the second where this step is shown. */
function WatchHow({ t, title, app, step }: { t: Tutorial; title: string; app: string; step: string }) {
  const [open, setOpen] = useState(false);
  const part = t.end_sec && t.end_sec > t.start_sec ? t.end_sec - t.start_sec : null;
  const params = new URLSearchParams({ start: String(t.start_sec), rel: "0", playsinline: "1", autoplay: "1" });
  if (t.end_sec && t.end_sec > t.start_sec) params.set("end", String(t.end_sec + 2));
  return (
    <div className="mt-2">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-ink px-3 text-[12.5px] font-bold text-ink-foreground"
        >
          <PlayCircle className="size-4" aria-hidden /> Watch how
          <span className="font-semibold text-ink-muted">
            · {part ? `${part}s clip` : t.duration_sec ? fmtSec(t.duration_sec) : "video"} · {t.lang === "hi" ? "Hindi" : "English"}
          </span>
        </button>
      ) : (
        <div className="overflow-hidden rounded-lg bg-black">
          <div className="relative aspect-video">
            <iframe
              className="absolute inset-0 size-full"
              src={`https://www.youtube-nocookie.com/embed/${t.video_id}?${params.toString()}`}
              title={`Tutorial: ${title}`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
          <a
            href={`https://www.youtube.com/watch?v=${t.video_id}&t=${t.start_sec}s`}
            target="_blank"
            rel="noreferrer"
            className="block truncate px-2.5 py-1.5 text-[11.5px] text-white/80"
          >
            {t.channel ? `By ${t.channel} · ` : ""}Open on YouTube
          </a>
        </div>
      )}
      <TutorialVote t={t} app={app} step={step} />
    </div>
  );
}

/** 👍 / 👎 under a tutorial. One vote per viewer; tapping the same thumb again removes it. */
function TutorialVote({ t, app, step }: { t: Tutorial; app: string; step: string }) {
  const [vote, setVote] = useState<1 | -1 | null>(t.my_vote ?? null);
  const [busy, setBusy] = useState(false);
  const cast = async (v: 1 | -1) => {
    const next = vote === v ? null : v;
    const prev = vote;
    setVote(next);
    setBusy(true);
    try {
      await rateTutorial(app, step, t.video_id, next ?? 0);
      if (next === 1) toast("Thanks! Glad it helped");
      if (next === -1) toast("Thanks, we'll find a better video");
    } catch {
      setVote(prev);
      toast("Couldn't save your feedback. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const btn = (on: boolean) =>
    `grid size-8 place-items-center rounded-full border transition-colors disabled:opacity-50 ${on ? "border-primary bg-primary-soft text-primary-strong" : "border-border text-muted-foreground"}`;
  return (
    <div className="mt-1.5 flex items-center gap-2">
      <span className="text-[11.5px] text-muted-foreground">Was this video useful?</span>
      <button type="button" disabled={busy} onClick={() => void cast(1)} aria-pressed={vote === 1} aria-label="Useful" className={btn(vote === 1)}>
        <ThumbsUp className="size-3.5" aria-hidden />
      </button>
      <button type="button" disabled={busy} onClick={() => void cast(-1)} aria-pressed={vote === -1} aria-label="Not useful" className={btn(vote === -1)}>
        <ThumbsDown className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}
