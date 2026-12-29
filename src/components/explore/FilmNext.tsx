import { useId, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDown, Layers } from "lucide-react";
import { Cover } from "@/components/reel/Cover";
import { startScriptWith } from "@/lib/firstLook";
import { fmtCount } from "@/lib/format";
import { cardReason, cardTag, evidenceCover, ideaEvidence, recommendedFirst, scriptTip, songReason, stepLike, stepsTag, type EvidenceRow, type FilmCard, type FilmIdea } from "@/lib/report";

type Best = { link: string; thumb: string | null } | null | undefined;

/**
 * "Film this next": one recommended idea in full, the other ideas folded below it.
 * Shows only what the report holds: the first line, the reason, their own Reels with real numbers. `best`: their best Reel from the handle look-up, for the cover.
 */
export function FilmNext({ cards, usual, about, best }: { cards: FilmCard[]; usual: number; about: string | null; best?: Best }) {
  const { main, others } = recommendedFirst(cards);
  const [open, setOpen] = useState(false);
  const box = useId();
  if (!main) return null;
  return (
    <div className="mt-3.5 space-y-3">
      <Film key={main.kind} c={main} usual={usual} about={about} best={best} main />
      {others.length > 0 && (
        <div>
          <button type="button" aria-label={`See ${others.length} other idea${others.length === 1 ? "" : "s"}`} aria-expanded={open} aria-controls={box} onClick={() => setOpen((o) => !o)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left active:scale-[0.99]">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-pink-soft text-pink-strong"><Layers className="size-5" aria-hidden /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold">See {others.length} other idea{others.length === 1 ? "" : "s"}</span>
              <span className="block text-[13px] text-muted-foreground">Try a different angle</span>
            </span>
            <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
          </button>
          {/* Kept on the page while folded, so "Another idea" stays where they left it. */}
          <div id={box} hidden={!open} className="mt-3 space-y-3">
            {others.map((c) => <Film key={c.kind} c={c} usual={usual} about={about} />)}
          </div>
        </div>
      )}
    </div>
  );
}

function Film({ c, usual, about, best, main = false }: { c: FilmCard; usual: number; about: string | null; best?: Best; main?: boolean }) {
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const x = c.ideas[i % c.ideas.length];
  if (!x) return null;
  // The same idea goes to the script as the one on screen.
  const make = () => void navigate({ to: "/script/new", search: startScriptWith(scriptTip(x), about ?? "general") });
  const reason = cardReason(c, x, usual);
  const another = c.ideas.length > 1 && <button type="button" onClick={() => setI((k) => k + 1)} className="min-h-11 text-[15px] font-semibold underline underline-offset-4">Another idea</button>;
  const check = x.source && <p className="mt-1.5 text-[14.5px] leading-snug">Check this fact before you film: <a href={x.source.link} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">Wikipedia, {x.source.title}</a></p>;

  if (!main)
    return (
      <article className="rounded-2xl border border-border bg-card px-4 pb-1.5 pt-4">
        <p className="text-[13.5px] font-bold text-pink-strong">{cardTag(c)}</p>
        <div aria-live="polite">
          <h3 className="mt-1 text-[17px] font-extrabold leading-snug tracking-tight [overflow-wrap:anywhere]">“{x.line}”</h3>
          {reason && <p className="mt-1.5 text-[14.5px] leading-snug text-muted-foreground">{reason}</p>}
          {check}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4">
          <button type="button" onClick={make} className="min-h-11 rounded-xl bg-pink-strong px-4 text-[15px] font-bold text-primary-foreground active:scale-[0.99]">Make this Reel</button>
          {another}
        </div>
        <HowToFilm x={x} />
      </article>
    );

  const rows = ideaEvidence(c, x, usual), cover = evidenceCover(best, rows), steps = stepsTag(x);
  const highlight = rows.find((r) => r.times?.includes("×"));
  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="bg-pink-soft p-4" aria-live="polite">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-bold text-pink-strong">✦ <span>Recommended for you</span></p>
            <h3 className="mt-2 text-balance text-[24px] font-extrabold leading-[1.2] tracking-tight [overflow-wrap:anywhere]">“{x.line}”</h3>
          </div>
          {cover && (
            <a href={cover.row.link ?? undefined} target="_blank" rel="noreferrer" aria-label={`Open ${cover.row.name ?? "your Reel"} on Instagram`} className="relative block aspect-[9/16] w-[88px] shrink-0 overflow-hidden rounded-xl border border-border bg-card">
              <Cover key={cover.src} src={cover.src} alt="" />
              <span className="absolute inset-x-0 bottom-0 bg-black/75 px-1 py-1 text-center text-[10px] font-semibold text-white">Reference Reel</span>
            </a>
          )}
        </div>
      </div>
      <div className="px-4 pb-1.5 pt-3.5">
        <div aria-live="polite">
          {(reason || rows.length > 0) && (
            <div>
              <h4 className="text-[15px] font-extrabold">Why this one?</h4>
              {highlight && (
                <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
                  <strong className="min-w-0 text-[22px] font-extrabold tracking-tight text-pink-strong [overflow-wrap:anywhere]">{highlight.times}</strong>
                  <span className="text-[13px] text-muted-foreground">on {highlight.name ?? "one of your best Reels"}</span>
                </p>
              )}
              {reason && <p className="mt-1 text-[14.5px] leading-snug text-muted-foreground">{reason}</p>}
              {rows.length > 0 && <ul className="mt-2 space-y-1.5">{rows.map((r, k) => <Evidence key={r.link ?? k} r={r} thumb={cover?.row.link === r.link ? cover?.src : undefined} />)}</ul>}
            </div>
          )}
          <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="About this idea">
            {[cardTag(c), steps].filter(Boolean).map((t) => <li key={t} className="rounded-full border border-border bg-card px-2.5 py-1 text-[13px] font-semibold">{t}</li>)}
          </ul>
          {check}
        </div>
        <button type="button" onClick={make} className="mt-3.5 flex min-h-13 w-full items-center justify-center rounded-xl bg-pink-strong px-4 text-[16px] font-bold text-primary-foreground active:scale-[0.99]">Make this Reel <span aria-hidden className="ml-1.5">→</span></button>
        {another && <div className="flex justify-center pt-1">{another}</div>}
        <HowToFilm x={x} />
      </div>
    </article>
  );
}

/** One of their own Reels with its real number. A link only when the report gave one. */
function Evidence({ r, thumb }: { r: EvidenceRow; thumb?: string | undefined }) {
  const body = (
    <>
      <span className="flex min-w-0 items-center gap-2">
        {thumb && <span className="block aspect-[9/16] w-7 shrink-0 overflow-hidden rounded-md"><Cover key={thumb} src={thumb} alt="" /></span>}
        <span className={`min-w-0 [overflow-wrap:anywhere] ${r.link ? "font-semibold underline underline-offset-4" : ""}`}>{r.name ?? "One of your best Reels"}</span>
      </span>
      <span className="shrink-0 text-right tabular-nums">
        <span className="block font-extrabold">{fmtCount(r.views)} views</span>
        {r.times && <span className="block text-[13px] text-muted-foreground">{r.times}</span>}
      </span>
    </>
  );
  const row = "grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-border px-2.5 py-2 text-[14px] leading-snug";
  return <li>{r.link ? <a href={r.link} target="_blank" rel="noreferrer" className={row}>{body}</a> : <div className={row}>{body}</div>}</li>;
}

function HowToFilm({ x }: { x: FilmIdea }) {
  return (
    <details className="group [&_summary::-webkit-details-marker]:hidden">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[14.5px] font-semibold text-muted-foreground">How to film it <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden /></summary>
      <ol className="list-decimal space-y-1 pl-5 text-[14.5px] leading-snug">{x.film.map((s, k) => {
        const like = stepLike(x, k + 1);
        return <li key={k}>{s}{like && <a href={like.link} target="_blank" rel="noreferrer" className="block py-1 font-semibold text-pink-strong underline underline-offset-4">{like.text}</a>}</li>;
      })}</ol>
      {x.song && <p className="mt-2 text-[14.5px] leading-snug"><b>Why this song:</b> {songReason(x.song)}</p>}
      {x.source && <p className="mt-2 text-[14.5px] leading-snug"><b>The fact:</b> “{x.source.quote}”</p>}
      <div className="h-2" />
    </details>
  );
}
