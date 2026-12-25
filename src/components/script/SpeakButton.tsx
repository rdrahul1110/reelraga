import { useEffect, useRef, useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { Loader2, Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { hearRecording } from "@/lib/api";

type Rec = {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number; start: () => void; stop: () => void; abort: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
};
const maker = () => {
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

/** Every browser on an iPhone or iPad runs on Apple's engine, whose speech-to-text often works once and then goes silent. There we record and send. */
export const isApplePhone = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const canRecord = () => typeof MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

/** True when the mic can work here. Words about the mic are only shown then. */
export function useCanSpeak() {
  const hydrated = useHydrated();
  return hydrated && (isApplePhone() ? canRecord() : Boolean(maker()));
}

/** Adds what was heard after what is already typed. */
export const addSpoken = (typed: string, heard: string, max: number) => `${typed.trimEnd()}${typed.trim() ? " " : ""}${heard.trim()}`.slice(0, max);

const LISTEN_MS = 9000; // no words after this long: say so, never keep listening in silence
const LAST_WORDS_MS = 1500; // after "stop", some phones send the words a moment later, or never say they ended

interface Props { value: string; max: number; onChange: (text: string) => void }
type MicState = "off" | "on" | "busy";

/**
 * The browser's own speech-to-text (Android, computers): words appear while the person talks, and it costs us nothing.
 * Some browsers send only unfinished ("interim") results, or never report the end, so every result is used and we have our own timers.
 */
function BrowserMic({ value, max, onChange }: Props) {
  const [on, setOn] = useState(false);
  const rec = useRef<Rec | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const stopping = useRef(false);
  const now = useRef({ value, onChange });
  useEffect(() => { now.current = { value, onChange }; });

  /** Lets go of the mic completely; nothing that arrives later can change the text. */
  const close = () => {
    clearTimeout(timer.current);
    const r = rec.current;
    rec.current = null;
    if (!r) return;
    r.onend = r.onerror = r.onresult = null;
    try { r.abort(); } catch { /* already stopped */ }
  };
  useEffect(() => close, []);
  const tap = () => {
    if (on) {
      stopping.current = true;
      rec.current?.stop();
      clearTimeout(timer.current);
      timer.current = setTimeout(() => { close(); setOn(false); }, LAST_WORDS_MS);
      return;
    }
    const Maker = maker();
    if (!Maker) return;
    close();
    const r = new Maker();
    rec.current = r;
    stopping.current = false;
    r.lang = "en-IN"; // keeps Hinglish in English letters, like the rest of the script
    r.continuous = false;
    r.interimResults = true;
    r.maxAlternatives = 1;
    let before = now.current.value, put = before, got = false;
    const finish = (say?: string) => { close(); setOn(false); if (say) toast(say); };
    r.onresult = (e) => {
      const heard = Array.from(e.results, (x) => x[0]?.transcript ?? "").join(" ").replace(/\s+/g, " ").trim();
      if (!heard) return;
      got = true;
      if (!stopping.current) clearTimeout(timer.current); // words are coming: no need to give up
      if (now.current.value !== put) before = now.current.value; // they typed in between: keep it
      put = addSpoken(before, heard, max);
      now.current.onChange(put);
    };
    r.onend = () => finish(got ? undefined : "Didn't catch any words. Try again, or type it.");
    r.onerror = (e) => {
      if (e.error === "aborted") return finish();
      finish(e.error === "not-allowed" || e.error === "service-not-allowed"
        ? "This browser isn't letting us listen. Check the microphone setting, or use the mic on your keyboard."
        : "Couldn't hear that. Try again, or type it.");
    };
    timer.current = setTimeout(() => finish("No words came through. Try again, or use the mic on your keyboard."), LISTEN_MS);
    try {
      r.start();
      setOn(true);
    } catch {
      finish("The mic didn't start. Try again, or type it.");
    }
  };
  return <MicButton state={on ? "on" : "off"} onClick={tap} />;
}

const MAX_SECONDS = 20;

/** Records up to 20 seconds and lets our server turn it into text. The recording is not kept anywhere. */
function RecordMic({ value, max, onChange }: Props) {
  const [state, setState] = useState<MicState>("off");
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const gone = useRef(false);
  const now = useRef({ value, onChange });
  useEffect(() => { now.current = { value, onChange }; });
  useEffect(() => {
    gone.current = false;
    return () => { gone.current = true; clearTimeout(timer.current); if (rec.current?.state === "recording") rec.current.stop(); };
  }, []);

  const tap = async () => {
    if (state === "on") return rec.current?.stop();
    if (state !== "off") return;
    setState("busy");
    let mic: MediaStream;
    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setState("off");
      return void toast("Allow the microphone for this site, then tap again. Or use the mic on your keyboard.");
    }
    const free = () => mic.getTracks().forEach((t) => t.stop());
    if (gone.current) return free();
    try {
      const r = new MediaRecorder(mic, { audioBitsPerSecond: 48000 });
      const bits: Blob[] = [];
      rec.current = r;
      r.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); };
      r.onstop = async () => {
        clearTimeout(timer.current);
        free();
        if (gone.current) return;
        setState("busy");
        const got = await hearRecording(new Blob(bits, { type: r.mimeType || "audio/mp4" }));
        if (gone.current) return;
        setState("off");
        if (got.text) now.current.onChange(addSpoken(now.current.value, got.text, max));
        else toast(got.why === "limit" ? "The mic is used up for today. Type it, or use the mic on your keyboard." : got.why === "silent" ? "Didn't catch any words. Try again, or type it." : "Couldn't write that down. Try again, or type it.");
      };
      r.start();
      timer.current = setTimeout(() => { if (r.state === "recording") r.stop(); }, MAX_SECONDS * 1000);
      setState("on");
    } catch {
      free();
      setState("off");
      toast("The mic didn't start. Try again, or type it.");
    }
  };
  return <MicButton state={state} onClick={() => void tap()} />;
}

/** Mic inside a text box: tap, say it, and the words are added to what is typed. */
export function SpeakButton(p: Props) {
  if (!useCanSpeak()) return null;
  return isApplePhone() ? <RecordMic {...p} /> : <BrowserMic {...p} />;
}

function MicButton({ state, onClick }: { state: MicState; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={state === "busy"}
      aria-pressed={state === "on"}
      aria-label={state === "on" ? "Stop listening" : state === "busy" ? "Writing it down" : "Say it instead of typing"}
      className={`absolute bottom-2.5 right-2 grid size-11 place-items-center rounded-full ${state === "on" ? "animate-pulse bg-primary text-primary-foreground motion-reduce:animate-none" : "bg-secondary text-foreground"}`}
    >
      {state === "on" ? <Square className="size-4 fill-current" aria-hidden /> : state === "busy" ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Mic className="size-5" aria-hidden />}
    </button>
  );
}
