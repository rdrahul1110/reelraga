import { useEffect } from "react";
import { createFileRoute, useHydrated, useNavigate } from "@tanstack/react-router";
import { AppHeader } from "@/components/app/AppHeader";
import { CardSkeletons } from "@/components/app/States";
import { ScriptFlow } from "@/components/script/ScriptFlow";
import { appNiche, startAnswersStore } from "@/lib/landing";
import { useLocal, useProfile } from "@/lib/local";
import { flowsStore, freshFlow, type FlowNiche } from "@/lib/scriptFlow";

export const Route = createFileRoute("/script/new")({
  validateSearch: (s: Record<string, unknown>): { k?: string; about?: string } => ({
    ...(typeof s["k"] === "string" && /^own-\d+$/.test(s["k"]) ? { k: s["k"] } : {}),
    // a kind of Reel we don't study yet, like "poetry"
    ...(typeof s["about"] === "string" && /^[a-z ]{3,24}$/.test(s["about"]) ? { about: s["about"] } : {}),
  }),
  head: () => ({ meta: [{ title: "Your script · Riyaz" }] }),
  component: NewScript,
});

/** The same script screens with no Reel behind them. The draft lives under "new" (or "new-other") until it is saved, then gets its own name. */
function NewScript() {
  const { k, about } = Route.useSearch();
  const key = k ?? (about ? "new-other" : "new");
  const navigate = useNavigate();
  const hydrated = useHydrated();
  const answers = useLocal(startAnswersStore);
  const profile = useProfile();
  const flow = useLocal(flowsStore)[key];
  const niche: FlowNiche = about ? "other" : (appNiche(answers, profile) ?? "singing");

  useEffect(() => {
    if (!hydrated) return;
    const now = flowsStore.get()[key];
    // an empty draft follows the niche the person has picked since
    if (!now || (!k && (now.niche !== niche || now.about !== about) && !now.thought.trim() && !now.tip)) flowsStore.update((m) => ({ ...m, [key]: freshFlow(niche, about ? { about } : {}) }));
  }, [hydrated, key, k, niche, about]);

  const written = !k && Boolean(flow?.script);
  useEffect(() => {
    if (!written) return;
    const own = `own-${Date.now()}`;
    flowsStore.update(({ [key]: draft, ...rest }) => (draft ? { ...rest, [own]: draft } : rest));
    void navigate({ to: "/script/new", search: { k: own }, replace: true });
  }, [written, key, navigate]);

  return (
    <>
      <AppHeader back title="Your script" />
      {hydrated && flow ? (
        <ScriptFlow key={key} flowKey={key} flow={flow} />
      ) : (
        <main className="px-4 pt-4"><CardSkeletons count={2} /></main>
      )}
    </>
  );
}
