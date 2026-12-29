import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Cover } from "@/components/reel/Cover";
import { igButton } from "@/components/app/ui-classes";
import { GuidedEntry, GuidedShooting } from "@/components/script/GuidedShooting";
import { ANGLE, CUT, LAYOUT, SIZE } from "@/components/script/ShotFrame";
import { supabase } from "@/lib/supabase";
import { makeShotVoice, SHOT_VOICES, type ShotVoice } from "@/lib/api";
import { reelClock } from "@/lib/format";
import { checksStore, GUIDED_SHOOT_KEY, guidedShootStore, toggleCheck, useLocal } from "@/lib/local";
import { estimatedSecondsLabel, prepareGuidedPlan, readGuideProgress, type GuidedPlan, type GuideProgress } from "@/lib/guidedShoot";
import { filmingSteps, shotTiming, type Shot, type ShotBoard, type VoiceClip } from "@/lib/shotList";

/** What the script was made from: a Reel, or their own idea. */
export type ShotSource = { video_id: string; handle: string } | { idea: string };
const coverOf = (id: string) => supabase.storage.from("reel-thumbs").getPublicUrl(`${id}.jpg`).data.publicUrl;
const PLACED: Record<string, string> = { top: "at the top", middle: "in the middle", bottom: "at the bottom" };

/** The shot list for the creator's own script: preview player, optional voice (made only on tap), setup, takes and filming order. */
export function ShotList({ videoId, board, stale, busy, error, onMake, voice, listKey, from }: {
  from: ShotSource;
  /** Where the "Before you film" ticks are kept: one list per script. */
  listKey: string;
  videoId: string; board: ShotBoard | null; stale: boolean; busy: boolean; error: string | null; onMake: () => void; voice?: "he" | "she" | undefined;
}) {
  if (busy)
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-8 text-center" role="status">
        <Loader2 className="size-6 animate-spin text-pink-strong" aria-hidden />
        <p className="text-[15px] font-bold">Planning your shots…</p>
        <p className="text-[13px] text-muted-foreground">Usually under a minute.</p>
      </div>
    );
  if (!board || stale)
    return (
      <div className="space-y-3 rounded-xl border border-border bg-card p-5 text-center">
        <p className="text-[16px] font-extrabold">{stale ? "Your lines changed" : "Turn this script into shots"}</p>
        <p className="text-[13.5px] text-muted-foreground">{stale ? "Update the shot list so it matches your new lines." : "Get the framing, what to do, and the order to film in."}</p>
        {error && <p className="text-[13px] font-semibold text-destructive" role="alert">{error}</p>}
        <button type="button" onClick={onMake} className={igButton}>{stale ? "Update my shot list" : "Make my shot list"}</button>
      </div>
    );
  const plan = prepareGuidedPlan(board);
  if (!plan)
    return (
      <div className="space-y-3 rounded-xl border border-border bg-card p-5 text-center">
        <p className="text-[16px] font-extrabold">We couldn't read this shot list</p>
        <p className="text-[13.5px] text-muted-foreground">Some shot numbers or instructions are missing. Retry before filming.</p>
        {error && <p className="text-[13px] font-semibold text-destructive" role="alert">{error}</p>}
        <button type="button" onClick={onMake} className={igButton}>Retry shot list</button>
      </div>
    );
  return <Board key={JSON.stringify([listKey, plan.version])} videoId={videoId} plan={plan} voice={voice} listKey={listKey} from={from} />;
}

function Board({ videoId, plan, voice, listKey, from }: { from: ShotSource; listKey: string; videoId: string; plan: GuidedPlan; voice?: "he" | "she" | undefined }) {
  const { board } = plan;
  const { shots } = board;
  const savedProgress = useLocal(guidedShootStore);
  const [guideOpen, setGuideOpen] = useState(false);
  const [memoryProgress, setMemoryProgress] = useState<GuideProgress | null>(null);
  const [persisted, setPersisted] = useState(true);
  const progress = readGuideProgress(plan, memoryProgress ?? savedProgress?.[listKey]);
  const saveProgress = (p: GuideProgress) => {
    const next = { ...p, updatedAt: new Date().toISOString() };
    guidedShootStore.update((prev) => ({ ...prev, [listKey]: next }));
    // The existing store is best-effort. Verify persistence, and keep progress in memory if it fails.
    try {
      const raw = window.localStorage.getItem(GUIDED_SHOOT_KEY);
      if (!raw || JSON.stringify(JSON.parse(raw)[listKey]) !== JSON.stringify(next)) throw new Error("storage");
      setMemoryProgress(null);
      setPersisted(true);
    } catch {
      setMemoryProgress(next);
      setPersisted(false);
    }
  };
  const ticked = useLocal(checksStore)[listKey] ?? [];
  const [speaker, setSpeaker] = useState<ShotVoice>(voice === "she" ? "ritu" : "shubh");
  const [clips, setClips] = useState<VoiceClip[] | null>(null);
  const [making, setMaking] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const started = useRef(-1);
  const at = useRef(0);
  const top = useRef<HTMLDivElement>(null);

  const timing = useMemo(() => shotTiming(shots, clips), [shots, clips]);
  const total = timing.total;
  const found = timing.shots.findIndex((s) => t < s.t1);
  const cur = found < 0 ? shots.length - 1 : found;

  const stop = () => { audio.current?.pause(); started.current = -1; };
  useEffect(() => () => { audio.current?.pause(); }, []);
  useEffect(() => () => { clips?.forEach((c) => URL.revokeObjectURL(c.url)); }, [clips]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      at.current += (now - last) / 1000;
      last = now;
      if (at.current >= total) { at.current = total - 0.01; setT(at.current); setPlaying(false); stop(); return; }
      setT(at.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, total]);

  // one audio element for all clips: phones only allow sound on an element the person's tap has started
  const playShot = (i: number, offset: number) => {
    const clip = clips?.find((c) => c.n === shots[i]!.n);
    audio.current?.pause();
    started.current = i;
    if (!clip) return;
    const el = (audio.current ??= new Audio());
    el.src = clip.url;
    el.currentTime = Math.max(0, Math.min(offset, clip.dur));
    void el.play().catch(() => {});
  };
  useEffect(() => {
    if (playing && started.current !== cur) playShot(cur, at.current - timing.shots[cur]!.t0);
  }, [cur, playing]); // eslint-disable-line react-hooks/exhaustive-deps

  const seek = (time: number, play: boolean) => {
    stop();
    at.current = time;
    setT(time);
    const i = Math.max(0, timing.shots.findIndex((s) => time < s.t1));
    if (play) playShot(i, time - timing.shots[i]!.t0);
    setPlaying(play);
  };
  const toggle = () => (playing ? (setPlaying(false), stop()) : seek(at.current >= total - 0.05 ? 0 : at.current, true));

  const pickSpeaker = (v: ShotVoice) => {
    if (v === speaker) return;
    seek(0, false);
    setSpeaker(v);
    setClips(null);
    setVoiceError(null);
  };
  // PAID: runs only from this button
  const makeVoice = async () => {
    if (making) return;
    setMaking(true);
    setVoiceError(null);
    try {
      const r = await makeShotVoice({ video_id: videoId, speaker, shots: shots.filter((s) => s.say.length).map((s) => ({ n: s.n, text: s.say.join(" ") })) });
      if (!r.clips) throw new Error(r.message);
      // download first, so every shot starts exactly on time
      const valid = r.clips.filter((c) => shots.some((s) => s.n === c.n && s.say.length > 0) && typeof c.url === "string" && Boolean(c.url) && Number.isFinite(c.dur) && c.dur > 0);
      if (!valid.length) throw new Error("No usable voice clips returned.");
      const ready = await Promise.all(valid.map(async (c) => {
        const res = await fetch(c.url);
        if (!res.ok) throw new Error();
        return { ...c, url: URL.createObjectURL(await res.blob()) };
      }));
      seek(0, false);
      setClips(ready);
      toast("Voice ready. Listen when you are ready.");
    } catch (e) {
      setVoiceError((e instanceof Error && e.message) || "Couldn't load the voice. Try again.");
    }
    setMaking(false);
  };

  const s = shots[cur]!;
  const ts = timing.shots[cur]!;
  const words = s.say.join(" ").split(/\s+/).filter(Boolean);
  const lit = Math.min(words.length, Math.floor(((t - ts.t0) / Math.max(0.5, ts.dur)) * words.length) + 1);

  return (
    <div className="space-y-5">
      <MadeFrom from={from} />
      <GuidedEntry plan={plan} progress={progress} persisted={persisted} onOpen={() => { setPlaying(false); stop(); if (!progress.updatedAt) saveProgress(progress); setGuideOpen(true); }} />
      {guideOpen && <GuidedShooting plan={plan} progress={progress} onSave={saveProgress} onClose={() => setGuideOpen(false)}
        persisted={persisted} clips={clips} makingVoice={making} voiceError={voiceError} onMakeVoice={() => void makeVoice()}
        referenceHandle={"handle" in from ? from.handle : undefined} />}
      {plan.previewReady ? <div ref={top} className="scroll-mt-16 rounded-2xl bg-[#17111d] p-3 text-[#f6eff8]">
        <div className="flex min-h-[350px] flex-col px-2 pb-2 pt-1">
          <div className="flex items-center justify-between gap-2 text-[13px] font-semibold text-white/75">
            <span>Shot {s.n} of {shots.length}</span>
            <span>{SIZE[s.size]}</span>
          </div>
          <div className="flex flex-1 flex-col justify-center py-5">
            {words.length > 0 ? (
              <p className={`font-extrabold leading-[1.25] tracking-tight ${words.length > 18 ? "text-[23px]" : "text-[28px]"}`}>
                <span className="text-[#ffd23f]">{words.slice(0, lit).join(" ")}</span> {words.slice(lit).join(" ")}
              </p>
            ) : (
              <p className="text-[24px] font-extrabold leading-snug text-white/70">No talking in this shot</p>
            )}
            {words.length > 0 && s.feel && <p className="mt-3 text-[14px] text-white/75">Say it: {s.feel}</p>}
          </div>
          <p className="border-t border-white/15 pt-3 text-[15px] font-semibold leading-snug">{s.action}</p>
          {s.on_screen && <p className="mt-1.5 text-[14px] leading-snug text-white/75">Text {PLACED[s.text_pos] ?? "on screen"}: “{s.on_screen}”</p>}
          {s.inset && <p className="mt-1.5 text-[14px] leading-snug text-white/75">Photo on top: {s.inset}</p>}
        </div>
        <div className="mt-3 flex items-center justify-center gap-2">
          <button type="button" onClick={toggle} className="flex min-h-11 items-center gap-1.5 rounded-full bg-pink-strong px-5 font-bold text-white">
            {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />} {playing ? "Pause" : "Play"}
          </button>
          <button type="button" onClick={() => seek(0, false)} aria-label="Restart" className="grid size-11 place-items-center rounded-full bg-white/10"><RotateCcw className="size-4" aria-hidden /></button>
          <span className="text-[13px] tabular-nums">{reelClock(t)} / {reelClock(total)}</span>
        </div>
        <div className="mt-3 flex h-8 gap-0.5 overflow-hidden rounded-lg">
          {shots.map((x, i) => (
            <button key={x.n} type="button" onClick={() => seek(timing.shots[i]!.t0 + 0.01, playing)} aria-label={`Go to shot ${x.n}`}
              style={{ flexGrow: timing.shots[i]!.t1 - timing.shots[i]!.t0 }} className={`basis-0 text-[11px] font-bold ${i === cur ? "bg-pink-strong text-white" : "bg-white/15"}`}>{x.n}</button>
          ))}
        </div>

        {shots.some((x) => x.say.length > 0) && <div className="mt-4 border-t border-white/15 pt-3">
          <p className="flex items-center gap-1.5 text-[14px] font-bold"><Volume2 className="size-4" aria-hidden /> Hear it in a voice <span className="font-normal opacity-70">(optional)</span></p>
          <div className="mt-2 grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Voice">
            {SHOT_VOICES.map((v) => (
              <button key={v.id} type="button" role="radio" aria-checked={speaker === v.id} disabled={making} onClick={() => pickSpeaker(v.id)}
                className={`min-h-12 rounded-xl text-[13px] font-bold disabled:opacity-50 ${speaker === v.id ? "bg-white text-[#17111d]" : "bg-white/10"}`}>
                {v.label}<span className="block text-[11px] font-normal opacity-70">{v.who}</span>
              </button>
            ))}
          </div>
          {clips ? (
            <p className="mt-2 text-[13px]">Voice is on. Press Play, or pick another voice.</p>
          ) : (
            <button type="button" disabled={making} onClick={() => void makeVoice()} className="mt-2 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-white/15 text-[14px] font-bold disabled:opacity-60">
              {making ? <><Loader2 className="size-4 animate-spin" aria-hidden /> Making the voice…</> : "Make the voice"}
            </button>
          )}
          {voiceError && <p className="mt-2 text-[13px] font-semibold text-[#ffb3c9]" role="alert">{voiceError}</p>}
        </div>}
      </div> : <p className="rounded-xl border border-border bg-card p-3 text-[13px] text-muted-foreground">The timed preview needs more complete timing and dialogue data. You can still use guided shooting for the available instructions.</p>}

      <section>
        <h2 className="text-[18px] font-extrabold">Before you film</h2>
        <div className="mt-2 space-y-3 rounded-xl border border-border bg-card p-3.5">
          {board.setups.length === 0 && board.inset_list.length === 0 && <p className="text-[13px] text-muted-foreground">No preparation details supplied. Review each shot before filming.</p>}
          {board.setups.map((x) => (
            <div key={x.id}>
              <h3 className="text-[15px] font-extrabold">Setup {x.id} · {x.place}</h3>
              <Rows rows={[["Phone", x.phone], ["Light", x.light], ["Wear", x.wear], ["Keep ready", x.props.join(", ")]]} />
            </div>
          ))}
          {board.inset_list.length > 0 && (
            <div>
              <h3 className="text-[15px] font-extrabold">Photos and clips to collect</h3>
              {board.inset_list.map((x) => (
                <label key={x} className="flex min-h-11 items-center gap-2.5 text-[14px]"><input type="checkbox" checked={ticked.includes(x)} onChange={() => toggleCheck(listKey, x)} className="size-5 shrink-0 accent-[#e1306c]" /> {x}</label>
              ))}
            </div>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-[18px] font-extrabold">Your {shots.length} shots</h2>
        <div className="mt-2 space-y-3">
          {shots.map((x, i) => <ShotCard key={x.n} from={from} shot={x} secs={plan.previewReady ? timing.shots[i]!.t1 - timing.shots[i]!.t0 : plan.seconds[x.n] ?? null} onPlay={plan.previewReady ? () => { seek(timing.shots[i]!.t0 + 0.01, true); top.current?.scrollIntoView({ behavior: "smooth" }); } : undefined} />)}
        </div>
      </section>

      <section>
        <h2 className="text-[18px] font-extrabold">Film in this order</h2>
        <p className="text-[13px] text-muted-foreground">Similar takes go together, so you move the phone less.</p>
        <ol className="mt-2 space-y-2">
          {(board.shoot_order.every((g) => board.setups.some((s) => s.id === g.setup))
            ? filmingSteps(board, (z) => SIZE[z] || "Framing not specified")
            : plan.order.map((n) => ({ title: `Shot ${n}`, detail: board.shots.find((s) => s.n === n)?.beat_name || "" }))).map((x, i) => (
            <li key={i} className="flex gap-3 rounded-xl border border-border bg-card p-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-pink-strong text-[13px] font-extrabold text-white">{i + 1}</span>
              <div className="min-w-0"><b className="text-[14.5px]">{x.title}</b>{x.detail && <p className="text-[13px] text-muted-foreground">{x.detail}</p>}</div>
            </li>
          ))}
        </ol>
        {board.retake_tips.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-[13.5px]">{board.retake_tips.map((x) => <li key={x}>{x}</li>)}</ul>
        )}
      </section>
    </div>
  );
}

function Rows({ rows }: { rows: [string, string | undefined][] }) {
  return (
    <dl className="mt-1.5 grid grid-cols-[88px_minmax(0,1fr)] gap-x-2 gap-y-1.5 text-[14px]">
      {rows.filter(([, v]) => v).map(([k, v]) => (
        <div key={k} className="contents"><dt className="text-[12.5px] font-semibold text-muted-foreground">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>
      ))}
    </dl>
  );
}

function ShotCard({ shot: x, secs, onPlay, from }: { shot: Shot; secs: number | null; onPlay: (() => void) | undefined; from: ShotSource }) {
  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-[13px] font-semibold tabular-nums text-muted-foreground"><b className="text-pink-strong">Shot {x.n}</b>{estimatedSecondsLabel(secs) && ` · ${estimatedSecondsLabel(secs)}`}{x.beat_name && ` · ${x.beat_name}`}</p>
        {onPlay && <button type="button" onClick={onPlay} aria-label={`Preview shot ${x.n}`} className="-mt-1.5 flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-muted px-3 text-[12.5px] font-bold"><Play className="size-3.5" aria-hidden /> Preview</button>}
      </div>
      <h3 className="mt-2 text-[17px] font-extrabold leading-snug tracking-tight">{x.action || x.beat_name}</h3>
      {x.say.length > 0 && <p className="mt-1.5 text-[15px] leading-snug">“{x.say.join(" ")}”</p>}
      <Rows rows={[["How", x.say.length ? x.feel : ""], ["Frame", [SIZE[x.size], ANGLE[x.angle], LAYOUT[x.layout]].filter(Boolean).join(" · ")], ["Text", x.on_screen], ["Photo on top", x.inset]]} />
      {"handle" in from && x.breakout_did && (
        <p className="mt-3 border-t border-border pt-2.5 text-[13.5px] leading-snug"><span className="font-semibold text-muted-foreground">In @{from.handle}'s Reel:</span> {x.breakout_did}</p>
      )}
      <details className="mt-1">
        <summary className="flex min-h-10 cursor-pointer items-center text-[13px] font-semibold text-pink-strong">Why this shot, and how to check it</summary>
        <Rows rows={[["Cut", CUT[x.cut]], ["Why", x.why], ["Check", x.check]]} />
      </details>
    </article>
  );
}

function MadeFrom({ from }: { from: ShotSource }) {
  if (!("handle" in from))
    return from.idea ? (
      <div>
        <p className="text-[13px] text-muted-foreground">Made from your idea</p>
        <p className="line-clamp-2 text-[16px] font-bold leading-snug">{from.idea}</p>
      </div>
    ) : null;
  return (
    <div className="flex items-center gap-3">
      <div className="relative aspect-[9/16] w-12 shrink-0 overflow-hidden rounded-lg bg-secondary"><Cover src={coverOf(from.video_id)} alt="" /></div>
      <div className="min-w-0">
        <p className="text-[13px] text-muted-foreground">Your version of</p>
        <p className="break-words text-[16px] font-bold leading-snug">@{from.handle}'s Reel</p>
      </div>
    </div>
  );
}
