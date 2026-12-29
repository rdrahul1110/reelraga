import { useEffect, useRef, useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check, Loader2, Lock, Sparkles, Target, TrendingDown } from "lucide-react";
import { toast } from "sonner";
import { igButton, secondaryButton, chipBase, chipOn, chipOff } from "@/components/app/ui-classes";
import { ReelDnaCard } from "@/components/app/ReelDnaCard";
import { fmtCount, fmtPercent, fmtReach } from "@/lib/format";
import { acceptMission, getMyFirstWin, missionSteps, saveOnboarding, syncMyReels, type IgFirstWin } from "@/lib/igAuth";

export const Route = createFileRoute("/connect/me")({
  head: () => ({ meta: [{ title: "Your first insight — Riyaz.ai" }] }),
  component: FirstSession,
});

type Step = "reading" | "story";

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
  ["Day 2", "Creators like you vs you: this week's playbook"],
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
      void saveOnboarding(answers["goal"] ?? "", answers["shoots"] ?? "", answers["content"] ?? "").catch(() => undefined);
      setStep("story");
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
      {step === "story" && <Story d={d} />}
    </Shell>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return <main className="min-h-[100dvh] space-y-5 px-5 pb-28 pt-8">{children}</main>;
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


/** Reveals one part at a time on the same screen: best Reel, then the leak, then the mission. */
function Story({ d }: { d: IgFirstWin }) {
  const [shown, setShown] = useState(1);
  const refs = [useRef<HTMLElement>(null), useRef<HTMLElement>(null), useRef<HTMLElement>(null), useRef<HTMLElement>(null)];
  const reveal = (n: number) => {
    setShown(n);
    // wait for the new part to render, then bring it into view
    setTimeout(() => refs[n - 1]?.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };
  return (
    <div className="space-y-8">
      <section ref={refs[0]} className="animate-rise scroll-mt-4">
        <BestReel d={d} />
        {shown === 1 ? (
          <button type="button" onClick={() => reveal(2)} className={`${igButton} mt-5`}>
            What's holding the rest back? <ArrowRight className="size-5" aria-hidden />
          </button>
        ) : null}
      </section>
      {shown >= 2 ? (
        <section ref={refs[1]} className="animate-rise scroll-mt-4">
          <Leak d={d} />
          {shown === 2 ? (
            <button type="button" onClick={() => reveal(3)} className={`${igButton} mt-5`}>
              Show me the fix <ArrowRight className="size-5" aria-hidden />
            </button>
          ) : null}
        </section>
      ) : null}
      {shown >= 3 ? (
        <section ref={refs[2]} className="animate-rise scroll-mt-4">
          <Mission d={d} onDone={() => reveal(4)} done={shown >= 4} />
        </section>
      ) : null}
      {shown >= 4 ? (
        <section ref={refs[3]} className="animate-rise scroll-mt-4">
          <Done d={d} />
        </section>
      ) : null}
    </div>
  );
}

function Label({ icon: Icon, children, muted }: { icon: typeof Sparkles; children: ReactNode; muted?: boolean }) {
  return (
    <p className={`flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider ${muted ? "text-muted-foreground" : "text-primary-strong"}`}>
      <Icon className="size-4" aria-hidden /> {children}
    </p>
  );
}

function Thumb({ src, label, className = "h-64 w-40" }: { src: string | null | undefined; label?: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-secondary shadow-ig ${className}`}>
      {src ? <img src={src} alt="" className="size-full object-cover" /> : null}
      {label ? (
        <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[12px] font-bold text-white tabular-nums">{label}</span>
      ) : null}
    </div>
  );
}

function BestReel({ d }: { d: IgFirstWin }) {
  const b = d.best;
  const shared = d.top3_shared ?? [];
  return (
    <div className="space-y-4">
      <Label icon={Sparkles}>Your best Reel</Label>
      <Thumb src={b?.thumbnail_url} label={`${fmtCount(b?.views)} views`} className="mx-auto h-64 w-40" />
      <p className="text-center text-[24px] font-extrabold leading-tight">{fmtReach(b?.x_usual)} your usual views</p>

      {d.best_why ? (
        <div className="rounded-2xl bg-ig-gradient p-4 text-primary-foreground">
          <p className="text-[11px] font-bold uppercase tracking-wider opacity-90">Why it worked</p>
          <p className="mt-1 text-[17px] font-extrabold leading-snug">You played {d.best_why}.</p>
          {d.best_hook_line ? <p className="mt-2 rounded-xl bg-white/15 px-3 py-2 text-[14px] italic">"{d.best_hook_line}"</p> : null}
        </div>
      ) : null}

      {shared.length >= 2 ? (
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-[13px] font-bold text-muted-foreground">It's a pattern, not luck</p>
          <p className="mt-1 text-[15px] font-semibold">Your top 3 Reels all share:</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {shared.map((t) => (
              <span key={t} className="rounded-full bg-primary-soft px-2.5 py-1 text-[13px] font-bold text-primary-strong">
                {t}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {d.reach_x_followers != null && d.reach_x_followers > 1 ? (
        <p className="rounded-2xl bg-secondary p-4 text-[14px]">
          <b>What it did for you:</b> people sent it to friends {fmtReach(d.best_shares_x)} more than your other Reels, so it reached{" "}
          <b className="tabular-nums">{fmtCount(b?.reach)}</b> people, <b>{fmtReach(d.reach_x_followers)} your followers</b>. Shares are how new people find you.
        </p>
      ) : null}
    </div>
  );
}

function Leak({ d }: { d: IgFirstWin }) {
  const k = d.leak;
  const causes = (k?.causes ?? []).slice(0, 3);
  return (
    <div className="space-y-4">
      <Label icon={TrendingDown} muted>
        Your biggest leak
      </Label>
      <p className="text-[22px] font-extrabold leading-tight">{k?.headline ?? "Viewers leave early"}</p>
      <p className="text-[14px] text-muted-foreground">
        Your usual Reel loses <b className="text-foreground">{fmtPercent(k?.usual_skip)}</b> of viewers in the first 3 seconds. Here's what makes the difference in your own Reels:
      </p>

      {causes.length ? (
        <ul className="space-y-2">
          {causes.map((c) => (
            <li key={c.win} className="rounded-2xl border border-border bg-card p-3.5">
              <div className="flex items-center justify-between gap-3 text-[14px]">
                <span className="font-bold">{c.win}</span>
                <span className="font-extrabold tabular-nums text-opportunity-strong">{fmtPercent(c.win_skip)} leave</span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-3 text-[14px] text-muted-foreground">
                <span>{c.lose}</span>
                <span className="font-extrabold tabular-nums">{fmtPercent(c.lose_skip)} leave</span>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Thumb src={d.best?.thumbnail_url} className="h-44 w-full" label={`${fmtPercent(d.best?.skip)} left`} />
          <p className="mt-1.5 text-center text-[12px] font-bold text-opportunity-strong">Kept people</p>
        </div>
        <div>
          <Thumb src={d.weakest?.thumbnail_url} className="h-44 w-full" label={`${fmtPercent(d.weakest?.skip)} left`} />
          <p className="mt-1.5 text-center text-[12px] font-bold text-muted-foreground">Lost people</p>
        </div>
      </div>

      {k?.cost ? (
        <p className="rounded-2xl bg-ink p-4 text-[14px] text-ink-foreground">
          <b>What it's costing you:</b> Reels {k.cost.win.toLowerCase().replace(/^opening/, "that open")} average{" "}
          <b className="tabular-nums">{fmtCount(k.cost.win_views)}</b> views, vs <b className="tabular-nums">{fmtCount(k.cost.lose_views)}</b> when{" "}
          {k.cost.lose.toLowerCase().replace(/^starting/, "you start")}. That's {fmtReach(k.cost.lift)} more, every Reel.
        </p>
      ) : null}
    </div>
  );
}

function Mission({ d, onDone, done }: { d: IgFirstWin; onDone: () => void; done: boolean }) {
  const [busy, setBusy] = useState(false);
  const steps = missionSteps(d.mission?.items);
  const accept = async () => {
    setBusy(true);
    try {
      const detail = steps.map((s) => s.text).join(" · ");
      await acceptMission("first_win", d.mission?.title ?? "Your next Reel", detail, d.best?.ig_media_id ?? null);
      onDone();
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <Label icon={Target}>Your next Reel</Label>
      <p className="text-[22px] font-extrabold leading-tight">Shoot it like your winners</p>
      <ol className="space-y-2">
        {steps.map((s, i) => (
          <li key={s.text} className="flex gap-3 rounded-2xl border border-border bg-card p-3.5">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ig-gradient text-[13px] font-extrabold text-primary-foreground">{i + 1}</span>
            <div className="min-w-0">
              <p className="text-[15px] font-bold leading-snug">{s.text}</p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                {s.area === "peer" ? "From creators like you: " : "In your Reels: "}
                {s.why}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {d.mission?.target_skip ? (
        <p className="rounded-2xl bg-secondary p-3.5 text-[14px]">
          <b>Target:</b> fewer than <b className="tabular-nums">{fmtPercent(d.mission.target_skip)}</b> of viewers leaving in the first 3 seconds (your usual is{" "}
          {fmtPercent(d.leak?.usual_skip)}). We'll check 72 hours after you post.
        </p>
      ) : null}
      {done ? null : (
        <div className="grid gap-2">
          <button type="button" onClick={() => void accept()} disabled={busy} className={igButton}>
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Check className="size-5" aria-hidden />} I'll shoot this next
          </button>
          <button type="button" onClick={onDone} className={secondaryButton}>
            Maybe later
          </button>
        </div>
      )}
    </div>
  );
}

function Done({ d }: { d: IgFirstWin }) {
  return (
    <div className="space-y-4">
      <div className="text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-ig-gradient text-primary-foreground">
          <Check className="size-7" aria-hidden />
        </span>
        <p className="mt-3 text-[22px] font-extrabold">You're set, @{d.creator?.username}</p>
        <p className="mt-1 text-[14px] text-muted-foreground">New insights unlock over the next few days.</p>
      </div>
      <ReelDnaCard d={d} />
      <div className="grid gap-2">
        <Link to="/connect/playbook" className={igButton}>
          See what creators like you do differently
        </Link>
        <Link to="/connect/twins" className={secondaryButton}>
          Your Reels vs their twin breakouts
        </Link>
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
