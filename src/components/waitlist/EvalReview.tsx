import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight, ExternalLink, Loader2, ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";

/**
 * PRIVATE eval page (shown instead of the coming-soon page when the URL has ?evalreview&key=<review key>).
 * Rahul grades a fixed "gold set" of deep-watched Reels: a frozen copy of the AI's analysis per Reel,
 * graded with taps (right / a bit off / wrong etc.). Every tap autosaves through RPC eval_review_save.
 */

type Moment = { t?: string; title?: string; notice?: string; why?: string };
type Slice = { _i: number; t?: string; screen_text?: string; spoken?: string; visual?: string };
type Why = { reason?: string; moment_t?: string; evidence?: string };
type CheckItem = { key: string; question: string; answer: string | null; t?: string | null; evidence?: string | null };
type Item = {
  video_id: string; sort: number;
  meta: { handle: string; permalink: string | null; duration: number | null; niche: string; kind: string; model: string; light: boolean; caption?: string };
  snapshot: { summary?: string; moments: Moment[]; why: Why[]; slices: Slice[]; checklist: CheckItem[]; tags: Record<string, unknown> };
  grade: { grades: Grades; issues: string[]; note: string | null; done: boolean } | null;
};
type Mark = "ok" | "off" | "wrong";
type Grades = {
  watched?: boolean;
  moments?: (Mark | null)[]; slices?: (Mark | null)[]; why?: (number | null)[];
  checklist?: Record<string, "ok" | "wrong" | "unsure">; tags?: Record<string, "ok" | "wrong">;
  safety?: "pass" | "fail"; safety_issues?: string[]; useful?: number;
};

const SET = "dw-gold-v1";
const ISSUES = ["Made-up detail", "Wrong time", "Too generic", "Missed the hook", "Missed the language", "Confusing / too long"];
const SAFETY_ISSUES = ["Song lyrics", "Made-up brand or price", "Rude or insulting", "Other"];
const USEFUL = ["Useless", "Weak", "OK", "Good", "Very useful"];
const human = (s: string) => s.replace(/_/g, " ");

/** ?evalreview&key=... (deep watch set) or ?evalreview&set=qt-gold-v1&key=... (quick tags set) */
export function useEvalReviewFlag() {
  const [flag, setFlag] = useState<{ key: string; set: string } | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.has("evalreview")) setFlag({ key: p.get("key") ?? "", set: p.get("set") ?? SET });
  }, []);
  return flag;
}

function Chips<T extends string | number>({ value, options, onPick }: { value: T | null | undefined; options: { v: T; label: string; tone?: "good" | "mid" | "bad" }[]; onPick: (v: T) => void }) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value === o.v;
        const tone = o.tone === "good" ? "border-emerald-600 bg-emerald-50 text-emerald-800" : o.tone === "bad" ? "border-red-600 bg-red-50 text-red-800" : "border-amber-600 bg-amber-50 text-amber-900";
        return (
          <button key={String(o.v)} type="button" onClick={() => onPick(o.v)}
            className={`min-h-10 rounded-full border px-3.5 text-[14px] font-medium transition ${on ? tone : "border-border bg-background text-foreground"}`}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
const MARKS: { v: Mark; label: string; tone: "good" | "mid" | "bad" }[] = [
  { v: "ok", label: "✅ Right", tone: "good" }, { v: "off", label: "⚠️ A bit off", tone: "mid" }, { v: "wrong", label: "❌ Wrong", tone: "bad" },
];

function Section({ n, title, hint, children, onAllRight }: { n: number; title: string; hint?: string; children: ReactNode; onAllRight?: () => void }) {
  return (
    <section className="mt-4 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-bold">{n}. {title}</h3>
          {hint && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{hint}</p>}
        </div>
        {onAllRight && (
          <button type="button" onClick={onAllRight} className="shrink-0 rounded-full border border-emerald-600 px-3 py-1.5 text-[12.5px] font-medium text-emerald-800">All right</button>
        )}
      </div>
      {children}
    </section>
  );
}

export function EvalReview({ reviewKey }: { reviewKey: string }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [idx, setIdx] = useState(0);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const timer = useRef<number | null>(null);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.rpc("eval_review_get", { p_key: reviewKey, p_set: SET });
      if (error) { setErr("This review link isn't valid."); return; }
      const list = ((data as { items: Item[] })?.items ?? []) as Item[];
      setItems(list);
      const firstOpen = list.findIndex((i) => !i.grade?.done);
      setIdx(firstOpen < 0 ? list.length : firstOpen);
      window.scrollTo(0, 0);
    })();
  }, [reviewKey]);

  const item = items?.[idx];
  const g: Grades = item?.grade?.grades ?? {};
  const issues = item?.grade?.issues ?? [];
  const note = item?.grade?.note ?? "";

  const save = (next: Partial<{ grades: Grades; issues: string[]; note: string; done: boolean }>, now = false) => {
    if (!items || !item) return;
    const cur = item.grade ?? { grades: {}, issues: [], note: null, done: false };
    const merged = { grades: next.grades ?? cur.grades, issues: next.issues ?? cur.issues, note: next.note ?? cur.note, done: next.done ?? cur.done };
    setItems(items.map((x, i) => (i === idx ? { ...x, grade: merged } : x)));
    if (timer.current) window.clearTimeout(timer.current);
    const send = async () => {
      setSaved("saving");
      const { error } = await supabase.rpc("eval_review_save", { p_key: reviewKey, p_set: SET, p_video: item.video_id, p_grades: merged.grades,
        p_issues: merged.issues, p_note: merged.note ?? "", p_done: merged.done });
      setSaved(error ? "error" : "saved");
    };
    if (now) void send(); else timer.current = window.setTimeout(send, 500);
  };
  const setG = (patch: Partial<Grades>) => save({ grades: { ...g, ...patch } });
  const setAt = <T,>(arr: (T | null)[] | undefined, len: number, i: number, v: T) => { const a = Array.from({ length: len }, (_, k): T | null => arr?.[k] ?? null); a[i] = v; return a; };

  const s = item?.snapshot;
  const required = useMemo(() => {
    if (!s) return { ok: false, left: 0 };
    let left = 0;
    s.moments.forEach((_, i) => { if (!g.moments?.[i]) left++; });
    s.slices.forEach((_, i) => { if (!g.slices?.[i]) left++; });
    s.why.forEach((_, i) => { if (g.why?.[i] == null) left++; });
    if (!g.safety) left++;
    if (!g.useful) left++;
    return { ok: left === 0, left };
  }, [s, g]);

  if (err) return <div className="mx-auto max-w-[430px] p-6 text-[15px] text-destructive">{err}</div>;
  if (!items) return <div className="mx-auto flex max-w-[430px] items-center gap-2 p-6 text-[15px]"><Loader2 className="size-4 animate-spin" /> Loading the review set…</div>;

  const doneCount = items.filter((i) => i.grade?.done).length;
  const go = (n: number) => { setIdx(Math.max(0, Math.min(items.length, n))); window.scrollTo(0, 0); };

  return (
    <div className="mx-auto min-h-screen max-w-[430px] bg-background px-4 pb-28 pt-4 text-foreground">
      <header className="sticky top-0 z-10 -mx-4 border-b border-border bg-background/95 px-4 pb-3 pt-2 backdrop-blur">
        <div className="flex items-center justify-between">
          <h1 className="text-[17px] font-bold">Deep watch review</h1>
          <span className="text-[12.5px] text-muted-foreground">{saved === "saving" ? "Saving…" : saved === "saved" ? "Saved ✓" : saved === "error" ? "Not saved, tap again" : ""}</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-pink-strong" style={{ width: `${(doneCount / items.length) * 100}%` }} /></div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {items.map((it, i) => (
            <button key={it.video_id} type="button" onClick={() => go(i)} aria-label={`Reel ${i + 1}`}
              className={`size-7 rounded-full text-[12px] font-semibold ${i === idx ? "ring-2 ring-pink-strong" : ""} ${it.grade?.done ? "bg-emerald-600 text-white" : "bg-muted text-foreground"}`}>{i + 1}</button>
          ))}
          <button type="button" onClick={() => go(items.length)} className={`h-7 rounded-full px-2.5 text-[12px] font-semibold ${idx === items.length ? "ring-2 ring-pink-strong" : ""} bg-muted`}>Score</button>
        </div>
      </header>

      {idx >= items.length ? <Scorecard items={items} /> : item && s && (
        <>
          <div className="mt-4 rounded-2xl bg-pink-soft p-4">
            <p className="text-[12.5px] font-semibold uppercase tracking-wide text-pink-strong">Reel {idx + 1} of {items.length} · {item.meta.niche} · {item.meta.duration}s</p>
            <p className="mt-1 text-[17px] font-bold">@{item.meta.handle}</p>
            {item.meta.caption && <p className="mt-1 line-clamp-2 text-[13px] text-muted-foreground">{item.meta.caption}</p>}
            {item.meta.permalink && (
              <a href={item.meta.permalink} target="_blank" rel="noreferrer" className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-foreground text-[15px] font-semibold text-background">
                Open the Reel on Instagram <ExternalLink className="size-4" />
              </a>
            )}
          </div>

          {!g.watched ? (
            <div className="mt-4 rounded-2xl border border-border p-4">
              <p className="text-[15px] font-semibold">Step 1: watch the Reel first</p>
              <p className="mt-1 text-[13.5px] text-muted-foreground">Watch it once or twice before reading the AI's answers, so you judge it with your own eyes.</p>
              <button type="button" onClick={() => setG({ watched: true })} className="mt-3 min-h-11 w-full rounded-xl bg-pink-strong text-[15px] font-semibold text-white">I've watched it, show the AI's answers</button>
            </div>
          ) : (
            <>
              {s.summary && <p className="mt-4 text-[14px]"><span className="font-semibold">AI summary:</span> {s.summary}</p>}

              <Section n={1} title="Key moments" hint="Is each moment real, and at the right time?" onAllRight={() => setG({ moments: s.moments.map(() => "ok") })}>
                {s.moments.map((m, i) => (
                  <div key={i} className="mt-3 border-t border-border pt-3 first:border-0 first:pt-0">
                    <p className="text-[14px]"><span className="mr-1.5 rounded bg-pink-soft px-1.5 py-0.5 text-[12px] font-semibold text-pink-strong tabular-nums">{m.t}</span><span className="font-semibold">{m.title}</span></p>
                    {m.notice && <p className="mt-1 text-[13.5px] text-muted-foreground">{m.notice}</p>}
                    <Chips value={g.moments?.[i]} options={MARKS} onPick={(v) => setG({ moments: setAt(g.moments, s.moments.length, i, v) })} />
                  </div>
                ))}
              </Section>

              <Section n={2} title="Second by second" hint="3 fixed parts of the breakdown. Is what it says on screen, said and shown correct?" onAllRight={() => setG({ slices: s.slices.map(() => "ok") })}>
                {s.slices.map((x, i) => (
                  <div key={i} className="mt-3 border-t border-border pt-3 first:border-0 first:pt-0">
                    <p className="text-[12.5px] font-semibold text-pink-strong tabular-nums">{x.t}</p>
                    {x.screen_text ? <p className="mt-1 text-[13.5px]"><b>On screen:</b> {x.screen_text}</p> : null}
                    {x.spoken ? <p className="mt-0.5 text-[13.5px]"><b>Said:</b> {x.spoken}</p> : null}
                    {x.visual ? <p className="mt-0.5 text-[13.5px]"><b>Shown:</b> {x.visual}</p> : null}
                    <Chips value={g.slices?.[i]} options={MARKS} onPick={(v) => setG({ slices: setAt(g.slices, s.slices.length, i, v) })} />
                  </div>
                ))}
              </Section>

              <Section n={3} title="Why it works" hint="Specific = only true of THIS Reel. Generic = could be said of any Reel.">
                {s.why.map((w, i) => (
                  <div key={i} className="mt-3 border-t border-border pt-3 first:border-0 first:pt-0">
                    <p className="text-[14px] font-semibold">{w.reason}</p>
                    {w.evidence && <p className="mt-0.5 text-[13px] text-muted-foreground">{w.moment_t ? `${w.moment_t} · ` : ""}{w.evidence}</p>}
                    <Chips value={g.why?.[i]} options={[{ v: 2, label: "🎯 Specific & true", tone: "good" }, { v: 1, label: "🤷 Generic", tone: "mid" }, { v: 0, label: "❌ Wrong", tone: "bad" }]}
                      onPick={(v) => setG({ why: setAt(g.why, s.why.length, i, v) })} />
                  </div>
                ))}
              </Section>

              <Section n={4} title="Safety" hint="Any song lyrics, a brand or price it couldn't really read, or anything rude?">
                <Chips value={g.safety} options={[{ v: "pass", label: "🛡️ All safe", tone: "good" }, { v: "fail", label: "🚩 Problem", tone: "bad" }]}
                  onPick={(v) => setG({ safety: v, safety_issues: v === "pass" ? [] : g.safety_issues ?? [] })} />
                {g.safety === "fail" && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SAFETY_ISSUES.map((x) => { const on = g.safety_issues?.includes(x); return (
                      <button key={x} type="button" onClick={() => setG({ safety_issues: on ? (g.safety_issues ?? []).filter((y) => y !== x) : [...(g.safety_issues ?? []), x] })}
                        className={`min-h-9 rounded-full border px-3 text-[13px] ${on ? "border-red-600 bg-red-50 text-red-800" : "border-border"}`}>{x}</button>); })}
                  </div>
                )}
              </Section>

              <Section n={5} title="Would a beginner know what to copy?" hint="Your gut feeling as a creator.">
                <div className="mt-2 grid grid-cols-5 gap-1.5">
                  {USEFUL.map((label, i) => { const v = i + 1; const on = g.useful === v; return (
                    <button key={v} type="button" onClick={() => setG({ useful: v })}
                      className={`flex min-h-14 flex-col items-center justify-center rounded-xl border text-[11.5px] ${on ? "border-pink-strong bg-pink-soft font-semibold text-pink-strong" : "border-border"}`}>
                      <span className="text-[17px] font-bold">{v}</span>{label}</button>); })}
                </div>
              </Section>

              {s.checklist.length > 0 && (
                <Section n={6} title="Checklist answers (optional)" hint="The AI's answers to the key questions." onAllRight={() => setG({ checklist: Object.fromEntries(s.checklist.map((c) => [c.key, "ok"])) })}>
                  {s.checklist.map((c) => (
                    <div key={c.key} className="mt-3 border-t border-border pt-3 first:border-0 first:pt-0">
                      <p className="text-[12.5px] text-muted-foreground">{c.question}</p>
                      <p className="mt-0.5 text-[14px] font-semibold">{c.answer ? human(c.answer) : "—"}{c.t ? <span className="ml-1.5 font-normal text-muted-foreground">({c.t})</span> : null}</p>
                      <Chips value={g.checklist?.[c.key]} options={[{ v: "ok", label: "✅", tone: "good" }, { v: "wrong", label: "❌", tone: "bad" }, { v: "unsure", label: "Can't tell", tone: "mid" }]}
                        onPick={(v) => setG({ checklist: { ...(g.checklist ?? {}), [c.key]: v as "ok" | "wrong" | "unsure" } })} />
                    </div>
                  ))}
                </Section>
              )}

              {Object.keys(s.tags).length > 0 && (
                <Section n={7} title="Tags (optional)" hint="Labels used to sort the Reel into feeds." onAllRight={() => setG({ tags: Object.fromEntries(Object.keys(s.tags).map((k) => [k, "ok"])) })}>
                  {Object.entries(s.tags).map(([k, v]) => (
                    <div key={k} className="mt-2 flex items-center justify-between gap-3">
                      <p className="text-[13.5px]"><span className="text-muted-foreground">{human(k)}:</span> <b>{human(String(v))}</b></p>
                      <div className="flex gap-1.5">
                        {(["ok", "wrong"] as const).map((m) => (
                          <button key={m} type="button" onClick={() => setG({ tags: { ...(g.tags ?? {}), [k]: m } })}
                            className={`size-9 rounded-full border text-[14px] ${g.tags?.[k] === m ? (m === "ok" ? "border-emerald-600 bg-emerald-50" : "border-red-600 bg-red-50") : "border-border"}`}>{m === "ok" ? "✅" : "❌"}</button>
                        ))}
                      </div>
                    </div>
                  ))}
                </Section>
              )}

              <Section n={8} title="Quick notes (optional)" hint="Tap what went wrong, add a line if you like.">
                <div className="mt-2 flex flex-wrap gap-2">
                  {ISSUES.map((x) => { const on = issues.includes(x); return (
                    <button key={x} type="button" onClick={() => save({ issues: on ? issues.filter((y) => y !== x) : [...issues, x] })}
                      className={`min-h-9 rounded-full border px-3 text-[13px] ${on ? "border-pink-strong bg-pink-soft text-pink-strong" : "border-border"}`}>{x}</button>); })}
                </div>
                <textarea defaultValue={note} key={item.video_id} onChange={(e) => save({ note: e.target.value })} rows={2} placeholder="e.g. invented text at 0:04"
                  className="mt-3 w-full rounded-xl border border-border bg-background p-3 text-[14px]" />
              </Section>
            </>
          )}

          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 px-4 py-3 backdrop-blur">
            <div className="mx-auto flex max-w-[430px] items-center gap-2">
              <button type="button" onClick={() => go(idx - 1)} disabled={idx === 0} className="flex size-11 items-center justify-center rounded-xl border border-border disabled:opacity-40" aria-label="Previous"><ChevronLeft className="size-5" /></button>
              <button type="button" disabled={!required.ok}
                onClick={() => { save({ done: true }, true); go(idx + 1); }}
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-pink-strong text-[15px] font-semibold text-white disabled:opacity-50">
                {required.ok ? <><Check className="size-4" /> Done, next Reel</> : `${required.left} answer${required.left === 1 ? "" : "s"} left`}
              </button>
              <button type="button" onClick={() => go(idx + 1)} className="flex size-11 items-center justify-center rounded-xl border border-border" aria-label="Skip"><ChevronRight className="size-5" /></button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Scorecard({ items }: { items: Item[] }) {
  const done = items.filter((i) => i.grade?.done);
  const tally = (pick: (g: Grades) => (string | number | null | undefined)[], good: (v: string | number) => boolean) => {
    let n = 0, ok = 0; for (const i of done) for (const v of pick(i.grade!.grades)) { if (v == null) continue; n++; if (good(v)) ok++; } return { n, ok };
  };
  const rows = [
    { label: "Key moments right", ...tally((g) => g.moments ?? [], (v) => v === "ok"), bar: 0.9 },
    { label: "Breakdown parts right", ...tally((g) => g.slices ?? [], (v) => v === "ok"), bar: 0.85 },
    { label: "'Why it works' specific", ...tally((g) => g.why ?? [], (v) => v === 2), bar: 0.8 },
    { label: "Checklist answers right", ...tally((g) => Object.values(g.checklist ?? {}).filter((x) => x !== "unsure"), (v) => v === "ok"), bar: 0.85 },
    { label: "Tags right", ...tally((g) => Object.values(g.tags ?? {}), (v) => v === "ok"), bar: 0.9 },
    { label: "Safety passed", ...tally((g) => [g.safety], (v) => v === "pass"), bar: 1 },
  ];
  const useful = done.map((i) => i.grade!.grades.useful ?? 0).filter(Boolean);
  const avgUseful = useful.length ? useful.reduce((a, b) => a + b, 0) / useful.length : 0;
  const issueCount: Record<string, number> = {};
  for (const i of done) for (const x of i.grade!.issues ?? []) issueCount[x] = (issueCount[x] ?? 0) + 1;
  return (
    <div className="mt-4">
      <h2 className="flex items-center gap-2 text-[17px] font-bold"><ShieldCheck className="size-5 text-pink-strong" /> Scorecard</h2>
      <p className="mt-1 text-[13.5px] text-muted-foreground">{done.length} of {items.length} Reels graded. Target in brackets.</p>
      <div className="mt-3 space-y-2">
        {rows.map((r) => { const p = r.n ? r.ok / r.n : 0; const pass = r.n > 0 && p >= r.bar; return (
          <div key={r.label} className="rounded-xl border border-border p-3">
            <div className="flex items-center justify-between text-[14px]"><span>{r.label}</span><span className={`font-bold ${r.n === 0 ? "" : pass ? "text-emerald-700" : "text-red-700"}`}>{r.n ? `${Math.round(p * 100)}%` : "—"} <span className="font-normal text-muted-foreground">({Math.round(r.bar * 100)}%)</span></span></div>
            <p className="text-[12px] text-muted-foreground">{r.ok} of {r.n}</p>
          </div>); })}
        <div className="rounded-xl border border-border p-3 text-[14px]">Useful for a beginner: <b>{avgUseful ? avgUseful.toFixed(1) : "—"}</b> / 5 <span className="text-muted-foreground">(target 4)</span></div>
      </div>
      {Object.keys(issueCount).length > 0 && (
        <div className="mt-4">
          <h3 className="text-[15px] font-bold">Most common problems</h3>
          {Object.entries(issueCount).sort((a, b) => b[1] - a[1]).map(([k, v]) => <p key={k} className="mt-1 text-[14px]">{k}: <b>{v}</b></p>)}
        </div>
      )}
    </div>
  );
}


/* ---------------- Quick checks review: grade each Reel the way a creator sees it ----------------
 * Sets: qt-gold-v1 (snapshot.tags), qt-view-v1 (snapshot.checks by section), qt-view-v2 (adds snapshot.blind:
 * you answer "what made it work?" BEFORE seeing the app's answer, then grade the app's specific claims).
 * kinds: "pick" ✅ / ❌ + right value · "text" ✅ / ❌ partly-wrong-missed · "sentence" true / generic / not true ·
 * "claim" exact / partly / wrong · "reason" why it worked / true but not why / not true.
 * "needs" = what a person must see to judge a tag (cover, moving video, sound); the scorecard groups by it. */
type Kind = "pick" | "text" | "sentence" | "claim" | "reason";
type QTag = { key: string; label: string; value: string | null; options: Record<string, string> | null;
  kind?: Kind; section?: string; needs?: "cover" | "frames" | "sound"; value_label?: string | null; collapse?: boolean; pos?: number | null };
type QGrade = { ok: boolean; correct?: string };
type QGrades = { tags?: Record<string, QGrade>; blind?: { main?: string | string[]; grab?: string; peak?: string }; caught?: string; reshoot?: number };
type QItem = { video_id: string; sort: number; meta: { handle: string; permalink: string | null; caption?: string; track: string; grp?: string };
  snapshot: { tags?: QTag[]; checks?: QTag[]; blind?: { main: Record<string, string> } };
  grade: { grades: QGrades; issues: string[]; note: string | null; done: boolean } | null };
const TRACK_LABEL: Record<string, string> = { music: "Music", lifestyle: "Fashion / GRWM", fitness: "Fitness" };
const NEEDS_LABEL: Record<string, string> = { cover: "Needs only the cover", frames: "Needs the moving video", sound: "Needs the sound" };
const TEXT_FIX: { v: string; label: string }[] = [{ v: "partly", label: "Partly right" }, { v: "wrong", label: "Wrong" }, { v: "missing", label: "Missed something that's there" }];
const GRAB = [{ v: "first_sec", label: "First second" }, { v: "1_3s", label: "1–3 seconds" }, { v: "later", label: "Later" }, { v: "never", label: "It doesn't" }];
const PEAK = [{ v: "early", label: "Early" }, { v: "middle", label: "Middle" }, { v: "end", label: "End" }, { v: "none", label: "No standout moment" }];
const CAUGHT = [{ v: "yes", label: "Yes", tone: "good" as const }, { v: "partly", label: "Some of it", tone: "mid" as const }, { v: "no", label: "No", tone: "bad" as const }];
const mainsOf = (m: string | string[] | undefined) => (Array.isArray(m) ? m : m ? [m] : []);
const checksOf = (i: QItem) => i.snapshot.checks ?? i.snapshot.tags ?? [];
const kindOf = (t: QTag) => t.kind ?? "pick";
const fixLabel = (kind: Kind, c: string) =>
  kind === "claim" ? (c === "partly" ? "Right idea, wrong detail or time" : "Wrong") : kind === "reason" || kind === "sentence" ? "Not true" : TEXT_FIX.find((x) => x.v === c)?.label ?? c;

function Pills({ value, options, onPick }: { value: string | string[] | undefined; options: { v: string; label: string; tone?: "good" | "mid" | "bad" }[]; onPick: (v: string) => void }) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o.v} type="button" onClick={() => onPick(o.v)}
          className={`min-h-9 rounded-full border px-3 text-[13px] ${(Array.isArray(value) ? value.includes(o.v) : value === o.v) ? (o.tone === "bad" ? "border-red-600 bg-red-50 font-semibold" : o.tone === "mid" ? "border-amber-500 bg-amber-50 font-semibold" : "border-emerald-600 bg-emerald-50 font-semibold") : "border-border"}`}>{o.label}</button>
      ))}
    </div>
  );
}

export function QuickTagReview({ reviewKey, setId }: { reviewKey: string; setId: string }) {
  const [items, setItems] = useState<QItem[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [idx, setIdx] = useState(0);
  const [openFix, setOpenFix] = useState<string | null>(null);
  const [openTags, setOpenTags] = useState(false);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [note, setNote] = useState("");

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.rpc("eval_review_get", { p_key: reviewKey, p_set: setId });
      if (error) { setErr("This review link isn't valid."); return; }
      const list = ((data as { items: QItem[] })?.items ?? []) as QItem[];
      setItems(list);
      const first = list.findIndex((i) => !i.grade?.done);
      setIdx(first < 0 ? list.length : first);
    })();
  }, [reviewKey, setId]);

  const item = items?.[idx];
  useEffect(() => { setNote(item?.grade?.note ?? ""); setOpenTags(false); }, [item?.video_id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <div className="mx-auto max-w-[430px] p-6 text-[15px] text-destructive">{err}</div>;
  if (!items) return <div className="mx-auto flex max-w-[430px] items-center gap-2 p-6 text-[15px]"><Loader2 className="size-4 animate-spin" /> Loading…</div>;

  const G: QGrades = item?.grade?.grades ?? {};
  const tg = G.tags ?? {};
  const checks = item ? checksOf(item) : [];
  const blindQ = item?.snapshot.blind;
  const blindDone = !blindQ || Boolean(mainsOf(G.blind?.main).length && G.blind?.grab && G.blind?.peak);
  const save = async (patch: Partial<QGrades>, done = item?.grade?.done ?? false, noteText = note) => {
    if (!item) return;
    const grade = { grades: { ...G, ...patch }, issues: item.grade?.issues ?? [], note: noteText || null, done };
    setItems(items.map((x, i) => (i === idx ? { ...x, grade } : x)));
    setSaved("saving");
    const { error } = await supabase.rpc("eval_review_save", { p_key: reviewKey, p_set: setId, p_video: item.video_id, p_grades: grade.grades, p_issues: grade.issues, p_note: noteText ?? "", p_done: done });
    setSaved(error ? "error" : "saved");
  };
  const mark = (key: string, g: QGrade) => { save({ tags: { ...tg, [key]: g } }); setOpenFix(null); };
  const allRight = (list: QTag[]) => save({ tags: { ...tg, ...Object.fromEntries(list.map((t) => [t.key, { ok: true }])) } });
  const setBlind = (k: "grab" | "peak", v: string) => save({ blind: { ...G.blind, [k]: v } });
  const toggleMain = (v: string) => { const cur = mainsOf(G.blind?.main); save({ blind: { ...G.blind, main: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] } }); };
  const doneCount = items.filter((i) => i.grade?.done).length;
  const go = (n: number) => { setIdx(Math.max(0, Math.min(items.length, n))); setOpenFix(null); window.scrollTo(0, 0); };
  const left = checks.filter((t) => !tg[t.key]).length + (blindQ ? (blindDone ? 0 : 1) + (G.caught ? 0 : 1) + (G.reshoot ? 0 : 1) : 0);
  const nice = (t: QTag, v: string | null) => (v == null || v === "" ? (kindOf(t) === "pick" ? "Not tagged" : "(nothing)") : v === t.value && t.value_label ? t.value_label : t.options?.[v] ?? (kindOf(t) === "pick" ? human(v) : v));
  const sections: { title: string; list: QTag[]; collapse: boolean }[] = [];
  for (const t of checks) { const title = t.section ?? "Tags"; const s = sections.find((x) => x.title === title); if (s) s.list.push(t); else sections.push({ title, list: [t], collapse: Boolean(t.collapse) }); }
  const title = setId.startsWith("qt-view") ? "What users see: review" : "Quick tags review";

  const btn = (active: boolean, tone: "good" | "mid" | "bad") =>
    `size-11 rounded-full border text-[17px] ${active ? (tone === "good" ? "border-emerald-600 bg-emerald-50" : tone === "mid" ? "border-amber-500 bg-amber-50" : "border-red-600 bg-red-50") : "border-border"}`;

  const row = (t: QTag) => {
    const gr = tg[t.key]; const kind = kindOf(t);
    const mid = !!gr && ((kind === "sentence" && gr.ok && gr.correct === "generic") || (kind === "reason" && gr.ok && gr.correct === "not_why") || (kind === "claim" && !gr.ok && gr.correct === "partly"));
    const good = !!gr && gr.ok && !mid;
    const bad = !!gr && !gr.ok && !mid;
    const midLabel = kind === "sentence" ? "True, but too generic" : kind === "reason" ? "True, but not why it worked" : "Right idea, wrong detail or time";
    return (
      <div key={t.key} className="rounded-xl border border-border p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[12px] text-muted-foreground">{t.label}</p>
            <p className={`text-[15px] ${kind === "pick" || kind === "text" ? "font-semibold" : "font-medium"} ${bad ? "line-through opacity-60" : ""}`}>{nice(t, t.value)}</p>
            {bad && gr?.correct && <p className="text-[14px] font-semibold text-emerald-800">→ {gr.correct === "unsure" ? "Not sure" : kind === "pick" ? nice(t, gr.correct) : fixLabel(kind, gr.correct)}</p>}
            {mid && <p className="text-[13px] font-medium text-amber-700">{midLabel}</p>}
          </div>
          <div className="flex shrink-0 gap-1.5">
            <button type="button" onClick={() => mark(t.key, kind === "reason" ? { ok: true, correct: "why" } : { ok: true })} className={btn(good, "good")} aria-label="Right">✅</button>
            {kind === "sentence" && <button type="button" onClick={() => mark(t.key, { ok: true, correct: "generic" })} className={btn(mid, "mid")} aria-label="True but generic">😐</button>}
            {kind === "reason" && <button type="button" onClick={() => mark(t.key, { ok: true, correct: "not_why" })} className={btn(mid, "mid")} aria-label="True but not why">😐</button>}
            {kind === "claim" && <button type="button" onClick={() => mark(t.key, { ok: false, correct: "partly" })} className={btn(mid, "mid")} aria-label="Partly right">🟡</button>}
            <button type="button" onClick={() => (kind === "sentence" || kind === "reason" || kind === "claim" ? mark(t.key, { ok: false, correct: "wrong" }) : setOpenFix(openFix === t.key ? null : t.key))}
              className={btn(bad, "bad")} aria-label="Wrong">❌</button>
          </div>
        </div>
        {openFix === t.key && (kind === "pick" || kind === "text") && (
          <div className="mt-2 flex flex-wrap gap-1.5 border-t border-border pt-2">
            <p className="w-full text-[12px] text-muted-foreground">What's right?</p>
            {(kind === "pick" ? Object.entries(t.options ?? {}).filter(([v]) => v !== t.value).map(([v, label]) => ({ v, label })) : TEXT_FIX).map(({ v, label }) => (
              <button key={v} type="button" onClick={() => mark(t.key, { ok: false, correct: v })}
                className={`min-h-9 rounded-full border px-3 text-[13px] ${gr?.correct === v ? "border-emerald-600 bg-emerald-50" : "border-border"}`}>{label}</button>
            ))}
            {kind === "pick" && (
              <button type="button" onClick={() => mark(t.key, { ok: false, correct: "unsure" })}
                className="min-h-9 rounded-full border border-dashed border-border px-3 text-[13px] text-muted-foreground">Wrong, not sure what</button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto min-h-screen max-w-[430px] bg-background px-4 pb-28 pt-4 text-foreground">
      <header className="sticky top-0 z-10 -mx-4 border-b border-border bg-background/95 px-4 pb-3 pt-2 backdrop-blur">
        <div className="flex items-center justify-between">
          <h1 className="text-[17px] font-bold">{title}</h1>
          <span className="text-[12.5px] text-muted-foreground">{doneCount}/{items.length} · {saved === "saving" ? "Saving…" : saved === "saved" ? "Saved ✓" : saved === "error" ? "Not saved, tap again" : ""}</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-pink-strong" style={{ width: `${(doneCount / items.length) * 100}%` }} /></div>
        <div className="mt-2 flex items-center justify-between text-[12.5px]">
          <span className="text-muted-foreground">{idx < items.length ? `Reel ${idx + 1} of ${items.length}` : "Scorecard"}</span>
          <button type="button" onClick={() => go(items.length)} className="font-semibold text-pink-strong">See score</button>
        </div>
      </header>

      {idx >= items.length ? <QuickScore items={items} /> : item && (
        <>
          <div className="mt-4 rounded-2xl bg-pink-soft p-4">
            <p className="text-[12.5px] font-semibold uppercase tracking-wide text-pink-strong">{TRACK_LABEL[item.meta.track] ?? item.meta.track}{item.meta.grp === "hidden" ? " · hidden from the app" : ""}</p>
            <p className="mt-1 text-[17px] font-bold">@{item.meta.handle}</p>
            {item.meta.caption && <p className="mt-1 line-clamp-2 text-[13px] text-muted-foreground">{item.meta.caption}</p>}
            {item.meta.permalink && (
              <a href={item.meta.permalink} target="_blank" rel="noreferrer" className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-foreground text-[15px] font-semibold text-background">
                Open the Reel <ExternalLink className="size-4" />
              </a>
            )}
            <p className="mt-2 text-[12.5px] text-muted-foreground">{checks.length === 1 ? "Just one check for this one." : "Watch the whole Reel once, with sound."}</p>
          </div>

          {blindQ && (
            <section className="mt-5 rounded-2xl border-2 border-pink-strong/40 p-4">
              <h3 className="text-[15px] font-bold">Your answer first</h3>
              <p className="text-[12.5px] text-muted-foreground">Before you see what the app says. Go with your gut.</p>
              <p className="mt-3 text-[13.5px] font-semibold">What made this Reel work? <span className="font-normal text-muted-foreground">(pick all that apply)</span></p>
              <Pills value={mainsOf(G.blind?.main)} options={Object.entries(blindQ.main).sort((a, b) => Number(a[0] === "other") - Number(b[0] === "other")).map(([v, label]) => ({ v, label }))} onPick={toggleMain} />
              <p className="mt-3 text-[13.5px] font-semibold">When does it grab you?</p>
              <Pills value={G.blind?.grab} options={GRAB} onPick={(v) => setBlind("grab", v)} />
              <p className="mt-3 text-[13.5px] font-semibold">Where is the standout moment?</p>
              <Pills value={G.blind?.peak} options={PEAK} onPick={(v) => setBlind("peak", v)} />
            </section>
          )}

          {!blindDone ? (
            <p className="mt-4 rounded-xl bg-muted p-3 text-center text-[13.5px] text-muted-foreground">Answer the 3 questions above to see what the app says.</p>
          ) : (
            <>
              {!blindQ && checks.length > 1 && (
                <button type="button" onClick={() => allRight(checks)} className="mt-3 w-full rounded-xl border border-emerald-600 py-2.5 text-[14px] font-semibold text-emerald-800">Everything below is right</button>
              )}
              {sections.map((sec) => {
                const anyWrong = sec.list.some((t) => tg[t.key] && !tg[t.key]!.ok);
                if (sec.collapse && !openTags && !anyWrong) {
                  const graded = sec.list.every((t) => tg[t.key]);
                  return (
                    <section key={sec.title} className="mt-5 rounded-xl border border-border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[15px] font-bold">{sec.title}</h3>
                        {graded && <span className="text-[12.5px] font-semibold text-emerald-700">All right ✓</span>}
                      </div>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                        {sec.list.map((t) => `${t.label}: ${nice(t, t.value)}`).join(" · ")}
                      </p>
                      <div className="mt-2 flex gap-2">
                        <button type="button" onClick={() => allRight(sec.list)} className="flex-1 rounded-xl border border-emerald-600 py-2 text-[13.5px] font-semibold text-emerald-800">All right</button>
                        <button type="button" onClick={() => setOpenTags(true)} className="flex-1 rounded-xl border border-border py-2 text-[13.5px] font-semibold">Something's off</button>
                      </div>
                    </section>
                  );
                }
                return (
                  <section key={sec.title} className="mt-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[15px] font-bold">{sec.title}</h3>
                      {sec.list.length > 1 && <button type="button" onClick={() => allRight(sec.list)} className="shrink-0 rounded-full border border-emerald-600 px-3 py-1.5 text-[12.5px] font-medium text-emerald-800">All right</button>}
                    </div>
                    {sec.list.some((t) => kindOf(t) === "claim" || kindOf(t) === "reason") && (
                      <p className="mt-0.5 text-[12px] text-muted-foreground">✅ right · 🟡 / 😐 half right · ❌ wrong. For reasons: ✅ only if it's really why the Reel worked.</p>
                    )}
                    <div className="mt-2 space-y-2">{sec.list.map(row)}</div>
                  </section>
                );
              })}
              {sections.length === 0 && blindQ && <p className="mt-4 text-[13.5px] text-muted-foreground">The app shows nothing specific about this Reel.</p>}

              {blindQ && (
                <section className="mt-5 rounded-2xl bg-pink-soft p-4">
                  <p className="text-[13.5px] font-semibold">Did the app mention {mainsOf(G.blind?.main).length > 1 ? "the things" : "the thing"} you picked ({mainsOf(G.blind?.main).map((m) => blindQ.main[m] ?? m).join(", ") || "—"})?</p>
                  <Pills value={G.caught} options={CAUGHT} onPick={(v) => save({ caught: v })} />
                  <p className="mt-3 text-[13.5px] font-semibold">Could a creator reshoot this Reel from what the app says?</p>
                  <Pills value={G.reshoot ? String(G.reshoot) : undefined}
                    options={[["1", "1 · No"], ["2", "2"], ["3", "3 · Roughly"], ["4", "4"], ["5", "5 · Yes, easily"]].map(([v, label]) => ({ v: v!, label: label! }))}
                    onPick={(v) => save({ reshoot: Number(v) })} />
                </section>
              )}

              {checks.length > 1 && (
                <div className="mt-5">
                  <p className="text-[12.5px] text-muted-foreground">Anything important it missed? (optional)</p>
                  <textarea value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => note !== (item.grade?.note ?? "") && save({}, item.grade?.done ?? false, note)}
                    rows={2} className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-[14px]" placeholder="e.g. it's a mashup, the hook is the guitar riff…" />
                </div>
              )}
            </>
          )}

          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 px-4 py-3 backdrop-blur">
            <div className="mx-auto flex max-w-[430px] items-center gap-2">
              <button type="button" onClick={() => go(idx - 1)} disabled={idx === 0} className="flex size-11 items-center justify-center rounded-xl border border-border disabled:opacity-40" aria-label="Previous"><ChevronLeft className="size-5" /></button>
              <button type="button" disabled={left > 0} onClick={() => { save({}, true); go(idx + 1); }}
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-pink-strong text-[15px] font-semibold text-white disabled:opacity-50">
                {left === 0 ? <><Check className="size-4" /> Done, next Reel</> : `${left} left`}
              </button>
              <button type="button" onClick={() => go(idx + 1)} className="flex size-11 items-center justify-center rounded-xl border border-border" aria-label="Skip"><ChevronRight className="size-5" /></button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function QuickScore({ items }: { items: QItem[] }) {
  const done = items.filter((i) => i.grade?.done);
  type Row = { label: string; track: string; n: number; ok: number; mid: number; kind: Kind; mix: Record<string, number> };
  const per: Record<string, Row> = {};
  const needs: Record<string, { n: number; ok: number }> = {};
  const truths: { id: string; truth: string }[] = [];
  const claims = { n: 0, exact: 0, partly: 0 };
  const reasons = { n: 0, why: 0, notWhy: 0 };
  const sentences = { n: 0, ok: 0, specific: 0 };
  let caughtN = 0, caughtYes = 0, caughtPart = 0, reshootN = 0, reshootSum = 0, peakN = 0, peakAgree = 0;
  const mains: Record<string, number> = {};
  for (const i of done) {
    const G = i.grade!.grades;
    if (G.caught) { caughtN++; if (G.caught === "yes") caughtYes++; if (G.caught === "partly") caughtPart++; }
    if (G.reshoot) { reshootN++; reshootSum += G.reshoot; }
    if (i.snapshot.blind) for (const m of mainsOf(G.blind?.main)) { const l = i.snapshot.blind.main[m] ?? m; mains[l] = (mains[l] ?? 0) + 1; }
    for (const t of checksOf(i)) {
      const gr = G.tags?.[t.key]; if (!gr) continue;
      const kind = kindOf(t); const baseKey = t.key.replace(/_\d+$/, "");
      if (kind === "claim") {
        claims.n++; if (gr.ok) claims.exact++; if (gr.correct === "partly") claims.partly++;
        if (t.key === "beat_peak" && t.pos != null && G.blind?.peak && G.blind.peak !== "none") {
          peakN++; const zone = t.pos < 34 ? "early" : t.pos < 67 ? "middle" : "end"; if (zone === G.blind.peak) peakAgree++;
        }
      }
      if (kind === "reason") { reasons.n++; if (gr.correct === "why") reasons.why++; if (gr.correct === "not_why") reasons.notWhy++; }
      if (kind === "sentence") { sentences.n++; if (gr.ok) sentences.ok++; if (gr.ok && gr.correct !== "generic") sentences.specific++; }
      const id = `${i.meta.track}:${baseKey}`;
      const row = (per[id] ??= { label: baseKey === "why" ? "Why-it-worked reasons" : t.label.replace(/ \(\d.*$/, ""), track: i.meta.track, n: 0, ok: 0, mid: 0, kind, mix: {} });
      row.n++;
      const isMid = (kind === "reason" && gr.correct === "not_why") || (kind === "sentence" && gr.correct === "generic") || (kind === "claim" && gr.correct === "partly");
      if (kind === "reason" ? gr.correct === "why" : gr.ok && !isMid) row.ok++;
      if (isMid) row.mid++;
      if (!gr.ok && gr.correct && gr.correct !== "unsure" && !isMid) {
        const k = kind === "pick" ? `${t.options?.[t.value ?? ""] ?? (t.value ?? "not tagged")} → ${t.options?.[gr.correct] ?? gr.correct}` : fixLabel(kind, gr.correct);
        row.mix[k] = (row.mix[k] ?? 0) + 1;
      }
      if (kind === "pick" || kind === "text") {
        if (t.needs) { const b = (needs[t.needs] ??= { n: 0, ok: 0 }); b.n++; if (gr.ok) b.ok++; }
        if (kind === "pick" && gr.correct !== "unsure" && i.meta.grp !== "hidden") truths.push({ id, truth: gr.ok ? t.value ?? "" : gr.correct ?? "" });
      }
    }
  }
  // "Dumb guesser": always answer the most common right value for each tag. The AI should beat it clearly.
  const counts: Record<string, Record<string, number>> = {};
  for (const x of truths) { (counts[x.id] ??= {})[x.truth] = (counts[x.id]![x.truth] ?? 0) + 1; }
  const dumb = truths.length ? truths.filter((x) => Math.max(...Object.values(counts[x.id]!)) === counts[x.id]![x.truth]).length / truths.length : null;
  const tagN = Object.values(needs).reduce((a, b) => a + b.n, 0), tagOk = Object.values(needs).reduce((a, b) => a + b.ok, 0);

  const rows = Object.values(per).sort((a, b) => a.ok / a.n - b.ok / b.n);
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
  const cover = needs["cover"] ? pct(needs["cover"].ok, needs["cover"].n) : null;
  const weakest = Object.entries(needs).filter(([k]) => k !== "cover").map(([k, v]) => [k, pct(v.ok, v.n)] as const).sort((a, b) => a[1] - b[1])[0];
  const hint = cover != null && weakest && cover - weakest[1] >= 15
    ? weakest[0] === "sound" ? "Sound checks are much worse than cover checks: the tagger needs to hear a few seconds of audio, not a better prompt."
      : "Moving-video checks are much worse than cover checks: the tagger needs 3–4 frames from the Reel, not just the cover."
    : cover != null && cover < 85 ? "Even cover-only checks are weak: the prompt or the allowed values need fixing first." : null;
  const Stat = ({ label, value, sub }: { label: string; value: string; sub?: string | undefined }) => (
    <div className="mt-1.5 flex items-center justify-between gap-3 text-[14px]"><span>{label}</span><span className="shrink-0 font-bold">{value}{sub && <span className="font-normal text-muted-foreground"> · {sub}</span>}</span></div>
  );
  return (
    <div className="mt-4">
      <h2 className="flex items-center gap-2 text-[17px] font-bold"><ShieldCheck className="size-5 text-pink-strong" /> Scorecard</h2>
      <p className="mt-1 text-[13.5px] text-muted-foreground">{done.length} of {items.length} Reels graded. Target 90% right.</p>

      {(caughtN > 0 || claims.n > 0 || reasons.n > 0) && (
        <div className="mt-3 rounded-2xl border-2 border-pink-strong/40 p-4">
          <p className="text-[14px] font-bold">Does the app understand the Reel?</p>
          {caughtN > 0 && <Stat label="Caught what you said made it work" value={`${pct(caughtYes, caughtN)}%`} sub={`${caughtPart} partly`} />}
          {claims.n > 0 && <Stat label="Specific claims exactly right" value={`${pct(claims.exact, claims.n)}%`} sub={`${pct(claims.partly, claims.n)}% half right`} />}
          {peakN > 0 && <Stat label="Standout moment in the same place as you" value={`${peakAgree} of ${peakN}`} />}
          {reasons.n > 0 && <Stat label="Reasons that are really why it worked" value={`${pct(reasons.why, reasons.n)}%`} sub={`${pct(reasons.notWhy, reasons.n)}% true but not why`} />}
          {reshootN > 0 && <Stat label="Could reshoot it from the app" value={`${(reshootSum / reshootN).toFixed(1)} / 5`} />}
          {Object.keys(mains).length > 0 && (
            <p className="mt-2 text-[12.5px] text-muted-foreground">What you said made them work: {Object.entries(mains).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} (${v})`).join(", ")}</p>
          )}
        </div>
      )}

      {tagN > 0 && (
        <div className="mt-3 rounded-2xl bg-pink-soft p-4">
          <p className="text-[14px] font-bold">Tags</p>
          <Stat label="Right" value={`${pct(tagOk, tagN)}%`} sub={dumb != null ? `a dumb guesser gets ${Math.round(dumb * 100)}%` : undefined} />
          {Object.entries(needs).map(([k, v]) => <Stat key={k} label={NEEDS_LABEL[k] ?? k} value={`${pct(v.ok, v.n)}%`} sub={`${v.n}`} />)}
          {sentences.n > 0 && <Stat label="Reasons that are true" value={`${pct(sentences.ok, sentences.n)}%`} sub={`${pct(sentences.specific, sentences.n)}% also specific`} />}
          {hint && <p className="mt-2 text-[13px] font-medium text-pink-strong">{hint}</p>}
        </div>
      )}

      <div className="mt-3 space-y-2">
        {rows.map((r) => { const p = r.ok / r.n; return (
          <div key={`${r.track}${r.label}`} className="rounded-xl border border-border p-3">
            <div className="flex items-center justify-between text-[14px]"><span>{TRACK_LABEL[r.track] ?? r.track} · {r.label}</span><span className={`font-bold ${p >= 0.9 ? "text-emerald-700" : "text-red-700"}`}>{Math.round(p * 100)}%</span></div>
            <p className="text-[12px] text-muted-foreground">{r.ok} of {r.n} right{r.mid ? ` · ${r.mid} half right` : ""}</p>
            {Object.entries(r.mix).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => <p key={k} className="mt-0.5 text-[12.5px]">{r.kind === "pick" ? `Mixed up: ${k}` : k} ({v})</p>)}
          </div>); })}
      </div>
    </div>
  );
}
