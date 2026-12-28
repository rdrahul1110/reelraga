import { useId, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { askAgain, cleanHandle, handleOk } from "@/lib/explore";
import { keptLookStore } from "@/lib/firstLook";
import { logEvent } from "@/lib/landing";
import { useLocal } from "@/lib/local";
import { PREVIEW_KEY, unlockPreview } from "@/lib/waitlist";

export type HandleFrom = "landing" | "you" | "picks" | "app";

/** Checks a typed handle and opens /picks with it. Shared by every handle box. */
export function useHandleSubmit(from: HandleFrom, text: string) {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const h = cleanHandle(text);
    if (!h) return setError("Type your handle first");
    if (!handleOk(h)) return setError("That doesn't look like an Instagram handle. Try it without spaces.");
    logEvent("handle_search", { from });
    unlockPreview();
    askAgain();
    void navigate({ to: "/picks", search: { h } });
  };
  return { error, clearError: () => setError(""), submit };
}

/** The handle box. No password, no sign-up: it only opens /picks. */
export function HandleForm({ from, button = "Show my 3 Reels", initial = "" }: { from: HandleFrom; button?: string; initial?: string }) {
  const id = useId();
  const [text, setText] = useState(initial);
  const { error, clearError, submit } = useHandleSubmit(from, text);
  const kept = useLocal(keptLookStore);
  return (
    // Works even if someone submits before the page's code has loaded: the browser then opens /picks by itself.
    <form
      action="/picks"
      method="get"
      noValidate
      onSubmit={submit}
    >
      <label htmlFor={id} className="mb-2 block text-[14px] font-bold">
        Your Instagram handle
      </label>
      <div className="flex flex-wrap gap-2 rounded-2xl border border-foreground/50 bg-card p-1.5 focus-within:border-foreground">
        <span className="flex min-w-0 flex-[1_1_150px] items-center pl-2.5">
          <span aria-hidden className="text-[17px] font-bold text-muted-foreground">
            @
          </span>
          <input
            id={id}
            name="h"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              clearError();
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
        <button type="submit" className="min-h-12 flex-[1_0_auto] rounded-xl bg-ig-gradient px-5 text-[16px] font-bold text-primary-foreground transition-transform active:scale-[0.98]">
          {button}
        </button>
      </div>
      <p id={`${id}-e`} aria-live="polite" className="mt-1.5 min-h-5 text-[13px] font-semibold text-crowded">
        {error}
      </p>
      {kept && (
        <Link to="/picks" search={{ h: kept.handle, c: kept.names }} onClick={() => unlockPreview()} className="inline-flex min-h-11 items-center text-[14.5px] font-semibold underline underline-offset-4">
          See my results for @{kept.handle}
        </Link>
      )}
      <input type="hidden" name="preview" value={PREVIEW_KEY} />
    </form>
  );
}
