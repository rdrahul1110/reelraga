import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { openingLinesQuery, type OpeningLine } from "@/lib/explore";
import { fmtCount } from "@/lib/format";
import { logEvent, type AppNiche } from "@/lib/landing";

const KINDS: { id: OpeningLine["kind"]; label: string }[] = [
  { id: "talk", label: "Straight talk" },
  { id: "me", label: "That's so me" },
  { id: "wait", label: "Build-up" },
];

/** Real first lines from Reels we studied, by type. Hidden until a niche has enough of them. */
export function OpeningLines({ niche }: { niche: AppNiche }) {
  const q = useQuery(openingLinesQuery(niche));
  const [kind, setKind] = useState<OpeningLine["kind"]>("talk");
  const [all, setAll] = useState(false);
  const lines = q.data ?? [];
  if (lines.length < 3) return null;
  const mine = lines.filter((l) => l.kind === kind);
  return (
    <section aria-labelledby="lines-h">
      <h2 id="lines-h" className="text-[21px] font-extrabold tracking-tight">
        Opening lines that worked
      </h2>
      <p className="mt-0.5 text-[14px] text-muted-foreground">Real first lines. Use the idea, not the exact words.</p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Type of line">
        {KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            aria-pressed={kind === k.id}
            onClick={() => {
              setKind(k.id);
              setAll(false);
            }}
            className={`min-h-11 rounded-full px-4 text-[13.5px] font-semibold ${kind === k.id ? "bg-foreground text-background" : "border border-border bg-card"}`}
          >
            {k.label}
          </button>
        ))}
      </div>
      <ul className="mt-3 space-y-2.5">
        {mine.slice(0, all ? undefined : 3).map((l) => (
          <li key={l.video_id} className="rounded-2xl border border-border bg-card p-4">
            <p className="text-balance font-display text-[24px] leading-[1.1]">{l.line}</p>
            <div className="mt-1.5 flex items-center justify-between gap-3">
              <span className="min-w-0 truncate text-[13px] text-muted-foreground tabular-nums">
                {fmtCount(l.views)} views · {fmtCount(l.followers)} followers
              </span>
              <Link
                to={l.script_ready ? "/script/$id" : "/style/$id"}
                params={{ id: l.video_id }}
                onClick={() => logEvent("line_use", { video_id: l.video_id })}
                className="inline-flex min-h-11 shrink-0 items-center text-[14px] font-bold underline underline-offset-4"
              >
                {l.script_ready ? "Make it mine" : "See the Reel"}
              </Link>
            </div>
          </li>
        ))}
      </ul>
      {!all && mine.length > 3 && (
        <button type="button" onClick={() => setAll(true)} className="mt-2.5 min-h-11 w-full rounded-xl border border-border bg-card text-[13.5px] font-semibold">
          Show {mine.length - 3} more
        </button>
      )}
    </section>
  );
}
