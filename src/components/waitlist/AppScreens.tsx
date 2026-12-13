import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bookmark, Camera, Check, Clapperboard, Compass, Heart, ListChecks, MessageCircle, Music2, PlayCircle, Plus, Scissors, Send, Sparkles, Sun, ThumbsUp, TrendingUp, Type, Zap } from "lucide-react";
import { Cover } from "@/components/reel/Cover";
import { Skeleton } from "@/components/ui/skeleton";
import { heroQuery, planQuery, reelQuery, wallQuery, type WallReel } from "@/lib/api";
import { fmtCount, humanise } from "@/lib/format";
import type { Profile } from "@/lib/local";

/**
 * Real app screens for the waitlist page, filled with live data from the database
 * (real Reels we studied), so visitors see what the product actually looks like.
 */

/** An example creator used for the demo plan and progress screens. */
export const DEMO_PROFILE: Profile = { genre: "bollywood", sub_style: "unplugged_acoustic", followers: 1200, usual_views: 500, setup: "phone" };

export function Phone({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`w-[270px] shrink-0 rounded-[44px] border-[9px] border-ink bg-background shadow-[0_30px_80px_-20px_rgb(0_0_0/0.35)] sm:w-[290px] ${className}`}>
      <div className="mx-auto mt-2 h-4 w-20 rounded-full bg-ink" aria-hidden />
      <div className="h-[520px] overflow-hidden rounded-b-[34px] sm:h-[560px]">{children}</div>
    </div>
  );
}

function AppBar({ title, Icon }: { title: string; Icon: typeof Compass }) {
  return (
    <div className="flex items-center justify-between border-b border-border bg-card px-3 py-2.5">
      <span className="flex items-center gap-1.5 text-[13px] font-extrabold">
        <Icon className="size-4 text-pink-strong" aria-hidden /> {title}
      </span>
      <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-muted-foreground">Riyaz.ai</span>
    </div>
  );
}

/** A cover that slowly zooms, so it feels like a playing Reel. */
export function LiveCover({ r, className = "", eager = false, children }: { r: WallReel; className?: string; eager?: boolean; children?: ReactNode }) {
  return (
    <div className={`relative overflow-hidden rounded-xl bg-secondary ${className}`}>
      <div className="size-full animate-[kenburns_9s_ease-in-out_infinite_alternate]">
        <Cover src={r.thumbnail_url} alt={`Reel by @${r.handle}`} eager={eager} />
      </div>
      {children}
    </div>
  );
}

function plainViews(r: WallReel) {
  return `${fmtCount(r.views)} views`;
}

/** Screen 1: a real Reel, full screen like Instagram. `pick` chooses which one (changes every loop). */
export function ReelPlayerScreen({ pick = 0 }: { pick?: number }) {
  const wall = useQuery(wallQuery);
  const items = wall.data ?? [];
  const r = items.length ? items[pick % items.length] : undefined;
  return (
    <div className="relative h-full bg-ink text-primary-foreground">
      {r ? (
        <>
          <div className="absolute inset-0 animate-[kenburns_9s_ease-in-out_infinite_alternate]">
            <Cover src={r.thumbnail_url} alt={`Reel by @${r.handle}`} eager />
          </div>
          <div className="absolute inset-x-0 top-0 h-20 bg-linear-to-b from-black/50 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/85 to-transparent" />
          <p className="absolute left-3 top-3 text-[14px] font-extrabold drop-shadow">Reels</p>
          <div className="absolute bottom-24 right-2.5 flex flex-col items-center gap-3.5 text-[9px] font-bold" aria-hidden>
            <Heart className="size-6 drop-shadow" />
            <MessageCircle className="size-6 drop-shadow" />
            <Send className="size-6 drop-shadow" />
            <Bookmark className="size-6 drop-shadow" />
          </div>
          <div className="absolute inset-x-3 bottom-4 space-y-1 pr-10">
            <p className="flex items-center gap-1.5 text-[13px] font-bold">
              <span className="size-6 rounded-full border border-white/70 bg-white/20" /> @{r.handle}
            </p>
            {r.song && (
              <p className="flex items-center gap-1 truncate text-[11px] opacity-90">
                <Music2 className="size-3" aria-hidden /> {r.song}
              </p>
            )}
            <p className="text-[10px] font-semibold tabular-nums opacity-90">{fmtCount(r.views)} views</p>
          </div>
        </>
      ) : (
        <Skeleton className="size-full rounded-none bg-ink-line" />
      )}
    </div>
  );
}

/** Screen 2: the feed of real Reels that took off. */
export function FeedScreen({ count = 4, pick = 0 }: { count?: number; pick?: number }) {
  const wall = useQuery(wallQuery);
  const all = wall.data ?? [];
  const items = all.length ? Array.from({ length: Math.min(count, all.length) }, (_, i) => all[(pick * count + i) % all.length]!) : [];
  return (
    <div className="flex h-full flex-col bg-background">
      <AppBar title="Took off this week" Icon={Compass} />
      <div className="flex gap-1.5 overflow-hidden px-3 py-2">
        {["For you", "Similar size", "Phone only"].map((c, i) => (
          <span key={c} className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${i === 0 ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>
            {c}
          </span>
        ))}
      </div>
      <div className="grid flex-1 grid-cols-2 content-start gap-2 px-3 pb-3">
        {items.length
          ? items.map((r, i) => (
              <LiveCover key={r.video_id} r={r} className="aspect-[9/16] animate-rise" eager={i < 2}>
                <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full bg-opportunity-strong px-1.5 py-0.5 text-[9px] font-extrabold text-primary-foreground">
                  <TrendingUp className="size-2.5" aria-hidden /> Took off
                </span>
                <Heart className="absolute right-1.5 top-1.5 size-4 text-primary-foreground drop-shadow" aria-hidden />
                <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 to-transparent px-1.5 pb-1.5 pt-6 text-primary-foreground">
                  <span className="block truncate text-[10px] font-bold">@{r.handle}</span>
                  <span className="block text-[9px] font-medium tabular-nums">{plainViews(r)}</span>
                </span>
              </LiveCover>
            ))
          : Array.from({ length: count }).map((_, i) => <Skeleton key={i} className="aspect-[9/16] rounded-xl" />)}
      </div>
    </div>
  );
}

/** Screen 3: one real Reel taken apart. */
export function ReelScreen({ pick }: { pick?: number }) {
  const hero = useQuery(heroQuery);
  const wall = useQuery(wallQuery);
  const list = wall.data ?? [];
  const id = pick != null && list.length ? list[pick % list.length]?.video_id : hero.data?.video_id;
  const detail = useQuery({ ...reelQuery(id ?? "", null), enabled: Boolean(id) });
  const d = detail.data?.found ? detail.data : null;
  const hook = d?.beats?.beats.find((b) => b.beat === "hook");
  const spots = [
    { Icon: Zap, text: hook?.what ? "Sang straight away, no intro" : null, cls: "left-2 top-3" },
    { Icon: Type, text: d?.how_it_was_made?.first_3s_text ? `"${d.how_it_was_made.first_3s_text.slice(0, 34)}"` : null, cls: "right-2 top-[38%]" },
    { Icon: Sun, text: d?.how_it_was_made?.lighting ? humanise(d.how_it_was_made.lighting) : null, cls: "left-2 bottom-3" },
  ].filter((s) => s.text);
  const reasons = (d?.reasons ?? []).slice(0, 2);
  return (
    <div className="flex h-full flex-col bg-background">
      <AppBar title="Why it worked" Icon={Sparkles} />
      <div className="relative mx-3 mt-3 h-[52%] overflow-hidden rounded-xl bg-secondary">
        {d ? (
          <>
            <div className="size-full animate-[kenburns_9s_ease-in-out_infinite_alternate]">
              <Cover src={d.thumbnail_url} alt={`Reel by @${d.handle}`} />
            </div>
            {spots.map(({ Icon, text, cls }, i) => (
              <span
                key={i}
                className={`absolute ${cls} flex max-w-[78%] animate-rise items-center gap-1 rounded-full bg-card/95 px-2 py-1 text-[10px] font-bold shadow-lg`}
                style={{ animationDelay: `${300 + i * 400}ms` }}
              >
                <span className="grid size-4 shrink-0 place-items-center rounded-full bg-ig-gradient text-primary-foreground">
                  <Icon className="size-2.5" aria-hidden />
                </span>
                <span className="truncate">{text}</span>
              </span>
            ))}
          </>
        ) : (
          <Skeleton className="size-full rounded-none" />
        )}
      </div>
      {d && (
        <div className="space-y-1.5 px-3 py-2.5">
          <p className="text-[11px] font-semibold text-muted-foreground tabular-nums">
            @{d.handle} · {fmtCount(d.followers)} followers → <span className="font-extrabold text-opportunity-strong">{fmtCount(d.views)} views</span>
          </p>
          {reasons.map((r, i) => (
            <div key={r.sentence} className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${i === 0 ? "bg-opportunity-soft" : "bg-rising-soft"}`}>
              {r.sentence}
              {r.reels_with_trait != null && <span className="block text-[9px] font-medium text-muted-foreground">Seen in {r.reels_with_trait} Reels we studied</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Screen 4: a real plan, built from Reels that took off. */
// `pick` is accepted so every story screen takes the same props; the plan does not change per loop.
export function PlanScreen(_props: { pick?: number } = {}) {
  const plan = useQuery(planQuery(DEMO_PROFILE));
  const p = plan.data?.available ? plan.data : null;
  const hooks = (p?.hooks ?? []).slice(0, 2);
  const basics = (p?.blueprint?.items ?? []).filter((b) => !/^1\s+of\b/.test(b.proof)).slice(0, 3);
  return (
    <div className="flex h-full flex-col bg-background">
      <AppBar title="Your plan" Icon={ListChecks} />
      <div className="space-y-2 overflow-hidden p-3">
        <div className="rounded-xl bg-ink p-3 text-ink-foreground">
          <p className="text-[9px] font-bold uppercase tracking-wide text-ink-muted">Your goal (example: 1,200 followers)</p>
          <p className="text-[18px] font-extrabold tabular-nums">{p?.your_target?.breakout_views ? `${fmtCount(p.your_target.breakout_views)} views` : "—"}</p>
        </div>
        <p className="pt-1 text-[11px] font-extrabold">Pick your opening</p>
        {hooks.map((h, i) => (
          <div key={h.key} className={`rounded-xl border p-2 ${i === 0 ? "border-2 border-primary bg-primary-soft" : "border-border bg-card"}`}>
            <div className="flex gap-2">
              {h.references[0]?.thumbnail_url && (
                <div className="h-14 w-9 shrink-0 overflow-hidden rounded-md">
                  <Cover src={h.references[0].thumbnail_url} alt="" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold">{h.title}</p>
                <p className="line-clamp-2 text-[9.5px] leading-snug text-muted-foreground">{h.how}</p>
              </div>
            </div>
          </div>
        ))}
        <p className="pt-1 text-[11px] font-extrabold">The basics</p>
        {basics.map((b) => (
          <div key={b.label} className="flex items-center gap-2 rounded-lg bg-card p-2 text-[10px] font-semibold">
            <span className="grid size-4 shrink-0 place-items-center rounded bg-primary text-primary-foreground">
              <Check className="size-3" strokeWidth={3} aria-hidden />
            </span>
            <span className="line-clamp-1">{b.action}</span>
          </div>
        ))}
        {!p && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 rounded-xl" />)}
      </div>
    </div>
  );
}

/** Screen 5: tracking your own Reel (example numbers, labelled as such). */
export function TrackScreen() {
  const rows = [
    { label: "Your usual", value: 500, pct: 8 },
    { label: "Your last Reel", value: 2400, pct: 40 },
    { label: "Your goal", value: 6000, pct: 100 },
  ];
  return (
    <div className="flex h-full flex-col bg-background">
      <AppBar title="How did it do?" Icon={TrendingUp} />
      <div className="space-y-3 p-3">
        <p className="rounded-full bg-secondary px-2.5 py-1 text-center text-[10px] font-bold text-muted-foreground">Example</p>
        <div className="rounded-xl border border-border bg-card p-3">
          {rows.map((r, i) => (
            <div key={r.label} className="mb-2.5 last:mb-0">
              <div className="flex justify-between text-[10px] font-semibold tabular-nums">
                <span>{r.label}</span>
                <span>{fmtCount(r.value)} views</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-secondary">
                <div
                  className={`h-full origin-left animate-[grow_1.2s_ease-out_both] rounded-full ${i === 1 ? "bg-ig-gradient" : i === 2 ? "bg-opportunity" : "bg-muted-foreground/50"}`}
                  style={{ width: `${r.pct}%`, animationDelay: `${i * 250}ms` }}
                />
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-xl bg-opportunity-soft p-3">
          <p className="text-[12px] font-extrabold text-opportunity-strong">Nearly 5 times your usual!</p>
          <p className="mt-1 text-[10px] leading-snug">Starting with the chorus worked. Next time, try one short line on screen too.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-2.5 text-[10px] font-semibold">
          <Bookmark className="size-4 text-primary-strong" aria-hidden /> 3 Reels in a row this month. Keep going!
        </div>
      </div>
    </div>
  );
}

// ---- "Make it" screens (before connecting). Example content, labelled as such; no made-up stats. ----

function ExampleTag() {
  return <p className="rounded-full bg-secondary px-2.5 py-1 text-center text-[10px] font-bold text-muted-foreground">Example</p>;
}

/** Shot plan: a beginner's step-by-step plan to remake a Reel that took off. */
export function ShotPlanScreen() {
  const wall = useQuery(wallQuery);
  const r = wall.data?.[0];
  const shots = [
    { t: "0–3s", title: "The hook", show: "Start on the chorus, one big text line on screen" },
    { t: "~12s", title: "The standout moment", show: "Hit the high line with a little more feeling" },
    { t: "last 3s", title: "The ending", show: "Stop mid-line so it loops back" },
  ];
  return (
    <div className="flex h-full flex-col bg-background">
      <AppBar title="My shot plan" Icon={Clapperboard} />
      <div className="space-y-2 overflow-hidden p-3">
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-2">
          <div className="h-12 w-8 shrink-0 overflow-hidden rounded-md bg-secondary">{r && <Cover src={r.thumbnail_url} alt="" />}</div>
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">Your version of</p>
            <p className="truncate text-[12px] font-extrabold">{r ? `@${r.handle}'s Reel` : "A Reel that took off"}</p>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-2.5">
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold">
            <Camera className="size-3.5 text-primary-strong" aria-hidden /> 2. Setup · ~10 min
          </p>
          {["Face the window, switch off the tube light", "Phone at eye level, propped on books"].map((x) => (
            <div key={x} className="mt-1.5 flex items-start justify-between gap-2 text-[10px] leading-snug">
              <span>{x}</span>
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-secondary px-1.5 py-0.5 text-[9px] font-bold">
                <Plus className="size-2.5" aria-hidden /> Add
              </span>
            </div>
          ))}
        </div>
        <div className="rounded-xl border border-border bg-card p-2.5">
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold">
            <Clapperboard className="size-3.5 text-primary-strong" aria-hidden /> 3. Second by second
          </p>
          {shots.map((s) => (
            <div key={s.t} className="mt-1.5 rounded-lg bg-background p-1.5 text-[10px] leading-snug">
              <span className="mr-1 rounded bg-ink px-1 py-0.5 text-[9px] font-bold text-ink-foreground">{s.t}</span>
              <span className="font-bold">{s.title}:</span> {s.show}
            </div>
          ))}
        </div>
        <ExampleTag />
      </div>
    </div>
  );
}

/** Editing kit: exact steps in the app you use, with a tutorial that starts at the right second. */
export function EditKitScreen() {
  return (
    <div className="flex h-full flex-col bg-background">
      <AppBar title="Edit it in Edits" Icon={Scissors} />
      <div className="space-y-2 overflow-hidden p-3">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-secondary p-1 text-center text-[10px] font-bold">
          <span className="rounded-md py-1 text-muted-foreground">Instagram</span>
          <span className="rounded-md bg-card py-1 shadow-sm">Edits</span>
        </div>
        {[
          { n: 1, title: "Trim the start", body: "Cut everything before the first note", video: "9s clip" },
          { n: 2, title: "Lyrics on screen", body: "Captions → auto captions → Hindi, then fix the words", video: "23s clip" },
        ].map((s) => (
          <div key={s.n} className="rounded-xl border border-border bg-card p-2.5">
            <p className="text-[11px] font-extrabold">
              {s.n}. {s.title}
            </p>
            <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">{s.body}</p>
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-ink px-2 py-1 text-[9.5px] font-bold text-ink-foreground">
              <PlayCircle className="size-3" aria-hidden /> Watch how · {s.video} · Hindi
            </span>
            {s.n === 1 && (
              <p className="mt-1.5 flex items-center gap-1 text-[9px] text-muted-foreground">
                Was this video useful?
                <span className="grid size-4 place-items-center rounded-full border border-primary bg-primary-soft text-primary-strong">
                  <ThumbsUp className="size-2.5" aria-hidden />
                </span>
              </p>
            )}
          </div>
        ))}
        <div className="rounded-xl border border-border bg-card p-2.5">
          <p className="text-[11px] font-extrabold">3. Clean up your sound</p>
          <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">Enhance cuts noise and evens out the volume</p>
        </div>
        <ExampleTag />
      </div>
    </div>
  );
}

/** Master plan: everything saved from different Reels, merged into one checklist. */
export function MasterPlanScreen() {
  const stages = [
    { title: "Prepare", items: [{ t: "Start on the chorus", from: "From 3 of your saved Reels", done: true }] },
    { title: "Set up", items: [{ t: "One warm lamp beside you", from: "From 2 of your saved Reels", done: true }, { t: "Quiet room, phone close", from: "Suggested", done: false }] },
    { title: "Shoot", items: [{ t: "0–3s: one big text line", from: "From a Reel you saved", done: false }] },
  ];
  return (
    <div className="flex h-full flex-col bg-background">
      <AppBar title="My plan" Icon={ListChecks} />
      <div className="space-y-2 overflow-hidden p-3">
        <div className="rounded-xl bg-ink p-3 text-ink-foreground">
          <p className="text-[9px] font-bold uppercase tracking-wide text-ink-muted">Your next Reel</p>
          <p className="text-[15px] font-extrabold leading-tight">One plan from every Reel you saved</p>
          <p className="mt-1.5 rounded-md bg-rising-strong px-2 py-1 text-[9.5px] font-bold text-primary-foreground">1 choice to make: warm lamp or daylight?</p>
        </div>
        {stages.map((s, i) => (
          <div key={s.title} className="rounded-xl border border-border bg-card p-2.5">
            <p className="text-[11px] font-extrabold">
              {i + 1}. {s.title}
            </p>
            {s.items.map((x) => (
              <div key={x.t} className="mt-1.5 flex items-start gap-1.5 text-[10px] leading-snug">
                <span className={`mt-0.5 grid size-3.5 shrink-0 place-items-center rounded border ${x.done ? "border-opportunity-strong bg-opportunity-strong" : "border-border"}`}>
                  {x.done && <Check className="size-2.5 text-primary-foreground" strokeWidth={3} aria-hidden />}
                </span>
                <span>
                  <span className={x.done ? "text-muted-foreground line-through" : ""}>{x.t}</span>
                  <span className="block text-[8.5px] font-semibold text-muted-foreground">{x.from}</span>
                </span>
              </div>
            ))}
          </div>
        ))}
        <ExampleTag />
      </div>
    </div>
  );
}
