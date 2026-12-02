import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app/AppHeader";
import { BottomDock } from "@/components/app/BottomDock";
import { chipBase, chipOff, chipOn, igButton } from "@/components/app/ui-classes";
import { GENRES, INSTRUMENTS, SUB_STYLES, TIME_WINDOWS } from "@/data/mockData";
import { ctaLabel, MAX_STYLES, matchNiche, toggleSubStyle, trendPulse, windowInfo } from "@/lib/discovery";
import { getPrefs, LANGUAGES, nextStep, prefActions, useUserPrefs, VOICE_GENDERS, VOICE_RANGES } from "@/lib/prefs";
import { actions, useAppState } from "@/lib/store";

const smallChip = `${chipBase} px-3 py-1.5 text-[13px]`;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Pick your niche — ReelRaga" },
      { name: "description", content: "Choose your singing genre, 1–3 sub-styles and a time window to find breakout Reels in your exact lane." },
      { property: "og:title", content: "Pick your niche — ReelRaga" },
      { property: "og:description", content: "Find breakout singing Reels in your exact genre and sub-style." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NichePicker,
});

function NichePicker() {
  const navigate = useNavigate();
  const { niche, benchmark, benchmarkSkipped } = useAppState();
  const prefs = useUserPrefs();
  const { exact, close } = matchNiche(niche);
  const pulse = trendPulse(niche);
  const atMax = niche.subStyles.length >= MAX_STYLES;

  const onStyle = (id: (typeof SUB_STYLES)[number]["id"]) => {
    const r = toggleSubStyle(niche.subStyles, id);
    if (r.blocked === "max") toast("Max 3 styles", { description: "Deselect one to swap it for this style." });
    else if (r.blocked === "min") toast("Keep at least 1 style", { description: "Pick another style before removing this one." });
    else actions.setSubStyles(r.styles);
  };

  const go = () => {
    navigate({ to: nextStep(getPrefs(), Boolean(benchmark) || benchmarkSkipped) });
  };

  return (
    <>
      <AppHeader step={0} />
      <main className="space-y-6 px-4 pb-40 pt-5">
        <section>
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">What are you singing next?</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">Pick your exact lane — no random generic covers.</p>
        </section>

        <section className="space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[13px] font-semibold">
            🎵 Music <span className="text-muted-foreground">›</span> Singing
            <Lock className="size-3 text-muted-foreground" aria-label="Locked" />
          </span>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="radiogroup" aria-label="Genre">
            {GENRES.map((g) => {
              const on = g.id === niche.genre;
              return (
                <button
                  key={g.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => actions.setGenre(g.id)}
                  className={`${chipBase} ${on ? chipOn : chipOff}`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[15px] font-bold">Sub-styles</h2>
            <span className="text-[12px] font-semibold tabular-nums text-muted-foreground">
              {niche.subStyles.length}/{MAX_STYLES}
            </span>
          </div>
          <p className="-mt-2 text-[13px] text-muted-foreground">Select 1–3 styles for sharper niche matches</p>
          <div className="flex flex-wrap gap-2" aria-label="Sub-styles">
            {SUB_STYLES.map((s) => {
              const on = niche.subStyles.includes(s.id);
              const dimmed = !on && atMax;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  aria-disabled={dimmed}
                  onClick={() => onStyle(s.id)}
                  className={`${chipBase} ${on ? chipOn : chipOff} ${dimmed ? "opacity-40" : ""}`}
                >
                  {on && <span aria-hidden>✓</span>}
                  {s.label}
                </button>
              );
            })}
          </div>
          {atMax && <p className="text-[12px] text-muted-foreground">That's 3 — tap a selected style to swap.</p>}
        </section>

        <section className="space-y-4" aria-label="About your voice">
          <div className="space-y-2">
            <h2 className="text-[15px] font-bold">My voice is</h2>
            <div className="flex items-center gap-2">
              <div className="flex gap-1.5" role="radiogroup" aria-label="Voice range">
                {VOICE_RANGES.map((r) => {
                  const on = prefs.voiceRange === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => prefActions.set({ voiceRange: on ? null : r.id })}
                      className={`${smallChip} ${on ? chipOn : chipOff}`}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
              <div className="ml-auto grid shrink-0 grid-cols-2 gap-0.5 rounded-lg bg-secondary p-0.5" role="radiogroup" aria-label="Voice type">
                {VOICE_GENDERS.map((g) => {
                  const on = prefs.voiceGender === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => prefActions.set({ voiceGender: on ? null : g.id })}
                      className={`rounded-md px-2.5 py-1.5 text-[13px] font-semibold transition-all active:scale-[0.97] ${on ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-[15px] font-bold">Instrument / backing</h2>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Instrument or backing">
              {INSTRUMENTS.map((i) => {
                const on = prefs.instrument === i.id;
                return (
                  <button
                    key={i.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => prefActions.set({ instrument: on ? null : i.id })}
                    className={`${smallChip} ${on ? chipOn : chipOff}`}
                  >
                    {i.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-[15px] font-bold">Language comfort</h2>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Language comfort">
              {LANGUAGES.map((l) => {
                const on = prefs.language === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => prefActions.set({ language: on ? null : l.id })}
                    className={`${smallChip} ${on ? chipOn : chipOff}`}
                  >
                    {l.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-[15px] font-bold">Time window</h2>
          <div className="grid grid-cols-4 gap-1 rounded-lg bg-secondary p-1" role="radiogroup" aria-label="Time window">
            {TIME_WINDOWS.map((w) => {
              const on = w.id === niche.window;
              return (
                <button
                  key={w.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => actions.setWindow(w.id)}
                  className={`rounded-md py-2 text-[13px] font-semibold transition-all active:scale-[0.97] ${on ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}
                >
                  {w.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Live pulse</p>
          <p className="mt-1 text-[15px] font-semibold leading-snug">
            🔥 {pulse.label} is up <span className="text-ig-gradient font-extrabold">+{pulse.pct}%</span> in the last{" "}
            {niche.window === "latest" ? "3 days" : windowInfo(niche.window).label.toLowerCase()}
          </p>
          <p className="mt-2 text-[13px] tabular-nums text-muted-foreground">
            {exact.length} exact · {close.length} close matches right now
          </p>
        </section>
      </main>

      <BottomDock>
        <button type="button" onClick={go} className={igButton}>
          {ctaLabel(exact.length, close.length)}
        </button>
      </BottomDock>
    </>
  );
}
