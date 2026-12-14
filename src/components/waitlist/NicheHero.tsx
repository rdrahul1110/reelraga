import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Pause, Play, Sparkles, Users } from "lucide-react";
import { Cover } from "@/components/reel/Cover";
import { landingProofQuery, type LandingProof } from "@/lib/api";
import { fmtCount, fmtReach, lifestyleFinding } from "@/lib/format";
import { landingNicheStore, logEvent, nicheById, NICHES, openFreeApp, useLandingNiche, type LandingNiche } from "@/lib/landing";

const ROTATING = NICHES.filter((n) => n.id !== "other");

/** "What do you make?" chips, the line and main button for that niche, and live proof from our data. */
export function NicheHero() {
  const niche = useLandingNiche();
  const picked = nicheById(niche);
  const [spin, setSpin] = useState(0);

  // Before a pick, the line under the headline rotates through the niches we cover.
  useEffect(() => {
    if (picked) return;
    const t = window.setInterval(() => setSpin((s) => (s + 1) % ROTATING.length), 2800);
    return () => window.clearInterval(t);
  }, [picked]);

  const pick = (id: LandingNiche) => {
    landingNicheStore.set(id);
    logEvent("niche_tap", { niche: id });
  };

  const line = picked ? picked.line : ROTATING[spin].line;

  return (
    <div>
      <p className="mt-6 text-[14px] font-bold">What do you make?</p>
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="What do you make?">
        {NICHES.map((n) => (
          <button
            key={n.id}
            type="button"
            role="radio"
            aria-checked={niche === n.id}
            onClick={() => pick(n.id)}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-[14px] font-semibold transition-colors ${
              niche === n.id ? "border-transparent bg-foreground text-background" : "border-border bg-card text-foreground hover:border-foreground/40"
            }`}
          >
            <span aria-hidden>{n.emoji}</span> {n.label}
          </button>
        ))}
      </div>

      <p key={line} className="mt-3 min-h-[44px] animate-rise text-[15px] font-semibold leading-snug text-foreground/85" aria-live="polite">
        {line}
      </p>

      {picked && <MainAction niche={picked.id} />}

      <ProofStrip niche={niche && niche !== "other" ? niche : "singing"} other={niche === "other"} />
    </div>
  );
}

/** The one main button for the picked niche. */
export function MainAction({ niche, compact = false }: { niche: LandingNiche; compact?: boolean }) {
  const navigate = useNavigate();
  const n = nicheById(niche);
  if (!n) return null;
  const big = `inline-flex ${compact ? "h-12 flex-1" : "mt-3 h-13 w-full sm:w-auto"} items-center justify-center gap-2 rounded-xl bg-ig-gradient px-6 text-[16px] font-bold text-primary-foreground shadow-ig transition-transform active:scale-[0.98]`;

  if (n.mode === "app") {
    return (
      <button
        type="button"
        className={big}
        onClick={() => {
          logEvent(compact ? "sticky_click" : "try_click", { niche });
          void navigate({ to: openFreeApp(niche) });
        }}
      >
        Try it free, no sign-up <ArrowRight className="size-5" aria-hidden />
      </button>
    );
  }
  if (n.mode === "early") {
    return (
      <Link
        to="/early/$niche"
        params={{ niche }}
        className={big}
        onClick={() => logEvent(compact ? "sticky_click" : "early_look_click", { niche })}
      >
        See the early look <ArrowRight className="size-5" aria-hidden />
      </Link>
    );
  }
  return (
    <a href="#join" className={big} onClick={() => logEvent(compact ? "sticky_click" : "try_click", { niche })}>
      Tell us your niche <ArrowRight className="size-5" aria-hidden />
    </a>
  );
}

/** Real Reels and songs from our database, for the picked niche. */
function ProofStrip({ niche, other }: { niche: string; other: boolean }) {
  const q = useQuery(landingProofQuery(niche));
  const d = q.data;
  if (!d) return <div className="mt-5 h-[150px] animate-pulse rounded-2xl bg-secondary" aria-hidden />;
  return (
    <div className="mt-5">
      <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        {other ? "Here's what it looks like for singers" : d.kind === "early_look" ? "Early look · real Reels we studied" : "Live this week · breakouts (views vs followers) and songs to cover"}
      </p>
      {d.kind === "music" ? <MusicProof d={d} /> : <EarlyProof d={d} />}
    </div>
  );
}

function MusicProof({ d }: { d: LandingProof }) {
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    const a = new Audio();
    a.preload = "none";
    a.onended = () => setPlaying(null);
    a.onerror = () => setPlaying(null);
    audio.current = a;
    return () => {
      a.pause();
      a.src = "";
    };
  }, []);
  const toggle = (key: string, url: string) => {
    const a = audio.current;
    if (!a) return;
    if (playing === key) {
      a.pause();
      setPlaying(null);
      return;
    }
    a.src = url;
    void a.play().catch(() => setPlaying(null));
    setPlaying(key);
  };

  const reels = (d.reels ?? []).slice(0, 3);
  const songs = (d.songs ?? []).slice(0, 3);
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
      <div className="flex gap-1.5">
        {reels.map((r) => (
          <div key={r.video_id} className="relative aspect-[9/16] w-[62px] overflow-hidden rounded-lg border border-border sm:w-[72px]">
            <Cover src={r.thumb} alt={`Breakout Reel by @${r.handle}`} />
            {r.reach ? (
              <span className="absolute inset-x-0 bottom-0 bg-black/65 px-1 py-0.5 text-center text-[10px] font-bold leading-tight text-white">
                {fmtReach(r.reach)}
              </span>
            ) : null}
          </div>
        ))}
      </div>
      <ul className="min-w-0 space-y-1.5">
        {songs.map((s) => (
          <li key={s.song_key}>
            <button
              type="button"
              disabled={!s.preview_url}
              onClick={() => s.preview_url && toggle(s.song_key, s.preview_url)}
              className="flex w-full items-center gap-2 rounded-lg border border-border bg-card p-1.5 text-left"
              aria-label={playing === s.song_key ? `Pause ${s.title}` : `Play ${s.title}`}
            >
              <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-md bg-ink text-white">
                {s.artwork_url && <img src={s.artwork_url} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />}
                <span className="relative grid size-6 place-items-center rounded-full bg-black/55">
                  {playing === s.song_key ? <Pause className="size-3 fill-current" aria-hidden /> : <Play className="size-3 fill-current" aria-hidden />}
                </span>
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-bold leading-tight">{s.title}</span>
                <span className="flex items-center gap-1 truncate text-[11.5px] text-muted-foreground">
                  <Users className="size-3 shrink-0" aria-hidden /> In {fmtCount(s.peer_reels)} Reels by creators like you
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function EarlyProof({ d }: { d: LandingProof }) {
  const e = d.early;
  if (!e) return null;
  const finding = e.findings.map(lifestyleFinding).find(Boolean);
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
      <div className="flex gap-1.5">
        {e.reels.slice(0, 3).map((r) => (
          <div key={r.video_id} className="relative aspect-[9/16] w-[62px] overflow-hidden rounded-lg border border-border sm:w-[72px]">
            <Cover src={r.thumb} alt={`Reel by @${r.handle}`} />
          </div>
        ))}
      </div>
      <div className="space-y-1.5">
        {finding && (
          <p className="flex gap-1.5 rounded-lg bg-primary-soft p-2.5 text-[13px] font-semibold leading-snug text-primary-strong">
            <Sparkles className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {finding}
          </p>
        )}
        <p className="text-[11.5px] leading-snug text-muted-foreground tabular-nums">
          From {fmtCount(e.reels_studied)} Reels by {fmtCount(e.creators)} creators. Early data, growing every week.
        </p>
      </div>
    </div>
  );
}
