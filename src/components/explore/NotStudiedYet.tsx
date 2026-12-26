import { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Loader2 } from "lucide-react";
import { Cover } from "@/components/reel/Cover";
import { namedPicksQuery, type NamedPick } from "@/lib/explore";
import { scriptSearch } from "@/lib/firstLook";
import { fmtCount } from "@/lib/format";
import { logEvent } from "@/lib/landing";

const PROBLEM: Record<string, string> = {
  daily_limit: "That's all the look-ups for today. You can search again tomorrow.",
  busy: "Lots of people are here right now. Try again a little later.",
};

/** The simple version of the first look: the creators' breakout Reels with their numbers. Shown when we can't watch Reels right now. */
export function NamedCards({ about, names, onChange }: { about: string | null; names: string[]; onChange: () => void }) {
  const q = useQuery(namedPicksQuery(names, about));
  const r = q.data;
  useEffect(() => {
    if (r) logEvent("named_search", { ok: r.ok, picks: r.ok ? r.picks.length : 0, about: about ?? "unknown" });
  }, [r, about]);
  if (!r)
    return (
      <div className="flex min-h-[30vh] flex-col items-center justify-center gap-3 text-center" role="status">
        <Loader2 className="size-8 animate-spin text-pink-strong motion-reduce:animate-none" aria-hidden />
        <p className="text-[15px] text-muted-foreground">Finding what worked for {names.map((n) => `@${n}`).join(", ")}</p>
      </div>
    );
  const missing = r.ok ? r.creators.filter((c) => c.status !== "ok") : [];
  const change = <button type="button" onClick={onChange} className="min-h-11 text-[14.5px] font-semibold underline underline-offset-4">Change the creators</button>;
  if (!r.ok || !r.picks.length)
    return (
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-[19px] font-extrabold leading-tight tracking-tight">{r.ok ? "We couldn't find Reels from them" : "We couldn't look them up"}</h2>
        <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted-foreground">{r.ok ? "Instagram only lets us read Creator and Business accounts with a few Reels. Check the spelling, or try other names." : (PROBLEM[r.reason] ?? "We couldn't reach Instagram just now. Please try again.")}</p>
        <div className="mt-1 flex flex-wrap gap-x-5">
          {change}
          <Link to="/script/new" search={scriptSearch(about)} className="inline-flex min-h-11 items-center text-[14.5px] font-semibold underline underline-offset-4">Write from my own thought</Link>
        </div>
      </section>
    );
  return (
    <section>
      <h2 className="text-[19px] font-extrabold tracking-tight">Reels that went far for them</h2>
      <p className="mt-0.5 text-[14px] text-muted-foreground">Watch one, then make your own version of the idea.</p>
      <div className="mt-3 space-y-2.5">
        {r.picks.map((p) => (
          <NamedCard key={p.link} p={p} />
        ))}
      </div>
      {missing.length > 0 && <p className="mt-2.5 text-[13.5px] text-muted-foreground">We couldn't read {missing.map((c) => `@${c.handle}`).join(", ")}. Instagram only shows us Creator and Business accounts.</p>}
      <Link to="/script/new" search={scriptSearch(about)} className="mt-4 flex min-h-13 items-center justify-center rounded-xl bg-ig-gradient text-[16px] font-bold text-primary-foreground active:scale-[0.99]">Write my script</Link>
      <div className="text-center">{change}</div>
    </section>
  );
}

function NamedCard({ p }: { p: NamedPick }) {
  return (
    <a href={p.link} target="_blank" rel="noreferrer" onClick={() => logEvent("named_open", { handle: p.handle })} className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-3 active:scale-[0.99]">
      <span className="relative block aspect-[9/16] w-[84px] shrink-0 overflow-hidden rounded-xl bg-secondary">
        <Cover src={p.thumb} alt="" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[21px] font-extrabold leading-tight tracking-tight tabular-nums">{fmtCount(p.views)} views</span>
        <span className="block truncate text-[13px] text-muted-foreground">@{p.handle}</span>
        <span className="mt-1.5 block text-[13px] font-semibold leading-snug text-pink-strong tabular-nums">{p.times >= 10 ? fmtCount(Math.round(p.times)) : p.times}× their usual {p.usual_views != null ? fmtCount(p.usual_views) : ""} views</span>
        <span className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-semibold">Watch on Instagram <ExternalLink className="size-3.5" aria-hidden /></span>
      </span>
    </a>
  );
}
