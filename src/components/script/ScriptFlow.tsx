import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { ChevronLeft, Copy, Loader2, Pencil, RotateCcw } from "lucide-react";
import { BottomDock } from "@/components/app/BottomDock";
import { Fold } from "@/components/app/Fold";
import { StepLine } from "@/components/explore/StepLine";
import { chipBase, chipOff, chipOn, igButton, secondaryButton } from "@/components/app/ui-classes";
import { ShotList } from "@/components/script/ShotList";
import { SpeakButton, useCanSpeak } from "@/components/script/SpeakButton";
import { Teleprompter } from "@/components/script/Teleprompter";
import { makeShotList, type MineProfile, type ReelParts, type WrittenScript } from "@/lib/api";
import { fmtCount, mineLabel, reelClock } from "@/lib/format";
import { logEvent } from "@/lib/landing";
import { mineProfileStore, useLocal } from "@/lib/local";
import { savedLinesStore } from "@/lib/saves";
import { ASK, askLines, askQuestions, askResize, askScript, askTwists, basisOf, editLine, editText, failText, flowsStore, hasBlank, hintFrom, isMusic, saveFlow, scriptText, totalSecs, WPS, type Flow, type Question } from "@/lib/scriptFlow";
import { scriptFingerprint, type ShotBoard } from "@/lib/shotList";

const PLACES = ["bedroom", "mirror", "gym", "outdoors", "car", "kitchen", "office_desk"];
const GEAR = ["phone_only", "tripod", "ring_light", "mic"];
const NEW_PROFILE: MineProfile = { on_camera: "face_talking", places: [], gear: ["phone_only"], language: "hinglish", vibe: "relatable", time: "1_hour" };
const OWN: Question = { kind: "own", q: "Something true you want in it", example: "", a: "" };
const SIDE = { moment: "A moment", feeling: "How you feel", opinion: "What you think", own: "" } as const;
const FIELD = "w-full rounded-xl border border-border bg-card px-3.5 py-3 text-[16px] leading-snug outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25";
const QUIET = "inline-flex min-h-11 items-center gap-1.5 text-[14px] font-semibold text-primary-strong disabled:opacity-50";

/** Thought, twist, first line, script. The same four screens in every niche, opened from a Reel or from nothing. */
export function ScriptFlow({ flowKey, flow: f, parts }: { flowKey: string; flow: Flow; parts?: ReelParts | null | undefined }) {
  const profile = useLocal(mineProfileStore) ?? NEW_PROFILE;
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const lang = { language: profile.language, voice: profile.voice };
  const canSpeak = useCanSpeak();
  const music = isMusic(f.niche);
  const ask = ASK[f.niche];

  const patch = (p: Partial<Flow> | ((x: Flow) => Partial<Flow>)) =>
    flowsStore.update((m) => {
      const x = m[flowKey] ?? f;
      return { ...m, [flowKey]: { ...x, ...(typeof p === "function" ? p(x) : p), at: new Date().toISOString() } };
    });
  const setProfile = (p: Partial<MineProfile>) => mineProfileStore.set({ ...profile, ...p });
  const go = (step: Flow["step"]) => {
    setProblem(null);
    patch({ step });
    logEvent("flow_step", { step, niche: f.niche, reel: Boolean(f.video_id) });
    window.scrollTo({ top: 0 });
  };
  /** Runs one AI step, with one place for "busy" and for plain-words errors. */
  const run = async (name: string, work: () => Promise<string | null>) => {
    if (busy) return;
    setBusy(name);
    setProblem(null);
    try {
      const bad = await work();
      if (bad) setProblem(bad);
    } catch {
      setProblem("Couldn't reach the AI. What you wrote is saved here. Try again.");
    } finally {
      setBusy(null);
    }
  };

  /* ---------- 1. Thought ---------- */
  const needVoice = profile.language !== "english" && !profile.voice;
  const thoughtReady = f.thought.trim().split(/\s+/).length >= 3 && (!ask.extra || f.extra.trim().length > 1) && (!f.talk || !needVoice);
  const questions = f.questions ?? [];
  const setThought = (thought: string) => patch({ thought, questions: undefined, asked_before: undefined });
  const setAnswer = (i: number, a: string) => patch((x) => ({ questions: x.questions?.map((q, j) => (j === i ? { ...q, a } : q)) }));
  const loadTwists = (next: Flow, more = false) =>
    run(more ? "more" : "twists", async () => {
      const r = await askTwists({ ...next, asked: true }, lang);
      if (!r.twists?.length) {
        // A failed suggestion is not a dead end: the existing twist screen
        // lets them write their own or skip without inventing a suggestion.
        // Safety refusals and usage limits still stay on the current screen.
        if (!more && (!r.error || r.error === "ai")) go(1);
        return failText(r);
      }
      patch({ asked: true, twists: r.twists, twist: null, basis: { ...f.basis, twists: basisOf(next).twists } });
      if (!more) go(1);
      return null;
    });
  /** One real detail first: the more true details we have, the less the AI is tempted to make things up. */
  const loadQuestions = (others = false) =>
    run(others ? "others" : "ask", async () => {
      const before = others ? [...(f.asked_before ?? []), ...questions.filter((q) => q.kind !== "own").map((q) => q.q)].slice(-12) : [];
      const r = await askQuestions(f, lang, before);
      if (r.error === "refused" || r.error === "limit" || r.error === "resting") return failText(r);
      if (!r.questions?.length && others) return "No other questions came back. Try again, or write your own detail.";
      if (!r.questions?.length) {
        setTimeout(() => void loadTwists(f), 0); // no questions this time: never a dead end
        return null;
      }
      // an answer they already typed is never thrown away
      patch((x) => ({ asked_before: before, questions: [...r.questions!.map((q) => ({ ...q, a: "" })), ...(x.questions ?? []).filter((q) => q.a.trim()), ...((x.questions ?? []).some((q) => q.kind === "own" && q.a.trim()) ? [] : [OWN])] }));
      if (others) return null;
      logEvent("flow_step", { step: "questions", niche: f.niche, reel: Boolean(f.video_id) });
      setTimeout(() => document.getElementById("two-questions")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
      return null;
    });
  const fromThought = () => (f.twists.length && f.basis?.twists === basisOf(f).twists ? go(1) : questions.length ? void loadTwists(f) : void loadQuestions());
  const answered = questions.some((q) => q.a.trim().split(/\s+/).filter(Boolean).length >= 2);

  /* ---------- 3. First line ---------- */
  const loadLines = (next: Flow, more = false) =>
    run(more ? "more" : "lines", async () => {
      const r = await askLines(next, lang, savedLinesStore.get().map((l) => l.video_id));
      if (!r.lines?.length) return failText(r);
      patch((x) => ({ twist: next.twist, lines: r.lines!, seen: [...x.seen, ...r.lines!.map((l) => l.shape_id)].slice(-60), line: next.line?.mine && next.line.text.trim() && !hasBlank(next.line.text) ? { text: next.line.text, mine: true } : { text: r.lines![0]!.text, shape_id: r.lines![0]!.shape_id, mine: false }, basis: { ...x.basis, lines: basisOf(next).lines } }));
      if (!more) go(2);
      return r.resting_until ? failText({ error: "resting", resting_until: r.resting_until }) : null;
    });
  const fromTwist = (twist: Flow["twist"]) => {
    const next = { ...f, twist };
    if (f.basis?.lines === basisOf(next).lines && f.lines.length && !f.lines.some((l) => hasBlank(l.text))) return go(2);
    void loadLines(next);
  };

  /* ---------- 4. Script ---------- */
  const write = () =>
    run("write", async () => {
      const r = await askScript(f, lang);
      if (!r.script) return failText(r);
      patch({ script: r.script, before: undefined, longer_question: r.longer_question, board: undefined, boardFor: undefined, saved: false, basis: { ...f.basis, script: basisOf(f).script } });
      logEvent("flow_script", { niche: f.niche, reel: Boolean(f.video_id), talk: f.talk });
      go(3);
      return null;
    });
  const lineReady = Boolean(f.line && f.line.text.trim().split(/\s+/).filter(Boolean).length > 0 && !hasBlank(f.line.text));
  const sameScript = Boolean(f.script) && f.basis?.script === basisOf(f).script;

  /* ---------- Idea, Script, Film: one bar over the four screens ---------- */
  const at = f.step < 2 ? 0 : f.step === 3 && f.board ? 2 : 1;
  /** The screen before this one. An older script has no first lines or twists saved, so it goes back to the thought. */
  const before =
    f.step === 0 ? null
    : f.step === 3 && f.lines.length ? ({ step: 2, label: "Change my first line" } as const)
    : f.step === 2 && f.twists.length ? ({ step: 1, label: "Change my twist" } as const)
    : ({ step: 0, label: "Change my thought" } as const);
  const pick = (i: number) => {
    if (i === 0) return f.step !== 0 && go(0);
    if (i === 1) return go(f.script ? 3 : 2);
    if (f.step !== 3) go(3);
    setTimeout(() => document.getElementById("film")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  return (
    <>
      <main className="space-y-5 px-4 pb-40 pt-3">
        <div>
          <StepLine at={at} way={music ? "plan" : "talk"} open={[!busy, !busy && (f.lines.length > 0 || Boolean(f.script)), !busy && Boolean(f.script)]} onPick={pick} />
          {before && (
            <button type="button" disabled={busy !== null} onClick={() => go(before.step)} className={`${QUIET} -mt-1`}>
              <ChevronLeft className="size-4" aria-hidden /> {before.label}
            </button>
          )}
        </div>

        {f.step === 0 && (
          <>
            {music && ask.extra && <Extra f={f} patch={patch} />}
            <div>
              <label htmlFor="thought" className="block text-[21px] font-extrabold tracking-tight">{ask.title}</label>
              <p className="mt-0.5 text-[14px] text-muted-foreground">One sentence is enough.{canSpeak ? " Type it, or tap the mic and say it." : ""}</p>
              <div className="relative mt-2 flex">
                <textarea id="thought" rows={3} maxLength={600} value={f.thought} onChange={(e) => setThought(e.target.value)} placeholder={ask.placeholder} className={`${FIELD} resize-none ${canSpeak ? "pr-14" : ""}`} />
                <SpeakButton value={f.thought} max={600} onChange={setThought} />
              </div>
              {f.tip && (
                <p className="mt-2 rounded-xl bg-secondary px-3.5 py-3 text-[14px] leading-snug">
                  <span className="block text-[12.5px] text-muted-foreground">{f.tip_from ?? "From your own best Reels"}</span>
                  {f.tip}
                </p>
              )}
              {hintFrom(parts) && !f.thought.trim() && (
                <p className="mt-2 rounded-xl bg-secondary px-3.5 py-3 text-[14px] leading-snug">
                  <span className="block text-[12.5px] text-muted-foreground">An idea from @{f.handle}'s Reel</span>
                  {hintFrom(parts)}
                </p>
              )}
            </div>
            {!music && ask.extra && <Extra f={f} patch={patch} />}
            {!music && (
              <Choice label="Will you talk in it?" options={[[true, "Yes, I'll talk"], [false, "No, text and shots only"]] as const} value={f.talk} onPick={(talk) => patch({ talk })} />
            )}
            <Choice label="Language" options={[["hinglish", "Hinglish"], ["hindi", "Hindi"], ["english", "English"]] as const} value={profile.language} onPick={(language) => setProfile({ language })} />
            {profile.language !== "english" && (
              <Choice label={profile.language === "hindi" ? "In Hindi you say" : "In Hinglish you say"} options={[["he", "kar raha hoon"], ["she", "kar rahi hoon"]] as const} value={profile.voice} onPick={(voice) => setProfile({ voice })} />
            )}
            {questions.length > 0 && <Questions list={questions} canSpeak={canSpeak} busy={busy} onAnswer={setAnswer} onOthers={() => void loadQuestions(true)} />}
          </>
        )}

        {f.step === 1 && (
          <TwistStep f={f} patch={patch} busy={busy} onMore={() => void loadTwists(f, true)} onSkip={() => fromTwist(null)} />
        )}
        {f.step === 2 && <LineStep f={f} patch={patch} busy={busy} onMore={() => void loadLines(f, true)} />}
        {f.step === 3 && f.script && <ScriptStep flowKey={flowKey} f={f} script={f.script} patch={patch} profile={profile} setProfile={setProfile} busy={busy} run={run} />}
      </main>

      <BottomDock>
        {problem && <p role="alert" className="mb-2 rounded-xl border border-border bg-card px-3.5 py-2.5 text-[14px] font-medium leading-snug shadow-sm">{problem}</p>}
        {f.step === 0 && (
          <Main busy={busy === "ask" || busy === "twists"} working={busy === "ask" ? "Reading your thought…" : "Thinking about your story…"} disabled={!thoughtReady || (questions.length > 0 && !answered && f.basis?.twists !== basisOf(f).twists) || busy !== null} onClick={fromThought}>
            {questions.length === 0 ? "Next" : music ? "Find my version" : "Find my twist"}
          </Main>
        )}
        {f.step === 1 && (
          <Main busy={busy === "lines"} working="Writing your first lines…" disabled={!f.twist?.found.trim() || busy !== null} onClick={() => fromTwist(f.twist)}>
            Use this twist
          </Main>
        )}
        {f.step === 2 && (
          <Main busy={busy === "write"} working={f.talk && !music ? "Writing your script…" : "Planning your Reel…"} disabled={!lineReady || busy !== null} onClick={() => (sameScript ? go(3) : void write())}>
            {sameScript ? "Back to my script" : f.talk && !music ? "Write my script" : "Plan my Reel"}
          </Main>
        )}
        {f.step === 3 && f.script && f.saved && busy === null && <Link to="/ready" className={igButton}>Saved. Open Plan</Link>}
        {f.step === 3 && f.script && !(f.saved && busy === null) && (
          <Main
            busy={busy === "save"}
            working="Saving…"
            disabled={f.saved === true || busy !== null}
            onClick={() =>
              void run("save", async () => {
                if (!(await saveFlow(flowKey, f))) return "That didn't save. Check your connection and try again.";
                patch({ saved: true });
                logEvent("flow_save", { niche: f.niche, reel: Boolean(f.video_id) });
                toast("Saved. Find it in Plan");
                return null;
              })
            }
          >
            Save my script
          </Main>
        )}
      </BottomDock>
    </>
  );
}

type Patch = (p: Partial<Flow> | ((x: Flow) => Partial<Flow>)) => void;

function Main({ busy, working, disabled, onClick, children }: { busy: boolean; working: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={igButton} aria-live="polite">
      {busy ? <><Loader2 className="size-4 animate-spin" aria-hidden /> {working}</> : children}
    </button>
  );
}
/** Three questions from three sides. One is open at a time, and one answer is enough. */
function Questions({ list, canSpeak, busy, onAnswer, onOthers }: { list: Question[]; canSpeak: boolean; busy: string | null; onAnswer: (i: number, a: string) => void; onOthers: () => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const open = list.find((q) => q.q === picked) ?? list.find((q) => q.a.trim()) ?? list[0];
  const pick = (q: Question) => {
    setPicked(q.q);
    setTimeout(() => document.getElementById(`q-${list.indexOf(q)}`)?.focus(), 0);
  };
  return (
    <section id="two-questions" aria-labelledby="two-q" className="scroll-mt-20 rounded-2xl border border-primary/40 bg-primary-soft p-4">
      <h2 id="two-q" className="text-[18px] font-extrabold tracking-tight">Answer any one</h2>
      <p className="mt-0.5 text-[14px] text-muted-foreground">Your script is built on this answer, so pick the question you like.</p>
      <ul className="mt-3 space-y-2">
        {list.map((q, i) => {
          const own = q.kind === "own", label = own ? "Write my own detail" : q.q;
          return (
            <li key={q.q} className={`rounded-xl border-2 bg-card ${q === open ? "border-primary" : "border-border"}`}>
              {q === open ? (
                <div className="p-3.5">
                  {q.kind && !own && <p className="text-[12.5px] text-muted-foreground">{SIDE[q.kind]}</p>}
                  <label htmlFor={`q-${i}`} className="block text-[15.5px] font-bold leading-snug">{own ? OWN.q : q.q}</label>
                  <div className="relative mt-1.5 flex">
                    <textarea id={`q-${i}`} rows={2} maxLength={240} value={q.a} onChange={(e) => { setPicked(q.q); onAnswer(i, e.target.value); }} placeholder={q.example ? `e.g. ${q.example}` : own ? "e.g. I play basketball till 10 after work" : ""} className={`${FIELD} resize-none ${canSpeak ? "pr-14" : ""}`} />
                    <SpeakButton value={q.a} max={240} onChange={(a) => { setPicked(q.q); onAnswer(i, a); }} />
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => pick(q)} className="block min-h-12 w-full px-3.5 py-2.5 text-left">
                  {q.kind && !own && <span className="block text-[12.5px] text-muted-foreground">{SIDE[q.kind]}</span>}
                  <span className={`block text-[15px] leading-snug ${own ? "font-semibold text-primary-strong" : "font-semibold"}`}>{label}</span>
                  {q.a.trim() && <span className="mt-0.5 block truncate text-[13.5px] text-muted-foreground">{q.a}</span>}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <button type="button" disabled={busy !== null} onClick={onOthers} className={`${QUIET} mt-1`}>{busy === "others" ? "Thinking of others…" : "Show other questions"}</button>
    </section>
  );
}
function Extra({ f, patch }: { f: Flow; patch: Patch }) {
  const x = ASK[f.niche].extra!;
  return (
    <div>
      <label htmlFor="extra" className="block text-[15px] font-bold">{x.label}</label>
      <input id="extra" value={f.extra} maxLength={200} onChange={(e) => patch({ extra: e.target.value })} placeholder={x.placeholder} className={`${FIELD} mt-1.5`} />
    </div>
  );
}
function Choice<T extends string | boolean>({ label, options, value, onPick }: { label: string; options: readonly (readonly [T, string])[]; value: T | undefined; onPick: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[15px] font-bold">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, l]) => (
          <button key={l} type="button" aria-pressed={value === v} onClick={() => onPick(v)} className={`${chipBase} min-h-11 ${value === v ? chipOn : chipOff}`}>{l}</button>
        ))}
      </div>
    </fieldset>
  );
}

function TwistStep({ f, patch, busy, onMore, onSkip }: { f: Flow; patch: Patch; busy: string | null; onMore: () => void; onSkip: () => void }) {
  const { think, found } = ASK[f.niche];
  const own = f.twist !== null && !f.twists.some((t) => t.think === f.twist!.think && t.found === f.twist!.found);
  const [editing, setEditing] = useState(own);
  return (
    <section>
      <h1 className="text-[21px] font-extrabold tracking-tight">Pick your twist</h1>
      <p className="mt-0.5 text-[14px] text-muted-foreground">Choose the one that's true for you, or change it.</p>
      {editing && f.twist ? (
        <div className="mt-3 space-y-3 rounded-xl border-2 border-primary bg-card p-3.5">
          {(["think", "found"] as const).map((k) => (
            <div key={k}>
              <label htmlFor={k} className="block text-[13px] text-muted-foreground">{k === "think" ? think : found}</label>
              <textarea id={k} rows={2} maxLength={160} value={f.twist![k]} onChange={(e) => patch({ twist: { ...f.twist!, [k]: e.target.value } })} className={`${FIELD} mt-1 resize-none`} />
            </div>
          ))}
          <button type="button" onClick={() => { setEditing(false); patch({ twist: null }); }} className={QUIET}>Back to the suggestions</button>
        </div>
      ) : (
        <>
          <ul className="mt-3 space-y-2.5">
            {f.twists.map((t) => {
              const on = f.twist?.found === t.found && f.twist.think === t.think;
              return (
                <li key={t.think + t.found} className={`rounded-xl border-2 bg-card ${on ? "border-primary" : "border-border"}`}>
                  <button type="button" aria-pressed={on} onClick={() => patch({ twist: t })} className="block w-full p-3.5 text-left">
                    <span className="block text-[13px] text-muted-foreground">{think}</span>
                    <span className="block text-[15px] leading-snug">{t.think}</span>
                    <span className="mt-2 block text-[13px] text-muted-foreground">{found}</span>
                    <span className="block text-[16.5px] font-bold leading-snug">{t.found}</span>
                    {t.like_reel && f.handle && <span className="mt-2 block text-[12.5px] text-muted-foreground">Same kind of twist as @{f.handle}'s Reel</span>}
                  </button>
                  {on && <button type="button" onClick={() => setEditing(true)} className={`${QUIET} mx-3.5 mb-1.5`}><Pencil className="size-3.5" aria-hidden /> Change it</button>}
                </li>
              );
            })}
          </ul>
          <div className="mt-2 flex flex-wrap items-center gap-x-5">
            <button type="button" disabled={busy !== null} onClick={onMore} className={QUIET}>{busy === "more" ? "Looking…" : f.twists.length ? "Show 3 more" : "Try again"}</button>
            <button type="button" onClick={() => { patch({ twist: { think: "", found: "" } }); setEditing(true); }} className={QUIET}>Write my own</button>
            <button type="button" disabled={busy !== null} onClick={onSkip} className={`${QUIET} text-muted-foreground`}>Skip</button>
          </div>
        </>
      )}
    </section>
  );
}

function LineStep({ f, patch, busy, onMore }: { f: Flow; patch: Patch; busy: string | null; onMore: () => void }) {
  const said = f.talk && !isMusic(f.niche);
  const own = f.line !== null && !f.line.shape_id;
  return (
    <section>
      <h1 className="text-[21px] font-extrabold tracking-tight">Pick your first line</h1>
      <p className="mt-0.5 text-[14px] text-muted-foreground">{said ? "It's the first thing you say." : "It's the text people see first."} We picked one for you. Tap another if you like it more.</p>
      <ul className="mt-3 space-y-2.5">
        {f.lines.map((l) => {
          const on = f.line?.shape_id === l.shape_id;
          return (
            <li key={l.shape_id} className={`rounded-xl border-2 bg-card ${on ? "border-primary" : "border-border"}`}>
              {on ? (
                <div className="px-3.5 pt-3.5">
                  <label htmlFor="line" className="block text-[13px] text-muted-foreground">Change any word you like</label>
                  <textarea id="line" rows={2} maxLength={160} value={f.line!.text} onChange={(e) => patch({ line: { text: e.target.value.replace(/\n/g, " "), shape_id: l.shape_id, mine: e.target.value !== l.text } })} className={`${FIELD} mt-1 resize-none font-bold`} />
                </div>
              ) : (
                <button type="button" onClick={() => patch({ line: { text: l.text, shape_id: l.shape_id, mine: false } })} className="block w-full px-3.5 pt-3.5 text-left text-[16.5px] font-bold leading-snug">{l.text}</button>
              )}
              <p className="px-3.5 pb-3 pt-1.5 text-[12.5px] text-muted-foreground tabular-nums">
                {!l.handle ? "From your own words" : l.from_reel ? `Built like @${l.handle}'s first line in this Reel` : `Built like @${l.handle}'s line`}{l.views ? `, ${fmtCount(l.views)} views` : ""}
              </p>
            </li>
          );
        })}
        {own && (
          <li className="rounded-xl border-2 border-primary bg-card p-3.5">
            <label htmlFor="own-line" className="block text-[13px] text-muted-foreground">Your own line. We keep it word for word.</label>
            <textarea id="own-line" rows={2} maxLength={160} value={f.line!.text} onChange={(e) => patch({ line: { text: e.target.value.replace(/\n/g, " "), mine: true } })} className={`${FIELD} mt-1 resize-none font-bold`} />
          </li>
        )}
      </ul>
      <div className="mt-2 flex flex-wrap items-center gap-x-5">
        <button type="button" disabled={busy !== null} onClick={onMore} className={QUIET}>{busy === "more" ? "Looking…" : "Show 4 more"}</button>
        {!own && <button type="button" onClick={() => patch({ line: { text: "", mine: true } })} className={QUIET}>Write my own</button>}
      </div>
    </section>
  );
}

function ScriptStep({ flowKey, f, script, patch, profile, setProfile, busy, run }: {
  flowKey: string; f: Flow; script: WrittenScript; patch: Patch; profile: MineProfile; setProfile: (p: Partial<MineProfile>) => void; busy: string | null; run: (name: string, work: () => Promise<string | null>) => Promise<void>;
}) {
  const talk = script.beats.some((b) => b.lines.length > 0);
  const lang = { language: profile.language, voice: profile.voice };
  const [edit, setEdit] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [asking, setAsking] = useState(false);
  const [more, setMore] = useState("");
  const [boardError, setBoardError] = useState<string | null>(null);
  const [boardBusy, setBoardBusy] = useState(false);
  const change = (next: WrittenScript) => patch({ script: next, saved: false });
  const closeEdit = (beat: number, line: number) => {
    change(line < 0 ? editText(script, beat, draft) : editLine(script, beat, line, draft));
    setEdit(null);
  };

  const resize = (target: "short" | "long") =>
    run(target, async () => {
      const r = await askResize(f, lang, target, target === "long" ? more : "");
      if (!r.script) return failText(r);
      patch({ script: r.script, before: script, longer_question: r.longer_question ?? f.longer_question, saved: false });
      setAsking(false);
      setMore("");
      logEvent("flow_resize", { target, niche: f.niche });
      return null;
    });
  const makeBoard = async () => {
    setBoardBusy(true);
    setBoardError(null);
    const r = await makeShotList({ video_id: f.video_id ?? "", profile: { ...profile, on_camera: talk ? "face_talking" : "text_only" }, script, wps: WPS });
    setBoardBusy(false);
    if (r.error || !r.shots?.length) return setBoardError(r.message ?? "Couldn't make the shot list. Try again.");
    patch({ board: r as ShotBoard, boardFor: scriptFingerprint(script) });
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(scriptText(script));
      toast("Copied");
    } catch {
      toast("Couldn't copy. Long-press to select instead.");
    }
  };
  const toggle = (k: "places" | "gear", v: string) => setProfile({ [k]: profile[k].includes(v) ? profile[k].filter((x) => x !== v) : [...profile[k], v] });

  const editor = (beat: number, line: number, label: string) => (
    <div className="mt-1.5">
      <label htmlFor="edit" className="sr-only">{label}</label>
      <textarea id="edit" autoFocus rows={2} maxLength={line < 0 ? 90 : 220} value={draft} onChange={(e) => setDraft(e.target.value)} className={`${FIELD} resize-none`} />
      <div className="flex gap-5">
        <button type="button" onClick={() => closeEdit(beat, line)} className={QUIET}>Done</button>
        <button type="button" onClick={() => setEdit(null)} className={`${QUIET} text-muted-foreground`}>Cancel</button>
      </div>
    </div>
  );

  return (
    <>
      <section>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[21px] font-extrabold leading-tight tracking-tight">{script.title}</h1>
            <p className="mt-0.5 text-[14px] text-muted-foreground tabular-nums">About {totalSecs(script)} seconds. Check it's all true for you, and tap any {talk ? "sentence" : "text"} to change it.</p>
          </div>
          <button type="button" onClick={() => void copy()} aria-label="Copy my script" className="grid size-11 shrink-0 place-items-center rounded-lg border border-border bg-card"><Copy className="size-4" aria-hidden /></button>
        </div>

        <ol className="mt-3 divide-y divide-border rounded-xl border border-border bg-card px-4">
          {script.beats.map((b, i) => (
            <li key={i} className="py-3.5">
              <p className="flex justify-between gap-3 text-[13px] text-muted-foreground"><span>{b.name}</span><span className="tabular-nums">{reelClock(b.t0)}</span></p>
              {b.lines.map((l, j) => (edit === `${i}-${j}` ? <div key={j}>{editor(i, j, "Your sentence")}</div> : (
                <button key={j} type="button" onClick={() => { setDraft(l.text); setEdit(`${i}-${j}`); }} className="block w-full py-1 text-left text-[16.5px] font-semibold leading-snug">{l.text}</button>
              )))}
              {(b.on_screen || !talk) && (edit === `${i}-t` ? editor(i, -1, "Text on screen") : (
                <button type="button" onClick={() => { setDraft(b.on_screen); setEdit(`${i}-t`); }} className={`block w-full py-1 text-left leading-snug ${talk ? "text-[13.5px] text-muted-foreground" : "text-[16.5px] font-semibold"}`}>
                  {b.on_screen ? <>{talk && "Text on screen: "}{b.on_screen}</> : <span className="text-[14px] font-semibold text-primary-strong">Add text on screen</span>}
                </button>
              ))}
              {!talk && b.film.map((x) => <p key={x} className="mt-1 text-[14px] leading-snug text-muted-foreground">{x}</p>)}
            </li>
          ))}
        </ol>

        {talk && (
          <div className="mt-3">
            <div className="flex gap-2">
              <button type="button" disabled={busy !== null} onClick={() => void resize("short")} className={`${secondaryButton} h-11 flex-1 text-[14px] disabled:opacity-50`}>{busy === "short" ? "Cutting…" : "Shorter"}</button>
              <button type="button" disabled={busy !== null} aria-expanded={asking} onClick={() => setAsking(!asking)} className={`${secondaryButton} h-11 flex-1 text-[14px] disabled:opacity-50`}>{busy === "long" ? "Adding…" : "Longer"}</button>
              {f.before && (
                <button type="button" disabled={busy !== null} onClick={() => patch({ script: f.before, before: undefined, saved: false })} className={`${secondaryButton} h-11 text-[14px]`}><RotateCcw className="size-4" aria-hidden /> Undo</button>
              )}
            </div>
            {asking && (
              <div className="mt-2.5 rounded-xl border border-primary/40 bg-primary-soft p-3.5">
                <label htmlFor="more" className="block text-[15.5px] font-bold leading-snug">{f.longer_question || "What did you feel in that moment?"}</label>
                <p className="text-[13px] text-muted-foreground">A longer script needs one more true detail.</p>
                <textarea id="more" rows={2} maxLength={240} value={more} onChange={(e) => setMore(e.target.value)} className={`${FIELD} mt-2 resize-none`} />
                <button type="button" disabled={busy !== null || more.trim().length < 3} onClick={() => void resize("long")} className={QUIET}>{busy === "long" ? "Adding it…" : "Make it longer"}</button>
              </div>
            )}
            <p className="mt-1.5 text-[13px] text-muted-foreground">Sentences you changed yourself always stay.</p>
          </div>
        )}
        {script.caption && (
          <div className="mt-3 rounded-xl border border-border bg-card px-4 py-3">
            <p className="text-[13px] text-muted-foreground">Caption for the post</p>
            <p className="text-[15px] leading-snug">{script.caption}</p>
          </div>
        )}
      </section>

      {talk && (
        <Fold title="Practise it" summary="Read along while the words scroll">
          <Teleprompter script={script} total={totalSecs(script)} />
        </Fold>
      )}

      <section id="film" className="scroll-mt-16 space-y-4">
        <h2 className="text-[18px] font-extrabold">Where will you film?</h2>
        <Many label="Place" all={PLACES} on={profile.places} onPick={(v) => toggle("places", v)} />
        <Many label="What you have" all={GEAR} on={profile.gear} onPick={(v) => toggle("gear", v)} />
        {profile.places.length > 0 ? (
          <ShotList from={f.video_id && f.handle ? { video_id: f.video_id, handle: f.handle } : { idea: f.thought.trim() }} listKey={`film:${flowKey}`} videoId={f.video_id ?? flowKey} board={f.board ?? null} stale={Boolean(f.board) && f.boardFor !== scriptFingerprint(script)} busy={boardBusy} error={boardError} onMake={() => void makeBoard()} voice={profile.voice} />
        ) : (
          <p className="text-[14px] text-muted-foreground">Pick a place and we'll turn this into shots.</p>
        )}
        {isMusic(f.niche) && f.video_id && (
          <Link to="/shoot/$id" params={{ id: f.video_id }} className={QUIET}>See how @{f.handle} filmed the song</Link>
        )}
      </section>
    </>
  );
}
function Many({ label, all, on, onPick }: { label: string; all: string[]; on: string[]; onPick: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13.5px] text-muted-foreground">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {all.map((v) => <button key={v} type="button" aria-pressed={on.includes(v)} onClick={() => onPick(v)} className={`${chipBase} min-h-11 ${on.includes(v) ? chipOn : chipOff}`}>{mineLabel(v)}</button>)}
      </div>
    </fieldset>
  );
}
