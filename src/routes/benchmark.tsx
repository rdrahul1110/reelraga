import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/app/AppHeader";
import { BottomDock } from "@/components/app/BottomDock";
import { chipBase, chipOff, chipOn, igButton } from "@/components/app/ui-classes";
import { Switch } from "@/components/ui/switch";
import { INSTRUMENTS, type SetupType } from "@/data/mockData";
import {
  FOLLOWER_TIERS,
  HIGHEST_TIERS,
  VIEW_TIERS,
  tierOf,
  type FollowerTier,
  type HighestTier,
  type ViewTier,
} from "@/lib/discovery";
import { prefActions, useUserPrefs } from "@/lib/prefs";
import { actions, getState } from "@/lib/store";

export const Route = createFileRoute("/benchmark")({
  head: () => ({
    meta: [
      { title: "Your creator stage — ReelRaga" },
      { name: "description", content: "Tell ReelRaga your followers, views and setup so recommendations match your stage." },
      { property: "og:title", content: "Your creator stage — ReelRaga" },
      { property: "og:description", content: "Calibrate Reel recommendations to your own creator stage." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BenchmarkSetup,
});

const label = (t: string) => t.replace("<", "< ");

function ChipRow<T extends string>({ items, value, onPick, name }: { items: readonly T[]; value: T | null; onPick: (v: T) => void; name: string }) {
  return (
    <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label={name}>
      {items.map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={value === t}
          onClick={() => onPick(t)}
          className={`${chipBase} justify-center px-1 text-[13px] tabular-nums ${value === t ? chipOn : chipOff}`}
        >
          {label(t)}
        </button>
      ))}
    </div>
  );
}

function BenchmarkSetup() {
  const navigate = useNavigate();
  const [followers, setFollowers] = useState<FollowerTier | null>(null);
  const [useExact, setUseExact] = useState(false);
  const [exact, setExact] = useState("");
  const [usual, setUsual] = useState<ViewTier | null>(null);
  const [highest, setHighest] = useState<HighestTier | null>(null);
  const [setup, setSetup] = useState<SetupType | null>(null);
  const { instrument } = useUserPrefs();

  // Prefill when editing an existing benchmark (read after hydration).
  useEffect(() => {
    const b = getState().benchmark;
    if (!b) return;
    setFollowers(b.followers);
    setUsual(b.usualViews);
    setHighest(b.highestViews);
    setSetup(b.setup);
    if (b.exactFollowers !== null) {
      setUseExact(true);
      setExact(String(b.exactFollowers));
    }
  }, []);

  const exactNum = useExact && exact.trim() !== "" ? Number(exact.replace(/[^\d]/g, "")) : null;
  const effectiveFollowers = exactNum !== null && exactNum > 0 ? tierOf(exactNum) : followers;
  const ready = effectiveFollowers !== null && usual !== null && setup !== null;

  const submit = () => {
    if (!effectiveFollowers || !usual || !setup) return;
    actions.saveBenchmark({
      followers: effectiveFollowers,
      exactFollowers: exactNum !== null && exactNum > 0 ? exactNum : null,
      usualViews: usual,
      highestViews: highest,
      setup,
    });
    navigate({ to: "/feed" });
  };

  return (
    <>
      <AppHeader step={1} back />
      <main className="space-y-5 px-4 pb-44 pt-5">
        <section>
          <h1 className="text-[24px] font-extrabold leading-tight tracking-tight">Where are you right now?</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">
            We'll match Reels to creators at your stage — so the wins feel reachable.
          </p>
        </section>

        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          <section className="space-y-3 p-4">
            <h2 className="text-[15px] font-bold">1 · Your followers</h2>
            <ChipRow items={FOLLOWER_TIERS} value={useExact && exactNum ? effectiveFollowers : followers} onPick={(v) => { setFollowers(v); setUseExact(false); }} name="Followers" />
            <label className="flex items-center justify-between gap-3 text-[13px] text-muted-foreground">
              Enter exact number
              <Switch checked={useExact} onCheckedChange={setUseExact} aria-label="Enter exact follower number" />
            </label>
            {useExact && (
              <input
                inputMode="numeric"
                placeholder="e.g. 3400"
                value={exact}
                onChange={(e) => setExact(e.target.value)}
                aria-label="Exact followers"
                className="h-11 w-full rounded-lg border border-border bg-background px-3 text-[15px] tabular-nums outline-hidden focus:border-primary"
              />
            )}
          </section>

          <section className="space-y-3 p-4">
            <h2 className="text-[15px] font-bold">2 · Your views benchmark</h2>
            <p className="text-[13px] text-muted-foreground">Usual views per Reel</p>
            <ChipRow items={VIEW_TIERS} value={usual} onPick={setUsual} name="Usual views per Reel" />
            <p className="pt-1 text-[13px] text-muted-foreground">Highest Reel views so far</p>
            <ChipRow items={HIGHEST_TIERS} value={highest} onPick={setHighest} name="Highest Reel views" />
          </section>

          <section className="space-y-3 p-4">
            <h2 className="text-[15px] font-bold">3 · Your recording setup</h2>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["phone", "📱", "Phone Only", "Room / Raw"],
                  ["mic", "🎙️", "Mic / Basic Studio", "Any external mic"],
                ] as const
              ).map(([id, icon, t, sub]) => {
                const on = setup === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setSetup(id)}
                    className={`rounded-xl p-[2px] transition-transform active:scale-[0.98] ${on ? "bg-ig-gradient" : "bg-border"}`}
                  >
                    <span className="flex h-full flex-col items-start gap-1 rounded-[10px] bg-card p-3 text-left">
                      <span className="text-[28px]" aria-hidden>{icon}</span>
                      <span className="text-[14px] font-bold leading-tight">{t}</span>
                      <span className="text-[12px] text-muted-foreground">{sub}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="pt-1 text-[13px] text-muted-foreground">What instrument do you play to?</p>
            <div className="no-scrollbar -mx-4 -mt-1 flex gap-1.5 overflow-x-auto px-4" role="radiogroup" aria-label="Instrument you play to">
              {INSTRUMENTS.map((i) => {
                const on = instrument === i.id;
                return (
                  <button
                    key={i.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => prefActions.set({ instrument: on ? null : i.id })}
                    className={`${chipBase} px-3 py-1.5 text-[13px] ${on ? chipOn : chipOff}`}
                  >
                    {i.label}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      <BottomDock>
        <button type="button" disabled={!ready} onClick={submit} className={igButton}>
          Show My Niche Feed →
        </button>
        <Link
          to="/feed"
          onClick={() => actions.skipBenchmark()}
          className="mt-2 block py-1 text-center text-[13px] font-semibold text-muted-foreground"
        >
          Skip for now
        </Link>
      </BottomDock>
    </>
  );
}
