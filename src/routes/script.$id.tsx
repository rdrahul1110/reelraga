import { useEffect } from "react";
import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppHeader } from "@/components/app/AppHeader";
import { CardSkeletons } from "@/components/app/States";
import { secondaryButton } from "@/components/app/ui-classes";
import { ScriptFlow } from "@/components/script/ScriptFlow";
import { scriptResultsStore, useLocal } from "@/lib/local";
import { FLOW_NICHES, flowsStore, freshFlow, getScriptStart, type FlowNiche } from "@/lib/scriptFlow";

export const Route = createFileRoute("/script/$id")({
  head: () => ({ meta: [{ title: "Your script · Riyaz" }] }),
  component: ScriptPage,
});

/** The script, opened from a Reel: its idea becomes a question about you, and its order is followed quietly. */
function ScriptPage() {
  const { id } = Route.useParams();
  const hydrated = useHydrated();
  const q = useQuery({ queryKey: ["script-start", id], queryFn: () => getScriptStart(id), staleTime: 10 * 60 * 1000 });
  const flow = useLocal(flowsStore)[id];
  const d = q.data;

  useEffect(() => {
    if (!hydrated || !d?.found || flowsStore.get()[id]) return;
    const niche = FLOW_NICHES.includes(d.niche as FlowNiche) ? (d.niche as FlowNiche) : "fitness";
    // a script written with the earlier version of this page opens at the last step instead of being lost
    const old = scriptResultsStore.get()[id];
    const script = old?.result?.script;
    const start = freshFlow(niche, { video_id: id, handle: d.handle, talk: niche === "fitness" || niche === "fashion" || niche === "grwm" ? d.talking === true : false });
    flowsStore.update((m) => ({ ...m, [id]: script ? { ...start, step: 3, talk: true, thought: Object.values(old.answers).filter(Boolean).join(". ").slice(0, 600), script, board: old.board, boardFor: old.boardFor } : start }));
  }, [hydrated, d, id]);

  const gone = !flow && (q.isError || d?.found === false);

  return (
    <div data-no-tabs={gone ? undefined : ""}>
      <AppHeader back backTo="/ready" title="Your script" />
      {flow && hydrated ? (
        <ScriptFlow flowKey={id} flow={flow} parts={d?.parts} />
      ) : d && !d.found ? (
        <Gone text="This Reel isn't here any more." />
      ) : q.isError ? (
        <Gone text="Couldn't open this Reel. Check your connection and try again." />
      ) : (
        <main className="px-4 pt-4"><CardSkeletons count={2} /></main>
      )}
    </div>
  );
}
function Gone({ text }: { text: string }) {
  return (
    <main className="space-y-4 px-4 pt-10 text-center">
      <p className="text-[15px]">{text}</p>
      <Link to="/script/new" className={secondaryButton}>Start from your own thought</Link>
    </main>
  );
}
