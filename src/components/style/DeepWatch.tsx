import { useState, type ReactNode } from "react";
import { Laugh, Mic, ScanEye, Smile, Sparkles } from "lucide-react";
import type { DeepWatch as DW } from "@/lib/api";
import { answerLabel, clockFromSec, humourLabel } from "@/lib/format";
import { Fold } from "@/components/app/Fold";

/** Frame-by-frame + word-by-word breakdown. Deep watch when we have one, otherwise the quicker medium watch ("Quick watch"). */
export function DeepWatch({ dw, music = false }: { dw: DW; music?: boolean }) {
  const dv = dw.devices ?? {};
  const quick = dw.source === "medium";
  // music: hide any check that repeats on-screen text (song lyrics shown as captions)
  const lyricBits = music ? (dw.timeline ?? []).map((r) => (r.screen_text ?? "").trim().toLowerCase()).filter((t) => t.length > 6) : [];
  const quotesLyrics = (t: string | null | undefined) => Boolean(t) && lyricBits.some((b) => (t as string).toLowerCase().includes(b));
  const [all, setAll] = useState(false);
  const rows = dw.timeline ?? [];
  const shown = all ? rows : rows.slice(0, 8);
  return (
    <section aria-labelledby="dw-h" className="rounded-xl border border-pink-strong/30 bg-card p-4">
      <h2 id="dw-h" className="flex items-center gap-1.5 text-[16px] font-extrabold">
        <ScanEye className="size-4 text-pink-strong" aria-hidden /> {quick ? "Quick watch" : "Deep watch"}
        <span className="rounded-full bg-pink-soft px-2 py-0.5 text-[10.5px] font-bold text-pink-strong">Test</span>
      </h2>
      <p className="text-[12px] text-muted-foreground">
        {quick ? "A quicker look at the whole Reel. It catches the moments and the words, but can miss small details." : "We watched every frame and heard every word."}
      </p>
      {dw.summary && <p className="mt-2 text-[14px] font-semibold leading-snug">{dw.summary}</p>}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Stat icon={<Smile className="size-3.5" />} label="Emojis & stickers" value={dv.emoji_sticker_count != null ? String(dv.emoji_sticker_count) : "–"} />
        <Stat icon={<Laugh className="size-3.5" />} label="Meme inserts" value={String(dv.meme_inserts?.length ?? 0)} />
        {dw.speech && <Stat icon={<Mic className="size-3.5" />} label="How fast she talks" value={`${dw.speech.words_per_sec} words/sec`} />}
        {dw.speech && <Stat icon={<Mic className="size-3.5" />} label="English words used" value={`${dw.speech.english_pct}%`} />}
      </div>

      {dv.humour_style?.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {dv.humour_style.map((h) => (
            <span key={h} className="rounded-full bg-muted px-2.5 py-1 text-[12px] font-semibold">{humourLabel(h)}</span>
          ))}
        </div>
      ) : null}
      {dv.language_mix?.how && <p className="mt-2 text-[13px] text-muted-foreground">🗣️ {dv.language_mix.how}</p>}
      {dw.speech?.longest_pause && (
        <p className="mt-1 text-[13px] text-muted-foreground">⏸️ She goes quiet for {dw.speech.longest_pause.sec}s at {clockFromSec(dw.speech.longest_pause.at_sec)}, right before a joke lands</p>
      )}

      {dw.checklist?.length ? (
        <div className="mt-4">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Key checks</p>
          <ul className="mt-1.5 divide-y divide-border rounded-lg border border-border">
            {dw.checklist.filter((c) => c.priority === 1 && !quotesLyrics(c.answer) && !quotesLyrics(c.evidence)).map((c) => (
              <li key={c.key} className="p-2.5">
                <p className="text-[12px] text-muted-foreground">{c.question}</p>
                <p className="text-[14px] font-bold leading-snug">
                  {c.t && <span className="mr-1.5 rounded bg-pink-soft px-1.5 py-0.5 text-[11.5px] text-pink-strong tabular-nums">{c.t}</span>}
                  {answerLabel(c.answer)}
                </p>
                {c.evidence && <p className="text-[12.5px] text-muted-foreground">{c.evidence}</p>}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {dw.why?.length ? (
        <div className="mt-4">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Why it works</p>
          <ol className="mt-1.5 space-y-2">
            {dw.why.map((w, i) => (
              <li key={i} className="rounded-lg bg-muted/50 p-2.5">
                <p className="text-[14px] font-bold leading-snug">
                  <span className="mr-1.5 rounded bg-pink-soft px-1.5 py-0.5 text-[11.5px] text-pink-strong tabular-nums">{w.moment_t}</span>
                  {w.reason}
                </p>
                <p className="mt-1 text-[13px] leading-snug text-muted-foreground">{w.evidence}</p>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {dv.comic_beats?.length ? (
        <div className="mt-4">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Her jokes</p>
          <ul className="mt-1.5 space-y-1.5">
            {dv.comic_beats.map((c, i) => (
              <li key={i} className="text-[13.5px] leading-snug">
                <span className="font-bold text-pink-strong tabular-nums">{c.t}</span> {c.setup} → <b>{c.punchline}</b>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {dv.meme_inserts?.length ? (
        <div className="mt-4">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Memes she cut in</p>
          <ul className="mt-1.5 space-y-1.5">
            {dv.meme_inserts.map((m, i) => (
              <li key={i} className="text-[13.5px] leading-snug">
                <span className="font-bold text-pink-strong tabular-nums">{m.t}</span> {m.what}
                <span className="block text-[12.5px] text-muted-foreground">Joke: {m.joke}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {rows.length ? (
        <Fold className="mt-4" title="Second by second" summary="What she shows and says, every few seconds" icon={<Sparkles className="size-4 text-pink-strong" aria-hidden />}>
          <ol className="space-y-2.5">
            {shown.map((r, i) => (
              <li key={i} className="border-l-2 border-pink-strong/40 pl-2.5">
                <p className="text-[12px] font-extrabold text-pink-strong tabular-nums">{r.t}</p>
                {/* music Reels: on-screen text is usually the song's lyrics, which we never show */}
                {!music && r.screen_text && <p className="text-[13px]"><b>On screen:</b> {r.screen_text}</p>}
                {r.emojis?.length ? <p className="text-[13px]"><b>Emojis/stickers:</b> {r.emojis.join(", ")}</p> : null}
                {r.meme && <p className="text-[13px]"><b>Meme:</b> {r.meme}</p>}
                {r.spoken && <p className="text-[13px]"><b>Says:</b> “{r.spoken}”</p>}
                {r.delivery && <p className="text-[13px] text-muted-foreground"><b>Tone:</b> {r.delivery}</p>}
                {r.visual && <p className="text-[13px] text-muted-foreground"><b>Shows:</b> {r.visual}</p>}
                {r.sound && <p className="text-[13px] text-muted-foreground"><b>Sound:</b> {r.sound}</p>}
              </li>
            ))}
          </ol>
          {rows.length > 8 && (
            <button type="button" onClick={() => setAll(!all)} className="mt-2 text-[13px] font-bold text-pink-strong">
              {all ? "Show less" : `Show all ${rows.length}`}
            </button>
          )}
        </Fold>
      ) : null}
    </section>
  );
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/50 p-2.5">
      <p className="flex items-center gap-1 text-[11.5px] text-muted-foreground">{icon} {label}</p>
      <p className="text-[16px] font-extrabold tabular-nums">{value}</p>
    </div>
  );
}
