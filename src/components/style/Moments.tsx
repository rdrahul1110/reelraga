import { useState } from "react";
import { toast } from "sonner";
import { Check, ChevronDown, Star } from "lucide-react";
import { useLocal } from "@/lib/local";
import { fmtClock, savedMomentsStore, type FrameKind, type Moment, type RecipeChip } from "@/lib/moments";

/** Recipe at a glance: a few chips instead of paragraphs. */
export function RecipeChips({ chips }: { chips: RecipeChip[] }) {
  if (!chips.length) return null;
  return (
    <section aria-labelledby="recipe-h">
      <h2 id="recipe-h" className="px-1 text-[16px] font-extrabold">
        Recipe at a glance
      </h2>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {chips.map((c) => (
          <span key={c.key} className="rounded-full border border-border bg-card px-2.5 py-1 text-[12.5px] font-semibold">
            {c.text}
          </span>
        ))}
      </div>
    </section>
  );
}

/** Three timed moments to watch for; each opens a storyboard. ✓ = noticed, ☆ = save to my notes (Plan tab). */
export function MomentsList({ moments, videoId, handle, source }: { moments: Moment[]; videoId: string; handle: string; source: "timeline" | "tags" }) {
  const [open, setOpen] = useState<string | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const saved = useLocal(savedMomentsStore);
  const isSaved = (m: Moment) => saved.some((s) => s.id === `${videoId}:${m.key}`);
  const toggleSave = (m: Moment) => {
    const id = `${videoId}:${m.key}`;
    if (isSaved(m)) savedMomentsStore.update((xs) => xs.filter((s) => s.id !== id));
    else {
      savedMomentsStore.update((xs) => [...xs.slice(-49), { id, videoId, handle, start: m.start, title: m.title, copy: m.copy, at: new Date().toISOString() }]);
      toast("Saved to your notes in Plan");
    }
  };
  const all = seen.length >= moments.length;
  return (
    <section aria-labelledby="moments-h">
      <h2 id="moments-h" className="px-1 text-[16px] font-extrabold">
        Watch for these {moments.length} moments
      </h2>
      <p className="px-1 text-[12px] text-muted-foreground">Play the Reel and look for each one. Tap a moment for its storyboard.</p>
      <ol className="mt-2 space-y-2">
        {moments.map((m) => {
          const isOpen = open === m.key;
          const noticed = seen.includes(m.key);
          return (
            <li key={m.key} className={`overflow-hidden rounded-xl border bg-card ${isOpen ? "border-pink-strong/40" : "border-border"}`}>
              <div className="flex items-center gap-2.5 p-2.5 pl-3">
                <button type="button" onClick={() => setOpen(isOpen ? null : m.key)} aria-expanded={isOpen} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                  <span className="min-w-11 rounded-md bg-pink-soft px-1.5 py-1 text-center text-[12px] font-extrabold text-pink-strong tabular-nums">{fmtClock(m.start)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-bold leading-snug">
                      {m.icon} {m.title}
                    </span>
                    <span className="block truncate text-[12px] text-muted-foreground">{m.sub}</span>
                  </span>
                  <ChevronDown className={`size-4 shrink-0 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden />
                </button>
                <button
                  type="button"
                  aria-pressed={noticed}
                  aria-label="I noticed it"
                  onClick={() => setSeen((s) => (noticed ? s.filter((k) => k !== m.key) : [...s, m.key]))}
                  className={`grid size-9 shrink-0 place-items-center rounded-lg border ${noticed ? "border-transparent bg-opportunity-strong text-white" : "border-border"}`}
                >
                  <Check className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-pressed={isSaved(m)}
                  aria-label="Save to my notes"
                  onClick={() => toggleSave(m)}
                  className={`grid size-9 shrink-0 place-items-center rounded-lg border ${isSaved(m) ? "border-amber-300 bg-amber-50 text-amber-600" : "border-border"}`}
                >
                  <Star className="size-4" fill={isSaved(m) ? "currentColor" : "none"} aria-hidden />
                </button>
              </div>
              {isOpen && (
                <div className="px-3 pb-3">
                  <div className="grid grid-cols-[104px_1fr] gap-3">
                    <StoryFrame kind={m.frame} text={m.frameText} label={m.end != null ? `${fmtClock(m.start)}–${fmtClock(m.end)}` : fmtClock(m.start)} />
                    <dl className="space-y-1.5 text-[12.5px] leading-snug">
                      <div>
                        <dt className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">🎥 Shot</dt>
                        <dd>{m.shot}</dd>
                      </div>
                      <div>
                        <dt className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">🔤 On screen</dt>
                        <dd>{m.screen}</dd>
                      </div>
                      <div>
                        <dt className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">🎙 Sound</dt>
                        <dd>{m.say}</dd>
                      </div>
                    </dl>
                  </div>
                  <p className="mt-2 rounded-lg border border-violet-200 bg-violet-50 p-2 text-[12.5px] leading-snug">
                    <b className="text-violet-700">Copy this: </b>
                    {m.copy}
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        onClick={() => setSeen(moments.map((m) => m.key))}
        className={`mt-2 w-full rounded-xl border-[1.5px] p-2.5 text-[13.5px] font-bold ${all ? "border-transparent bg-opportunity-soft text-opportunity-strong" : "border-dashed border-border text-muted-foreground"}`}
      >
        {all ? "✓ You spotted them all. Now shoot your version" : `I spotted all ${moments.length} ✓ (${seen.length}/${moments.length})`}
      </button>
      {source === "tags" && <p className="mt-1.5 px-1 text-[11.5px] text-muted-foreground">Times are approximate for this Reel.</p>}
    </section>
  );
}

/** A drawn storyboard frame (never a still from the creator's video). */
export function StoryFrame({ kind, text, label }: { kind: FrameKind; text: string | null; label: string }) {
  return (
    <div className="relative aspect-[9/14] overflow-hidden rounded-lg bg-zinc-700">
      <svg viewBox="0 0 120 186" className="size-full" aria-hidden>
        <FrameArt kind={kind} />
      </svg>
      {text && <p className="absolute inset-x-1 top-[40%] text-center text-[9.5px] font-extrabold leading-tight text-white [text-shadow:0_1px_3px_#000]">{text}</p>}
      <span className="absolute left-1 top-1 rounded bg-black/55 px-1 text-[8.5px] font-bold text-white tabular-nums">{label}</span>
    </div>
  );
}

function Person({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} fill="#e9e3dc">
      <circle cx="0" cy="0" r="7" />
      <path d="M-11 34 Q-10 11 0 10 Q10 11 11 34 Z" />
      <rect x="-8" y="33" width="6" height="26" rx="2" />
      <rect x="2" y="33" width="6" height="26" rx="2" />
    </g>
  );
}

function FrameArt({ kind }: { kind: FrameKind }) {
  switch (kind) {
    case "mirror":
      return (
        <>
          <rect width="120" height="186" fill="#cfc6bd" />
          <rect x="22" y="14" width="76" height="150" rx="38" fill="#9fb3bd" stroke="#7a6a5a" strokeWidth="4" />
          <Person x={60} y={62} s={1.25} />
          <rect x="68" y="70" width="9" height="15" rx="2" fill="#333" />
        </>
      );
    case "closeup":
      return (
        <>
          <rect width="120" height="186" fill="#d9c7bb" />
          <ellipse cx="60" cy="120" rx="58" ry="80" fill="#e9d4c4" />
          <ellipse cx="60" cy="135" rx="18" ry="7" fill="#c0505a" />
          <rect x="76" y="70" width="16" height="40" rx="4" fill="#3a3a3a" transform="rotate(18 84 90)" />
        </>
      );
    case "talking":
      return (
        <>
          <rect width="120" height="186" fill="#bfc7d1" />
          <rect x="0" y="0" width="120" height="186" fill="#a6b0bb" opacity=".35" />
          <circle cx="60" cy="88" r="26" fill="#e9e3dc" />
          <path d="M14 186 Q18 126 60 120 Q102 126 106 186 Z" fill="#e9e3dc" />
          <ellipse cx="60" cy="98" rx="7" ry="3" fill="#a55" />
        </>
      );
    case "outdoor":
      return (
        <>
          <rect width="120" height="186" fill="#a9c6dc" />
          <rect y="120" width="120" height="66" fill="#8f8f8f" />
          <rect x="6" y="50" width="26" height="72" fill="#c9bfae" />
          <rect x="88" y="40" width="28" height="82" fill="#bfb29c" />
          <Person x={60} y={88} s={1.1} />
        </>
      );
    case "fullbody":
      return (
        <>
          <rect width="120" height="186" fill="#e4ddd3" />
          <rect y="140" width="120" height="46" fill="#cbbfae" />
          <Person x={60} y={52} s={1.55} />
        </>
      );
    default:
      return (
        <>
          <rect width="120" height="186" fill="#d6d0c8" />
          <rect y="128" width="120" height="58" fill="#bdb3a5" />
          <rect x="12" y="70" width="34" height="60" fill="#b5a691" />
          <Person x={74} y={86} s={0.95} />
        </>
      );
  }
}
