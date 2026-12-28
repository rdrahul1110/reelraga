import { useState, type ReactNode } from "react";
import { createFileRoute, Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { AppHeader } from "@/components/app/AppHeader";
import { BottomDock } from "@/components/app/BottomDock";
import { chipBase, chipOff, chipOn, igButton } from "@/components/app/ui-classes";
import { ownNumbers } from "@/lib/checkin";
import { countHint, parseCount } from "@/lib/format";
import { cleanProfile, profileStore, useProfile, type FilmSpot, type Instrument, type Profile, type Setup, type Voice } from "@/lib/local";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About you — Riyaz" },
      { name: "description", content: "Tell us how you sing and record, so your feed shows Reels you could actually make." },
      { property: "og:title", content: "About you — Riyaz" },
      { property: "og:description", content: "Tell us how you sing and record, so your feed fits you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: About,
});

const SETUPS: { id: Setup; label: string }[] = [
  { id: "phone", label: "Phone only" },
  { id: "mic", label: "Phone + mic" },
];
const VOICES: { id: Voice; label: string }[] = [
  { id: "female", label: "Female" },
  { id: "male", label: "Male" },
];
const INSTRUMENTS: { id: Instrument; label: string }[] = [
  { id: "none", label: "No instrument" },
  { id: "guitar", label: "Guitar" },
  { id: "harmonium", label: "Harmonium" },
  { id: "keys", label: "Keys" },
];
const SPOTS: { id: FilmSpot; label: string }[] = [
  { id: "bedroom", label: "Bedroom" },
  { id: "home", label: "Home" },
  { id: "outdoors", label: "Outdoors" },
  { id: "car", label: "Car" },
  { id: "studio", label: "Studio" },
];
const TALKS: { id: "yes" | "no"; label: string }[] = [
  { id: "yes", label: "Yes" },
  { id: "no", label: "No, only sing" },
];

function About() {
  const hydrated = useHydrated();
  const profile = useProfile();
  // Remount once the saved answers are readable, so the form starts from them.
  return <AboutForm key={hydrated ? "saved" : "blank"} initial={profile} />;
}

/** Under a number box: what we understood, or how to write it. */
function CountHint({ id, text }: { id: string; text: string }) {
  const bad = Boolean(text.trim()) && parseCount(text) === null;
  return (
    <span id={id} aria-live="polite" className="mt-1 block min-h-5 text-[13px] tabular-nums text-muted-foreground">
      {bad ? "Type it like 3000 or 1.2K." : countHint(text)}
    </span>
  );
}

function Group({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="text-[14px] font-bold">
        {label} {hint && <span className="font-medium text-muted-foreground">· {hint}</span>}
      </legend>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Chips<T extends string>({ options, isOn, onTap }: { options: { id: T; label: string }[]; isOn: (id: T) => boolean; onTap: (id: T) => void }) {
  return (
    <>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={isOn(o.id)} onClick={() => onTap(o.id)} className={`${chipBase} min-h-11 ${isOn(o.id) ? chipOn : chipOff}`}>
          {o.label}
        </button>
      ))}
    </>
  );
}

function AboutForm({ initial }: { initial: Profile | null }) {
  const navigate = useNavigate();
  const own = ownNumbers(initial);
  const [followers, setFollowers] = useState(own.followers?.toString() ?? "");
  const [usual, setUsual] = useState(initial?.usual_views?.toString() ?? "");
  const [setup, setSetup] = useState<Setup | undefined>(initial?.setup);
  const [voice, setVoice] = useState<Voice | undefined>(initial?.voice);
  const [instrument, setInstrument] = useState<Instrument | undefined>(initial?.instrument);
  const [spots, setSpots] = useState<FilmSpot[]>(initial?.can_film_at ?? []);
  const [talks, setTalks] = useState<"yes" | "no" | undefined>(initial?.talks_to_camera);

  const unclear = [followers, usual].some((s) => s.trim() && parseCount(s) === null);
  const save = () => {
    if (unclear) return;
    const prev = profileStore.get();
    const typed = parseCount(followers);
    profileStore.set(
      cleanProfile({
        genre: prev?.genre,
        sub_style: prev?.sub_style,
        time_window: prev?.time_window,
        // Left empty: keep the size they picked earlier, so the Reels still fit. It is never shown as their number.
        followers: typed ?? (ownNumbers(prev).followers == null ? prev?.followers : undefined),
        followers_exact: typed !== null || undefined,
        usual_views: parseCount(usual),
        setup,
        voice,
        instrument,
        can_film_at: spots,
        talks_to_camera: talks,
      }),
    );
    void navigate({ to: "/feed" });
  };

  const input =
    "h-12 w-full rounded-lg border border-input bg-card px-3 text-[16px] font-semibold tabular-nums outline-hidden placeholder:font-normal placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/30";

  return (
    <>
      <AppHeader
        step={1}
        back
        action={
          <Link to="/feed" className="grid h-11 place-items-center px-2 text-[14px] font-semibold text-primary-strong">
            Skip
          </Link>
        }
      />
      <main className="space-y-6 px-4 pb-40 pt-5">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-tight">About you</h1>
          <p className="mt-1 text-[14px] text-muted-foreground">Every question is optional. The more you tell us, the closer the Reels are to you.</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-[14px] font-bold">Followers</span>
            <input className={`${input} mt-2`} autoComplete="off" aria-describedby="followers-hint" value={followers} onChange={(e) => setFollowers(e.target.value)} placeholder="e.g. 3000" />
            <CountHint id="followers-hint" text={followers} />
          </label>
          <label className="block">
            <span className="text-[14px] font-bold">Usual views per Reel</span>
            <input className={`${input} mt-2`} autoComplete="off" aria-describedby="usual-hint" value={usual} onChange={(e) => setUsual(e.target.value)} placeholder="e.g. 2000" />
            <CountHint id="usual-hint" text={usual} />
          </label>
        </div>

        <Group label="How do you record?">
          <Chips options={SETUPS} isOn={(id) => setup === id} onTap={(id) => setSetup(setup === id ? undefined : id)} />
        </Group>
        <Group label="Your voice">
          <Chips options={VOICES} isOn={(id) => voice === id} onTap={(id) => setVoice(voice === id ? undefined : id)} />
        </Group>
        <Group label="Do you play while you sing?">
          <Chips options={INSTRUMENTS} isOn={(id) => instrument === id} onTap={(id) => setInstrument(instrument === id ? undefined : id)} />
        </Group>
        <Group label="Where can you film?" hint="pick any">
          <Chips options={SPOTS} isOn={(id) => spots.includes(id)} onTap={(id) => setSpots((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))} />
        </Group>
        <Group label="Happy to talk to camera?">
          <Chips options={TALKS} isOn={(id) => talks === id} onTap={(id) => setTalks(talks === id ? undefined : id)} />
        </Group>
      </main>
      <BottomDock>
        <button type="button" onClick={save} disabled={unclear} className={`${igButton} disabled:opacity-50`}>
          Show my Reels
        </button>
      </BottomDock>
    </>
  );
}
