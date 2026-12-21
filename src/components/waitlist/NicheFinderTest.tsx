import { useEffect, useRef, useState } from "react";
import { Check, ExternalLink, Loader2, Search, Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getSessionId } from "@/lib/local";
import { fmtCount } from "@/lib/format";

/**
 * TEST ONLY (shown on the coming-soon page when the URL has ?nichetest or ?nichejob=<id>):
 * enter an Instagram handle -> we read the profile, AI names the niche, then we find 5-10 viral Reels in it.
 * Backend: edge function "niche-finder" (start + poll; each poll moves the job one step).
 */

type Pick = {
  handle: string; permalink: string | null; cover: string | null; caption: string; views: number | null;
  followers: number | null; reach_x: number | null; own_x: number | null; posted_at: string | null; source: string;
};
type Job = {
  id: string; handle: string; status: "profile" | "discover" | "done" | "failed"; error: string | null; seconds: number;
  profile: { handle: string; name: string; bio: string; followers: number; pic: string; reels: number; posts: number; own_median_views: number; related: string[] } | null;
  niche: { niche: string; sub_niche: string; our_niche: string; language: string; format: string; confidence: number; why: string; alternatives: string[]; searched_hashtags: string[] } | null;
  db_picks: Pick[] | null; picks: Pick[] | null; cost_usd: number | null;
  step_times: Record<string, number | string>;
  stats: { candidates?: number; after_filters?: number; related?: string; hashtags?: string };
};

async function call(body: Record<string, unknown>): Promise<Job & { error?: string }> {
  const { data, error } = await supabase.functions.invoke("niche-finder", { body: { ...body, session_id: getSessionId() } });
  if (error) {
    const ctx = (error as { context?: Response }).context;
    try { if (ctx) return await ctx.json(); } catch { /* fall through */ }
    return { error: "Couldn't reach the server. Try again." } as Job & { error: string };
  }
  return data;
}

const STEPS = [
  { key: "profile", label: "Reading your profile and Reels" },
  { key: "niche", label: "Working out your niche" },
  { key: "discover", label: "Finding viral Reels in your niche" },
];

const ago = (iso: string | null) => {
  if (!iso) return "";
  const d = Math.round((Date.now() - new Date(iso).getTime()) / 86400e3);
  return d < 1 ? "today" : d === 1 ? "1 day ago" : `${d} days ago`;
};
const times = (x: number | null) => (x && x >= 1 ? `${x >= 10 ? Math.round(x) : x.toFixed(1)}x` : null);

export function useNicheTestFlag() {
  const [on, setOn] = useState<{ job?: string } | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.has("nichetest") || p.has("nichejob")) setOn({ job: p.get("nichejob") ?? undefined });
  }, []);
  return on;
}

export function NicheFinderTest({ initialJob }: { initialJob?: string }) {
  const [handle, setHandle] = useState("");
  const [mine, setMine] = useState(false);
  const [job, setJob] = useState<Job | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const timer = useRef<number | null>(null);

  const poll = async (id: string) => {
    const j = await call({ mode: "poll", job_id: id });
    if (j.error && !j.id) { setErr(j.error); return; }
    setJob(j);
    if (j.status === "profile" || j.status === "discover") timer.current = window.setTimeout(() => poll(id), 3000);
  };

  useEffect(() => {
    if (initialJob) poll(initialJob);
    const t = window.setInterval(() => setTick((x) => x + 1), 1000);
    return () => { window.clearInterval(t); if (timer.current) window.clearTimeout(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = async () => {
    setErr(null); setBusy(true); setJob(null);
    const j = await call({ mode: "start", handle });
    setBusy(false);
    if (j.error && !j.id) { setErr(j.error); return; }
    setJob(j);
    const url = new URL(window.location.href); url.searchParams.set("nichejob", j.id); window.history.replaceState(null, "", url);
    timer.current = window.setTimeout(() => poll(j.id), 3000);
  };

  const running = job && (job.status === "profile" || job.status === "discover");
  const doneIdx = !job ? -1 : job.status === "profile" ? 0 : job.status === "discover" ? 2 : 3;
  void tick;

  return (
    <section className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8">
      <div className="rounded-3xl border-2 border-dashed border-primary/40 bg-card p-5 sm:p-7">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-primary-strong">
          <Sparkles className="size-3.5" aria-hidden /> Test · Niche finder
        </p>
        <h2 className="mt-3 text-[22px] font-extrabold leading-tight">Find your niche and its most viral Reels</h2>
        <p className="mt-1 text-[14px] text-muted-foreground">Enter your Instagram handle. We read your public Reels, work out your niche, and find 5–10 Reels in it that went viral for creators like you. Takes about 1–2 minutes.</p>

        {!running && (
          <div className="mt-4 space-y-3">
            <div className="flex gap-2">
              <input value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="@yourhandle"
                className="h-12 min-w-0 flex-1 rounded-xl border border-border bg-background px-4 text-[16px] outline-none focus:border-primary" />
              <button onClick={start} disabled={!handle.trim() || !mine || busy}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-ig-gradient px-5 text-[15px] font-bold text-primary-foreground disabled:opacity-50">
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />} Find
              </button>
            </div>
            <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} className="size-4 accent-current" />
              This is my account (it must be public)
            </label>
          </div>
        )}
        {err && <p className="mt-3 rounded-xl bg-destructive/10 p-3 text-[14px] text-destructive">{err}</p>}

        {job && (
          <div className="mt-5 space-y-5">
            <ol className="space-y-2">
              {STEPS.map((s, i) => {
                const state = job.status === "failed" ? (i < doneIdx ? "done" : "fail") : i < doneIdx ? "done" : i === doneIdx || (i === 1 && doneIdx === 0) ? "now" : "todo";
                const showNow = state === "now" && !(i === 1 && doneIdx === 0);
                return (
                  <li key={s.key} className="flex items-center gap-2 text-[14px]">
                    {state === "done" ? <Check className="size-4 text-green-600" /> : showNow ? <Loader2 className="size-4 animate-spin text-primary" /> : <span className="size-4 rounded-full border border-border" />}
                    <span className={state === "done" ? "" : showNow ? "font-semibold" : "text-muted-foreground"}>{s.label}</span>
                  </li>
                );
              })}
            </ol>
            <p className="text-[12px] tabular-nums text-muted-foreground">
              {running ? `${job.seconds + 0}s so far…` : `Finished in ${job.seconds}s`}
              {job.cost_usd != null && ` · data cost $${job.cost_usd.toFixed(3)}`}
              {job.stats?.candidates != null && ` · ${job.stats.candidates} Reels checked, ${job.stats.after_filters} passed the viral filter`}
            </p>
            {job.status === "failed" && <p className="rounded-xl bg-destructive/10 p-3 text-[14px] text-destructive">{job.error}</p>}

            {job.profile && (
              <div className="flex items-start gap-3 rounded-2xl border border-border p-4">
                {job.profile.pic && <img src={job.profile.pic} alt="" referrerPolicy="no-referrer" className="size-14 shrink-0 rounded-full object-cover" />}
                <div className="min-w-0">
                  <p className="text-[15px] font-bold">@{job.profile.handle} <span className="font-normal text-muted-foreground">· {job.profile.name}</span></p>
                  <p className="text-[13px] text-muted-foreground">{fmtCount(job.profile.followers)} followers · {job.profile.reels} Reels in last {job.profile.posts} posts · usual Reel {fmtCount(job.profile.own_median_views)} views</p>
                  {job.profile.bio && <p className="mt-1 line-clamp-2 text-[13px]">{job.profile.bio}</p>}
                </div>
              </div>
            )}

            {job.niche && (
              <div className="rounded-2xl bg-primary/5 p-4">
                <p className="text-[12px] font-bold uppercase tracking-wider text-muted-foreground">Your niche</p>
                <p className="mt-1 text-[20px] font-extrabold capitalize">{job.niche.sub_niche}</p>
                <p className="text-[13px] text-muted-foreground capitalize">{job.niche.niche} · {job.niche.language} · {job.niche.format.replace(/_/g, " ")} · {Math.round(job.niche.confidence * 100)}% sure</p>
                <p className="mt-2 text-[14px]">{job.niche.why}</p>
                {job.niche.alternatives?.length > 0 && <p className="mt-1 text-[13px] text-muted-foreground">Could also be: {job.niche.alternatives.join(", ")}</p>}
                <p className="mt-1 text-[12px] text-muted-foreground">Searched: {job.niche.searched_hashtags.map((t) => `#${t}`).join(" ")}{job.profile?.related?.length ? ` + ${Math.min(10, job.profile.related.length)} similar accounts` : " (Instagram gave no similar accounts)"}</p>
              </div>
            )}

            {(job.db_picks?.length ?? 0) > 0 && <PickList title="Breakouts we already track in your niche" picks={job.db_picks!} />}
            {job.status === "done" && <PickList title="Viral Reels found live for your niche" picks={job.picks ?? []} empty="No Reels passed the viral filter this time." />}
          </div>
        )}
      </div>
    </section>
  );
}

function PickList({ title, picks, empty }: { title: string; picks: Pick[]; empty?: string }) {
  return (
    <div>
      <p className="mb-2 text-[15px] font-bold">{title} <span className="font-normal text-muted-foreground">({picks.length})</span></p>
      {!picks.length ? <p className="text-[14px] text-muted-foreground">{empty}</p> : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {picks.map((p, i) => (
            <li key={`${p.permalink}-${i}`} className="overflow-hidden rounded-xl border border-border bg-background">
              <a href={p.permalink ?? "#"} target="_blank" rel="noreferrer" className="block">
                <div className="relative aspect-[9/16] bg-ig-gradient">
                  {p.cover && <img src={p.cover} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />}
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-bold text-white">
                    {times(p.reach_x) ? `${times(p.reach_x)} followers` : p.views ? `${fmtCount(p.views)} views` : "breakout"}
                  </span>
                </div>
                <div className="space-y-0.5 p-2">
                  <p className="flex items-center gap-1 truncate text-[13px] font-bold">@{p.handle}<ExternalLink className="size-3 shrink-0 text-muted-foreground" /></p>
                  <p className="text-[11px] tabular-nums text-muted-foreground">
                    {p.views ? `${fmtCount(p.views)} views` : ""}{p.followers ? ` · ${fmtCount(p.followers)} fol.` : ""}{times(p.own_x) ? ` · ${times(p.own_x)} usual` : ""}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{ago(p.posted_at)}{p.source === "hashtag" ? " · via hashtag" : p.source === "similar_creator" ? " · similar creator" : " · our data"}</p>
                  <p className="line-clamp-2 text-[12px]">{p.caption}</p>
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
