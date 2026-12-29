import { useEffect } from "react";
import { createFileRoute, useHydrated, useNavigate } from "@tanstack/react-router";
import { AppHeader } from "@/components/app/AppHeader";
import { CardSkeletons } from "@/components/app/States";
import { ScriptFlow } from "@/components/script/ScriptFlow";
import { appNiche, startAnswersStore } from "@/lib/landing";
import { useLocal, useProfile } from "@/lib/local";
import { flowsStore, freshFlow, openDraft, type FlowNiche } from "@/lib/scriptFlow";

export const Route = createFileRoute("/script/new")({
  validateSearch: (s: Record<string, unknown>): { k?: string; about?: string } => ({
    ...(typeof s["k"] === "string" && /^own-\d+$/.test(s["k"]) ? { k: s["k"] } : {}),
    // a kind of Reel we don't study yet, like "poetry"
    ...(typeof s["about"] === "string" && /^[a-z ]{3,24}$/.test(s["about"]) ? { about: s["about"] } : {}),
  }),
  head: () => ({ meta: [{ title: "Your script · Riyaz" }] }),
  component: NewScript,
});

/** The same script screens with no Reel behind them. Every draft has its own key (k), so two ideas never mix. */
function NewScript() {
  const { k, about } = Route.useSearch();
  const navigate = useNavigate();
  const hydrated = useHydrated();
  const answers = useLocal(startAnswersStore);
  const profile = useProfile();
  const flow = useLocal(flowsStore)[k ?? ""];
  const niche: FlowNiche = about ? "other" : (appNiche(answers, profile) ?? "singing");

  useEffect(() => {
    if (!hydrated) return;
    if (!k) void navigate({ to: "/script/new", search: { k: openDraft(niche, about ? { about } : {}) }, replace: true });
    // a link to a draft this phone no longer has
    else if (!flowsStore.get()[k]) flowsStore.update((m) => ({ ...m, [k]: freshFlow(niche) }));
  }, [hydrated, k, niche, about, navigate]);

  return (
    <div data-no-tabs>
      <AppHeader back backTo="/ready" title="Your script" />
      {hydrated && k && flow ? (
        <ScriptFlow key={k} flowKey={k} flow={flow} />
      ) : (
        <main className="px-4 pt-4"><CardSkeletons count={2} /></main>
      )}
    </div>
  );
}
