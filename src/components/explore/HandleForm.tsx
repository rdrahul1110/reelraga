import { useId, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { cleanHandle, handleOk } from "@/lib/explore";
import { logEvent } from "@/lib/landing";
import { PREVIEW_KEY, unlockPreview } from "@/lib/waitlist";

/** The handle box. No password, no sign-up: it only opens /picks. */
export function HandleForm({ from, button = "Show my 3 Reels", pop = false }: { from: "landing" | "you" | "picks"; button?: string; /** Landing page look: ink button on a colour block. */ pop?: boolean }) {
  const id = useId();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  return (
    // Works even if someone submits before the page's code has loaded: the browser then opens /picks by itself.
    <form
      action="/picks"
      method="get"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const h = cleanHandle(text);
        if (!h) return setError("Type your handle first");
        if (!handleOk(h)) return setError("That doesn't look like an Instagram handle. Try it without spaces.");
        logEvent("handle_search", { from });
        unlockPreview();
        void navigate({ to: "/picks", search: { h } });
      }}
    >
      <label htmlFor={id} className="mb-2 block text-[14px] font-bold">
        Your Instagram handle
      </label>
      <div className={`flex flex-wrap gap-2 rounded-2xl bg-card p-1.5 text-foreground ${pop ? "border-2 border-pop-ink focus-within:ring-4 focus-within:ring-white/60" : "border border-foreground/50 focus-within:border-foreground"}`}>
        <span className="flex min-w-0 flex-[1_1_120px] items-center pl-2.5">
          <span aria-hidden className="text-[17px] font-bold text-muted-foreground">
            @
          </span>
          <input
            id={id}
            name="h"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError("");
            }}
            placeholder="your_handle"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            aria-invalid={Boolean(error)}
            aria-describedby={`${id}-e`}
            className="min-h-12 w-full min-w-0 bg-transparent px-2 text-[17px] font-semibold outline-none placeholder:font-medium placeholder:text-muted-foreground"
          />
        </span>
        <button type="submit" className={`min-h-12 rounded-xl px-5 text-[16px] font-bold transition-transform active:scale-[0.98] ${pop ? "flex-none bg-pop-ink text-white" : "flex-[1_0_auto] bg-ig-gradient text-primary-foreground"}`}>
          {button}
        </button>
      </div>
      <p id={`${id}-e`} aria-live="polite" className={`text-[13px] font-semibold ${pop ? (error ? "mt-1.5 text-pop-ink" : "") : "mt-1.5 min-h-5 text-crowded"}`}>
        {error}
      </p>
      <input type="hidden" name="preview" value={PREVIEW_KEY} />
    </form>
  );
}
