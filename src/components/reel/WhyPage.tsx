import { useState, type ReactNode } from "react";
import { AudioLines, Bookmark, Camera, ChevronDown, Clapperboard, Clock, Flame, Music, Play, Sparkles, Type, type LucideIcon } from "lucide-react";
import { fmtCount } from "@/lib/format";
import type { TakePart } from "@/lib/take";

/** "How it did": the same card for every niche. `reach` is one line such as "6.7× their usual views". */
export function HowItDid({ badge, breakout, handle, reach, views, followers, usual }: { badge: string | null; breakout: boolean; handle: string; reach: string | null; views: number | null; followers: number | null; usual?: number | null }) {
  const [big, ...rest] = (reach ?? "").split(" ");
  const stats: [string, number | null | undefined][] = [["Views", views], ["Followers", followers], ["Usual views", usual]];
  return (
    <section className="rounded-xl border border-border bg-card p-4" aria-label="How it did">
      <div className="flex items-center justify-between gap-2">
        <h1 className="min-w-0 truncate text-[15px] font-bold">@{handle}</h1>
        {badge && (
          <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-bold ${breakout ? "bg-opportunity-strong text-white" : "bg-secondary"}`}>
            {breakout && <Flame className="size-3.5" aria-hidden />} {badge}
          </span>
        )}
      </div>
      {reach && (
        <p className="mt-2 flex items-baseline gap-2">
          <span className={`text-[34px] font-extrabold leading-none tabular-nums ${breakout ? "text-opportunity-strong" : ""}`}>{big}</span>
          <span className="text-[15px] font-semibold">{rest.join(" ")}</span>
        </p>
      )}
      <dl className="mt-3 flex gap-6 border-t border-border pt-3">
        {stats.filter(([, v]) => v != null).map(([k, v]) => (
          <div key={k}>
            <dt className="text-[12px] text-muted-foreground">{k}</dt>
            <dd className="text-[15px] font-bold tabular-nums">{fmtCount(v ?? null)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** One row of "What you can take". `early` = only an early sign so far. Rows without a `body` have nothing more to open. */
export type TakeRow = { id: string; label: string; Icon: LucideIcon; short: ReactNode; early?: boolean; body?: ReactNode };

/** "What you can take": the same list for every niche, closed, one row open at a time. */
export function TakeRows({ rows, title = "What you can take", onOpen }: { rows: TakeRow[]; title?: string | undefined; onOpen?: (id: string) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  if (!rows.length) return null;
  return (
    <section aria-labelledby="take-h" className="rounded-xl border border-border bg-card px-4 pb-1 pt-4">
      <h2 id="take-h" className="text-[17px] font-extrabold">
        {title}
      </h2>
      <div className="mt-1 divide-y divide-border">
        {rows.map(({ id, label, Icon, short, early, body }) => {
          const on = open === id;
          const head = (
            <>
              <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block text-[12.5px] text-muted-foreground">
                  {label}
                  {early && <EarlySign />}
                </span>
                <span className="block break-words text-[14.5px] font-semibold leading-relaxed">{short}</span>
              </span>
            </>
          );
          if (!body)
            return (
              <div key={id} className="flex items-start gap-3 py-3">
                {head}
              </div>
            );
          return (
            <div key={id}>
              <button
                type="button"
                aria-expanded={on}
                aria-controls={`part-${id}`}
                onClick={() => {
                  setOpen(on ? null : id);
                  if (!on) onOpen?.(id);
                }}
                className="flex w-full items-start gap-3 py-3 text-left"
              >
                {head}
                <ChevronDown className={`mt-2.5 size-5 shrink-0 text-muted-foreground transition-transform ${on ? "rotate-180" : ""}`} aria-hidden />
              </button>
              <div id={`part-${id}`} hidden={!on} className="pb-4 pl-8">
                {body}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function EarlySign() {
  return <span className="ml-1.5 whitespace-nowrap rounded-full bg-secondary px-1.5 py-0.5 text-[10.5px] font-bold text-muted-foreground">Early sign</span>;
}

/** Plain lines inside an opened row. */
export function TakeLines({ lines }: { lines: { text: string; note?: string | null | undefined; early?: boolean }[] }) {
  return (
    <ul className="space-y-2">
      {lines.map((l) => (
        <li key={l.text} className="break-words text-[14px] leading-snug">
          {l.text}
          {l.early && <EarlySign />}
          {l.note && <span className="block text-[12px] text-muted-foreground">{l.note}</span>}
        </li>
      ))}
    </ul>
  );
}

const PART_ICON: Record<TakePart["id"], LucideIcon> = { song: Music, start: Play, look: Camera, sound: AudioLines, end: Clock, twist: Sparkles, format: Clapperboard, text: Type, more: Sparkles };

/** Parts from our notes as rows. `extra` adds something to one row, such as the song's play button. */
export function takeRows(parts: TakePart[], extra: Partial<Record<TakePart["id"], ReactNode>> = {}): TakeRow[] {
  return parts.map(({ id, label, short, early, lines }) => ({
    id,
    label,
    short,
    early: Boolean(early),
    Icon: PART_ICON[id],
    body:
      extra[id] || lines.length ? (
        <div className="space-y-3">
          {extra[id]}
          {lines.length > 0 && <TakeLines lines={lines} />}
        </div>
      ) : null,
  }));
}

/** Save beside the main button, the same on every Reel page. */
export function DockSave({ saved, handle, onToggle }: { saved: boolean; handle: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`${saved ? "Remove saved" : "Save"} Reel by @${handle}`}
      onClick={onToggle}
      className={`grid h-13 w-15 shrink-0 place-items-center rounded-xl border border-border bg-card active:scale-95 ${saved ? "text-primary-strong" : "text-foreground"}`}
    >
      <Bookmark key={saved ? "on" : "off"} className={`size-6 ${saved ? "animate-pop fill-current" : ""}`} aria-hidden />
    </button>
  );
}
