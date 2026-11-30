import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { ReelCard } from "@/components/reel/ReelCard";
import { NICHE_PLANS } from "@/data/mockData";
import { DEFAULT_BENCHMARK, findVideo, nicheSummary, userTier } from "@/lib/discovery";
import { actions, useAppState, type SavedPlan } from "@/lib/store";

export const Route = createFileRoute("/saved")({
  validateSearch: (s: Record<string, unknown>): { tab?: "plans" } => (s["tab"] === "plans" ? { tab: "plans" } : {}),
  head: () => ({
    meta: [
      { title: "Saved — ReelRaga" },
      { name: "description", content: "Your bookmarked Reels and saved shoot plans." },
      { property: "og:title", content: "Saved — ReelRaga" },
      { property: "og:description", content: "Your bookmarked Reels and saved shoot plans." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SavedScreen,
});

function SavedScreen() {
  const { tab } = Route.useSearch();
  const { savedReelIds, savedPlans, benchmark } = useAppState();
  const tier = userTier(benchmark ?? DEFAULT_BENCHMARK);
  const reels = savedReelIds.map(findVideo).filter((v) => v !== undefined);
  const onPlans = tab === "plans";

  const seg = (active: boolean) =>
    `flex-1 rounded-md py-2 text-center text-[13px] font-semibold transition-all ${active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`;

  return (
    <>
      <AppHeader title="Saved">
        <div className="px-4 pb-2.5 pt-0.5">
          <div className="flex gap-1 rounded-lg bg-secondary p-1">
            <Link to="/saved" search={{}} replace className={seg(!onPlans)}>
              Saved Reels · {reels.length}
            </Link>
            <Link to="/saved" search={{ tab: "plans" }} replace className={seg(onPlans)}>
              Saved Plans · {savedPlans.length}
            </Link>
          </div>
        </div>
      </AppHeader>
      <main className="space-y-3 px-4 pb-10 pt-4">
        {!onPlans &&
          (reels.length === 0 ? (
            <Empty title="No saved Reels yet" body="Tap the heart on any Reel in your feed to keep it here." cta="Find Reels" />
          ) : (
            reels.map((v) => <ReelCard key={v.id} video={v} tier={tier} />)
          ))}
        {onPlans &&
          (savedPlans.length === 0 ? (
            <Empty title="No saved plans yet" body="Build a shoot plan and tap Save Plan to come back to it anytime." cta="Build a plan" />
          ) : (
            savedPlans.map((p) => <PlanRow key={p.id} plan={p} />)
          ))}
      </main>
    </>
  );
}

function PlanRow({ plan }: { plan: SavedPlan }) {
  const navigate = useNavigate();
  const np = NICHE_PLANS[plan.niche.genre];
  const hook = np.hooks.find((h) => h.id === plan.hookId);
  const twist = np.twists.find((t) => t.id === plan.twistId);
  const open = (to: "/plan" | "/ready") => {
    actions.setNiche(plan.niche);
    actions.setChoice(plan.niche.genre, { hookId: plan.hookId, twistId: plan.twistId });
    navigate({ to });
  };
  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="truncate text-[12px] font-semibold text-muted-foreground">{nicheSummary(plan.niche)}</p>
          <p className="mt-1 text-[15px] font-bold">{hook ? `Hook ${hook.letter}: ${hook.name}` : "Shoot plan"}</p>
          {twist && <p className="text-[13px] text-muted-foreground">+ {twist.title}</p>}
        </div>
        <button
          type="button"
          aria-label="Delete plan"
          onClick={() => actions.removePlan(plan.id)}
          className="grid size-8 place-items-center rounded-full text-muted-foreground active:scale-90"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => open("/plan")} className="h-10 rounded-lg bg-secondary text-[13px] font-semibold active:scale-[0.98]">
          Open Plan
        </button>
        <button type="button" onClick={() => open("/ready")} className="h-10 rounded-lg bg-ig-gradient text-[13px] font-semibold text-primary-foreground active:scale-[0.98]">
          Shoot Card →
        </button>
      </div>
    </article>
  );
}

function Empty({ title, body, cta }: { title: string; body: string; cta: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
      <p className="text-[15px] font-bold">{title}</p>
      <p className="mt-1 text-[13px] text-muted-foreground">{body}</p>
      <Link to="/" className="mt-4 inline-block text-[13px] font-semibold text-primary">
        {cta} →
      </Link>
    </div>
  );
}
