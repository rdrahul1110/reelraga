import { useEffect, useId, useState, type FormEvent } from "react";
import { Check, ChevronDown, Copy, Gift, Loader2, PartyPopper, Share2 } from "lucide-react";
import { toast } from "sonner";
import { logEvent, nicheById, useLandingNiche } from "@/lib/landing";
import {
  CREATOR_CATEGORIES,
  getStatus,
  inviteLink,
  joinWaitlist,
  saveAnswers,
  savedCode,
  type Answers,
  type WaitlistStatus,
} from "@/lib/waitlist";

type Contact = "email" | "whatsapp";

const inputCls =
  "h-12 w-full rounded-xl border border-border bg-card px-4 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary";

/** Step 1: one contact field (+ niche if not picked yet). Name and Instagram handle come after joining. */
export function JoinForm({ compact = false }: { compact?: boolean }) {
  const id = useId();
  const niche = nicheById(useLandingNiche());
  const [contact, setContact] = useState<Contact>("whatsapp");
  const [value, setValue] = useState("");
  const [category, setCategory] = useState("");
  const [consent, setConsent] = useState(true);
  const [busy, setBusy] = useState(false);
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState<WaitlistStatus | null>(null);
  const [known, setKnown] = useState<Answers>({});

  // Someone who already joined on this device sees their place, not the form again.
  useEffect(() => {
    const code = savedCode();
    if (code) void getStatus(code).then((s) => s && setStatus(s)).catch(() => undefined);
  }, []);

  const creatorType = niche?.category ?? category;

  const onStart = () => {
    if (started) return;
    setStarted(true);
    logEvent("form_start", { niche: niche?.id ?? "none" });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const about: Pick<Answers, "creator_type"> = creatorType ? { creator_type: creatorType } : {};
      const r = await joinWaitlist(
        contact === "email"
          ? { name: "", email: value, consent_email: consent, ...about }
          : { name: "", whatsapp: value, consent_whatsapp: consent, ...about },
      );
      setKnown(about);
      setStatus(r);
      logEvent("form_join", { niche: niche?.id ?? "none", already: Boolean(r.already) });
      toast(r.already ? "You're already on the list!" : "You're in! 🎉");
    } catch (err) {
      toast((err as Error).message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (status) return <ThankYou status={status} known={known} />;

  return (
    <form onSubmit={submit} onFocus={onStart} className={`w-full ${compact ? "max-w-md" : "max-w-lg"} space-y-3`} aria-label="Join the waitlist">
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-secondary p-1" role="radiogroup" aria-label="How should we reach you?">
          {(["whatsapp", "email"] as const).map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={contact === c}
              onClick={() => {
                setContact(c);
                setValue("");
              }}
              className={`h-9 rounded-full px-4 text-[13px] font-semibold transition-colors ${contact === c ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
            >
              {c === "whatsapp" ? "WhatsApp" : "Email"}
            </button>
          ))}
        </div>
        {niche && (
          <span className="truncate text-[12.5px] font-semibold text-muted-foreground">
            {niche.emoji} {niche.label}
          </span>
        )}
      </div>
      {!niche && (
        <div className="relative">
          <label className="sr-only" htmlFor={`${id}-category`}>
            What do you create?
          </label>
          <select
            id={`${id}-category`}
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={`${inputCls} cursor-pointer appearance-none pr-10 ${category ? "" : "text-muted-foreground"}`}
          >
            <option value="" disabled>
              What do you create?
            </option>
            {CREATOR_CATEGORIES.map((c) => (
              <option key={c} value={c} className="text-foreground">
                {c}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        </div>
      )}
      <div className="flex gap-2">
        <label className="sr-only" htmlFor={`${id}-contact`}>
          {contact === "email" ? "Email" : "WhatsApp number"}
        </label>
        <input
          id={`${id}-contact`}
          required
          type={contact === "email" ? "email" : "tel"}
          inputMode={contact === "email" ? "email" : "tel"}
          autoComplete={contact === "email" ? "email" : "tel"}
          placeholder={contact === "email" ? "you@email.com" : "WhatsApp number"}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className={`${inputCls} min-w-0 flex-1`}
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-[15px] font-bold text-background transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          Join
        </button>
      </div>
      <label className="flex cursor-pointer items-start gap-2.5 text-[12.5px] leading-snug text-muted-foreground">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-[var(--primary)]" />
        {contact === "whatsapp"
          ? "Message me on WhatsApp when the full product and my free audit are ready. No spam, ever."
          : "Email me when the full product and my free audit are ready. No spam, ever."}
      </label>
    </form>
  );
}

const QUESTIONS: { key: keyof Answers; q: string; options: string[] }[] = [
  { key: "creator_type", q: "What do you create?", options: [...CREATOR_CATEGORIES] },
  { key: "followers_range", q: "How many followers do you have?", options: ["Under 1K", "1K–10K", "10K–50K", "50K–200K", "200K+"] },
  {
    key: "struggle",
    q: "What's your biggest struggle right now?",
    options: ["Not sure what to post", "Low views", "Don't know why some posts work", "Editing my Reels", "No time to plan", "Making it look good on a phone"],
  },
];

function ThankYou({ status, known = {} }: { status: WaitlistStatus; known?: Answers }) {
  const link = inviteLink(status.referral_code);
  // Skip anything they already told us in the form (e.g. what they create).
  const [questions] = useState(() => QUESTIONS.filter((x) => !known[x.key]));
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(known);
  const done = step >= questions.length;

  const pick = (key: keyof Answers, v: string) => {
    const next = { ...answers, [key]: v };
    setAnswers(next);
    setStep((s) => s + 1);
    void saveAnswers(status.referral_code, next).catch(() => undefined);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast("Invite link copied");
    } catch {
      toast(link);
    }
  };
  const share = async () => {
    const text = `I just joined the Riyaz.ai waitlist (#${status.position}). It shows creators what makes Reels take off. Join with my link:`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Riyaz.ai", text, url: link });
      } catch {
        /* closed */
      }
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`, "_blank", "noopener");
    }
  };

  const q = questions[step];
  return (
    <div className="w-full max-w-lg animate-rise rounded-3xl border border-border bg-card p-6 text-left shadow-xl">
      <div className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-ig-gradient text-primary-foreground">
          <PartyPopper className="size-6" aria-hidden />
        </span>
        <div>
          <p className="text-[13px] font-semibold text-muted-foreground">You're on the list</p>
          <p className="text-[26px] font-extrabold leading-tight tabular-nums">You're #{status.position.toLocaleString("en-IN")}</p>
        </div>
      </div>

      <Step2 code={status.referral_code} />

      <div className="mt-5 rounded-2xl bg-primary-soft p-4">
        <p className="flex items-center gap-2 text-[14px] font-bold text-primary-strong">
          <Gift className="size-4" aria-hidden /> Invite 3 friends, skip the line
        </p>
        <p className="mt-1 text-[13px] text-foreground/80 tabular-nums">
          {status.referrals > 0 ? `${status.referrals} friend${status.referrals === 1 ? "" : "s"} joined with your link so far.` : "Share your link. When 3 friends join, you jump ahead."}
        </p>
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => void copy()} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-card text-[14px] font-semibold">
            <Copy className="size-4" aria-hidden /> Copy link
          </button>
          <button type="button" onClick={() => void share()} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-[14px] font-semibold text-primary-foreground">
            <Share2 className="size-4" aria-hidden /> Share
          </button>
        </div>
      </div>

      <div className="mt-5">
        {done ? (
          <p className="flex items-center gap-2 text-[14px] font-semibold text-opportunity-strong">
            <Check className="size-4" aria-hidden /> Thanks! This helps us build the right thing for you.
          </p>
        ) : q ? (
          <div key={q.key} className="animate-rise">
            <p className="text-[12px] font-semibold text-muted-foreground">
              Quick question {step + 1} of {questions.length} (optional)
            </p>
            <p className="mt-1 text-[16px] font-bold">{q.q}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {q.options.map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => pick(q.key, o)}
                  className="min-h-10 rounded-full bg-secondary px-4 text-[13px] font-semibold transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  {o}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setStep(questions.length)} className="mt-3 text-[12px] font-semibold text-muted-foreground underline">
              Skip
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Optional step 2 after joining: name and Instagram handle, so their feed can be ready on day 1. */
function Step2({ code }: { code: string }) {
  const id = useId();
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  if (saved) {
    return (
      <p className="mt-5 flex items-center gap-2 rounded-2xl bg-secondary p-4 text-[14px] font-semibold text-opportunity-strong">
        <Check className="size-4" aria-hidden /> Saved. We'll start finding Reels from creators like you.
      </p>
    );
  }

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() && !handle.trim()) return;
    setBusy(true);
    try {
      await saveAnswers(code, { name: name.trim() || undefined, instagram: handle.trim() || undefined });
      logEvent("step2_save", { handle: Boolean(handle.trim()) });
      setSaved(true);
    } catch (err) {
      toast((err as Error).message || "Couldn't save. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="mt-5 rounded-2xl border border-border p-4">
      <p className="text-[14px] font-bold">Get your feed ready faster (optional)</p>
      <p className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground">
        Add your Instagram handle and we'll start finding Reels from creators like you. We only look at public Reels.
      </p>
      <div className="mt-3 space-y-2">
        <label className="sr-only" htmlFor={`${id}-name`}>
          Your name
        </label>
        <input id={`${id}-name`} autoComplete="name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={inputCls} />
        <label className="sr-only" htmlFor={`${id}-ig`}>
          Your Instagram handle
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] text-muted-foreground" aria-hidden>
            @
          </span>
          <input
            id={`${id}-ig`}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="your Instagram handle"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            maxLength={80}
            className={`${inputCls} pl-8`}
          />
        </div>
        <button
          type="submit"
          disabled={busy || (!name.trim() && !handle.trim())}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-foreground text-[14px] font-bold text-background disabled:opacity-50"
        >
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null} Save
        </button>
      </div>
    </form>
  );
}
