import { useState } from "react";
import { Check, Copy, Flame, Play, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { chipBase, chipOff, chipOn, igButton } from "@/components/app/ui-classes";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { rephraseHook, type HookKind, type HookTemplate } from "@/lib/api";
import { fmtVsFollowers } from "@/lib/format";
import { igEmbedUrl } from "@/lib/igEmbed";

const MOODS = [
  { id: "heartbreak", label: "Heartbreak" },
  { id: "nostalgic", label: "Nostalgic" },
  { id: "romantic", label: "Romantic" },
  { id: "funny", label: "Funny" },
  { id: "confident", label: "Confident" },
];
const LANGS = [
  { id: "hinglish", label: "Hinglish" },
  { id: "hindi", label: "Hindi" },
  { id: "english", label: "English" },
];

/** One template card: the pattern, the real Reel it worked for (watchable), and "Make mine". */
export function HookCard({ t, onMake }: { t: HookTemplate; onMake: () => void }) {
  const [watch, setWatch] = useState(false);
  return (
    <article className="rounded-xl border border-border bg-card p-3.5">
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{t.name}</span>
        {t.hot && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-pink-soft px-1.5 py-0.5 text-[10.5px] font-bold text-pink-strong">
            <Flame className="size-3" aria-hidden /> Hot
          </span>
        )}
      </div>
      <p className="mt-1 text-[16px] font-extrabold leading-snug">“{t.template}”</p>
      {t.example_text && (
        <p className="mt-1.5 text-[12.5px] leading-snug text-muted-foreground">
          Worked for: “{t.example_text}”
          {t.example_reach != null && <span className="font-semibold text-opportunity-strong"> · {fmtVsFollowers(t.example_reach)}</span>}
        </p>
      )}
      <p className="mt-0.5 text-[11.5px] tabular-nums text-muted-foreground">
        {t.creators > 1 ? `Used by ${t.creators} creators` : t.uses > 1 ? `Used in ${t.uses} Reels` : "Seen in 1 Reel so far"}
      </p>
      {watch && igEmbedUrl(t.example_link) && (
        <div className="mt-2 overflow-hidden rounded-xl border border-border">
          <iframe src={igEmbedUrl(t.example_link)!} title={`The Reel that used “${t.name}”`} className="block h-[560px] w-full" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        </div>
      )}
      <div className="mt-2.5 flex gap-2">
        <button type="button" onClick={onMake} className={`${igButton} h-10 flex-1 gap-1.5 text-[13.5px]`}>
          <Sparkles className="size-4" aria-hidden /> Make mine
        </button>
        {t.example_link && !watch && (
          <button type="button" onClick={() => setWatch(true)} className="inline-flex h-10 items-center gap-1 rounded-lg border border-border px-3 text-[13px] font-semibold">
            <Play className="size-3.5" aria-hidden /> Watch
          </button>
        )}
      </div>
    </article>
  );
}

/** Bottom sheet: song, mood and language, then 3 AI versions to copy. */
export function RephraseSheet({ niche, kind, t, song: initialSong, onClose }: { niche: string; kind: HookKind; t: HookTemplate | null; song?: string | undefined; onClose: () => void }) {
  const [song, setSong] = useState(initialSong ?? "");
  const [mood, setMood] = useState<string | undefined>();
  const [lang, setLang] = useState("hinglish");
  const [busy, setBusy] = useState(false);
  const [options, setOptions] = useState<string[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const go = async () => {
    if (!t) return;
    setBusy(true);
    const r = await rephraseHook({ niche, kind, rank: t.rank, song: song || undefined, mood, language: lang });
    setBusy(false);
    if (r.options?.length) {
      setOptions(r.options);
      if (typeof r.left === "number") setLeft(r.left);
    } else toast(r.message ?? "Couldn't write options right now. Try again.");
  };
  const copy = async (o: string) => {
    try {
      await navigator.clipboard.writeText(o);
      setCopied(o);
      toast("Copied. Paste it into your Reel.");
    } catch {
      toast("Couldn't copy. Press and hold the text to copy it.");
    }
  };

  return (
    <Sheet
      open={t !== null}
      onOpenChange={(o) => {
        if (!o) {
          setOptions([]);
          onClose();
        }
      }}
    >
      <SheetContent side="bottom" className="mx-auto max-h-[90dvh] w-full max-w-[430px] gap-0 overflow-y-auto rounded-t-2xl border-border bg-card p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        {t && (
          <div className="space-y-4">
            <div className="pr-8">
              <SheetTitle className="text-[17px] font-extrabold">✨ Make it yours</SheetTitle>
              <SheetDescription className="text-[13px] text-muted-foreground">Pattern: “{t.template}”</SheetDescription>
            </div>
            <label className="block">
              <span className="text-[13px] font-bold">Your song (optional)</span>
              <input
                value={song}
                onChange={(e) => setSong(e.target.value.slice(0, 60))}
                placeholder="e.g. Hale Dil"
                className="mt-1.5 h-11 w-full rounded-lg border border-input bg-background px-3 text-[15px] outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/30"
              />
            </label>
            <fieldset>
              <legend className="text-[13px] font-bold">Mood</legend>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {MOODS.map((m) => (
                  <button key={m.id} type="button" aria-pressed={mood === m.id} onClick={() => setMood(mood === m.id ? undefined : m.id)} className={`${chipBase} min-h-9 text-[13px] ${mood === m.id ? chipOn : chipOff}`}>
                    {m.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="text-[13px] font-bold">Language</legend>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {LANGS.map((l) => (
                  <button key={l.id} type="button" aria-pressed={lang === l.id} onClick={() => setLang(l.id)} className={`${chipBase} min-h-9 text-[13px] ${lang === l.id ? chipOn : chipOff}`}>
                    {l.label}
                  </button>
                ))}
              </div>
            </fieldset>

            {options.length > 0 && (
              <ul className="space-y-2">
                {options.map((o) => (
                  <li key={o} className="flex items-start gap-2 rounded-xl border border-border bg-background p-3">
                    <p className="min-w-0 flex-1 text-[14.5px] font-semibold leading-snug">{o}</p>
                    <button type="button" onClick={() => void copy(o)} aria-label="Copy" className="grid size-9 shrink-0 place-items-center rounded-lg border border-border">
                      {copied === o ? <Check className="size-4 text-opportunity-strong" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <button type="button" onClick={() => void go()} disabled={busy} className={`${igButton} gap-1.5`}>
              {busy ? (
                <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-label="Writing" />
              ) : options.length ? (
                <>
                  <RefreshCw className="size-4" aria-hidden /> 3 more options
                </>
              ) : (
                <>
                  <Sparkles className="size-4" aria-hidden /> Write 3 options
                </>
              )}
            </button>
            {left !== null && <p className="text-center text-[12px] text-muted-foreground tabular-nums">{left} left today</p>}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
