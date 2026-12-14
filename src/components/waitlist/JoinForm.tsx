import { useEffect, useId, useState, type FormEvent } from "react";
import { Check, ChevronDown, Copy, Gift, Loader2, PartyPopper, Share2 } from "lucide-react";
import { toast } from "sonner";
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

/** Name + email or WhatsApp. After joining it turns into the thank-you card. */
export function JoinForm({ compact = false }: { compact?: boolean }) {
  const id = useId();
  const [contact, setContact] = useState<Contact>("whatsapp");
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const [category, setCategory] = useState("");
  const [instagram, setInstagram] = useState("");
  const [consent, setConsent] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<WaitlistStatus | null>(null);
  const [known, setKnown] = useState<Answers>({});

  // Someone who already joined on this device sees their place, not the form again.
  useEffect(() => {
    const code = savedCode();
    if (code) void getStatus(code).then((s) => s && setStatus(s)).catch(() => undefined);
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const handle = instagram.trim();
      const about: Pick<Answers, "creator_type" | "instagram"> = {
        ...(category ? { creator_type: category } : {}),
        ...(handle ? { instagram: handle } : {}),
      };
      const r = await joinWaitlist(
        contact === "email"
          ? { name, email: value, consent_email: consent, ...about }
          : { name, whatsapp: value, consent_whatsapp: consent, ...about },
      );
      setKnown(about);
      setStatus(r);
      toast(r.already ? "You're already on the list!" : "You're in! 🎉");
    } catch (err) {
      toast((err as Error).message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (status) return <ThankYou status={status} known={known} />;

  return (
    <form onSubmit={submit} className={`w-full ${compact ? "max-w-md" : "max-w-lg"} space-y-3`} aria-label="Join the waitlist">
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
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="sr-only" htmlFor={`${id}-name`}>
          Your name
        </label>
        <input id={`${id}-name`} required autoComplete="name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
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
          className={inputCls}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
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
      </div>
      <div>
        <label className="sr-only" htmlFor={`${id}-instagram`}>
          Your Instagram handle (optional)
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] text-muted-foreground" aria-hidden>
            @
          </span>
          <input
            id={`${id}-instagram`}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="your Instagram handle (optional)"
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
            maxLength={80}
            aria-describedby={`${id}-instagram-why`}
            className={`${inputCls} pl-8`}
          />
        </div>
        <p id={`${id}-instagram-why`} className="mt-1.5 text-[12px] leading-snug text-muted-foreground">
          We'll use it to find Reels from creators like you, so your feed is ready on day 1. We only look at public Reels.
        </p>
      </div>
      <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-snug text-muted-foreground">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-[var(--primary)]" />
        {contact === "whatsapp"
          ? "Send me a WhatsApp message when it's my turn. No spam, ever."
          : "Email me when it's my turn. No spam, ever."}
      </label>
      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-ig-gradient text-[16px] font-bold text-primary-foreground shadow-ig transition-transform active:scale-[0.98] disabled:opacity-60"
      >
        {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
        Join the waitlist
      </button>
      <p className="text-center text-[12px] text-muted-foreground">Free account audit for early members · No password needed</p>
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
