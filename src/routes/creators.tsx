import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppHeader } from "@/components/app/AppHeader";
import { CardSkeletons, ErrorState } from "@/components/app/States";
import { CreatorReelTile } from "@/components/creators/CreatorReelTile";
import { CreatorRow } from "@/components/creators/CreatorRow";
import { useMyFollowers } from "@/components/creators/CreatorsBlock";
import { creatorsLatestQuery, creatorsQuery, followStore, nicheParam } from "@/lib/creators";
import { APP_NICHES } from "@/lib/explore";
import { appNiche, startAnswersStore, type AppNiche } from "@/lib/landing";
import { useLocal, useProfile } from "@/lib/local";

export const Route = createFileRoute("/creators")({
  validateSearch: (s: Record<string, unknown>): { n?: AppNiche } => {
    const n = nicheParam(s["n"]);
    return n ? { n } : {};
  },
  head: () => ({ meta: [{ title: "Creators worth learning from · Riyaz" }] }),
  component: CreatorsPage,
});

function CreatorsPage() {
  const { n } = Route.useSearch();
  const answers = useLocal(startAnswersStore);
  const profile = useProfile();
  const niche = n ?? appNiche(answers, profile) ?? "fitness";
  const q = useQuery(creatorsQuery(niche, useMyFollowers(), 60));
  const followed = useLocal(followStore).filter((f) => f.niche === niche);
  const newest = useQuery(creatorsLatestQuery(followed.map((f) => f.handle))).data ?? [];
  // At most two from the same creator, four in all.
  const latest = newest.filter((r, i) => newest.slice(0, i).filter((x) => x.handle === r.handle).length < 2).slice(0, 4);

  return (
    <>
      <AppHeader back title="Creators">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-3 pb-2" role="group" aria-label="What you make">
          {APP_NICHES.map((x) => (
            <Link
              key={x.id}
              to="/creators"
              search={{ n: x.id }}
              replace
              aria-current={niche === x.id ? "true" : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-[13.5px] font-semibold ${niche === x.id ? "bg-foreground text-background" : "border border-border bg-card"}`}
            >
              {x.label}
            </Link>
          ))}
        </div>
      </AppHeader>
      <main className="space-y-5 px-3 pb-28 pt-4">
        {followed.length > 0 && latest.length > 0 && (
          <section>
            <h2 className="px-1 text-[15px] font-bold">Newest from creators you follow</h2>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              {latest.map((r) => (
                <CreatorReelTile key={r.video_id} r={r} showHandle />
              ))}
            </div>
          </section>
        )}
        <section className="rounded-xl border border-border bg-card px-3.5 pb-1 pt-3.5">
          <h1 className="text-[15px] font-bold">Creators worth learning from</h1>
          <p className="text-[12.5px] text-muted-foreground">Those with more than one good Reel come first. The list grows as we find more.</p>
          {q.isError && !q.data && <div className="py-3"><ErrorState what="the creators" onRetry={() => void q.refetch()} /></div>}
          {!q.data && !q.isError && <div className="py-3"><CardSkeletons count={4} /></div>}
          {q.data?.length === 0 && <p className="py-4 text-[14px]">No creators here yet.</p>}
          {q.data && q.data.length > 0 && (
            <ul className="mt-1 divide-y divide-border">
              {q.data.map((c) => (
                <CreatorRow key={c.handle} c={c} from="list" />
              ))}
            </ul>
          )}
        </section>
        <p className="px-1 text-[12.5px] text-muted-foreground">Creators you follow are saved on this phone.</p>
      </main>
    </>
  );
}
