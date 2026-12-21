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
export function MomentsList({ moments, videoId, handle, source }: { moments: Moment[]; videoId: string; handle: string; source: "deep" | "timeline" | "tags" }) {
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
                  {m.why && (
                    <p className="mt-2 text-[12.5px] leading-snug">
                      <b>Why people love it: </b>
                      {m.why}
                    </p>
                  )}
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

/* Simple, friendly storyboard drawings: a person with a face and hair in a recognisable place. */
function Head({ x, y, r = 9 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <path d={`M${x - r * 1.15} ${y + r * 0.2} Q${x - r * 1.2} ${y - r * 1.35} ${x} ${y - r * 1.3} Q${x + r * 1.2} ${y - r * 1.35} ${x + r * 1.15} ${y + r * 0.2} L${x + r * 1.05} ${y + r * 1.6} L${x - r * 1.05} ${y + r * 1.6} Z`} fill="#3b2a22" />
      <circle cx={x} cy={y} r={r} fill="#f1cdb0" />
      <path d={`M${x - r} ${y - r * 0.25} Q${x} ${y - r * 1.25} ${x + r} ${y - r * 0.25} Q${x + r * 0.4} ${y - r * 0.75} ${x - r} ${y - r * 0.25} Z`} fill="#3b2a22" />
      <circle cx={x - r * 0.35} cy={y + r * 0.05} r={r * 0.1} fill="#2a1d17" />
      <circle cx={x + r * 0.35} cy={y + r * 0.05} r={r * 0.1} fill="#2a1d17" />
      <path d={`M${x - r * 0.3} ${y + r * 0.45} Q${x} ${y + r * 0.7} ${x + r * 0.3} ${y + r * 0.45}`} stroke="#b8505a" strokeWidth={r * 0.12} fill="none" strokeLinecap="round" />
    </g>
  );
}

function Body({ x, y, s = 1, top = "#d9775c", bottom = "#2f3e55" }: { x: number; y: number; s?: number; top?: string; bottom?: string }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <Head x={0} y={0} r={8} />
      <path d="M-12 36 Q-12 13 0 12 Q12 13 12 36 Z" fill={top} />
      <path d="M-11 35 L-9 66 L-2 66 L0 42 L2 66 L9 66 L11 35 Z" fill={bottom} />
      <rect x="-10" y="65" width="7" height="3" rx="1.5" fill="#222" />
      <rect x="3" y="65" width="7" height="3" rx="1.5" fill="#222" />
    </g>
  );
}

function Label({ text }: { text: string }) {
  return (
    <g>
      <rect x="4" y="170" width="112" height="12" rx="6" fill="rgba(0,0,0,.45)" />
      <text x="60" y="178.5" textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff">
        {text}
      </text>
    </g>
  );
}

function FrameArt({ kind }: { kind: FrameKind }) {
  switch (kind) {
    case "mirror":
      return (
        <>
          <rect width="120" height="186" fill="#efe4d8" />
          <rect y="150" width="120" height="36" fill="#c9b49c" />
          <rect x="20" y="10" width="80" height="150" rx="40" fill="#b8c9d3" stroke="#9c7b5c" strokeWidth="5" />
          <Body x={60} y={52} s={1.35} top="#c75b7a" />
          <rect x="70" y="66" width="10" height="17" rx="2" fill="#222" />
          <Label text="Mirror selfie" />
        </>
      );
    case "closeup":
      return (
        <>
          <rect width="120" height="186" fill="#f2d9cc" />
          <Head x={60} y={92} r={40} />
          <rect x="78" y="112" width="14" height="40" rx="5" fill="#c0405a" transform="rotate(-20 85 132)" />
          <rect x="80" y="104" width="10" height="10" rx="2" fill="#e9c46a" transform="rotate(-20 85 109)" />
          <Label text="Close-up · product in hand" />
        </>
      );
    case "talking":
      return (
        <>
          <rect width="120" height="186" fill="#e8eef3" />
          <rect x="70" y="14" width="40" height="52" rx="3" fill="#cfe1ee" stroke="#fff" strokeWidth="3" />
          <path d="M14 120 q6 -24 0 -40 q10 14 4 40 z" fill="#7aa36d" />
          <rect x="10" y="118" width="14" height="14" rx="2" fill="#b9825c" />
          <Head x={60} y={86} r={24} />
          <path d="M18 186 Q20 130 60 124 Q100 130 102 186 Z" fill="#6a8caf" />
          <Label text="Front camera · face to lens" />
        </>
      );
    case "outdoor":
      return (
        <>
          <rect width="120" height="186" fill="#bcd8ec" />
          <circle cx="98" cy="24" r="10" fill="#f7d774" />
          <rect x="4" y="46" width="30" height="98" fill="#e0d2bd" />
          <rect x="86" y="58" width="30" height="86" fill="#d4c2a6" />
          <rect x="9" y="56" width="8" height="10" fill="#9fb8c9" />
          <rect x="21" y="56" width="8" height="10" fill="#9fb8c9" />
          <rect y="140" width="120" height="46" fill="#a3a3a3" />
          <Body x={60} y={78} s={1.15} top="#e8a23a" />
          <Label text="Outdoors · street" />
        </>
      );
    case "fullbody":
      return (
        <>
          <rect width="120" height="186" fill="#f3ece3" />
          <rect x="84" y="30" width="3" height="96" fill="#8a6d52" />
          <path d="M78 40 h18 v26 h-18 z M80 70 h14 v24 h-14 z" fill="#d6c3ad" opacity=".9" />
          <rect y="150" width="120" height="36" fill="#d8c8b4" />
          <Body x={52} y={44} s={1.6} top="#9b6fc7" bottom="#e9e1d6" />
          <Label text="Tripod · full body" />
        </>
      );
    default:
      return (
        <>
          <rect width="120" height="186" fill="#ece6de" />
          <rect x="12" y="24" width="38" height="48" rx="3" fill="#d3e3ec" stroke="#fff" strokeWidth="3" />
          <rect y="136" width="120" height="50" fill="#cdbfad" />
          <rect x="12" y="104" width="40" height="34" rx="4" fill="#b08968" />
          <Body x={80} y={70} s={1.05} />
          <Label text="Wide · room" />
        </>
      );
  }
}
