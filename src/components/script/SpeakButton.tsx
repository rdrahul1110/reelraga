import { useEffect, useRef, useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { Mic, Square } from "lucide-react";
import { toast } from "sonner";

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

/** True when this browser can turn speech into text (Chrome, Edge, Safari). Words about the mic are only shown then. */
export function useCanSpeak() {
  const hydrated = useHydrated();
  return hydrated && Boolean(maker());
}

/** Adds what was heard after what is already typed. */
export const addSpoken = (typed: string, heard: string, max: number) => `${typed.trimEnd()}${typed.trim() ? " " : ""}${heard.trim()}`.slice(0, max);

const LISTEN_MS = 9000; // no words after this long: say so, never keep listening in silence
const LAST_WORDS_MS = 1500; // after "stop", some phones send the words a moment later, or never say they ended

/**
 * Mic inside a text box: tap, say it, and the words appear while the person talks. The browser's own speech-to-text, so it costs us nothing.
 * iPhones often send only unfinished ("interim") results, and may never report the end, so every result is used and we have our own timers.
 */
export function SpeakButton({ value, max, onChange }: { value: string; max: number; onChange: (text: string) => void }) {
  const can = useCanSpeak();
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
  if (!can) return null;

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
  return (
    <button
      type="button"
      onClick={tap}
      aria-pressed={on}
      aria-label={on ? "Stop listening" : "Say it instead of typing"}
      className={`absolute bottom-2.5 right-2 grid size-11 place-items-center rounded-full ${on ? "animate-pulse bg-primary text-primary-foreground motion-reduce:animate-none" : "bg-secondary text-foreground"}`}
    >
      {on ? <Square className="size-4 fill-current" aria-hidden /> : <Mic className="size-5" aria-hidden />}
    </button>
  );
}
