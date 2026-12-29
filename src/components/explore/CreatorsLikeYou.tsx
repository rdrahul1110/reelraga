import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2 } from "lucide-react";
import { RivalCard } from "@/components/explore/Competitors";
import { AskCreators, CARD } from "@/components/explore/FirstLook";
import type { AppNiche } from "@/lib/landing";
import { likeView, RIVAL_STEPS, rivalCoversQuery, rivalProblem, rivalsQuery, rivalStep, toggleRival } from "@/lib/rivals";

const LINK = "flex min-h-11 items-center text-[14.5px] font-semibold underline underline-offset-4";
/** Said once: after these a second try right away can't help. */
const FINAL = ["none", "full", "few_reels", "cant_read", "code", "bad_handle"];

/**
 * After the 3 ideas in the report: creators who make the same kind of Reels, each with a Reel that did far better than usual. Tick up to 3, get the ideas behind their Reels.
 * It shows after the ideas. For visitors the look at saved creators has already run by then (CreatorReport); on the test page it starts here, because both use the same AI key there. Saved creators take a few seconds;
 * the search for new ones takes up to a minute and uses up look-ups we share with every visitor, so it only starts on a tap.
 */
export function CreatorsLikeYou({ handle, code, about, n, page, backup, ticked, onTick }: { handle: string; code: string; about: string | null; n: AppNiche | undefined; page: "/picks" | "/report"; /** There are no good ideas from their own Reels: this is where they start. */ backup: boolean; ticked: string[]; onTick: (t: string[]) => void }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [asked, setAsked] = useState(() => Boolean(client.getQueryData(rivalsQuery(handle, code).queryKey)));
  const [naming, setNaming] = useState(false);
  const saved = useQuery(rivalsQuery(handle, code, true));
  const all = useQuery({ ...rivalsQuery(handle, code), enabled: asked });
  const v = likeView(saved.data, all.data, asked);
  const covers = useQuery({ ...rivalCoversQuery(v.id, code, handle), enabled: v.show === "list" && v.id > 0 }).data;
  const chosen = ticked.filter((h) => v.picks.some((p) => p.handle === h));
  const search = () => {
    if (asked) void all.refetch();
    else setAsked(true);
  };
  const step = all.data?.ok ? rivalStep(all.data.state) : 0;
  const ask = <AskCreators handle={handle} names={[]} about={about} n={n} page={page} onDone={() => setNaming(false)} />;

  if (v.show === "off") return ask; // switched off on the server: ask for a name, as before

  return (
    <section aria-labelledby="like-h" className="space-y-3.5 pt-3">
      <div>
        <h2 id="like-h" className="text-[26px] font-extrabold leading-tight tracking-tight">{backup ? "Start from creators like you" : "Creators like you"}</h2>
        {v.picks.length > 0 && <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">Tick up to 3. We'll find the ideas behind their best Reels.</p>}
      </div>

      {v.show === "checking" && (
        <p role="status" className={`${CARD} flex items-center gap-2.5 text-[15px] font-semibold`}>
          <Loader2 className="size-5 shrink-0 animate-spin text-pink-strong motion-reduce:animate-none" aria-hidden /> Looking for creators who make Reels like yours
        </p>
      )}

      {v.picks.length > 0 && (
        <ul className="space-y-2.5">
          {v.picks.map((p) => <RivalCard key={p.handle} p={p} cover={covers?.[p.handle]} on={chosen.includes(p.handle)} full={chosen.length >= 3} onToggle={() => onTick(toggleRival(chosen, p.handle))} />)}
        </ul>
      )}

      {v.show === "searching" && (
        <div className={CARD} role="status">
          {v.picks.length > 0 && <h3 className="mb-3 text-[17px] font-extrabold tracking-tight">Looking for more</h3>}
          <ul className="space-y-2.5 text-[15px]">
            {RIVAL_STEPS.map((s, i) => (
              <li key={s} className={`flex items-center gap-2.5 ${i <= step ? "font-semibold" : "text-muted-foreground"}`}>
                {i < step ? <Check className="size-5 shrink-0 text-pink-strong" aria-hidden /> : i === step ? <Loader2 className="size-5 shrink-0 animate-spin text-pink-strong motion-reduce:animate-none" aria-hidden /> : <span className="size-5 shrink-0 rounded-full border-2 border-border" aria-hidden />}
                {s}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[14px] leading-snug text-muted-foreground">About a minute.{backup ? "" : " Your ideas are still above, so you can read them while we search."}</p>
        </div>
      )}

      {v.show === "list" && (
        <>
          {v.more === "busy" && <p role="status" className="text-[14.5px] leading-snug text-muted-foreground">We can't search for more right now. Try again in an hour.</p>}
          {v.more === "offer" && v.reason && <p role="status" className="text-[14.5px] leading-snug text-muted-foreground">{rivalProblem(v.reason)}</p>}
          <button
            type="button"
            disabled={!chosen.length}
            onClick={() => void navigate({ to: page, search: { h: handle, ...(n ? { n } : {}), c: chosen.join(",") }, resetScroll: false })}
            className="min-h-13 w-full rounded-xl bg-pink-strong text-[16px] font-bold text-primary-foreground active:scale-[0.99] disabled:opacity-50"
          >
            {chosen.length ? `Get ideas from ${chosen.length === 1 ? `@${chosen[0]}` : `these ${chosen.length} creators`}` : "Tick a creator first"}
          </button>
          {v.more === "offer" && v.reason !== "full" && (
            <div>
              <button type="button" onClick={search} disabled={all.isFetching} className="min-h-12 w-full rounded-xl border border-foreground/40 bg-card text-[15px] font-bold active:scale-[0.99]">Find more creators like me</button>
              <p className="mt-1.5 text-center text-[13.5px] text-muted-foreground">Takes about a minute</p>
            </div>
          )}
        </>
      )}

      {v.show === "offer" && (
        <div className={CARD}>
          <p className="text-[15.5px] leading-snug">We look for creators who make Reels like yours, and show the ones with a Reel that did far better than usual.</p>
          <button type="button" onClick={search} className="mt-3.5 min-h-13 w-full rounded-xl bg-pink-strong text-[16px] font-bold text-primary-foreground active:scale-[0.99]">Find creators like me</button>
          <p className="mt-1.5 text-center text-[13.5px] text-muted-foreground">Takes about a minute</p>
        </div>
      )}

      {v.show === "problem" && (
        <div className={CARD}>
          <p role="status" className="text-[15.5px] font-semibold leading-snug">{v.reason === "none" ? "We didn't find anyone close enough, so we're not showing you a weak match." : v.reason === "busy" ? "Too many people are searching right now. Try again in an hour, or name someone you like." : rivalProblem(v.reason)}</p>
          {!FINAL.includes(v.reason ?? "") && <button type="button" onClick={search} disabled={all.isFetching} className="min-h-11 text-[14.5px] font-semibold underline underline-offset-4">Try again</button>}
        </div>
      )}

      {v.show === "problem" || naming ? ask : (v.show === "list" || v.show === "offer") && <button type="button" onClick={() => setNaming(true)} className={LINK}>{v.show === "list" ? "Add someone else" : "Name someone yourself"}</button>}
    </section>
  );
}
