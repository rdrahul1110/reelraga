import { useEffect, useRef, useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check, Loader2, Lock, Sparkles, Target, TrendingDown } from "lucide-react";
import { toast } from "sonner";
import { igButton, secondaryButton, chipBase, chipOn, chipOff } from "@/components/app/ui-classes";
import { fmtCount, fmtReach } from "@/lib/format";
import { acceptMission, getMyFirstWin, saveOnboarding, syncMyReels, type IgFirstWin } from "@/lib/igAuth";

export const Route = createFileRoute("/connect/me")({
  head: () => ({ meta: [{ title: "Your first insight — Riyaz.ai" }] }),
  component: FirstSession,
});

type Step = "reading" | "reveal" | "weak" | "mission" | "done";

const QUESTIONS = [
  {
    key: "goal",
    q: "What do you want most right now?",
    options: [
      ["views", "More views"],
      ["followers", "More followers"],
      ["brand_deals", "Brand deals"],
      ["improve", "Just get better"],
    ],
  },
  {
    key: "shoots",
    q: "How many Reels can you shoot a week?",
    options: [
      ["1", "1"],
      ["3", "2–3"],
      ["5+", "5 or more"],
    ],
  },
  {
    key: "content",
    q: "What do you mostly post?",
    options: [
      ["guitar", "Guitar / instrumental"],
      ["singing", "Singing covers"],
      ["originals", "Original songs"],
      ["other", "Something else"],
    ],
  },
] as const;

const LOCKED = [
  ["Tomorrow", "Your hook score: the first 3 seconds"],
  ["Day 2", "Your Reel DNA: what your winners share"],
  ["Day 3", "Your best time to post"],
  ["After your next Reel", "Did the fix work? Your 72-hour verdict"],
];

function FirstSession() {
  const win = useQuery({
    queryKey: ["ig-first-win"],
    queryFn: getMyFirstWin,
    refetchInterval: (q) => (q.state.data?.ready ? false : 5000),
  });
  const [step, setStep] = useState<Step>("reading");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const synced = useRef(false);

  // First visit right after connecting: Reels aren't synced yet, so pull them now.
  useEffect(() => {
    if (win.data && !win.data.ready && !synced.current) {
      synced.current = true;
      syncMyReels().catch((e: Error) => toast(e.message));
    }
  }, [win.data]);

  const answered = QUESTIONS.every((q) => answers[q.key]);
  const ready = !!win.data?.ready;

  useEffect(() => {
    if (step === "reading" && ready && answered) {
      void saveOnboarding(answers.goal ?? "", answers.shoots ?? "", answers.content ?? "").catch(() => undefined);
      setStep("reveal");
    }
  }, [step, ready, answered, answers]);

  if (win.isPending) {
    return (
      <Shell>
        <Loader2 className="mx-auto mt-24 size-8 animate-spin text-muted-foreground" aria-hidden />
      </Shell>
    );
  }
  if (!win.data) {
    return (
      <Shell>
        <p className="mt-20 text-center text-[15px]">Connect your Instagram first.</p>
        <Link to="/connect" className={`${igButton} mt-4`}>
          Connect Instagram
        </Link>
      </Shell>
    );
  }

  const d = win.data;
  return (
    <Shell>
      {step === "reading" && <Reading d={d} answers={answers} setAnswers={setAnswers} />}
      {step === "reveal" && <Reveal d={d} next={() => setStep("weak")} />}
      {step === "weak" && <Weak d={d} next={() => setStep("mission")} />}
      {step === "mission" && <Mission d={d} next={() => setStep("done")} />}
      {step === "done" && <Done d={d} />}
    </Shell>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return <main className="min-h-[100dvh] space-y-5 px-5 pb-28 pt-8">{children}</main>;
}

function Progress({ n }: { n: number }) {
  return (
    <div className="flex gap-1.5" aria-label={`Step ${n} of 3`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={`h-1 flex-1 rounded-full ${i <= n ? "bg-ig-gradient" : "bg-secondary"}`} />
      ))}
    </div>
  );
}

/** Live "reading your Reels" screen: covers flip past while three quick questions are answered. */
function Reading({ d, answers, setAnswers }: { d: IgFirstWin; answers: Record<string, string>; setAnswers: (a: Record<string, string>) => void }) {
  const covers = d.covers ?? [];
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!covers.length) return;
    const t = setInterval(() => setI((x) => (x + 1) % covers.length), 900);
    return () => clearInterval(t);
  }, [covers.length]);
  const done = Object.keys(answers).length;
  return (
    <div className="animate-rise space-y-6">
      <div className="text-center">
        <div className="relative mx-auto h-40 w-28 overflow-hidden rounded-2xl bg-secondary shadow-ig">
          {covers.length ? <img key={i} src={covers[i]} alt="" className="size-full animate-rise object-cover" /> : <div className="size-full animate-pulse bg-ig-gradient opacity-40" />}
        </div>
        <p className="mt-4 text-[20px] font-extrabold">{d.ready ? "Your Reels are read" : "Reading your Reels…"}</p>
        <p className="mt-1 text-[14px] text-muted-foreground">
          {d.ready ? `${d.reels_analysed ?? 0} Reels, with the stats only you can see.` : "Skip rate, watch time and shares for each one. This takes about a minute."}
        </p>
      </div>
      <div className="space-y-5 rounded-2xl border border-border bg-card p-4">
        <p className="text-[13px] font-bold text-muted-foreground">While we read: 3 quick taps ({done}/3)</p>
        {QUESTIONS.map((q) => (
          <div key={q.key}>
            <p className="text-[15px] font-extrabold">{q.q}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {q.options.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={answers[q.key] === value}
                  onClick={() => setAnswers({ ...answers, [q.key]: value })}
                  className={`${chipBase} ${answers[q.key] === value ? chipOn : chipOff}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      {done === 3 && !d.ready ? (
        <p className="flex items-center justify-center gap-2 text-[13px] text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Almost there…
        </p>
      ) : null}
    </div>
  );
}

function ReelThumb({ src, label }: { src: string | null | undefined; label: string }) {
  return (
    <div className="relative mx-auto h-64 w-40 overflow-hidden rounded-2xl bg-secondary shadow-ig">
      {src ? <img src={src} alt="" className="size-full object-cover" /> : null}
      <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[12px] font-bold text-white tabular-nums">{label}</span>
    </div>
  );
}

function Reveal({ d, next }: { d: IgFirstWin; next: () => void }) {
  const b = d.best;
  return (
    <div className="animate-rise space-y-5">
      <Progress n={1} />
      <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-primary-strong">
        <Sparkles className="size-4" aria-hidden /> Your best Reel
      </p>
      <ReelThumb src={b?.thumbnail_url} label={`${fmtCount(b?.views)} views`} />
      <div className="text-center">
        <p className="text-[24px] font-extrabold leading-tight">{fmtReach(b?.x_usual)} your usual views</p>
        <p className="mt-1 line-clamp-1 text-[13px] text-muted-foreground">{b?.caption}</p>
      </div>
      {d.reason ? (
        <div className="rounded-2xl bg-ig-gradient p-4 text-primary-foreground">
          <p className="text-[11px] font-bold uppercase tracking-wider opacity-90">Why it won</p>
          <p className="mt-1 text-[18px] font-extrabold leading-snug">{d.reason.headline}</p>
          <p className="mt-1 text-[14px] opacity-95">
            {d.reason.stat} · {d.reason.vs}
          </p>
        </div>
      ) : null}
      <button type="button" onClick={next} className={igButton}>
        What's holding the rest back? <ArrowRight className="size-5" aria-hidden />
      </button>
    </div>
  );
}

function Weak({ d, next }: { d: IgFirstWin; next: () => void }) {
  const w = d.weakest;
  return (
    <div className="animate-rise space-y-5">
      <Progress n={2} />
      <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-muted-foreground">
        <TrendingDown className="size-4" aria-hidden /> Your biggest leak
      </p>
      <p className="text-[22px] font-extrabold leading-tight">{d.weak_spot?.headline}</p>
      {d.weak_spot?.detail ? <p className="text-[15px] text-muted-foreground">{d.weak_spot.detail}</p> : null}
      {w ? (
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
          <div className="h-24 w-16 shrink-0 overflow-hidden rounded-xl bg-secondary">{w.thumbnail_url ? <img src={w.thumbnail_url} alt="" className="size-full object-cover" /> : null}</div>
          <div className="min-w-0">
            <p className="text-[12px] font-bold text-muted-foreground">Example: your toughest Reel</p>
            <p className="line-clamp-1 text-[13px]">{w.caption}</p>
            <p className="mt-1 text-[14px] font-extrabold tabular-nums">
              {w.skip == null ? "—" : `${Math.round(w.skip)}%`} skipped · {fmtCount(w.views)} views
            </p>
          </div>
        </div>
      ) : null}
      <button type="button" onClick={next} className={igButton}>
        Show me the fix <ArrowRight className="size-5" aria-hidden />
      </button>
    </div>
  );
}

function Mission({ d, next }: { d: IgFirstWin; next: () => void }) {
  const [busy, setBusy] = useState(false);
  const m = d.mission;
  const accept = async () => {
    if (!m) return next();
    setBusy(true);
    try {
      await acceptMission("first_win", m.title, m.detail, d.best?.ig_media_id ?? null);
      next();
    } catch (e) {
      toast((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="animate-rise space-y-5">
      <Progress n={3} />
      <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-primary-strong">
        <Target className="size-4" aria-hidden /> Your first mission
      </p>
      <div className="rounded-2xl bg-ink p-5 text-ink-foreground">
        <p className="text-[22px] font-extrabold leading-tight">{m?.title}</p>
        <p className="mt-2 text-[15px] text-ink-muted">{m?.detail}</p>
      </div>
      <p className="text-[14px] text-muted-foreground">Post your next Reel this way. 72 hours later, we'll show you whether it beat your usual.</p>
      <button type="button" onClick={() => void accept()} disabled={busy} className={igButton}>
        {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Check className="size-5" aria-hidden />} I'll try it
      </button>
      <button type="button" onClick={next} className={secondaryButton}>
        Maybe later
      </button>
    </div>
  );
}

function Done({ d }: { d: IgFirstWin }) {
  return (
    <div className="animate-rise space-y-5">
      <div className="text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-ig-gradient text-primary-foreground">
          <Check className="size-7" aria-hidden />
        </span>
        <p className="mt-3 text-[22px] font-extrabold">You're set, @{d.creator?.username}</p>
        <p className="mt-1 text-[14px] text-muted-foreground">New insights unlock over the next few days.</p>
      </div>
      <ul className="space-y-2">
        {LOCKED.map(([when, what]) => (
          <li key={what} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary">
              <Lock className="size-4 text-muted-foreground" aria-hidden />
            </span>
            <div>
              <p className="text-[12px] font-bold text-primary-strong">{when}</p>
              <p className="text-[14px] font-semibold">{what}</p>
            </div>
          </li>
        ))}
      </ul>
      <Link to="/connect" className={secondaryButton}>
        See your full report
      </Link>
    </div>
  );
}
