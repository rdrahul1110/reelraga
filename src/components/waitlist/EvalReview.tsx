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

export function useEvalReviewFlag() {
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.has("evalreview")) setKey(p.get("key") ?? "");
  }, []);
  return key;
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
  const setAt = <T,>(arr: (T | null)[] | undefined, len: number, i: number, v: T) => { const a = Array.from({ length: len }, (_, k) => arr?.[k] ?? null); a[i] = v; return a; };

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
