import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Camera, Check, Clapperboard, ListChecks, Music, Plus, Send, Type, type LucideIcon } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { BottomDock } from "@/components/app/BottomDock";
import { CardSkeletons, ErrorState } from "@/components/app/States";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { Cover } from "@/components/reel/Cover";
import { reelQuery, type ReelDetail } from "@/lib/api";
import { shotStepsStore, toggleShotStep, useLocal, useProfile } from "@/lib/local";
import { buildShootPlan, defaultRole, type CardKey, type Role } from "@/lib/shootPlan";
import { toast } from "sonner";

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
        {q.data?.found && <Plan id={id} d={q.data} />}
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
  const [role, setRole] = useState<Role>(defaultRole(profile));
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

  return (
    <>
      <section className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
        <div className="relative aspect-[9/16] w-14 shrink-0 overflow-hidden rounded-lg bg-secondary">
          <Cover src={d.thumbnail_url} alt={`Cover of the Reel by @${d.handle}`} />
        </div>
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">Your version of</p>
          <p className="truncate text-[16px] font-bold">{d.song ?? `@${d.handle}'s Reel`}</p>
          <p className="truncate text-[13px] text-muted-foreground">@{d.handle}</p>
        </div>
      </section>

      <div role="radiogroup" aria-label="I am a" className="grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1">
        {(["singer", "guitarist"] as const).map((r) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={role === r}
            onClick={() => setRole(r)}
            className={`h-10 rounded-lg text-[14px] font-bold ${role === r ? "bg-card shadow-sm" : "text-muted-foreground"}`}
          >
            {r === "singer" ? "I sing" : "I play guitar"}
          </button>
        ))}
      </div>

      <p className="text-[13px] leading-snug text-muted-foreground">
        Five short steps, made for your first time. Tap <span className="font-bold text-foreground">Add</span> on anything you want to keep in your shoot plan.
      </p>

      {plan.cards.map((c, i) => {
        const Icon = ICONS[c.key];
        const stepsForAll = c.key === "shots" ? plan.shots.map((s) => ({ id: s.id, text: `${s.time} · ${s.title}: ${s.show}` })) : c.steps;
        const allOn = stepsForAll.length > 0 && stepsForAll.every((s) => isOn(`${id}:${c.key}:${s.id}`));
        return (
          <section key={c.key} className="rounded-xl border border-border bg-card p-4" aria-labelledby={`card-${c.key}`}>
            <header className="flex items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-strong">
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <h2 id={`card-${c.key}`} className="text-[15px] font-bold leading-tight">
                  {i + 1}. {c.title}
                </h2>
                <p className="text-[12px] text-muted-foreground">About {c.minutes} min</p>
              </div>
              <button type="button" onClick={() => addAll(c.key, stepsForAll)} className="h-8 shrink-0 rounded-full px-2 text-[12px] font-bold text-primary-strong">
                {allOn ? "Remove all" : "Add all"}
              </button>
            </header>

            {c.key === "shots" ? (
              <ol className="mt-3 space-y-2.5">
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
                      <p className="mt-1 text-[12px] leading-snug text-muted-foreground">Tip: {s.tip}</p>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {c.steps.map((s) => (
                  <li key={s.id} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] leading-snug">{s.text}</p>
                      {s.why && <p className="mt-1 text-[12px] leading-snug text-muted-foreground">Why: {s.why}</p>}
                    </div>
                    <AddButton on={isOn(`${id}:${c.key}:${s.id}`)} onClick={() => toggle(c.key, s.id, s.text)} label={s.text} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}

      <BottomDock>
        <div className="rounded-2xl border border-border bg-card p-3 shadow-lg">
          <p className="flex items-center gap-2 text-[13px] font-semibold">
            <ListChecks className="size-4 text-primary-strong" aria-hidden />
            {mineHere === 0 ? "Nothing added yet" : `${mineHere} ${mineHere === 1 ? "step" : "steps"} in your shoot plan`}
          </p>
          <button
            type="button"
            className={`${igButton} mt-2 h-11`}
            onClick={() => {
              const all = [
                ...plan.cards.flatMap((c) => c.steps.map((s) => ({ card: c.key, id: s.id, text: s.text }))),
                ...plan.shots.map((s) => ({ card: "shots", id: s.id, text: `${s.time} · ${s.title}: ${s.show}` })),
              ];
              all.filter((s) => !isOn(`${id}:${s.card}:${s.id}`)).forEach((s) => toggle(s.card, s.id, s.text));
              toast("Whole plan added to your shoot plan");
            }}
          >
            <Plus className="size-4" aria-hidden /> Add the whole plan
          </button>
        </div>
      </BottomDock>
    </>
  );
}
