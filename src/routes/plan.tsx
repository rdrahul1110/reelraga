import type { ReactNode } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check, Clock, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app/AppHeader";
import { BottomDock } from "@/components/app/BottomDock";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { ReelThumb } from "@/components/reel/ReelThumb";
import { useCopy } from "@/hooks/use-copy";
import { buildPlan, DEFAULT_BENCHMARK, findVideo, fmtOutlier, genreLabel, styleShort } from "@/lib/discovery";
import { useUserPrefs } from "@/lib/prefs";
import { actions, useAppState } from "@/lib/store";

export const Route = createFileRoute("/plan")({
  head: () => ({
    meta: [
      { title: "Your shoot plan — ReelRaga" },
      { name: "description", content: "Pick a 3-second hook and a twist, then shoot with a ready caption, hashtags and posting window." },
      { property: "og:title", content: "Your shoot plan — ReelRaga" },
      { property: "og:description", content: "A shoot-ready video plan built from winning Reels in your niche." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlanScreen,
});

function SelectCard({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: ReactNode; label: string }) {
  return (
    <div
      role="radio"
      tabIndex={0}
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      className={`cursor-pointer rounded-xl p-[2px] transition-transform active:scale-[0.98] ${on ? "bg-ig-gradient shadow-ig" : "bg-border"}`}
    >
      <div className="relative h-full rounded-[10px] bg-card p-3.5">
        {on && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-ig-gradient px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
            Selected ✓
          </span>
        )}
        {children}
      </div>
    </div>
  );
}

function PlanScreen() {
  const navigate = useNavigate();
  const { niche, benchmark, choices } = useAppState();
  const b = benchmark ?? DEFAULT_BENCHMARK;
  const plan = buildPlan(niche, b);
  const choice = choices[niche.genre];
  const hookId = choice?.hookId ?? plan.hooks[0]?.id ?? "";
  const twistId = choice?.twistId ?? plan.twists[0]?.id ?? "";
  const { copy, copiedKey } = useCopy();
  const { artists } = useUserPrefs();

  const pick = (next: { hookId?: string; twistId?: string }) =>
    actions.setChoice(niche.genre, { hookId: next.hookId ?? hookId, twistId: next.twistId ?? twistId });

  const savePlan = () => {
    pick({});
    const added = actions.savePlan(niche, hookId, twistId);
    toast.success(added ? "Plan saved" : "Already in Saved", { description: "Find it in the Saved tab." });
  };

  return (
    <>
      <AppHeader step={3} back />
      <main className="space-y-7 pb-44 pt-5">
        <section className="px-4">
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">Your Shoot Plan</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="rounded-full bg-secondary px-3 py-1 text-[12px] font-semibold">
              {genreLabel(niche.genre)} · {niche.subStyles.map(styleShort).join(" + ")}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-[12px] font-semibold">
              {b.setup === "phone" ? "📱 Phone-Ready" : "🎙️ Mic-Ready"} · <Clock className="size-3" /> ~{plan.shootMinutes} min
            </span>
          </div>
        </section>

        <section className="px-4" aria-label="Artists you can cover">
          {artists.length > 0 ? (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-[13px] font-bold">Artists you can cover</h2>
                <Link to="/onboarding" search={{ next: "plan" }} className="text-[12px] font-semibold text-primary">
                  Edit
                </Link>
              </div>
              <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4">
                {artists.map((a) => (
                  <span
                    key={a}
                    className="shrink-0 rounded-full border border-border bg-card px-3 py-1 text-[12px] font-semibold"
                  >
                    🎤 {a}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <Link
              to="/onboarding"
              search={{ next: "plan" }}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-3 py-1 text-[12px] font-semibold text-muted-foreground active:scale-[0.98]"
            >
              + Add artists you cover
            </Link>
          )}
        </section>

        <section className="space-y-3">
          <div className="px-4">
            <h2 className="text-[17px] font-bold">First 3 Seconds</h2>
            <p className="text-[13px] text-muted-foreground">Pick your starter hook. Swipe for more →</p>
          </div>
          <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1" role="radiogroup" aria-label="Hooks">
            {plan.hooks.map((h) => {
              const ex = findVideo(h.example_video_id);
              return (
                <div key={h.id} className="w-[78%] shrink-0 snap-center">
                  <SelectCard on={h.id === hookId} onClick={() => pick({ hookId: h.id })} label={`Hook ${h.letter}: ${h.name}`}>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Hook {h.letter}</p>
                    <p className="mt-0.5 text-[17px] font-extrabold">{h.name}</p>
                    <p className="mt-2 text-[13px] leading-snug text-foreground">{h.how}</p>
                    {ex && (
                      <a
                        href={ex.permalink}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-primary"
                      >
                        Watch Example ↗ <span className="font-normal text-muted-foreground">@{ex.handle}</span>
                      </a>
                    )}
                  </SelectCard>
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-3 px-4">
          <div>
            <h2 className="text-[17px] font-bold">Make It Yours</h2>
            <p className="text-[13px] text-muted-foreground">Low-competition angles in this niche. Pick one twist.</p>
          </div>
          <div className="grid gap-2.5" role="radiogroup" aria-label="Twists">
            {plan.twists.map((t) => (
              <SelectCard key={t.id} on={t.id === twistId} onClick={() => pick({ twistId: t.id })} label={t.title}>
                <span className="inline-block rounded-full bg-opportunity-soft px-2 py-0.5 text-[11px] font-semibold text-opportunity">
                  {t.badge}
                </span>
                <p className="mt-1.5 pr-20 text-[15px] font-bold leading-snug">{t.title}</p>
                <p className="mt-1 text-[13px] text-muted-foreground">{t.why}</p>
              </SelectCard>
            ))}
          </div>
        </section>

        <section className="px-4">
          <h2 className="mb-3 text-[17px] font-bold">Quick-Start Blueprint</h2>
          <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            <div className="p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Framing & Setup</p>
              <p className="mt-1 text-[14px] leading-snug">{plan.framing}</p>
            </div>
            <div className="grid grid-cols-2 divide-x divide-border">
              <div className="p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Sweet-Spot Length</p>
                <span className="mt-1.5 inline-block rounded-full bg-ig-gradient px-3 py-1 text-[13px] font-bold tabular-nums text-primary-foreground">
                  {plan.lengthRange}
                </span>
              </div>
              <div className="p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Best Posting Window</p>
                <p className="mt-1.5 text-[13px] font-semibold tabular-nums">{plan.postingWindow}</p>
              </div>
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Caption Starter</p>
                <CopyBtn copied={copiedKey === "caption"} onClick={() => copy("caption", plan.caption)} />
              </div>
              <p className="mt-1 text-[14px] leading-snug">{plan.caption}</p>
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Hashtag Set</p>
                <CopyBtn copied={copiedKey === "tags"} onClick={() => copy("tags", plan.hashtags.join(" "))} />
              </div>
              <p className="mt-1 text-[14px] font-medium leading-relaxed text-primary">{plan.hashtags.join(" ")}</p>
            </div>
            <div className="p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Built from these winners</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {plan.references.map((v) => (
                  <a key={v.id} href={v.permalink} target="_blank" rel="noreferrer" className="block active:scale-[0.98]">
                    <ReelThumb video={v} className="w-full" />
                    <p className="mt-1 truncate text-[11px] font-semibold">@{v.handle}</p>
                    <p className="text-[11px] font-bold tabular-nums">🔥 {fmtOutlier(v.outlier_score)}</p>
                  </a>
                ))}
              </div>
            </div>
          </div>
          <p className="mt-3 flex items-center gap-1 text-[12px] text-muted-foreground">
            <ExternalLink className="size-3" /> Want different winners?{" "}
            <Link to="/feed" className="font-semibold text-primary">
              Back to feed
            </Link>
          </p>
        </section>
      </main>

      <BottomDock>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
          <button type="button" onClick={savePlan} className={secondaryButton}>
            Save Plan
          </button>
          <button
            type="button"
            onClick={() => {
              pick({});
              navigate({ to: "/ready" });
            }}
            className={igButton}
          >
            I'm Ready — Let's Shoot →
          </button>
        </div>
      </BottomDock>
    </>
  );
}

function CopyBtn({ copied, onClick }: { copied: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-semibold transition-colors active:scale-95 ${copied ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}
