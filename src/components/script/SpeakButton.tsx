import { useEffect, useRef, useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { Mic, Square } from "lucide-react";
import { toast } from "sonner";

type Rec = {
  lang: string; interimResults: boolean; maxAlternatives: number; start: () => void; stop: () => void; abort: () => void;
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

/** Mic inside a text box: tap, say it, and the words are added to the box. Uses the browser's own speech-to-text, so it costs us nothing. */
export function SpeakButton({ onText }: { onText: (heard: string) => void }) {
  const can = useCanSpeak();
  const [on, setOn] = useState(false);
  const rec = useRef<Rec | null>(null);
  useEffect(() => () => { if (rec.current) { rec.current.onend = rec.current.onerror = rec.current.onresult = null; rec.current.abort(); } }, []);
  if (!can) return null;

  const tap = () => {
    if (on) return rec.current?.stop();
    const Maker = maker();
    if (!Maker) return;
    const r = new Maker();
    rec.current = r;
    r.lang = "en-IN"; // keeps Hinglish in English letters, like the rest of the script
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      const heard = Array.from(e.results, (x) => x[0]?.transcript ?? "").join(" ").trim();
      if (heard) onText(heard);
    };
    r.onend = () => setOn(false);
    r.onerror = (e) => {
      setOn(false);
      if (e.error === "aborted") return;
      toast(e.error === "not-allowed" || e.error === "service-not-allowed" ? "Allow the microphone for this site in your browser, then tap again." : "Couldn't hear that. Tap and try again, or type it.");
    };
    try {
      r.start();
      setOn(true);
    } catch {
      toast("The mic didn't start. Try again, or type it.");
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
