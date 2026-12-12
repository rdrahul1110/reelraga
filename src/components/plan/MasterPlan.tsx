import { Link } from "@tanstack/react-router";
import { AlertCircle, Check, Clock, Music, Package, Sparkles, X } from "lucide-react";
import { buildMasterPlan, type MasterItem } from "@/lib/masterPlan";
import { checksStore, masterStore, shotStepsStore, toggleCheck, useLocal } from "@/lib/local";
import { toast } from "sonner";

const H2 = "text-[13px] font-bold uppercase tracking-wide text-muted-foreground";
const fromText = (from: string[]) => (from.length > 1 ? `From ${from.length} of your saved Reels` : from[0] ? `From @${from[0]}` : "");

/** The plan for the user's next Reel, merged from every shot-plan step they added. */
export function MasterPlan() {
  const steps = useLocal(shotStepsStore);
  const state = useLocal(masterStore);
  const ticks = useLocal(checksStore)["master"] ?? [];
  const plan = buildMasterPlan(steps, state);

  if (steps.length === 0) {
    return (
      <section className="rounded-xl border border-dashed border-border bg-card p-5 text-center">
        <p className="text-[15px] font-bold">Your master plan is empty</p>
        <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
          Open any Reel, tap <span className="font-semibold text-foreground">Show my shot plan</span> and add the steps you like. They come together here as one plan for your next Reel.
        </p>
        <Link to="/feed" className="mt-3 inline-flex min-h-11 items-center text-[14px] font-semibold text-primary-strong">
          Browse Reels
        </Link>
      </section>
    );
  }

  const setChoice = (id: string, text: string) => masterStore.update((s) => ({ ...s, choices: { ...s.choices, [id]: text } }));
  const remove = (keys: string[]) => {
    shotStepsStore.update((list) => list.filter((s) => !keys.includes(s.key)));
    toast("Removed from your plan");
  };
  const done = plan.stages.reduce((n, s) => n + s.items.filter((i) => i.kind === "step" && ticks.includes(i.id)).length, 0);
  const total = plan.stages.reduce((n, s) => n + s.items.filter((i) => i.kind === "step").length, 0);
  const songChoices = plan.reels.filter((r) => r.song || r.steps > 0);

  return (
    <section className="space-y-3" aria-labelledby="master-title">
      <div className="rounded-2xl bg-ink p-5 text-ink-foreground">
        <p className="text-[12px] font-bold uppercase tracking-wide text-ink-muted">Your next Reel</p>
        <h2 id="master-title" className="mt-1 text-[22px] font-extrabold leading-tight">
          {plan.chosen?.song ? `“${plan.chosen.song}”` : plan.chosen ? `Inspired by @${plan.chosen.handle}` : "Pick your song below"}
        </h2>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-muted">
          {plan.chosen && <span>{plan.chosen.role === "guitarist" ? "Guitar plan" : "Singing plan"}</span>}
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="size-3.5" aria-hidden /> About {plan.total_minutes} min
          </span>
          <span className="tabular-nums">
            {done}/{total} done
          </span>
        </p>
        {plan.open_picks > 0 && (
          <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-rising-strong px-3 py-2 text-[13px] font-bold text-primary-foreground">
            <AlertCircle className="size-4" aria-hidden /> {plan.open_picks} {plan.open_picks === 1 ? "choice" : "choices"} to make
          </p>
        )}
      </div>

      {plan.reels.length > 1 && (
        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="flex items-center gap-2 text-[14px] font-bold">
            <Music className="size-4 text-primary-strong" aria-hidden /> Which song is this Reel?
          </h3>
          <p className="mt-0.5 text-[12px] text-muted-foreground">Your timed shots, opening and caption follow this song.</p>
          <div className="mt-2.5 space-y-1.5" role="radiogroup" aria-label="Song for this Reel">
            {songChoices.map((r) => {
              const on = plan.chosen?.video_id === r.video_id;
              return (
                <button
                  key={r.video_id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => masterStore.update((s) => ({ ...s, song_video: r.video_id }))}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-[14px] ${on ? "border-primary bg-primary-soft font-bold" : "border-border"}`}
                >
                  <span className="min-w-0 truncate">
                    {r.song ?? "Song not identified"} <span className="font-normal text-muted-foreground">· @{r.handle}</span>
                  </span>
                  {on && <Check className="size-4 shrink-0 text-primary-strong" strokeWidth={3} aria-hidden />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {plan.stages.map((stage, i) => (
        <div key={stage.key} className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-[15px] font-bold">
              {i + 1}. {stage.title}
            </h3>
            <span className="text-[12px] tabular-nums text-muted-foreground">~{stage.minutes} min</span>
          </div>
          <ul className="mt-2.5 space-y-2.5">
            {stage.items.map((item) => (
              <Row key={item.id} item={item} ticked={ticks.includes(item.id)} onChoose={setChoice} onRemove={remove} />
            ))}
          </ul>
        </div>
      ))}

      {plan.gear.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="flex items-center gap-2 text-[15px] font-bold">
            <Package className="size-4 text-primary-strong" aria-hidden /> What you'll need
          </h3>
          <ul className="mt-2 grid gap-1.5 text-[13px]">
            {plan.gear.map((g) => (
              <li key={g} className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-primary" aria-hidden /> {g}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12px] text-muted-foreground">Everything else is your phone.</p>
        </div>
      )}
    </section>
  );
}

function Row({ item, ticked, onChoose, onRemove }: { item: MasterItem; ticked: boolean; onChoose: (id: string, text: string) => void; onRemove: (keys: string[]) => void }) {
  if (item.kind === "pick") {
    return (
      <li className="rounded-lg border border-rising-strong/40 bg-rising-soft p-3">
        <p className="text-[13px] font-bold text-rising-strong">Pick one · {item.label}</p>
        <div className="mt-2 space-y-1.5" role="radiogroup" aria-label={`Pick one: ${item.label}`}>
          {item.options.map((o) => {
            const on = item.chosen === o.text;
            return (
              <button
                key={o.text}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChoose(item.id, o.text)}
                className={`flex w-full items-start gap-2.5 rounded-lg border bg-card p-2.5 text-left ${on ? "border-primary" : "border-transparent"}`}
              >
                <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${on ? "border-primary bg-primary" : "border-border"}`} aria-hidden>
                  {on && <Check className="size-3 text-primary-foreground" strokeWidth={3} />}
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] leading-snug">{o.text}</span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">{fromText(o.from)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </li>
    );
  }
  return (
    <li className="flex items-start gap-2.5">
      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
        <input type="checkbox" className="peer sr-only" checked={ticked} onChange={() => toggleCheck("master", item.id)} />
        <span
          className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-ring ${ticked ? "border-opportunity-strong bg-opportunity-strong" : "border-border"}`}
          aria-hidden
        >
          {ticked && <Check className="size-3.5 text-primary-foreground" strokeWidth={3} />}
        </span>
        <span className="min-w-0">
          <span className={`block text-[14px] leading-snug ${ticked ? "text-muted-foreground line-through" : ""}`}>{item.text}</span>
          <span className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
            {item.suggested ? (
              <>
                <Sparkles className="size-3" aria-hidden /> Suggested
              </>
            ) : (
              fromText(item.from)
            )}
          </span>
        </span>
      </label>
      {!item.suggested && (
        <button type="button" onClick={() => onRemove(item.keys)} aria-label={`Remove: ${item.text}`} className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground">
          <X className="size-4" aria-hidden />
        </button>
      )}
    </li>
  );
}
