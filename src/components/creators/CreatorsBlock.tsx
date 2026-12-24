import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CreatorRow } from "./CreatorRow";
import { creatorsQuery, followStore, isFollowed, whyThese } from "@/lib/creators";
import { myHandleStore } from "@/lib/explore";
import { logEvent, type AppNiche } from "@/lib/landing";
import { useLocal, useProfile } from "@/lib/local";

/** Their follower count, when we know it: from the profile, or from the handle they searched. */
export function useMyFollowers(): number | null {
  const profile = useProfile();
  const mine = useLocal(myHandleStore);
  return profile?.followers ?? mine?.followers ?? null;
}

/** Sits between the Reels in the feed. Shows nothing while loading or when a niche has no creators yet. */
export function CreatorsBlock({ niche }: { niche: AppNiche }) {
  const mine = useMyFollowers();
  const q = useQuery(creatorsQuery(niche, mine));
  // Creators followed on an earlier visit make room for new ones; one followed just now stays in place.
  const [before] = useState(() => followStore.get());
  const all = q.data ?? [];
  const fresh = all.filter((c) => !isFollowed(before, c.handle));
  const shown = (fresh.length >= 2 ? fresh : all).slice(0, 3);
  if (shown.length === 0) return null;
  return (
    <section aria-labelledby="creators-h" className="col-span-2 rounded-xl border border-border bg-card px-3.5 pb-1 pt-3.5">
      <h2 id="creators-h" className="text-[15px] font-bold">
        Creators worth learning from
      </h2>
      <p className="text-[12.5px] text-muted-foreground">{whyThese(shown, mine)}</p>
      <ul className="mt-1 divide-y divide-border">
        {shown.map((c) => (
          <CreatorRow key={c.handle} c={c} from="feed" />
        ))}
      </ul>
      <Link to="/creators" search={{ n: niche }} onClick={() => logEvent("creators_all", { niche })} className="flex min-h-11 items-center justify-center border-t border-border text-[13.5px] font-semibold">
        See all creators
      </Link>
    </section>
  );
}
