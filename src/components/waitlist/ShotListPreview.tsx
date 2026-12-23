import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Pause, Play, RotateCcw } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { reelClock as clock } from "@/lib/format";

/**
 * PRIVATE test page: one shot list (sample creator, sample answers) with two AI voices to compare.
 * Opened with ?shotlist[=<id>]&key=<review key> (same key as the eval review page). Read-only.
 */
type Shot = {
  n: number; t0: number; t1: number; beat_name: string; say: string[]; pause_after: number; setup: string;
  size: string; angle: string; layout: string; inset: string; action: string; on_screen: string; text_pos: string;
  cut: string; breakout_did: string; why: string; check: string; words: number;
};
type Setup = { id: string; place: string; phone: string; light: string; props: string[]; wear: string };
type Board = {
  title: string; handle: string; idea: string; shots: Shot[]; setups: Setup[]; shoot_order: { setup: string; shots: number[] }[];
  inset_list: string[]; retake_tips: string[]; old: { beats: number; film: string; total: number; speak: number };
  mock: { profile: string; answers: [string, string][] };
};
type VoiceShot = { n: number; url: string | null; dur: number; t0: number; t1: number };
type Voice = { model: string; voice: string; shots: VoiceShot[]; total: number; ms: number; cost_inr: number; chars?: number; note?: string };
type Data = { board: Board; voices: { gemini?: Voice; sarvam?: Voice; cues?: { shot: number; text: string; cue: string }[] } };
type VoiceKey = "gemini" | "sarvam" | "none";

export function useShotListFlag() {
  const [v, setV] = useState<{ id: string; key: string } | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.has("shotlist")) setV({ id: p.get("shotlist") || "dhruv-sample-1", key: p.get("key") ?? "" });
  }, []);
  return v;
}

const SIZE: Record<string, string> = { extreme_close: "Face fills frame", close: "Head and shoulders", medium: "Chest up", waist: "Waist up", full: "Full body", wide: "Whole room", hands_only: "Hands only", top_down: "From above", text_card: "Text card" };
const ANGLE: Record<string, string> = { eye: "Phone at eye level", low: "Phone below, tilted up", high: "Phone above, tilted down", overhead: "Phone straight above" };
const LAYOUT: Record<string, string> = { full: "", top_inset: "Split: your photo on top", text_card: "Full-screen text" };
const CUT: Record<string, string> = { start: "Opens the Reel", hard_cut: "Straight cut in", jump_cut: "Jump cut in", punch_in: "Punch in (tighter)", whip: "Whip pan in" };
const CALM_WPS = 2.7; // "no voice" timing: a relaxed beginner pace

/* framing drawing (SVG markup): how much of the person is in a 9:16 frame */
function person(size: string) {
  const P = ({ extreme_close: [45, 82, 40], close: [45, 64, 22], medium: [45, 56, 15], waist: [45, 46, 11], full: [45, 30, 6.5], wide: [52, 78, 4.2] } as Record<string, number[]>)[size];
  if (!P) return "";
  const [x, y, r] = P, sw = r * 3.3, top = y + r * 1.05;
  const legs = size === "full" ? `<rect x="${x - r * 1.1}" y="${y + r * 9}" width="${r * 0.9}" height="${r * 8}" rx="2" fill="#2a2a3a"/><rect x="${x + r * 0.2}" y="${y + r * 9}" width="${r * 0.9}" height="${r * 8}" rx="2" fill="#2a2a3a"/>` : "";
  const torsoH = size === "full" ? r * 8 : size === "wide" ? r * 7 : 160;
  return `${legs}<path d="M${x - sw / 2} ${top + r * 0.9} Q${x - sw / 2} ${top} ${x - r * 0.6} ${top} L${x + r * 0.6} ${top} Q${x + sw / 2} ${top} ${x + sw / 2} ${top + r * 0.9} L${x + sw / 2 - r * 0.2} ${top + torsoH} L${x - sw / 2 + r * 0.2} ${top + torsoH} Z" fill="#e1306c"/>
  <rect x="${x - r * 0.35}" y="${y + r * 0.6}" width="${r * 0.7}" height="${r * 0.7}" fill="#c98f74"/><circle cx="${x}" cy="${y}" r="${r}" fill="#dea585"/>
  <path d="M${x - r} ${y - r * 0.1} Q${x - r} ${y - r * 1.15} ${x} ${y - r * 1.1} Q${x + r} ${y - r * 1.15} ${x + r} ${y - r * 0.1} Q${x + r * 0.6} ${y - r * 0.7} ${x} ${y - r * 0.65} Q${x - r * 0.6} ${y - r * 0.7} ${x - r} ${y - r * 0.1} Z" fill="#241a1a"/>
  ${r > 9 ? `<circle cx="${x - r * 0.35}" cy="${y + r * 0.05}" r="${r * 0.08}" fill="#241a1a"/><circle cx="${x + r * 0.35}" cy="${y + r * 0.05}" r="${r * 0.08}" fill="#241a1a"/>` : ""}`;
}
function room(size: string, small = false) {
  let s = `<rect width="90" height="160" fill="#3b3146"/>${small ? "" : `<rect x="62" y="10" width="22" height="34" rx="2" fill="#6f6280" opacity=".6"/>`}`;
  if (size === "full" || size === "wide") s += `<rect y="128" width="90" height="32" fill="#2b2333"/>`;
  if (size === "wide") s += `<rect x="6" y="104" width="40" height="26" rx="3" fill="#574869"/>`;
  if (size === "waist") s += `<rect x="0" y="132" width="90" height="28" fill="#5a4636"/>`;
  return s;
}
function frameSVG(sh: Shot) {
  if (sh.layout === "text_card" || sh.size === "text_card") return `<rect width="90" height="160" fill="#e1306c"/><rect x="14" y="62" width="62" height="7" rx="3" fill="#fff"/><rect x="20" y="74" width="50" height="7" rx="3" fill="#fff"/>`;
  if (sh.size === "hands_only" || sh.size === "top_down") return `<rect width="90" height="160" fill="#5a4636"/><rect x="25" y="62" width="40" height="30" rx="4" fill="#d9d0c3"/><ellipse cx="20" cy="104" rx="10" ry="15" fill="#dea585"/><ellipse cx="70" cy="104" rx="10" ry="15" fill="#dea585"/>`;
  if (sh.layout === "top_inset") {
    const s = 0.5625;
    return `<rect width="90" height="160" fill="#3b3146"/><rect x="7" y="9" width="76" height="52" rx="4" fill="#59486a"/><path d="M14 54 L32 32 L44 46 L54 36 L76 54 Z" fill="#7d6a93"/><circle cx="66" cy="22" r="5" fill="#9b88b3"/>
      <g transform="translate(${(90 - 90 * s) / 2} 68) scale(${s})">${room(sh.size, true)}${person(sh.size)}</g>`;
  }
  return room(sh.size) + person(sh.size);
}
const Frame = ({ shot, className }: { shot: Shot; className?: string }) => (
  <svg viewBox="0 0 90 160" aria-hidden className={className} dangerouslySetInnerHTML={{ __html: frameSVG(shot) }} />
);

export function ShotListPreview({ id, reviewKey }: { id: string; reviewKey: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [voice, setVoice] = useState<VoiceKey>("gemini");
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const spoken = useRef(-1);
  const clockRef = useRef({ t: 0, last: 0 });

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.rpc("storyboard_test_get" as never, { p_key: reviewKey, p_id: id } as never);
      if (error || !data) { setErr("This preview link isn't valid."); return; }
      const d = data as unknown as Data;
      setData(d);
      if (!d.voices.gemini?.shots?.some((s) => s.url)) setVoice(d.voices.sarvam ? "sarvam" : "none");
    })();
  }, [id, reviewKey]);

  const board = data?.board;
  // timing for the chosen voice: from its real audio clips; "no voice" = words at a relaxed pace
  const timing = useMemo(() => {
    if (!board) return null;
    const v = voice !== "none" ? data?.voices[voice] : undefined;
    if (v?.shots?.length) return { shots: v.shots, total: v.total };
    let at = 0;
    const shots = board.shots.map((s) => {
      const len = s.words ? Math.max(1.5, s.words / CALM_WPS + (s.pause_after || 0) + 0.35) : 2;
      const o = { n: s.n, url: null, dur: s.words / CALM_WPS, t0: at, t1: at + len };
      at += len;
      return o;
    });
    return { shots, total: Math.round(at * 10) / 10 };
  }, [board, data, voice]);

  const cur = useMemo(() => {
    if (!timing) return 0;
    const i = timing.shots.findIndex((s) => t < s.t1);
    return i < 0 ? timing.shots.length - 1 : i;
  }, [t, timing]);

  // preload the chosen voice's clips
  const clips = useMemo(() => (timing?.shots ?? []).map((s) => {
    if (!s.url) return null;
    const a = new Audio(s.url);
    a.preload = "auto";
    return a;
  }), [timing]);

  const stopAudio = () => { audio.current?.pause(); audio.current = null; };
  const startClip = (i: number, offset = 0) => {
    stopAudio();
    const a = clips[i];
    if (!a) return;
    try { a.currentTime = Math.max(0, offset); } catch { /* not loaded yet */ }
    audio.current = a;
    void a.play().catch(() => {});
  };

  // playback clock
  useEffect(() => {
    if (!playing || !timing) return;
    let raf = 0;
    clockRef.current.last = performance.now();
    const tick = (now: number) => {
      const c = clockRef.current;
      c.t += (now - c.last) / 1000;
      c.last = now;
      if (c.t >= timing.total) { c.t = timing.total - 0.01; setT(c.t); setPlaying(false); stopAudio(); return; }
      setT(c.t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, timing]);

  // start each shot's clip as playback enters it
  useEffect(() => {
    if (!playing || !timing) return;
    if (spoken.current !== cur) { spoken.current = cur; startClip(cur, t - timing.shots[cur].t0); }
  }, [cur, playing]); // eslint-disable-line react-hooks/exhaustive-deps

  const seek = (time: number, autoplay = false) => {
    stopAudio();
    spoken.current = -1;
    clockRef.current.t = time;
    setT(time);
    if (autoplay) setPlaying(true);
  };
  const toggle = () => {
    if (!timing) return;
    if (playing) { setPlaying(false); stopAudio(); spoken.current = -1; return; }
    if (t >= timing.total - 0.05) seek(0);
    spoken.current = -1;
    setPlaying(true);
  };
  const changeVoice = (v: VoiceKey) => { setPlaying(false); stopAudio(); setVoice(v); seek(0); };

  if (err) return <div className="mx-auto max-w-[430px] p-6 text-[15px] text-destructive">{err}</div>;
  if (!board || !timing) return <div className="mx-auto flex max-w-[430px] items-center gap-2 p-6 text-[15px]"><Loader2 className="size-4 animate-spin" /> Loading the shot list…</div>;

  const shots = board.shots;
  const s = shots[cur], ts = timing.shots[cur];
  const words = s.say.join(" ").split(/\s+/).filter(Boolean);
  const spokenFor = ts.dur > 0 ? ts.dur : Math.max(0.5, ts.t1 - ts.t0 - 0.3);
  const k = Math.min(words.length, Math.floor(((t - ts.t0) / spokenFor) * words.length) + 1);
  const total = timing.total;
  const G = data?.voices.gemini, S = data?.voices.sarvam;
  const VOICES: { v: VoiceKey; label: string; sub: string; ok: boolean }[] = [
    { v: "gemini", label: "Gemini voice", sub: G ? `free · ${G.total.toFixed(0)} s` : "not made yet", ok: Boolean(G?.shots?.some((x) => x.url)) },
    { v: "sarvam", label: "Sarvam voice", sub: S ? `₹${S.cost_inr.toFixed(2)} · ${S.total.toFixed(0)} s` : "not made yet", ok: Boolean(S) },
    { v: "none", label: "No voice", sub: `text only · ${CALM_WPS} words/s`, ok: true },
  ];
  const timeOf = (i: number) => timing.shots[i];
  const moves = new Set(shots.map((x) => x.setup)).size;

  // filming order: by setup, then same framing together
  const steps: { b: string; p: string }[] = [];
  board.shoot_order.forEach((g) => {
    const su = board.setups.find((x) => x.id === g.setup);
    steps.push({ b: `Set up ${g.setup}: ${su?.phone ?? ""}`, p: su ? `${su.light}. Hit record once and do every take below without moving the phone.` : "" });
    const groups: { size: string; n: number[] }[] = [];
    g.shots.forEach((n) => { const x = shots[n - 1]; const last = groups[groups.length - 1]; if (last && last.size === x.size) last.n.push(n); else groups.push({ size: x.size, n: [n] }); });
    groups.forEach((x) => steps.push({ b: `${SIZE[x.size] ?? x.size}: shot${x.n.length > 1 ? "s" : ""} ${x.n.join(", ")}`, p: x.n.map((n) => (shots[n - 1].say[0] ? `“${shots[n - 1].say[0].split(/\s+/).slice(0, 6).join(" ")}…”` : "silent shot")).join(" · ") }));
  });
  steps.push({ b: "Edit back in Reel order", p: `Shots 1 to ${shots.length}, cut on each new line. Add the text and the photo panels from the cards.` });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="bg-[#17111d] pb-8 pt-5 text-[#f6eff8]">
        <div className="mx-auto max-w-[1180px] px-4">
          <p className="text-[13px] font-bold text-[#ff9cbf]">Shot list preview · sample creator · private</p>
          <h1 className="mt-1 text-[clamp(28px,5vw,44px)] font-extrabold leading-[1.08]">{board.title}</h1>
          <p className="mt-2 max-w-[640px] text-[15px] text-[#c9bfd0]">Recipe from @{board.handle}'s breakout: {board.idea}</p>

          <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
            <div>
              <div className="mb-3 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Voice">
                {VOICES.map((x) => (
                  <button key={x.v} type="button" role="radio" aria-checked={voice === x.v} disabled={!x.ok} onClick={() => changeVoice(x.v)}
                    className={`min-h-[52px] rounded-xl px-2 py-1.5 text-left disabled:opacity-40 ${voice === x.v ? "bg-[#e1306c] text-white" : "bg-[#2e2536] text-[#e9dff0]"}`}>
                    <span className="block text-[13px] font-bold leading-tight">{x.label}</span>
                    <span className="block text-[11.5px] opacity-80">{x.sub}</span>
                  </button>
                ))}
              </div>
              <div className={`relative mx-auto aspect-[9/16] w-[min(300px,78vw)] overflow-hidden rounded-[30px] border-[6px] border-black bg-[#2a2233] shadow-2xl`}>
                <Frame key={`${cur}-${voice}`} shot={s} className={`absolute inset-0 size-full transition-transform duration-200 animate-in fade-in ${s.cut === "punch_in" ? "scale-[1.07]" : ""}`} />
                {s.layout === "top_inset" && (
                  <div className="absolute inset-x-[8%] top-[6%] flex h-[31%] items-end justify-center p-1.5 text-center text-[12px] font-semibold leading-tight text-white">{s.inset}</div>
                )}
                {s.on_screen && (
                  <div className={`absolute inset-x-[8%] rounded-lg bg-white px-2 py-1 text-center text-[17px] font-extrabold leading-tight text-[#111] shadow-lg ${s.text_pos === "bottom" ? "top-[74%]" : s.text_pos === "middle" ? "top-[56%]" : "top-[39%]"}`}>{s.on_screen}</div>
                )}
                {words.length > 0 && (
                  <div className="absolute inset-x-[6%] bottom-[6%] text-center text-[14px] font-bold leading-snug text-white [text-shadow:0_1px_3px_#000]">
                    <span className="text-[#ffd23f]">{words.slice(0, k).join(" ")}</span> {words.slice(k).join(" ")}
                  </div>
                )}
                <div className="absolute left-2.5 top-2.5 rounded-lg bg-black/60 px-2 py-1 text-[12px] font-bold text-white">Shot {s.n} of {shots.length}</div>
              </div>
              <div className="mt-3 flex items-center justify-center gap-2">
                <button type="button" onClick={toggle} className="flex min-h-11 items-center gap-1.5 rounded-full bg-[#e1306c] px-5 font-bold text-white">
                  {playing ? <><Pause className="size-4" /> Pause</> : <><Play className="size-4" /> Play</>}
                </button>
                <button type="button" onClick={() => { setPlaying(false); seek(0); }} aria-label="Restart" className="grid size-11 place-items-center rounded-full bg-[#2e2536] text-white"><RotateCcw className="size-4" /></button>
                <span className="text-[14px] tabular-nums text-[#d8cfdd]">{clock(t)} / {clock(total)}</span>
              </div>
              <div className="mt-3 flex h-[30px] gap-0.5 overflow-hidden rounded-lg">
                {shots.map((x, i) => (
                  <button key={x.n} type="button" onClick={() => seek(timeOf(i).t0 + 0.01, playing)} aria-label={`Jump to shot ${x.n}`}
                    style={{ flexBasis: `${((timeOf(i).t1 - timeOf(i).t0) / total) * 100}%` }}
                    className={`grow text-[11px] font-bold ${i === cur ? "bg-[#e1306c] text-white" : x.layout === "top_inset" ? "bg-[#5b3550] text-[#e9dff0]" : "bg-[#3a3043] text-[#e9dff0]"}`}>{x.n}</button>
                ))}
              </div>
            </div>

            <section aria-live="polite" className="rounded-2xl bg-[#221a29] p-4">
              <h2 className="text-[21px] font-extrabold">Shot {s.n} · {s.beat_name}</h2>
              <p className="text-[13.5px] text-[#c9bfd0]">{clock(ts.t0)}–{clock(ts.t1)} · {(ts.t1 - ts.t0).toFixed(1)} s · {CUT[s.cut] ?? ""}</p>
              <div className="my-2.5 flex flex-wrap gap-1.5">
                {[SIZE[s.size] ?? s.size, ANGLE[s.angle] ?? s.angle, LAYOUT[s.layout]].filter(Boolean).map((c) => (
                  <span key={c} className="rounded-full bg-white/10 px-2.5 py-1 text-[12.5px] font-bold">{c}</span>
                ))}
              </div>
              {([
                ["Do", s.action],
                ["Say", s.say.length ? s.say.join(" ") : "Nothing: let the shot breathe."],
                ["How to say it (for you)", data?.voices.cues?.filter((c) => c.shot === s.n).map((c) => c.cue).join("; ") ?? ""],
                ["Text on screen", s.on_screen ? `“${s.on_screen}”` : ""],
                ["Photo on top", s.layout === "top_inset" ? s.inset : ""],
                ["Breakout did", s.breakout_did],
                ["Why", s.why],
                ["Check", s.check],
              ] as [string, string][]).filter(([, v]) => v).map(([label, v]) => (
                <div key={label} className="grid grid-cols-[110px_minmax(0,1fr)] gap-2.5 border-t border-white/10 py-2 text-[15px]">
                  <span className="pt-0.5 text-[13px] font-semibold text-[#b5a9bd]">{label}</span>
                  <span className={label === "Say" ? "text-[17px] font-bold" : ""}>{v}</span>
                </div>
              ))}
            </section>
          </div>
        </div>
      </header>

      <section className="bg-pink-soft py-8">
        <div className="mx-auto max-w-[1180px] px-4">
          <h2 className="text-[26px] font-extrabold">Before you film</h2>
          <p className="text-[14px] text-muted-foreground">Set this up once, so filming takes minutes, not an evening.</p>
          <div className="my-4 flex flex-wrap gap-x-7 gap-y-3">
            {([[`${Math.round(total)} s`, "Reel length with this voice"], [shots.length, "takes to film"], [moves, moves === 1 ? "phone position" : "phone positions"], [board.inset_list.length, "photos to collect"]] as [string | number, string][]).map(([b, l]) => (
              <div key={l}><b className="block text-[32px] font-extrabold leading-none text-pink-strong">{b}</b><span className="text-[13px] text-muted-foreground">{l}</span></div>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-4">
              {board.setups.map((x) => (
                <div key={x.id}>
                  <h3 className="mb-2 text-[18px] font-extrabold">Setup {x.id} · {x.place}</h3>
                  <dl className="grid grid-cols-[90px_minmax(0,1fr)] gap-x-2.5 gap-y-1.5 text-[15px]">
                    <dt className="text-[13.5px] font-semibold text-muted-foreground">Phone</dt><dd>{x.phone}</dd>
                    <dt className="text-[13.5px] font-semibold text-muted-foreground">Light</dt><dd>{x.light}</dd>
                    <dt className="text-[13.5px] font-semibold text-muted-foreground">Wear</dt><dd>{x.wear}</dd>
                  </dl>
                </div>
              ))}
              <h3 className="mt-4 text-[18px] font-extrabold">Tips for filming alone</h3>
              <ul className="mt-1 list-disc pl-5 text-[15px]">{board.retake_tips.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div className="rounded-2xl border border-border bg-card p-4">
              <h3 className="mb-1 text-[18px] font-extrabold">Photos to collect first</h3>
              {board.inset_list.map((x, i) => (
                <label key={x} className="flex items-start gap-2.5 border-t border-border py-2 text-[15px] first-of-type:border-t-0">
                  <input type="checkbox" id={`ph${i}`} className="mt-1 size-5 accent-[#e1306c]" /> <span>{x}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-8">
        <div className="mx-auto max-w-[1180px] px-4">
          <h2 className="text-[26px] font-extrabold">Shot by shot</h2>
          <p className="text-[14px] text-muted-foreground">Each card is one take. The drawing shows how much of you is in the frame.</p>
          <div className="mt-4 grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(300px,1fr))]">
            {shots.map((x, i) => (
              <article key={x.n} className="grid grid-cols-[96px_minmax(0,1fr)] overflow-hidden rounded-2xl border border-border bg-card">
                <div className="aspect-[9/16] self-start overflow-hidden rounded-br-xl bg-[#2a2233]"><Frame shot={x} className="block size-full" /></div>
                <div className="p-3">
                  <div className="flex justify-between gap-2 text-[13px] font-semibold text-muted-foreground"><span>Shot {x.n} · {clock(timeOf(i).t0)}–{clock(timeOf(i).t1)}</span><span>{(timeOf(i).t1 - timeOf(i).t0).toFixed(1)} s</span></div>
                  <h3 className="mb-1.5 mt-0.5 text-[17px] font-extrabold">{x.beat_name}</h3>
                  {[SIZE[x.size] ?? x.size, ANGLE[x.angle] ?? x.angle, LAYOUT[x.layout]].filter(Boolean).map((c) => (
                    <span key={c} className="mb-1 mr-1 inline-block rounded-full bg-pink-soft px-2 py-0.5 text-[12px] font-bold text-pink-strong">{c}</span>
                  ))}
                  {([["Do", x.action], ["Say", x.say.join(" ") || "Nothing"], ["Text on screen", x.on_screen ? `“${x.on_screen}”` : ""], ["Photo on top", x.layout === "top_inset" ? x.inset : ""], ["Check on playback", x.check]] as [string, string][])
                    .filter(([, v]) => v).map(([l, v]) => (
                      <div key={l}><span className="mt-2 block text-[12.5px] font-bold text-muted-foreground">{l}</span><p className={`text-[14.5px] ${l === "Say" ? "font-bold" : ""}`}>{v}</p></div>
                    ))}
                  <button type="button" onClick={() => { seek(timeOf(i).t0 + 0.01, true); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                    className="mt-2.5 flex min-h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-[13.5px] font-bold"><Play className="size-3.5" /> Preview this shot</button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-pink-soft py-8">
        <div className="mx-auto max-w-[1180px] px-4">
          <h2 className="text-[26px] font-extrabold">Film in this order</h2>
          <p className="text-[14px] text-muted-foreground">Not the Reel's order: takes with the same framing go together, so you move the phone as little as possible.</p>
          <ol className="mt-3 grid gap-3">
            {steps.map((x, i) => (
              <li key={i} className="grid grid-cols-[44px_minmax(0,1fr)] items-start gap-3 rounded-2xl border border-border bg-card p-3.5">
                <span className="grid size-11 place-items-center rounded-full bg-pink-strong text-[18px] font-extrabold text-white">{i + 1}</span>
                <div><b className="text-[16px]">{x.b}</b><p className="text-[14.5px] text-muted-foreground">{x.p}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-8">
        <div className="mx-auto max-w-[1180px] px-4">
          <h2 className="text-[26px] font-extrabold">The two voices</h2>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {([["Gemini voice", G, "Free key, one request for the whole script. It gets only the lines: when it was given acting notes it read them out loud. Code cuts the track into one clip per shot."], ["Sarvam voice", S, "Paid per character. One request per shot."]] as [string, Voice | undefined, string][]).map(([name, v, how]) => (
              <div key={name} className="rounded-2xl border border-border bg-card p-4 text-[15px]">
                <h3 className="text-[18px] font-extrabold">{name}</h3>
                {v ? (
                  <ul className="mt-1 list-disc pl-5">
                    <li>{v.model} · voice “{v.voice}”</li>
                    <li>Reel length {v.total.toFixed(1)} s · made in {(v.ms / 1000).toFixed(0)} s</li>
                    <li>Cost {v.cost_inr ? `₹${v.cost_inr.toFixed(2)}${v.chars ? ` (${v.chars} characters)` : ""}` : "₹0 (free tier)"}</li>
                    <li className="text-muted-foreground">{how}</li>
                  </ul>
                ) : <p className="text-muted-foreground">Not made yet.</p>}
              </div>
            ))}
          </div>
          <h2 className="mt-8 text-[26px] font-extrabold">What changed from the old storyboard</h2>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-4"><h3 className="text-[18px] font-extrabold text-muted-foreground">Old storyboard</h3>
              <ul className="mt-1 list-disc pl-5 text-[15px]">
                <li>{board.old.beats} beats, one card each, no separate takes</li>
                <li>Camera notes on every beat: “{board.old.film}”</li>
                <li>Stretched to {board.old.total} s for about {Math.round(board.old.speak)} s of words</li>
                <li>Robotic device voice, no feeling</li>
              </ul></div>
            <div className="rounded-2xl border border-pink-strong bg-card p-4"><h3 className="text-[18px] font-extrabold">New shot list</h3>
              <ul className="mt-1 list-disc pl-5 text-[15px]">
                <li>{shots.length} takes with framing, angle and what to do</li>
                <li>Timed from the real voice: {Math.round(total)} s, no dead air</li>
                <li>A delivery note per line for you, and a real AI voice at a natural pace</li>
                <li>Setup, {board.inset_list.length} photos to collect, filming order</li>
              </ul></div>
          </div>
          <details className="mt-6 text-[14.5px]">
            <summary className="flex min-h-11 cursor-pointer items-center font-bold">Sample creator and answers used</summary>
            <p className="text-[13px] text-muted-foreground">Sample creator: {board.mock.profile}</p>
            <ul className="mt-1 list-disc pl-5">{board.mock.answers.map(([q, a]) => <li key={q}><b>{q}</b> {a}</li>)}</ul>
          </details>
        </div>
      </section>
    </div>
  );
}
