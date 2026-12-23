import { useState } from "react";
import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Pencil, Sparkles } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { StepLine } from "@/components/explore/StepLine";
import { BottomDock } from "@/components/app/BottomDock";
import { CardSkeletons } from "@/components/app/States";
import { igButton } from "@/components/app/ui-classes";
import { logEvent } from "@/lib/landing";
import { ShotList } from "@/components/script/ShotList";
import { ScriptPlayer } from "@/components/script/ScriptPlayer";
import { ProfileForm } from "@/components/style/MakeItMine";
import { makeShotList, styleReelQuery, tweakBeat, writeScript, type ScriptResult, type TweakStyle } from "@/lib/api";
import { mineLabel, reelClock, SCRIPT_SCORE_LABELS } from "@/lib/format";
import { mineProfileStore, scriptResultsStore, useLocal } from "@/lib/local";
import { scriptFingerprint, type ShotBoard } from "@/lib/shotList";

export const Route = createFileRoute("/script/$id")({
  head: () => ({ meta: [{ title: "Your script · Riyaz" }] }),
  component: ScriptPage,
});

function ScriptPage() {
  const { id } = Route.useParams();
  const q = useQuery(styleReelQuery(id));
  const hydrated = useHydrated();
  const profile = useLocal(mineProfileStore);
  const saved = useLocal(scriptResultsStore)[id];
  const [editingProfile, setEditingProfile] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>(saved?.answers ?? {});
  const [busy, setBusy] = useState(false);
  const [redo, setRedo] = useState(false);
  const [boardBusy, setBoardBusy] = useState(false);
  const [boardError, setBoardError] = useState<string | null>(null);
  const d = q.data;
  const dw = d?.deep_watch;
  const result: ScriptResult | null = redo ? null : saved?.result ?? null;

  if (!d || !hydrated)
    return (
      <>
        <AppHeader back title="Your script" />
        <main className="px-4 pt-4"><CardSkeletons count={2} /></main>
      </>
    );
  if (!dw?.plan || !dw.script_questions?.length)
    return (
      <>
        <AppHeader back title="Your script" />
        <main className="px-4 pt-6 text-center text-[14px] text-muted-foreground">
          We haven't fully watched this Reel yet, so there's no script recipe. New ones are added every night. <Link to="/style/$id" params={{ id }} className="font-semibold text-foreground underline">Back to the Reel</Link>
        </main>
      </>
    );

  const qs = dw.script_questions;
  const filled = qs.filter((x) => (answers[x.key] ?? "").trim()).length;
  const save = (r: ScriptResult) => scriptResultsStore.update((m) => ({ ...m, [id]: { ...m[id], answers, result: r, at: new Date().toISOString() } }));

  const makeBoard = async (r: ScriptResult) => {
    if (!profile || !r.script || boardBusy) return;
    setBoardBusy(true);
    setBoardError(null);
    const b = await makeShotList({ video_id: id, profile, script: r.script, wps: r.wps ?? 2.5 });
    setBoardBusy(false);
    if (b.error || !b.shots?.length) return setBoardError(b.message ?? "Couldn't make the shot list. Try again.");
    const key = scriptFingerprint(r.script);
    scriptResultsStore.update((m) => (m[id] ? { ...m, [id]: { ...m[id], board: b as ShotBoard, boardFor: key } } : m));
  };

  const write = async () => {
    if (!profile) return;
    setBusy(true);
    const r = await writeScript({ video_id: id, profile, answers });
    setBusy(false);
    if (r.error === "limit") return void toast("Today's free scripts are used up. Come back tomorrow. Browsing still works.");
    if (r.error || !r.script) return void toast(r.message ?? "Couldn't write it. Try again.");
    save(r);
    logEvent("script_ready", { video_id: id });
    setRedo(false);
    void makeBoard(r);
  };

  const tweak = async (beat: number, style: TweakStyle) => {
    if (!profile || !result?.script) return;
    const r = await tweakBeat({ video_id: id, profile, script: result.script, beat, style });
    if (r.error || !r.beat) return void toast(r.message ?? "Couldn't rewrite that part. Try again.");
    const next = { ...result, script: { ...result.script, beats: result.script.beats.map((b, i) => (i === beat ? r.beat! : b)) } };
    save(next);
  };

  const copy = async () => {
    const s = result?.script;
    if (!s) return;
    const text = [
      s.title,
      `Hook options: ${s.hooks.join(" / ")}`,
      "",
      ...s.beats.flatMap((b) => [
        `[${reelClock(b.t0)}–${reelClock(b.t1)}] ${b.name}`,
        ...b.lines.map((l) => `  SAY: ${l.text}${l.pause_after ? ` (pause ${l.pause_after}s)` : ""}`),
        b.on_screen ? `  ON SCREEN: ${b.on_screen}` : "",
        ...b.film.map((f) => `  FILM: ${f}`),
      ]).filter(Boolean),
    ].join("\n");
    try { await navigator.clipboard.writeText(text); toast("Script copied"); } catch { toast("Couldn't copy. Long-press to select instead."); }
  };

  return (
    <>
      <AppHeader back title="Your script" />
      <main className="space-y-4 px-4 pb-28 pt-3">
        <StepLine at={2} />
        <div>
          <p className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-pink-strong">Recipe from @{d.handle}'s breakout</p>
          <p className="text-[14.5px] font-semibold leading-snug">{dw.plan.idea}</p>
        </div>

        {!profile || editingProfile ? (
          <ProfileForm initial={profile} onSave={(p) => { mineProfileStore.set(p); setEditingProfile(false); }} />
        ) : result?.script ? (
          <>
            <div className="rounded-xl bg-pink-soft p-3">
              <p className="text-[17px] font-extrabold">{result.script.title}</p>
              <p className="mt-1 text-[11.5px] font-bold uppercase tracking-[0.08em] text-pink-strong">Pick your hook</p>
              <ol className="mt-1 space-y-1">
                {result.script.hooks.map((h, i) => <li key={i} className="text-[14px] font-semibold">“{h}”</li>)}
              </ol>
              {(result.hook_options?.filter((o) => !o.picked).length ?? 0) > 0 && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-[12.5px] font-semibold text-pink-strong">More hook ideas</summary>
                  <ul className="mt-1 space-y-1">
                    {result.hook_options!.filter((o) => !o.picked).map((o, i) => (
                      <li key={i} className="text-[13px]">“{o.line}” <span className="text-[11px] text-muted-foreground">· {o.angle_label}</span></li>
                    ))}
                  </ul>
                </details>
              )}
              {result.scores && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {Object.entries(result.scores).map(([k, v]) => (
                    <span key={k} className="rounded-full bg-white/80 px-2 py-0.5 text-[11.5px] font-bold">{SCRIPT_SCORE_LABELS[k] ?? k} {v}/5</span>
                  ))}
                </div>
              )}
            </div>
            <ScriptPlayer
              script={result.script}
              wps={result.wps ?? 2.5}
              onTweak={tweak}
              shotList={
                <ShotList
                  videoId={id}
                  board={saved?.board ?? null}
                  stale={Boolean(saved?.board) && saved?.boardFor !== scriptFingerprint(result.script)}
                  busy={boardBusy}
                  error={boardError}
                  onMake={() => void makeBoard(result)}
                  voice={profile.voice}
                />
              }
            />
            <button type="button" onClick={() => setRedo(true)} className="w-full rounded-lg border border-border py-3 text-[14px] font-semibold">Change my answers</button>
            {typeof result.left === "number" && <p className="text-center text-[12px] text-muted-foreground">{result.left} more scripts today</p>}
          </>
        ) : (
          <>
            <button type="button" onClick={() => setEditingProfile(true)} className="flex w-full items-center justify-between rounded-lg bg-muted/60 p-2.5 text-left text-[12.5px]">
              <span className="text-muted-foreground">{mineLabel(profile.on_camera)} · {profile.places.map(mineLabel).join(", ")} · {mineLabel(profile.language)} · {mineLabel(profile.vibe)}</span>
              <Pencil className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            </button>
            <div className="space-y-3.5">
              <div>
                <p className="text-[15px] font-extrabold">Tell us your real story</p>
                <p className="text-[12.5px] text-muted-foreground">Real details (a number, a moment, a feeling) are what make a script sound like you. Answer at least 3.</p>
              </div>
              {qs.map((x, i) => (
                <label key={x.key} className="block">
                  <span className="block text-[13.5px] font-semibold"><span className="text-pink-strong">{i + 1}.</span> {x.question}</span>
                  <textarea
                    value={answers[x.key] ?? ""}
                    onChange={(e) => setAnswers((a) => ({ ...a, [x.key]: e.target.value.slice(0, 240) }))}
                    placeholder={`e.g. ${x.example}`}
                    rows={2}
                    className="mt-1 w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-[14px]"
                  />
                </label>
              ))}
            </div>
          </>
        )}
      </main>

      {profile && !editingProfile && (
        <BottomDock>
          {result?.script ? (
            <button type="button" onClick={() => void copy()} className={igButton}><Copy className="size-4" aria-hidden /> Copy my script</button>
          ) : (
            <button type="button" disabled={busy || filled < 3} onClick={() => void write()} className={igButton}>
              <Sparkles className="size-4" aria-hidden /> {busy ? "Writing, editing and checking your script… (about 1 minute)" : filled < 3 ? `Answer ${3 - filled} more` : "Write my script"}
            </button>
          )}
        </BottomDock>
      )}
    </>
  );
}
