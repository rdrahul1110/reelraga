import { useEffect, useRef, useState, type ReactNode } from "react";
import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { toast } from "sonner";
import { ArrowLeft, Check, ChevronRight, Copy, FlaskConical, Mic, Play, Sparkles, Type, Users, Volume2 } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { BottomDock } from "@/components/app/BottomDock";
import { ReelPlayer } from "@/components/reel/ReelPlayer";
import { chipBase, chipOff, chipOn, igButton } from "@/components/app/ui-classes";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { fmtCount, fmtDuration, fmtReach } from "@/lib/format";
import { useLocal } from "@/lib/local";
import { speakScript, type VoiceEnergy, type VoiceProvider } from "@/lib/api";
import {
  ANGLES,
  BEAT_LABEL,
  BELIEF_CHIPS,
  HARDEST_CHIPS,
  PREVIEW_REELS,
  SCRIPTS_PER_DAY,
  START_CHIPS,
  buildScript,
  freshAngle,
  freshBelief,
  reachOf,
  scriptAsText,
  scriptForVoice,
  scriptHistoryStore,
  scriptUsesStore,
  scriptsLeft,
  storyBankStore,
  targetWords,
  todayKey,
  voicePrefStore,
  type Angle,
  type PreviewReel,
  type Script,
  type ScriptLang,
  type ScriptLength,
  type ScriptMode,
  type StoryBank,
} from "@/lib/scriptsPreview";

export const Route = createFileRoute("/scripts")({
  head: () => ({ meta: [{ title: "Scripts that broke out (preview) — Riyaz" }, { name: "description", content: "Preview: see why a breakout Reel's words worked and write your own version." }] }),
  component: Scripts,
});

const H2 = "text-[16px] font-extrabold tracking-tight";

function Scripts() {
  const [open, setOpen] = useState<PreviewReel | null>(null);
  const [making, setMaking] = useState<PreviewReel | null>(null);

  if (open) return <Breakdown reel={open} onBack={() => setOpen(null)} onMake={() => setMaking(open)} making={making} onCloseMake={() => setMaking(null)} />;

  return (
    <>
      <AppHeader back title="Scripts" />
      <main className="space-y-4 px-3 pb-28 pt-3">
        <PreviewBanner />
        <div>
          <h1 className="text-[20px] font-extrabold tracking-tight">Scripts that broke out</h1>
          <p className="mt-0.5 text-[13.5px] text-muted-foreground">Fitness Reels where the words did the work. Tap one to see why, then make your own.</p>
        </div>
        <ul className="space-y-3">
          {PREVIEW_REELS.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => setOpen(r)} className="w-full rounded-2xl border border-border bg-card p-3.5 text-left active:scale-[0.99]">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[13px] font-bold">@{r.handle}</span>
                  <span className="shrink-0 rounded-full bg-opportunity-strong px-2 py-0.5 text-[12px] font-bold text-white tabular-nums">{fmtReach(reachOf(r))}</span>
                </div>
                <p className="mt-2 text-[17px] font-extrabold leading-snug">“{r.excerpt}”</p>
                <p className="mt-1.5 text-[12.5px] text-muted-foreground tabular-nums">
                  {fmtCount(r.followers)} followers → {fmtCount(r.views)} views · {r.format}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {r.matchReasons.map((m) => (
                    <span key={m} className="rounded-full bg-secondary px-2.5 py-1 text-[12px] font-semibold">
                      {m}
                    </span>
                  ))}
                </div>
                <span className="mt-2.5 inline-flex items-center text-[13px] font-semibold text-primary-strong">
                  See why the words worked <ChevronRight className="size-4" aria-hidden />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}

function PreviewBanner() {
  return (
    <p className="flex items-start gap-2 rounded-xl border border-dashed border-border bg-secondary/60 p-2.5 text-[12.5px] leading-snug text-muted-foreground">
      <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>
        <b className="text-foreground">Preview.</b> Real Reels and numbers, frozen on 20 Dec. Scripts are written by a sample template, not AI yet.
      </span>
    </p>
  );
}

function Breakdown({ reel, onBack, onMake, making, onCloseMake }: { reel: PreviewReel; onBack: () => void; onMake: () => void; making: PreviewReel | null; onCloseMake: () => void }) {
  return (
    <>
      <AppHeader
        title="Why the words worked"
        action={
          <button type="button" onClick={onBack} aria-label="Back to scripts" className="grid size-9 place-items-center rounded-full active:scale-95">
            <ArrowLeft className="size-5" />
          </button>
        }
      />
      <main className="space-y-5 px-3 pb-40 pt-3">
        <ReelPlayer
          link={reel.link}
          handle={reel.handle}
          poster={
            <div className="grid aspect-[9/12] place-items-center rounded-2xl bg-linear-to-br from-zinc-800 to-zinc-950 p-6 text-center text-white">
              <div>
                <p className="text-[20px] font-extrabold leading-snug">“{reel.excerpt}”</p>
                <p className="mt-2 text-[13px] opacity-80">@{reel.handle} · tap to play</p>
              </div>
            </div>
          }
        />
        <div className="grid grid-cols-3 gap-2 text-center">
          <Stat label="Followers" value={fmtCount(reel.followers)} />
          <Stat label="Views" value={fmtCount(reel.views)} />
          <Stat label="Reach" value={fmtReach(reachOf(reel))} strong />
        </div>

        <section>
          <h2 className={H2}>The pattern</h2>
          <p className="mt-1 text-[15px] font-bold">{reel.pattern}</p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[12px] font-semibold">
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1">
              {reel.mode === "spoken" ? <Mic className="size-3.5" aria-hidden /> : <Type className="size-3.5" aria-hidden />}
              {reel.mode === "spoken" ? "Spoken script" : "Text-on-screen script"}
            </span>
            <span className="rounded-full bg-secondary px-2.5 py-1 tabular-nums">{fmtDuration(reel.durationSec)}</span>
            {reel.pace != null && <span className="rounded-full bg-secondary px-2.5 py-1 tabular-nums">{reel.pace} words/sec</span>}
          </div>
        </section>

        <section>
          <h2 className={H2}>Beat by beat</h2>
          <ol className="mt-2 space-y-2">
            {reel.beats.map((b, i) => (
              <li key={i} className="flex gap-3 rounded-xl border border-border bg-card p-3">
                <div className="w-14 shrink-0">
                  <p className="text-[12px] font-extrabold uppercase text-primary-strong">{BEAT_LABEL[b.kind]}</p>
                  <p className="text-[11.5px] text-muted-foreground tabular-nums">
                    {b.start}–{b.end}s
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold leading-snug">{b.does}</p>
                  <p className="mt-0.5 text-[12.5px] text-muted-foreground">🎥 {b.shot}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className={H2}>Why it worked</h2>
          <ul className="mt-2 space-y-1.5">
            {reel.why.map((w) => (
              <li key={w} className="flex gap-2 text-[14px] leading-snug">
                <Check className="mt-0.5 size-4 shrink-0 text-opportunity-strong" aria-hidden /> {w}
              </li>
            ))}
          </ul>
        </section>
      </main>
      <BottomDock>
        <button type="button" onClick={onMake} className={`${igButton} gap-1.5`}>
          <Sparkles className="size-4" aria-hidden /> Make it mine
        </button>
      </BottomDock>
      <MakeItMine reel={making} onClose={onCloseMake} />
    </>
  );
}

function Stat({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="rounded-xl border border-border bg-card px-2 py-2">
      <p className={`text-[17px] font-extrabold tabular-nums ${strong ? "text-opportunity-strong" : ""}`}>{value}</p>
      <p className="text-[11.5px] text-muted-foreground">{label}</p>
    </div>
  );
}

const LENGTHS: ScriptLength[] = [15, 30, 60];
const LANGS: { id: ScriptLang; label: string }[] = [
  { id: "hinglish", label: "Hinglish" },
  { id: "english", label: "English" },
];

function MakeItMine({ reel, onClose }: { reel: PreviewReel | null; onClose: () => void }) {
  const hydrated = useHydrated();
  const story = useLocal(storyBankStore);
  const uses = useLocal(scriptUsesStore);
  const history = useLocal(scriptHistoryStore);
  const left = hydrated ? scriptsLeft(uses) : SCRIPTS_PER_DAY;
  const [editing, setEditing] = useState(false);
  const [len, setLen] = useState<ScriptLength>(30);
  const [lang, setLang] = useState<ScriptLang>("hinglish");
  const [mode, setMode] = useState<ScriptMode | null>(null);
  const [angle, setAngle] = useState<Angle | null>(null);
  const [busy, setBusy] = useState(false);
  const [script, setScript] = useState<Script | null>(null);
  const m: ScriptMode = mode ?? reel?.mode ?? "spoken";
  const a: Angle = angle ?? freshAngle(history);
  const usedAngles = new Set(history.map((h) => h.angle));
  const needStory = hydrated && (!story || editing);

  const write = () => {
    if (!reel || !story || left <= 0) return;
    setBusy(true);
    setTimeout(() => {
      const belief = freshBelief(story, history);
      setScript(buildScript(reel, story, { len, lang, mode: m, angle: a, belief, variant: history.length }));
      scriptHistoryStore.update((h) => [...h.slice(-49), { reel: reel.id, angle: a, belief, at: new Date().toISOString() }]);
      const today = todayKey();
      scriptUsesStore.update((u) => (u.day === today ? { day: today, used: u.used + 1 } : { day: today, used: 1 }));
      setAngle(null);
      setBusy(false);
    }, 1200);
  };

  return (
    <Sheet
      open={reel !== null}
      onOpenChange={(o) => {
        if (!o) {
          setScript(null);
          setMode(null);
          setAngle(null);
          setEditing(false);
          onClose();
        }
      }}
    >
      <SheetContent side="bottom" className="mx-auto max-h-[92dvh] w-full max-w-[430px] gap-0 overflow-y-auto rounded-t-2xl border-border bg-card p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        {reel && (
          <div className="space-y-4">
            <div className="pr-8">
              <SheetTitle className="text-[17px] font-extrabold">✨ Make it mine</SheetTitle>
              <SheetDescription className="text-[13px] text-muted-foreground">Pattern: {reel.pattern}</SheetDescription>
            </div>

            {needStory ? (
              <StoryForm
                initial={story}
                onSave={(s) => {
                  storyBankStore.set(s);
                  setEditing(false);
                }}
              />
            ) : script ? (
              <ScriptView script={script} mode={m} lang={lang} onAgain={() => setScript(null)} left={left} />
            ) : (
              <>
                {story && (
                  <div className="flex items-start justify-between gap-2 rounded-xl bg-secondary p-3">
                    <p className="min-w-0 text-[13px] leading-snug">
                      <b>Your story:</b> {storyLine(story)}
                    </p>
                    <button type="button" onClick={() => setEditing(true)} className="shrink-0 text-[13px] font-semibold text-primary-strong">
                      Edit
                    </button>
                  </div>
                )}
                <Chips legend="What's this one about?">
                  {ANGLES.map((x) => (
                    <button key={x.id} type="button" aria-pressed={a === x.id} onClick={() => setAngle(x.id)} className={`${chipBase} min-h-9 gap-1 text-[13px] ${a === x.id ? chipOn : chipOff}`}>
                      {x.label}
                      {hydrated && !usedAngles.has(x.id) && <span className={`rounded-full px-1.5 text-[10.5px] font-bold ${a === x.id ? "bg-white/25" : "bg-opportunity-strong text-white"}`}>new</span>}
                    </button>
                  ))}
                </Chips>
                <Chips legend="Length">
                  {LENGTHS.map((l) => (
                    <button key={l} type="button" aria-pressed={len === l} onClick={() => setLen(l)} className={`${chipBase} min-h-9 text-[13px] tabular-nums ${len === l ? chipOn : chipOff}`}>
                      {l}s · ~{targetWords(l)} words
                    </button>
                  ))}
                </Chips>
                <Chips legend="Language">
                  {LANGS.map((l) => (
                    <button key={l.id} type="button" aria-pressed={lang === l.id} onClick={() => setLang(l.id)} className={`${chipBase} min-h-9 text-[13px] ${lang === l.id ? chipOn : chipOff}`}>
                      {l.label}
                    </button>
                  ))}
                </Chips>
                <Chips legend="How you'll say it">
                  {(["spoken", "text"] as ScriptMode[]).map((x) => (
                    <button key={x} type="button" aria-pressed={m === x} onClick={() => setMode(x)} className={`${chipBase} min-h-9 gap-1 text-[13px] ${m === x ? chipOn : chipOff}`}>
                      {x === "spoken" ? <Mic className="size-3.5" aria-hidden /> : <Type className="size-3.5" aria-hidden />}
                      {x === "spoken" ? "Talk / voiceover" : "Text on screen"}
                    </button>
                  ))}
                </Chips>
                <button type="button" onClick={write} disabled={busy || left <= 0} className={`${igButton} gap-1.5 disabled:opacity-50`}>
                  {busy ? <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-label="Writing" /> : <><Sparkles className="size-4" aria-hidden /> Write my script</>}
                </button>
                <p className="text-center text-[12px] text-muted-foreground tabular-nums">{left > 0 ? `${left} of ${SCRIPTS_PER_DAY} scripts left today` : "No scripts left today. Come back tomorrow."}</p>
              </>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

/** "Very skinny · discipline > motivation · body image" */
function storyLine(s: StoryBank): string {
  return [
    s.start.map((id) => START_CHIPS[id]?.label).filter(Boolean).join(", "),
    s.beliefs.map((id) => BELIEF_CHIPS[id]?.label).filter(Boolean).join(", "),
    HARDEST_CHIPS[s.hardest]?.label,
    s.detail.trim() || null,
  ]
    .filter(Boolean)
    .join(" · ");
}

function Chips({ legend, hint, children }: { legend: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="text-[13px] font-bold">
        {legend} {hint && <span className="font-normal text-muted-foreground">{hint}</span>}
      </legend>
      <div className="mt-1.5 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/** Tap, don't type: 3 quick chip questions + one optional line (typed or spoken). */
function StoryForm({ initial, onSave }: { initial: StoryBank | null; onSave: (s: StoryBank) => void }) {
  const [s, setS] = useState<StoryBank>(initial ?? { start: [], beliefs: [], hardest: "", detail: "" });
  const toggle = (key: "start" | "beliefs", id: string, max: number) =>
    setS((p) => ({ ...p, [key]: p[key].includes(id) ? p[key].filter((x) => x !== id) : p[key].length >= max ? [...p[key].slice(1), id] : [...p[key], id] }));
  const ok = s.start.length > 0 && s.beliefs.length > 0 && s.hardest;
  const chip = (on: boolean) => `${chipBase} min-h-9 text-[13px] ${on ? chipOn : chipOff}`;
  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 text-[13px] leading-snug text-muted-foreground">
        <Users className="mt-0.5 size-4 shrink-0" aria-hidden /> Just tap. Every script uses only your real story, nothing made up. Saved on this phone.
      </p>
      <Chips legend="Where did you start?" hint="(1–2)">
        {Object.entries(START_CHIPS).map(([id, c]) => (
          <button key={id} type="button" aria-pressed={s.start.includes(id)} onClick={() => toggle("start", id, 2)} className={chip(s.start.includes(id))}>
            {c.label}
          </button>
        ))}
      </Chips>
      <Chips legend="What do you believe?" hint="(up to 3)">
        {Object.entries(BELIEF_CHIPS).map(([id, c]) => (
          <button key={id} type="button" aria-pressed={s.beliefs.includes(id)} onClick={() => toggle("beliefs", id, 3)} className={chip(s.beliefs.includes(id))}>
            {c.label}
          </button>
        ))}
      </Chips>
      <Chips legend="What was the hardest part?">
        {Object.entries(HARDEST_CHIPS).map(([id, c]) => (
          <button key={id} type="button" aria-pressed={s.hardest === id} onClick={() => setS({ ...s, hardest: id })} className={chip(s.hardest === id)}>
            {c.label}
          </button>
        ))}
      </Chips>
      <label className="block">
        <span className="text-[13px] font-bold">
          One detail only you would say <span className="font-normal text-muted-foreground">(optional)</span>
        </span>
        <div className="mt-1.5 flex gap-2">
          <input
            value={s.detail}
            onChange={(e) => setS({ ...s, detail: e.target.value.slice(0, 60) })}
            placeholder='e.g. "52 kg at 19"'
            className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-[15px] outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/30"
          />
          <VoiceButton onText={(t) => setS((p) => ({ ...p, detail: t.slice(0, 60) }))} />
        </div>
        <span className="mt-1 block text-[12px] text-muted-foreground">A number or fact makes the script sound like you.</span>
      </label>
      <button type="button" disabled={!ok} onClick={() => onSave({ ...s, detail: s.detail.trim() })} className={`${igButton} disabled:opacity-50`}>
        {ok ? "Save my story" : "Tap one in each row"}
      </button>
    </div>
  );
}

type SpeechRec = { lang: string; interimResults: boolean; maxAlternatives: number; start: () => void; stop: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };

/** Speak instead of typing, with the phone's own speech-to-text (Chrome / Android). Hidden where it isn't supported. */
function VoiceButton({ onText }: { onText: (t: string) => void }) {
  const hydrated = useHydrated();
  const [on, setOn] = useState(false);
  const Ctor = hydrated ? ((window as unknown as Record<string, unknown>).SpeechRecognition ?? (window as unknown as Record<string, unknown>).webkitSpeechRecognition) : undefined;
  if (!Ctor) return null;
  const listen = () => {
    const rec = new (Ctor as new () => SpeechRec)();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => onText(e.results[0]?.[0]?.transcript ?? "");
    rec.onend = () => setOn(false);
    rec.onerror = () => {
      setOn(false);
      toast("Couldn't hear that. Try again or type it.");
    };
    setOn(true);
    rec.start();
  };
  return (
    <button type="button" onClick={listen} aria-label="Say it instead" className={`grid size-11 shrink-0 place-items-center rounded-lg border ${on ? "animate-pulse border-primary bg-primary text-primary-foreground" : "border-border"}`}>
      <Mic className="size-5" aria-hidden />
    </button>
  );
}

const ENERGIES: { id: VoiceEnergy; label: string }[] = [
  { id: "intense", label: "Intense" },
  { id: "calm", label: "Calm" },
  { id: "fun", label: "Fun" },
];

/** 🔊 Hear it: the script read aloud, so the creator copies the pace, pauses and emphasis. Two voices to compare (A = Sarvam, B = Gemini). */
function HearIt({ text }: { text: string }) {
  const pref = useLocal(voicePrefStore);
  const [provider, setProvider] = useState<VoiceProvider>("sarvam");
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [rate, setRate] = useState(1);
  const audio = useRef<HTMLAudioElement>(null);
  const setPref = (p: Partial<typeof pref>) => {
    voicePrefStore.set({ ...pref, ...p });
    setUrl(null);
  };
  const play = async () => {
    setBusy(true);
    const r = await speakScript({ text, niche: "fitness", gender: pref.gender, energy: pref.energy, provider });
    setBusy(false);
    if (r.url) setUrl(r.url);
    else toast(r.message ?? "Couldn't load the voice. Try again.");
  };
  useEffect(() => {
    if (audio.current) audio.current.playbackRate = rate;
  }, [rate, url]);
  const chip = (on: boolean) => `${chipBase} min-h-9 text-[13px] ${on ? chipOn : chipOff}`;
  return (
    <section className="space-y-2.5 rounded-xl border border-border bg-background p-3">
      <h3 className="flex items-center gap-1.5 text-[14px] font-extrabold">
        <Volume2 className="size-4 text-primary-strong" aria-hidden /> Hear how to say it
      </h3>
      <div className="flex flex-wrap gap-2">
        {(["male", "female"] as const).map((g) => (
          <button key={g} type="button" aria-pressed={pref.gender === g} onClick={() => setPref({ gender: g })} className={chip(pref.gender === g)}>
            {g === "male" ? "Male" : "Female"}
          </button>
        ))}
        {ENERGIES.map((e) => (
          <button key={e.id} type="button" aria-pressed={pref.energy === e.id} onClick={() => setPref({ energy: e.id })} className={chip(pref.energy === e.id)}>
            {e.label}
          </button>
        ))}
      </div>
      <div className="flex rounded-full bg-secondary p-1" role="tablist" aria-label="Voice to compare">
        {(["sarvam", "gemini"] as const).map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={provider === p}
            onClick={() => {
              setProvider(p);
              setUrl(null);
            }}
            className={`min-h-9 flex-1 rounded-full text-[13px] font-semibold ${provider === p ? "bg-card shadow-sm" : "text-muted-foreground"}`}
          >
            {p === "sarvam" ? "Voice A · Sarvam" : "Voice B · Gemini"}
          </button>
        ))}
      </div>
      {url ? (
        <>
          <audio ref={audio} src={url} controls autoPlay className="w-full" />
          <div className="flex gap-2">
            {[0.8, 1].map((r) => (
              <button key={r} type="button" aria-pressed={rate === r} onClick={() => setRate(r)} className={chip(rate === r)}>
                {r === 1 ? "Normal speed" : "Slow (0.8×) to practise"}
              </button>
            ))}
          </div>
        </>
      ) : (
        <button type="button" onClick={() => void play()} disabled={busy} className={`${igButton} gap-1.5 disabled:opacity-60`}>
          {busy ? <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-label="Loading voice" /> : <><Play className="size-4" aria-hidden /> Play my script</>}
        </button>
      )}
      <p className="text-[11.5px] leading-snug text-muted-foreground">Listen once, then say it yourself. Copy the pauses, not the voice.</p>
    </section>
  );
}

function ScriptView({ script, mode, lang, onAgain, left }: { script: Script; mode: ScriptMode; lang: ScriptLang; onAgain: () => void; left: number }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      toast("Copied.");
    } catch {
      toast("Couldn't copy. Press and hold the text to copy it.");
    }
  };
  const CopyBtn = ({ id, text }: { id: string; text: string }) => (
    <button type="button" onClick={() => void copy(id, text)} aria-label="Copy" className="grid size-9 shrink-0 place-items-center rounded-lg border border-border">
      {copied === id ? <Check className="size-4 text-opportunity-strong" aria-hidden /> : <Copy className="size-4" aria-hidden />}
    </button>
  );
  return (
    <div className="space-y-4">
      <p className="text-[12.5px] text-muted-foreground tabular-nums">
        {ANGLES.find((x) => x.id === script.angle)?.label} · {mode === "spoken" ? "Spoken" : "Text on screen"} · {lang === "hinglish" ? "Hinglish" : "English"} · {script.words} words
      </p>

      <HearIt text={scriptForVoice(script, mode)} />

      <section>
        <div className="flex items-center justify-between">
          <h3 className="text-[14px] font-extrabold">Pick your hook</h3>
        </div>
        <ul className="mt-1.5 space-y-1.5">
          {script.hooks.map((h, i) => (
            <li key={h} className="flex items-center gap-2 rounded-xl border border-border bg-background p-2.5">
              <p className="min-w-0 flex-1 text-[14px] font-semibold leading-snug">{h}</p>
              <CopyBtn id={`h${i}`} text={h} />
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h3 className="text-[14px] font-extrabold">Your script</h3>
          <CopyBtn id="all" text={scriptAsText(script, mode)} />
        </div>
        <ol className="mt-1.5 space-y-2">
          {script.lines.map((l, i) => (
            <li key={i} className="rounded-xl border border-border bg-background p-3">
              <p className="text-[11.5px] font-extrabold uppercase text-primary-strong tabular-nums">
                {BEAT_LABEL[l.kind]} · {l.start}–{l.end}s
              </p>
              {mode === "spoken" && <p className="mt-1 text-[15px] font-semibold leading-snug">🎙️ {l.say}</p>}
              <p className="mt-1 text-[13.5px] leading-snug">🔤 {l.screen}</p>
              <p className="mt-1 text-[12.5px] text-muted-foreground">🎥 {l.broll}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h3 className="text-[14px] font-extrabold">B-roll to film</h3>
        <ul className="mt-1.5 space-y-1">
          {script.brollList.map((b) => (
            <li key={b} className="flex gap-2 text-[13.5px]">
              <span aria-hidden>☐</span> {b}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h3 className="text-[14px] font-extrabold">Caption</h3>
          <CopyBtn id="cap" text={script.caption} />
        </div>
        <p className="mt-1.5 whitespace-pre-line rounded-xl border border-border bg-background p-3 text-[13.5px] leading-snug">{script.caption}</p>
      </section>

      <button type="button" onClick={onAgain} disabled={left <= 0} className="w-full rounded-xl border border-border py-3 text-[14px] font-semibold disabled:opacity-50">
        {left > 0 ? "Write another (new angle)" : "No scripts left today"}
      </button>
    </div>
  );
}
