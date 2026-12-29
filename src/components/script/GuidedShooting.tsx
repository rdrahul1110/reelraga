import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, Check, CheckCircle2, Clapperboard, Volume2, Pause, Play } from "lucide-react";
import { ANGLE, LAYOUT, SIZE } from "./ShotFrame";
import { canCompleteShot, estimatedSecondsLabel, guidedSeconds, isTextCard, nextUnfinished, setShotStatus, type GuidedPlan, type GuideProgress } from "@/lib/guidedShoot";
import type { VoiceClip } from "@/lib/shotList";

const primary = "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-pink-strong px-4 py-3 text-center text-[15px] font-extrabold text-white disabled:opacity-50";
const secondary = "flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-[14px] font-bold disabled:opacity-50";

export function GuidedEntry({ plan, progress, persisted, onOpen }: { plan: GuidedPlan; progress: GuideProgress; persisted: boolean; onOpen: () => void }) {
  const finished = progress.done.length === plan.order.length;
  const started = Boolean(progress.updatedAt || progress.done.length || progress.skipped.length);
  return (
    <section className="rounded-2xl border border-pink-strong/20 bg-pink-soft p-4">
      <div className="flex items-center gap-2 text-pink-strong"><Clapperboard className="size-5" aria-hidden /><h2 className="text-[17px] font-extrabold">Guided shooting</h2></div>
      <p className="mt-1 text-[14px] leading-snug text-foreground">Film one shot at a time, in the filming order below. Use your normal camera and mark each shot when it's ready.</p>
      {started && <div className="mt-3">
        <div className="flex justify-between gap-2 text-[12.5px] font-semibold text-muted-foreground"><span>{progress.done.length} of {plan.order.length} completed</span>{progress.skipped.length > 0 && <span>{progress.skipped.length} skipped</span>}</div>
        <div className="mt-1.5 flex gap-1" aria-hidden>{plan.order.map((n) => <span key={n} className={`h-1.5 flex-1 rounded-full ${progress.done.includes(n) ? "bg-opportunity-strong" : progress.skipped.includes(n) ? "bg-[#d39b4a]" : "bg-border"}`} />)}</div>
      </div>}
      <button type="button" className={`${primary} mt-3`} onClick={onOpen}>{finished ? "Review completed shots" : started ? "Resume shooting" : "Start guided shooting"}</button>
      <p className="mt-2 text-center text-[12px] text-muted-foreground">{persisted ? "Your progress stays on this device." : "Progress stays only while this shot list is open."}</p>
    </section>
  );
}

interface GuideProps {
  plan: GuidedPlan;
  progress: GuideProgress;
  onSave: (value: GuideProgress) => void;
  onClose: () => void;
  persisted: boolean;
  clips: VoiceClip[] | null;
  makingVoice: boolean;
  voiceError: string | null;
  onMakeVoice: () => void;
  referenceHandle: string | undefined;
}

/** A separate, manual checklist, not the timed shot preview and not a recorder. */
export function GuidedShooting({ plan, progress, onSave, onClose, persisted, clips, makingVoice, voiceError, onMakeVoice, referenceHandle }: GuideProps) {
  const first = nextUnfinished(plan, progress);
  const [review, setReview] = useState(first === null);
  const [index, setIndex] = useState(() => {
    const active = progress.active;
    const n = active !== null && !progress.done.includes(active) ? active : first;
    return Math.max(0, n === null ? 0 : plan.order.indexOf(n));
  });
  const [playing, setPlaying] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const stopAudio = () => { audio.current?.pause(); audio.current = null; setPlaying(false); };
  const current = plan.board.shots.find((s) => s.n === plan.order[index])!;
  const n = current.n;
  const setup = plan.board.setups.find((s) => s.id === current.setup);
  const secs = estimatedSecondsLabel(guidedSeconds(plan, n, clips));
  const textCard = isTextCard(current) && plan.dialogueKnown.includes(n);
  const canDone = canCompleteShot(current);
  const isDone = progress.done.includes(n);
  const isSkipped = progress.skipped.includes(n);
  const complete = progress.done.length === plan.order.length;
  const clip = clips?.find((c) => c.n === n && Boolean(c.url) && Number.isFinite(c.dur) && c.dur > 0);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    return () => {
      audio.current?.pause();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [index, review]);

  const go = (i: number, p = progress) => {
    stopAudio(); setAudioError(false);
    if (i >= plan.order.length) {
      onSave({ ...p, active: nextUnfinished(plan, p) });
      setReview(true);
      return;
    }
    if (i < 0) return;
    onSave({ ...p, active: plan.order[i]! });
    setIndex(i); setReview(false);
  };
  const status = (value: "done" | "skip" | "retake") => {
    const p = setShotStatus(plan, progress, n, value);
    if (value === "retake") onSave({ ...p, active: n });
    else go(index + 1, p);
  };
  const close = () => { stopAudio(); onClose(); };
  const listen = () => {
    if (!clip) return;
    if (playing) { stopAudio(); return; }
    setAudioError(false);
    const el = new Audio(clip.url);
    audio.current = el;
    el.onended = () => { if (audio.current === el) { audio.current = null; setPlaying(false); } };
    el.onerror = () => { if (audio.current === el) { audio.current = null; setPlaying(false); setAudioError(true); } };
    setPlaying(true);
    void el.play().catch(() => { if (audio.current === el) { audio.current = null; setPlaying(false); setAudioError(true); } });
  };
  const framed = [SIZE[current.size], ANGLE[current.angle], LAYOUT[current.layout]].filter(Boolean);
  const lineKnown = plan.dialogueKnown.includes(n);
  return createPortal(
    <div className="fixed inset-0 z-[70] flex justify-center bg-black/45" onKeyDown={(e) => {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      if (e.key !== "Tab") return;
      const items = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]), summary, [tabindex="0"]') ?? []).filter((el) => el.getClientRects().length > 0);
      const first = items[0], last = items.at(-1);
      if (e.shiftKey && first && (document.activeElement === first || !dialog.current?.contains(document.activeElement))) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && last && (document.activeElement === last || !dialog.current?.contains(document.activeElement))) { e.preventDefault(); first?.focus(); }
    }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="guided-title" className="flex h-[100dvh] w-full max-w-[430px] flex-col overflow-hidden bg-background text-foreground shadow-xl">
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-4 py-3">
          <button ref={closeBtn} type="button" onClick={close} aria-label="Back to shot list" className="grid size-10 shrink-0 place-items-center rounded-xl border border-border"><ChevronLeft className="size-5" aria-hidden /></button>
          <h2 id="guided-title" className="text-[16px] font-extrabold">{review ? "Shooting review" : "Guided shooting"}</h2>
          <button type="button" onClick={close} className="min-h-10 text-[13px] font-bold text-pink-strong">Save &amp; exit</button>
        </header>
        <div ref={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
          {!persisted && <p role="status" className="mb-3 rounded-xl bg-[#fff5e5] p-3 text-[13px] text-[#8e500c]">Device storage unavailable. Progress stays only while this shot list is open.</p>}
          <div className="flex justify-between gap-2 text-[12.5px] font-semibold text-muted-foreground" aria-live="polite"><span>{progress.done.length} of {plan.order.length} completed</span>{progress.skipped.length > 0 && <span>{progress.skipped.length} skipped</span>}</div>
          <div className="mb-4 mt-2 flex gap-1">{plan.order.map((shot, i) => (
            <button key={shot} type="button" onClick={() => go(i)} aria-label={`Go to filming step ${i + 1}, Reel shot ${shot}${progress.done.includes(shot) ? ", completed" : progress.skipped.includes(shot) ? ", skipped" : ""}`} aria-current={!review && index === i ? "step" : undefined} className="flex min-h-8 min-w-0 flex-1 items-center">
              <span className={`h-1.5 w-full rounded-full ${!review && index === i ? "bg-pink-strong" : progress.done.includes(shot) ? "bg-opportunity-strong" : progress.skipped.includes(shot) ? "bg-[#d39b4a]" : "bg-border"}`} />
            </button>
          ))}</div>
          {review ? (
            <>
              <div className="mb-5 flex flex-col items-center gap-2 text-center">
                <span className={`grid size-16 place-items-center rounded-full ${complete ? "bg-emerald-50 text-[#197650]" : "bg-[#fff5e5] text-[#8e500c]"}`}><CheckCircle2 className="size-8" aria-hidden /></span>
                <h3 className="text-[25px] font-extrabold tracking-tight">{complete ? "All shots marked ready!" : "You still have shots to film"}</h3>
                <p className="text-[14px] text-muted-foreground">{complete ? "Your checklist is complete. Riyaz hasn't checked the recordings." : "Review the skipped and unfinished shots before editing."}</p>
              </div>
              <div className="divide-y divide-border rounded-xl border border-border bg-card px-3">{plan.order.map((shot, i) => {
                const s = plan.board.shots.find((x) => x.n === shot)!;
                return <button key={shot} type="button" onClick={() => go(i)} className="flex min-h-14 w-full items-center gap-3 py-2.5 text-left">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-[13px] font-extrabold">{shot}</span>
                  <span className="min-w-0 flex-1"><b className="block break-words text-[14px]">{s.beat_name || `Shot ${shot}`}</b><span className="text-[12px] text-muted-foreground">Filming step {i + 1}</span></span>
                  <span className={`rounded-md px-2 py-1 text-[12px] font-semibold ${progress.done.includes(shot) ? "bg-emerald-50 text-[#197650]" : progress.skipped.includes(shot) ? "bg-[#fff5e5] text-[#8e500c]" : "bg-muted text-muted-foreground"}`}>{progress.done.includes(shot) ? "Done" : progress.skipped.includes(shot) ? "Skipped" : "To film"}</span>
                </button>;
              })}</div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><p className="text-[12.5px] text-muted-foreground">Filming step {index + 1} of {plan.order.length} · Reel shot {n}</p><h3 className="mt-1 break-words text-[25px] font-extrabold leading-tight tracking-tight">{current.beat_name || `Shot ${n}`}</h3>{isDone && <span className="text-[12px] font-bold text-opportunity-strong">Completed</span>}{isSkipped && <span className="text-[12px] font-bold text-[#8e500c]">Skipped</span>}</div>
                {secs && <div className="shrink-0 text-right"><b className="block text-[17px] tabular-nums">{secs}</b><span className="text-[11px] text-muted-foreground">Estimated</span></div>}
              </div>
              {plan.orderFallback && <p className="rounded-xl bg-[#fff5e5] p-3 text-[12px] text-[#8e500c]">Some filming-order details were missing. Remaining shots are listed in the supplied shot order.</p>}
              {setup && (setup.place || setup.phone || setup.light || setup.props.length || setup.wear) ? (
                <div className="rounded-xl border border-pink-strong/15 bg-pink-soft p-3">
                  <p className="text-[13px] font-extrabold text-pink-strong">Setup {setup.id}{setup.place && ` · ${setup.place}`}</p>
                  {setup.phone && <p className="mt-1 text-[14px] leading-snug">{setup.phone}</p>}
                  {(setup.light || setup.props.length > 0 || setup.wear) && <details className="mt-1.5 text-[13px]"><summary className="min-h-8 cursor-pointer font-semibold text-pink-strong">Setup details</summary>{setup.light && <p>Light: {setup.light}</p>}{setup.props.length > 0 && <p>Keep ready: {setup.props.join(", ")}</p>}{setup.wear && <p>Wear: {setup.wear}</p>}</details>}
                </div>
              ) : <div className="rounded-xl bg-[#fff5e5] p-3 text-[13px] text-[#8e500c]">No setup details available. Review the instructions below.</div>}
              <div className="rounded-xl border border-border bg-card p-3">
                <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-muted-foreground"><Clapperboard className="size-4" aria-hidden /> {textCard ? "Text card" : "What to film"}</p>
                {framed.length > 0 && <div className="my-2 flex flex-wrap gap-1.5">{framed.map((item) => <span key={item} className="rounded-md bg-muted px-2 py-1 text-[12px] font-semibold">{item}</span>)}</div>}
                <p className="mt-1 text-[14px] leading-snug">{current.action || (textCard ? "Prepare this text card for editing. No live footage required." : "No specific filming action supplied. Review your script.")}</p>
              </div>
              <div className="rounded-2xl bg-[#26222e] p-4 text-white">
                <p className="text-[11.5px] font-bold uppercase tracking-wide text-white/75">{current.say.length ? "What to say" : textCard ? "Text for editing" : lineKnown ? "No dialogue" : "Dialogue not supplied"}</p>
                {current.say.length ? <div className="mt-3 space-y-2">{current.say.map((line, i) => <p key={i} className="break-words text-[23px] font-bold leading-snug tracking-tight">{line}</p>)}</div>
                  : <p className="mt-3 break-words text-[19px] font-bold leading-snug">{textCard ? current.on_screen || "Text not supplied." : lineKnown ? "Film the action without speaking." : "Check your script before filming."}</p>}
                {current.say.length > 0 && current.feel && <p className="mt-2 text-[13px] text-[#e9ccda]">Delivery · {current.feel}</p>}
                {current.say.length > 0 && <div className="mt-3 space-y-1.5">
                  {clip ? <button type="button" onClick={listen} className="flex min-h-10 items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-3 text-[13px] font-semibold">{playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}{playing ? "Stop listening" : "Listen / practise"}</button>
                    : <button type="button" onClick={onMakeVoice} disabled={makingVoice} className="flex min-h-10 items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-3 text-[13px] font-semibold disabled:opacity-50"><Volume2 className="size-4" aria-hidden />{makingVoice ? "Making voice…" : "Make voice preview (optional)"}</button>}
                  {!clip && <p className="text-[12px] text-white/70">Read aloud for free, or explicitly request the existing voice service.</p>}
                  {(voiceError || audioError) && <p role="alert" className="text-[12px] text-[#ffb3c9]">{audioError ? "Couldn't play the voice. You can still practise by reading." : voiceError}</p>}
                </div>}
              </div>
              {!textCard && current.on_screen && <div className="rounded-xl border border-border bg-card p-3"><p className="text-[11px] font-bold uppercase text-muted-foreground">On-screen text · add during editing</p><p className="mt-1 break-words text-[14px]">{current.on_screen}</p></div>}
              {current.inset ? <div className="rounded-xl border border-border bg-card p-3"><p className="text-[12px] font-bold text-muted-foreground">Your photo or clip</p><p className="mt-1 break-words text-[14px]">{current.inset}</p></div> : current.layout === "top_inset" && <p className="rounded-xl bg-[#fff5e5] p-3 text-[13px] text-[#8e500c]">No inset asset specified. Review it when editing; don't copy a random reference.</p>}
              <div className="rounded-xl border border-[#dcebe3] bg-[#f4fbf7] p-3"><p className="flex items-center gap-1.5 text-[13px] font-extrabold text-[#197650]"><Check className="size-4" aria-hidden />{current.check ? "Check before moving on" : "General check"}</p><p className="mt-1 break-words text-[14px] text-[#254637]">{current.check || "Review the framing and clarity you intended. No shot-specific check was supplied."}</p></div>
              {referenceHandle && current.breakout_did && <details className="rounded-xl border border-border bg-card p-3"><summary className="cursor-pointer text-[13px] font-bold">Reference technique · @{referenceHandle}</summary><p className="mt-2 break-words text-[14px]">{current.breakout_did}</p><p className="mt-1 text-[12px] text-muted-foreground">Description from the Reel analysis, not an exact shot image.</p></details>}
              {!canDone && <p role="status" className="rounded-xl bg-[#fff5e5] p-3 text-[13px] text-[#8e500c]">This shot has no usable instructions. Skip it or return to your script for review.</p>}
            </div>
          )}
        </div>
        <footer className="shrink-0 border-t border-border bg-card px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))]">
          {review ? (complete ? <button type="button" onClick={close} className={primary}>Back to shot list</button> : <>
            <button type="button" onClick={() => { const next = nextUnfinished(plan, progress); if (next !== null) go(plan.order.indexOf(next)); }} className={primary}>Film remaining shots</button>
            <button type="button" onClick={close} className={`${secondary} mt-2 w-full`}>Save for later</button>
          </>) : <>
            {isDone ? <button type="button" onClick={() => status("retake")} className={`${secondary} w-full text-pink-strong`}>Mark for retake</button> :
              <button type="button" disabled={!canDone} onClick={() => status("done")} className={primary}><Check className="size-4" aria-hidden /> {textCard ? "Mark text card prepared" : "Mark as filmed & next"}</button>}
            <div className="mt-2 grid grid-cols-2 gap-2"><button type="button" className={secondary} disabled={index === 0} onClick={() => go(index - 1)}><ChevronLeft className="size-4" aria-hidden /> Previous</button>
              <button type="button" className={secondary} onClick={() => isDone ? go(index + 1) : status("skip")}>{isDone ? "Next" : "Skip for now"}</button></div>
            <p className="mt-2 text-center text-[11.5px] text-muted-foreground">Use your normal camera. Progress is self-reported.</p>
          </>}
        </footer>
      </div>
    </div>, document.body
  );
}
