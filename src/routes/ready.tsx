import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ClipboardCopy } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app/AppHeader";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { useCopy } from "@/hooks/use-copy";
import { buildPlan, DEFAULT_BENCHMARK } from "@/lib/discovery";
import { actions, useAppState } from "@/lib/store";

export const Route = createFileRoute("/ready")({
  head: () => ({
    meta: [
      { title: "Ready to shoot — ReelRaga" },
      { name: "description", content: "Your pocket shoot card: hook, twist, target length and caption, ready to record." },
      { property: "og:title", content: "Ready to shoot — ReelRaga" },
      { property: "og:description", content: "You don't need a studio for this one." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReadyScreen,
});

function ReadyScreen() {
  const { niche, benchmark, choices } = useAppState();
  const b = benchmark ?? DEFAULT_BENCHMARK;
  const plan = buildPlan(niche, b);
  const choice = choices[niche.genre];
  const hook = plan.hooks.find((h) => h.id === choice?.hookId) ?? plan.hooks[0];
  const twist = plan.twists.find((t) => t.id === choice?.twistId) ?? plan.twists[0];
  const { copy, copiedKey } = useCopy();
  const copied = copiedKey === "all";

  const openInstagram = () => {
    const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
    window.open(mobile ? "instagram://camera" : "https://www.instagram.com/", "_blank");
    if (!mobile) {
      toast("Record on your phone", {
        description: "On mobile this opens the Instagram camera — tap ＋ → Reel and use your hook.",
      });
    }
  };

  return (
    <>
      <AppHeader step={4} back />
      <main className="space-y-5 px-4 pb-10 pt-5">
        <section className="rounded-2xl bg-ig-gradient p-[1.5px] shadow-ig">
          <div className="rounded-[calc(var(--radius)+6.5px)] bg-ink p-5 text-ink-foreground">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">You're ready</p>
            <h1 className="mt-1 text-[24px] font-extrabold leading-tight tracking-tight">
              You don't need a studio for this one.
            </h1>
            <ul className="mt-4 space-y-3.5">
              {plan.proofs.map((p) => (
                <li key={p.title} className="grid grid-cols-[24px_minmax(0,1fr)] gap-3">
                  <span className="grid size-6 place-items-center rounded-full bg-ig-gradient">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold">{p.title}</p>
                    <p className="text-[13px] leading-snug text-ink-muted">{p.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-[15px] font-bold">Your Pocket Shoot Card</h2>
          </div>
          <dl className="divide-y divide-border">
            <div className="px-4 py-3">
              <dt className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">0–3s Hook</dt>
              <dd className="mt-0.5 text-[15px] font-bold">{hook ? `Hook ${hook.letter}: ${hook.name}` : "—"}</dd>
              {hook && <dd className="text-[13px] text-muted-foreground">{hook.how}</dd>}
            </div>
            <div className="px-4 py-3">
              <dt className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Twist</dt>
              <dd className="mt-0.5 text-[15px] font-bold">{twist?.title ?? "—"}</dd>
            </div>
            <div className="px-4 py-3">
              <dt className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Target Length</dt>
              <dd className="mt-1">
                <span className="rounded-full bg-secondary px-3 py-1 text-[13px] font-bold tabular-nums">{plan.lengthRange}</span>
              </dd>
            </div>
            <div className="px-4 py-3">
              <dt className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Caption & Hashtags</dt>
              <dd className="mt-0.5 text-[14px]">{plan.caption}</dd>
              <dd className="mt-1 text-[13px] text-primary">{plan.hashtags.join(" ")}</dd>
            </div>
          </dl>
          <div className="p-3">
            <button
              type="button"
              onClick={() => copy("all", `${plan.caption}\n\n${plan.hashtags.join(" ")}`)}
              className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg text-[14px] font-semibold transition-all active:scale-[0.98] ${copied ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}
            >
              {copied ? <Check className="size-4" /> : <ClipboardCopy className="size-4" />}
              {copied ? "Copied!" : "📋 Copy Caption & Hashtags"}
            </button>
          </div>
        </section>

        <section className="space-y-2">
          <button type="button" onClick={openInstagram} className={igButton}>
            🎬 Open Instagram & Record
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={secondaryButton}
              onClick={() => {
                if (!hook || !twist) return;
                const added = actions.savePlan(niche, hook.id, twist.id);
                toast.success(added ? "Saved to My Ideas" : "Already in My Ideas");
              }}
            >
              Save to My Ideas
            </button>
            <Link to="/plan" className={secondaryButton}>
              ← Tweak Plan
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
