import type { ReactNode } from "react";
import { AudioLines, Bookmark, Camera, Lightbulb, ListOrdered, Music, Play, Quote, Scissors, Shirt, Sparkles, Sun, type LucideIcon } from "lucide-react";
import { TakeRows, type TakeRow } from "@/components/reel/WhyPage";
import type { ReelParts } from "@/lib/api";
import { logEvent } from "@/lib/landing";
import { useSaveLine } from "@/lib/saves";

type PartId = "idea" | "line" | "start" | "order" | "sound" | "look";

/** The first part has a different name in each niche, because each works for a different reason: words, clothes, the occasion or the song. */
const FIRST: Record<ReelParts["niche"], { label: string; Icon: LucideIcon; says: string }> = {
  fitness: { label: "The idea", Icon: Lightbulb, says: "The feeling" },
  fashion: { label: "The idea", Icon: Shirt, says: "What it shows" },
  grwm: { label: "The moment", Icon: Sparkles, says: "What it shows" },
  music: { label: "The song", Icon: Music, says: "How they used it" },
};

/** A first line with its blanks shown as small tinted labels. */
export function LineShape({ shape }: { shape: string }) {
  return (
    <>
      {shape.split(/(\[[^\]]+\])/).map((bit, i) =>
        bit.startsWith("[") ? (
          <span key={i} className="rounded-md box-decoration-clone bg-primary-soft px-1.5 py-0.5 text-primary-strong">
            {bit.slice(1, -1)}
          </span>
        ) : (
          bit
        ),
      )}
    </>
  );
}

/**
 * "What you can take": the Reel split into parts someone can reuse. It only explains THEIR Reel.
 * Rule: nothing to type or choose here. All writing happens in the script, so no work is asked for twice.
 */
export function PartsCard({ parts, videoId, handle }: { parts: ReelParts; videoId: string; handle: string }) {
  const { idea, line, start, steps, sound, look } = parts;
  const first = FIRST[parts.niche] ?? FIRST.fitness;
  const rows: (TakeRow & { id: PartId })[] = [];

  if (idea)
    rows.push({
      id: "idea",
      label: first.label,
      Icon: first.Icon,
      short: idea.short,
      body: (
        <div className="space-y-2.5">
          {idea.think && <Said label="People think">{idea.think}</Said>}
          <Said label={idea.think ? "This Reel says" : first.says}>{idea.says}</Said>
          <Why label="Why people may have cared">{idea.why}</Why>
        </div>
      ),
    });
  if (line)
    rows.push({
      id: "line",
      label: "The first line",
      Icon: Quote,
      short: <LineShape shape={line.shape} />,
      body: (
        <div className="space-y-2.5">
          <Said label="What they wrote">{line.real}</Said>
          <Why label="Why it works">{line.why}</Why>
          <SaveLine line={{ video_id: videoId, handle, shape: line.shape }} />
        </div>
      ),
    });
  else if (start)
    rows.push({ id: "start", label: "The start", Icon: Play, short: start.short, body: <Why label="Why it works">{start.why}</Why> });
  if (steps?.length)
    rows.push({
      id: "order",
      label: "The order",
      Icon: ListOrdered,
      short: `${steps[0]!.title}, then ${steps.length - 1} more step${steps.length === 2 ? "" : "s"}`,
      body: (
        <ol className="space-y-2">
          {steps.map((s) => (
            <li key={s.t} className="flex gap-3 text-[14px] leading-snug">
              <span className="w-9 shrink-0 font-semibold tabular-nums text-primary-strong">{s.t}</span>
              {s.title}
            </li>
          ))}
        </ol>
      ),
    });
  if (sound)
    rows.push({
      id: "sound",
      label: "The sound",
      Icon: AudioLines,
      short: sound.short,
      body: (
        <ul className="space-y-2">
          {sound.items.map((x) => (
            <li key={x} className="text-[14px] leading-snug">
              {x}
            </li>
          ))}
        </ul>
      ),
    });
  if (look)
    rows.push({
      id: "look",
      label: "The look",
      Icon: Camera,
      short: look.short,
      body: (
        <ul className="space-y-2">
          {look.items.map((x, i) => {
            const Icon = [Camera, Sun, Scissors][i] ?? Camera;
            return (
              <li key={x} className="flex gap-2.5 text-[14px] leading-snug">
                <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                {x}
              </li>
            );
          })}
        </ul>
      ),
    });
  return <TakeRows rows={rows} onOpen={(part) => logEvent("part_open", { part, video_id: videoId })} />;
}

function Said({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-lg bg-secondary px-3 py-2.5">
      <p className="text-[12px] text-muted-foreground">{label}</p>
      <p className="text-[14px] leading-snug">{children}</p>
    </div>
  );
}
function Why({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p className="text-[13.5px] leading-snug">
      <span className="block text-[12px] text-muted-foreground">{label}</span>
      {children}
    </p>
  );
}
function SaveLine({ line }: { line: { video_id: string; handle: string; shape: string } }) {
  const { saved, toggle } = useSaveLine(line);
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => void toggle().then((on) => logEvent("line_save", { video_id: line.video_id, on }))}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-[13.5px] font-semibold active:scale-95"
    >
      <Bookmark className={`size-4 ${saved ? "fill-current text-primary-strong" : ""}`} aria-hidden /> {saved ? "Line saved" : "Save this line"}
    </button>
  );
}
