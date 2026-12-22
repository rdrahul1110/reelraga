import { useState, type ReactNode } from "react";
import { useHydrated } from "@tanstack/react-router";
import { toast } from "sonner";
import { Copy, Pencil, Sparkles } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { chipBase, chipOff, chipOn, igButton } from "@/components/app/ui-classes";
import { makeItMine, type DeepWatch, type MineProfile, type MineResult } from "@/lib/api";
import { beatBudgetLine, mineLabel } from "@/lib/format";
import { mineProfileStore, mineResultsStore, useLocal } from "@/lib/local";

const ON_CAMERA: MineProfile["on_camera"][] = ["face_talking", "voiceover", "text_only"];
const PLACES = ["bedroom", "mirror", "gym", "outdoors", "car", "kitchen", "office_desk"];
const GEAR = ["phone_only", "tripod", "ring_light", "mic"];
const LANGS: MineProfile["language"][] = ["hinglish", "hindi", "english"];
const VIBES: MineProfile["vibe"][] = ["relatable", "funny", "calm", "bold", "expert"];
const TIMES: MineProfile["time"][] = ["15_min", "1_hour", "half_day"];
const VOICES: NonNullable<MineProfile["voice"]>[] = ["he", "she"];

/** "Make it mine": profile (once) → 3 answers for this video → their own beat sheet + script. Only for deep-watched Reels. */
export function MakeItMine({ open, onClose, videoId, dw }: { open: boolean; onClose: () => void; videoId: string; dw: DeepWatch }) {
  const hydrated = useHydrated();
  const profile = useLocal(mineProfileStore);
  const saved = useLocal(mineResultsStore)[videoId];
  const [editing, setEditing] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>(saved?.answers ?? {});
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState<MineResult | null>(null);
  const [again, setAgain] = useState(false);
  const result = again ? null : fresh ?? saved?.result ?? null;
  const qs = dw.mine_questions ?? [];
  const needProfile = hydrated && (!profile || editing);
  const filled = qs.filter((q) => (answers[q.key] ?? "").trim()).length;

  const go = async () => {
    if (!profile) return;
    setBusy(true);
    const r = await makeItMine({ video_id: videoId, profile, answers });
    setBusy(false);
    if (r.error) return void toast(r.message ?? "Something went wrong. Try again.");
    setFresh(r);
    setAgain(false);
    mineResultsStore.update((m) => ({ ...m, [videoId]: { answers, result: r, at: new Date().toISOString() } }));
  };

  const copy = async () => {
    if (!result) return;
    const lines = [
      `My version (recipe: ${dw.plan?.idea ?? ""})`,
      result.first_text ? `First-second text: ${result.first_text}` : "",
      ...(result.swaps ?? []).map((s) => `Swap: ${s.from} → ${s.to}`),
      "",
      ...(result.beats ?? []).flatMap((b) => [`${b.t} · ${b.title}`, `  Film: ${b.do}`, b.say ? `  Say: ${b.say}` : "", b.note ? `  Tip: ${b.note}` : ""].filter(Boolean)),
    ].filter((x) => x !== undefined);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      toast("Copied your version");
    } catch {
      toast("Couldn't copy. Long-press to select instead.");
    }
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="mx-auto max-h-[92dvh] w-full max-w-[430px] gap-0 overflow-y-auto rounded-t-2xl border-border bg-card p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <div className="space-y-4">
          <div className="pr-8">
            <SheetTitle className="text-[17px] font-extrabold">✨ Make it mine</SheetTitle>
            <SheetDescription className="text-[13px] text-muted-foreground">{dw.plan?.idea}</SheetDescription>
          </div>

          {needProfile ? (
            <ProfileForm initial={profile} onSave={(p) => { mineProfileStore.set(p); setEditing(false); }} />
          ) : result ? (
            <ResultView result={result} onCopy={() => void copy()} onAgain={() => setAgain(true)} />
          ) : (
            <>
              {profile && (
                <button type="button" onClick={() => setEditing(true)} className="flex w-full items-center justify-between rounded-lg bg-muted/60 p-2.5 text-left text-[12.5px]">
                  <span className="text-muted-foreground">
                    {mineLabel(profile.on_camera)} · {profile.places.map(mineLabel).join(", ") || "any place"} · {mineLabel(profile.language)} · {mineLabel(profile.vibe)}
                  </span>
                  <Pencil className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                </button>
              )}
              <div className="space-y-3">
                <p className="text-[14px] font-bold">Your material for this video</p>
                {qs.map((q) => (
                  <label key={q.key} className="block">
                    <span className="block text-[13.5px] font-semibold">{q.question}</span>
                    <input
                      value={answers[q.key] ?? ""}
                      onChange={(e) => setAnswers((a) => ({ ...a, [q.key]: e.target.value.slice(0, 160) }))}
                      placeholder={`e.g. ${q.example}`}
                      className="mt-1 h-11 w-full rounded-lg border border-border bg-background px-3 text-[14px]"
                    />
                  </label>
                ))}
              </div>
              <button type="button" disabled={busy || filled < Math.min(2, qs.length) || !qs.length} onClick={() => void go()} className={igButton}>
                <Sparkles className="size-4" aria-hidden /> {busy ? "Writing your version…" : "Write my version"}
              </button>
              {!qs.length && <p className="text-center text-[12px] text-muted-foreground">Questions for this Reel are still being prepared.</p>}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function ProfileForm({ initial, onSave }: { initial: MineProfile | null; onSave: (p: MineProfile) => void }) {
  const [p, setP] = useState<MineProfile>(initial ?? { on_camera: "face_talking", places: [], gear: ["phone_only"], language: "hinglish", vibe: "relatable", time: "1_hour" });
  const toggle = (k: "places" | "gear", v: string) => setP((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  const Row = ({ title, children }: { title: string; children: ReactNode }) => (
    <div>
      <p className="mb-1.5 text-[13px] font-bold">{title}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
  const chip = (on: boolean, label: string, onClick: () => void) => (
    <button key={label} type="button" aria-pressed={on} onClick={onClick} className={`${chipBase} ${on ? chipOn : chipOff}`}>{label}</button>
  );
  return (
    <div className="space-y-3.5">
      <p className="text-[13px] text-muted-foreground">Tell us how you film, once. We'll fit every recipe to you.</p>
      <Row title="On camera">{ON_CAMERA.map((v) => chip(p.on_camera === v, mineLabel(v), () => setP({ ...p, on_camera: v })))}</Row>
      <Row title="Where you can shoot">{PLACES.map((v) => chip(p.places.includes(v), mineLabel(v), () => toggle("places", v)))}</Row>
      <Row title="Your gear">{GEAR.map((v) => chip(p.gear.includes(v), mineLabel(v), () => toggle("gear", v)))}</Row>
      <Row title="You speak as">{VOICES.map((v) => chip(p.voice === v, mineLabel(v), () => setP({ ...p, voice: v })))}</Row>
      <Row title="Language">{LANGS.map((v) => chip(p.language === v, mineLabel(v), () => setP({ ...p, language: v })))}</Row>
      <Row title="Your vibe">{VIBES.map((v) => chip(p.vibe === v, mineLabel(v), () => setP({ ...p, vibe: v })))}</Row>
      <Row title="Time per video">{TIMES.map((v) => chip(p.time === v, mineLabel(v), () => setP({ ...p, time: v })))}</Row>
      <button type="button" disabled={!p.places.length} onClick={() => onSave(p)} className={igButton}>Save and continue</button>
      {!p.places.length && <p className="text-center text-[12px] text-muted-foreground">Pick at least one place you can shoot.</p>}
    </div>
  );
}

function ResultView({ result, onCopy, onAgain }: { result: MineResult; onCopy: () => void; onAgain: () => void }) {
  const fit = Math.max(1, Math.min(5, result.fit?.score ?? 3));
  return (
    <div className="space-y-3.5">
      <div className="rounded-xl bg-pink-soft p-3">
        <p className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-pink-strong">How well this fits you</p>
        <p className="text-[18px] font-extrabold tabular-nums">{"★".repeat(fit)}<span className="text-muted-foreground">{"★".repeat(5 - fit)}</span> {fit}/5</p>
        {result.fit?.why && <p className="text-[13px] leading-snug">{result.fit.why}</p>}
      </div>

      {result.swaps?.length ? (
        <div>
          <p className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Swaps for you</p>
          <ul className="mt-1 space-y-1">
            {result.swaps.map((s, i) => (
              <li key={i} className="text-[13.5px] leading-snug"><span className="text-muted-foreground line-through">{s.from}</span> → <b>{s.to}</b></li>
            ))}
          </ul>
        </div>
      ) : null}

      {result.first_text && (
        <div className="rounded-lg border border-border p-2.5">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Text for second 1</p>
          <p className="text-[16px] font-extrabold">{result.first_text}</p>
        </div>
      )}

      <div>
        <p className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Your beat sheet</p>
        <ol className="mt-1.5 space-y-2.5">
          {(result.beats ?? []).map((b, i) => {
            const words = b.say ? b.say.split(/\s+/).filter(Boolean).length : 0;
            return (
              <li key={i} className="rounded-lg border border-border p-2.5">
                <p className="text-[12px] font-extrabold text-pink-strong tabular-nums">{b.t} · {b.title}</p>
                <p className="mt-0.5 text-[13.5px] leading-snug"><b>Film: </b>{b.do}</p>
                {b.say && (
                  <p className="mt-1 rounded-md border border-violet-200 bg-violet-50 px-2 py-1.5 text-[14px] leading-snug">
                    <b className="text-violet-700">Say: </b>{b.say}
                    <span className="block text-[11px] text-muted-foreground">{beatBudgetLine(words, b.seconds)}</span>
                  </p>
                )}
                {b.note && <p className="mt-1 text-[12.5px] text-muted-foreground">💡 {b.note}</p>}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={onCopy} className={`${igButton} flex-1`}><Copy className="size-4" aria-hidden /> Copy</button>
        <button type="button" onClick={onAgain} className="inline-flex h-12 flex-1 items-center justify-center rounded-lg border border-border text-[14px] font-semibold">Change answers</button>
      </div>
      {typeof result.left === "number" && <p className="text-center text-[12px] text-muted-foreground">{result.left} more versions today</p>}
    </div>
  );
}
