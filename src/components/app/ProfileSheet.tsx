import { useSyncExternalStore } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Camera, ChevronRight } from "lucide-react";
import { chipBase, chipOff, chipOn, igButton } from "@/components/app/ui-classes";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { lanesQuery } from "@/lib/api";
import { SIZE_FOLLOWERS } from "@/lib/checkin";
import { humanise } from "@/lib/format";
import { appNiche, browseAllStore, discoverPath, isStyleNiche, landingNicheStore, startAnswersStore, type AppNiche, type StartAnswers } from "@/lib/landing";
import { cleanProfile, profileStore, useLocal, useProfile, type Instrument, type Profile, type Setup, type TimeWindow } from "@/lib/local";

// Open/close state for the one profile sheet mounted in the root layout.
let open = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
export const openProfile = () => {
  open = true;
  emit();
};
const closeProfile = () => {
  open = false;
  emit();
};
const useOpen = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => open,
    () => false,
  );

const NICHES: { id: AppNiche; label: string }[] = [
  { id: "singing", label: "🎤 Singing" },
  { id: "guitar", label: "🎸 Guitar" },
  { id: "fashion", label: "👗 Fashion" },
  { id: "grwm", label: "💄 GRWM" },
  { id: "fitness", label: "🏋️ Fitness" },
];
const SIZES: { id: NonNullable<StartAnswers["size"]>; label: string }[] = [
  { id: "new", label: "Just starting" },
  { id: "under1k", label: "Under 1K" },
  { id: "1k10k", label: "1K–10K" },
  { id: "10kplus", label: "10K+" },
];
const WINDOWS: TimeWindow[] = [7, 30, 90];

/** "Your preferences": everything that used to sit above the feed, now one tap away behind the profile icon. Changes apply at once. */
export function ProfileSheet() {
  const isOpen = useOpen();
  const answers = useLocal(startAnswersStore);
  const profile = useProfile();
  const lanes = useQuery({ ...lanesQuery, enabled: isOpen });
  const navigate = useNavigate();
  const niche = appNiche(answers, profile);
  const music = niche === "singing" || niche === "guitar" || niche === null;

  const setProfile = (patch: { [K in keyof Profile]?: Profile[K] | undefined }) => profileStore.set(cleanProfile({ ...(profileStore.get() ?? {}), ...patch }));
  const setNiche = (n: AppNiche) => {
    browseAllStore.set(false);
    startAnswersStore.set({ ...startAnswersStore.get(), niche: n, done: true });
    if (isStyleNiche(n)) landingNicheStore.set(n);
    else {
      const genre = profileStore.get()?.genre ?? lanes.data?.genres.find((g) => g.ready)?.genre;
      const prev = profileStore.get()?.instrument;
      setProfile({ genre, instrument: n === "guitar" ? "guitar" : prev === "guitar" ? undefined : prev });
    }
    void navigate({ to: discoverPath(n, Boolean(profileStore.get()?.genre)) });
  };
  const setSize = (id: NonNullable<StartAnswers["size"]>) => {
    startAnswersStore.set({ ...startAnswersStore.get(), size: id });
    setProfile({ followers: SIZE_FOLLOWERS[id], followers_exact: undefined });
  };

  const genres = (lanes.data?.genres ?? []).filter((g) => g.ready);
  const genre = genres.find((g) => g.genre === profile?.genre);
  const chip = (on: boolean) => `${chipBase} min-h-10 text-[13px] ${on ? chipOn : chipOff}`;
  const label = "text-[13px] font-bold";

  return (
    <Sheet open={isOpen} onOpenChange={(o) => !o && closeProfile()}>
      <SheetContent side="bottom" className="mx-auto max-h-[90dvh] w-full max-w-[430px] gap-0 overflow-y-auto rounded-t-2xl border-border bg-card p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <SheetTitle className="text-[18px] font-extrabold">Your preferences</SheetTitle>
        <SheetDescription className="text-[13px] text-muted-foreground">Changes apply straight away.</SheetDescription>

        <div className="mt-4 space-y-5">
          <fieldset>
            <legend className={label}>What you create</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {NICHES.map((n) => (
                <button key={n.id} type="button" aria-pressed={niche === n.id} onClick={() => setNiche(n.id)} className={chip(niche === n.id)}>
                  {n.label}
                </button>
              ))}
            </div>
          </fieldset>

          {music && genres.length > 0 && (
            <fieldset>
              <legend className={label}>Your style</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {genres.map((g) => (
                  <button key={g.genre} type="button" aria-pressed={profile?.genre === g.genre} onClick={() => setProfile({ genre: g.genre, sub_style: undefined })} className={chip(profile?.genre === g.genre)}>
                    {humanise(g.genre)}
                  </button>
                ))}
              </div>
              {genre && genre.styles.some((s) => s.ready) && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" aria-pressed={!profile?.sub_style} onClick={() => setProfile({ sub_style: undefined })} className={chip(!profile?.sub_style)}>
                    All styles
                  </button>
                  {genre.styles
                    .filter((s) => s.ready)
                    .map((s) => (
                      <button key={s.sub_style} type="button" aria-pressed={profile?.sub_style === s.sub_style} onClick={() => setProfile({ sub_style: s.sub_style })} className={chip(profile?.sub_style === s.sub_style)}>
                        {humanise(s.sub_style)}
                      </button>
                    ))}
                </div>
              )}
            </fieldset>
          )}

          <fieldset>
            <legend className={label}>Your size</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {SIZES.map((s) => (
                <button key={s.id} type="button" aria-pressed={answers.size === s.id} onClick={() => setSize(s.id)} className={chip(answers.size === s.id)}>
                  {s.label}
                </button>
              ))}
            </div>
          </fieldset>

          {music && (
            <fieldset>
              <legend className={label}>How you record</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["phone", "mic"] as Setup[]).map((s) => (
                  <button key={s} type="button" aria-pressed={profile?.setup === s} onClick={() => setProfile({ setup: profile?.setup === s ? undefined : s })} className={chip(profile?.setup === s)}>
                    {s === "phone" ? "Phone only" : "Phone + mic"}
                  </button>
                ))}
                {(["guitar", "keys", "harmonium"] as Instrument[]).map((i) => (
                  <button key={i} type="button" aria-pressed={profile?.instrument === i} onClick={() => setProfile({ instrument: profile?.instrument === i ? undefined : i })} className={chip(profile?.instrument === i)}>
                    {humanise(i)}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {music && (
            <fieldset>
              <legend className={label}>Show Reels from</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {WINDOWS.map((w) => (
                  <button key={w} type="button" aria-pressed={(profile?.time_window ?? 30) === w} onClick={() => setProfile({ time_window: w })} className={chip((profile?.time_window ?? 30) === w)}>
                    Last {w} days
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <Link to="/connect" onClick={closeProfile} className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-background px-3.5 py-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-ig-gradient text-primary-foreground">
              <Camera className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-bold">Your Instagram</span>
              <span className="block text-[12.5px] text-muted-foreground">Report cards and creators like you</span>
            </span>
            <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
          </Link>

          <button type="button" onClick={closeProfile} className={igButton}>
            Done
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
