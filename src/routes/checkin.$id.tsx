import { useState } from "react";
import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppHeader } from "@/components/app/AppHeader";
import { chipBase, chipOff, chipOn, igButton, secondaryButton } from "@/components/app/ui-classes";
import { planQuery } from "@/lib/api";
import { breakoutTarget, checkinVerdict } from "@/lib/checkin";
import { fmtCount, fmtReach } from "@/lib/format";
import { attemptsStore, checkinsStore, planPickStore, useLocal, useProfile, type Checkin } from "@/lib/local";

export const Route = createFileRoute("/checkin/$id")({
  head: () => ({
    meta: [
      { title: "Did it work? — ReelRaga" },
      { name: "description", content: "Log the views on the Reel you made and see how close it got to a breakout." },
      { property: "og:title", content: "Did it work? — ReelRaga" },
      { property: "og:description", content: "Log the views on the Reel you made and see how close it got to a breakout." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CheckinPage,
});

function CheckinPage() {
  const { id } = Route.useParams();
  const hydrated = useHydrated();
  const saved = useLocal(checkinsStore)[id];
  // Remount once the saved result is readable, so the form starts from it.
  return <CheckinForm key={hydrated ? "saved" : "blank"} id={id} initial={saved} />;
}

const CONFETTI = ["bg-ig-orange", "bg-ig-pink", "bg-ig-purple", "bg-opportunity", "bg-primary"] as const;

function Burst() {
  return (
    <span className="pointer-events-none absolute left-1/2 top-8" aria-hidden>
      {Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2;
        const dist = 70 + (i % 3) * 26;
        return (
          <span
            key={i}
            className={`absolute size-2.5 animate-confetti rounded-sm ${CONFETTI[i % CONFETTI.length] ?? "bg-primary"}`}
            style={{ ["--dx" as string]: `${Math.cos(angle) * dist}px`, ["--dy" as string]: `${Math.sin(angle) * dist}px` }}
          />
        );
      })}
    </span>
  );
}

function CheckinForm({ id, initial }: { id: string; initial: Checkin | undefined }) {
  const profile = useProfile();
  const attempt = useLocal(attemptsStore).find((a) => a.video_id === id);
  const pick = useLocal(planPickStore);
  const plan = useQuery(planQuery(profile));
  const [text, setText] = useState(initial ? String(initial.views) : "");
  const [result, setResult] = useState<number | null>(initial?.views ?? null);
  const [hook, setHook] = useState<string | undefined>(initial?.hook);

  const hookTitles = (plan.data?.hooks ?? []).slice(0, 3).map((h) => h.title);
  const titles = hookTitles.length > 0 ? hookTitles : (pick?.hook_titles ?? []);
  const target = breakoutTarget(profile);
  const views = parseInt(text, 10);
  const valid = Number.isFinite(views) && views >= 0;

  const store = (v: number, h: string | undefined) =>
    checkinsStore.update((prev) => ({ ...prev, [id]: { views: v, date: new Date().toISOString(), ...(h ? { hook: h } : {}) } }));
  const submit = () => {
    if (!valid) return;
    setResult(views);
    store(views, hook);
  };
  const pickHook = (t: string) => {
    const next = hook === t ? undefined : t;
    setHook(next);
    if (result !== null) store(result, next);
  };

  const verdict = result !== null ? checkinVerdict(result, profile) : null;
  const pct = result !== null && target ? Math.min(100, (result / target) * 100) : 0;

  return (
    <>
      <AppHeader back title="Did it work?" />
      <main className="space-y-5 px-4 pb-10 pt-5">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-tight">Did it work?</h1>
          <p className="mt-1 text-[14px] text-muted-foreground">
            {attempt ? `Your Reel like @${attempt.handle}. ` : ""}How many views does it have now?
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"
        >
          <label className="block">
            <span className="sr-only">Views on your Reel</span>
            <input
              inputMode="numeric"
              value={text}
              onChange={(e) => setText(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="Views on your Reel"
              className="h-12 w-full rounded-lg border border-input bg-card px-3 text-[18px] font-bold tabular-nums outline-hidden placeholder:text-[15px] placeholder:font-normal placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/30"
            />
          </label>
          <button type="submit" disabled={!valid} className={`${secondaryButton} disabled:opacity-50`}>
            Check
          </button>
        </form>

        {verdict && result !== null && (
          <section
            key={result}
            data-testid="verdict"
            className={`relative animate-rise rounded-2xl p-5 text-center ${verdict.kind === "breakout" ? "bg-opportunity-soft" : "border border-border bg-card"}`}
          >
            {verdict.kind === "breakout" && <Burst />}
            <p className={`text-[28px] font-extrabold leading-tight tracking-tight ${verdict.kind === "breakout" ? "text-opportunity-strong" : ""}`}>
              {verdict.kind === "breakout" && "Breakout!"}
              {verdict.kind === "multiple" && <span className="tabular-nums">{fmtReach(verdict.times)} your usual views</span>}
              {verdict.kind === "not_yet" && "Not yet — Reels can still climb"}
            </p>
            {target !== null ? (
              <>
                <div className="mt-4 h-3 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="Progress to your breakout target" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
                  <div className={`h-full rounded-full transition-[width] duration-700 ${verdict.kind === "breakout" ? "bg-opportunity-strong" : "bg-ig-gradient"}`} style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-2 text-[13px] tabular-nums text-muted-foreground">
                  {fmtCount(result)} of your {fmtCount(target)} target ({profile?.followers ? "5× your followers" : "5× your usual views"})
                </p>
              </>
            ) : (
              <p className="mt-3 text-[13px] text-muted-foreground">
                <Link to="/about" className="font-semibold text-primary-strong underline underline-offset-4">
                  Add your followers
                </Link>{" "}
                so we can set your breakout target.
              </p>
            )}
          </section>
        )}

        {titles.length > 0 && (
          <fieldset>
            <legend className="text-[14px] font-bold">Which opening did you use?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {titles.map((t) => (
                <button key={t} type="button" aria-pressed={hook === t} onClick={() => pickHook(t)} className={`${chipBase} min-h-11 text-left ${hook === t ? chipOn : chipOff}`}>
                  {t}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <Link to="/plan" className={igButton}>
          Plan my next Reel
        </Link>
      </main>
    </>
  );
}
