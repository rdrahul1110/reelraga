import { createContext, useContext, useId, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useHandleSubmit } from "@/components/explore/HandleForm";
import { cleanHandle } from "@/lib/explore";
import { keptLookStore } from "@/lib/firstLook";
import { useLocal } from "@/lib/local";
import { PREVIEW_KEY, unlockPreview } from "@/lib/waitlist";

/** One handle for the whole page: typed once, it shows in every box. */
const HandleContext = createContext<{ text: string; setText: (t: string) => void }>({ text: "", setText: () => undefined });
export function HandleProvider({ children }: { children: ReactNode }) {
  const [text, setText] = useState("");
  return <HandleContext.Provider value={{ text, setText }}>{children}</HandleContext.Provider>;
}
export const useTypedHandle = () => cleanHandle(useContext(HandleContext).text).slice(0, 30);

export const HERO_INPUT = "hero-handle";

/** `big` is the box at the top and the end of the page; the small one sits in every feature section. */
export function HandleBox({ big = false, dark = false, hero = false, onNoReels }: { big?: boolean; dark?: boolean; hero?: boolean; onNoReels?: () => void }) {
  const made = useId();
  const id = hero ? HERO_INPUT : made;
  const { text, setText } = useContext(HandleContext);
  const { error, clearError, submit } = useHandleSubmit("landing", text);
  const kept = useLocal(keptLookStore);
  return (
    // Works even if someone submits before the page's code has loaded: the browser then opens /picks by itself.
    <form action="/picks" method="get" noValidate onSubmit={submit} className={`w-full ${big ? "max-w-[500px]" : "max-w-[440px]"}`}>
      <label htmlFor={id} className="mb-2 block text-[15px] font-bold">
        Your Instagram handle
      </label>
      <div
        className={`flex gap-1.5 rounded-2xl border-[1.5px] bg-card p-1.5 text-foreground focus-within:outline-3 focus-within:outline-offset-2 ${big ? "flex-wrap" : ""} ${dark ? "border-card focus-within:outline-ink-foreground" : "border-foreground focus-within:outline-pink-strong"}`}
      >
        <span className={`flex min-w-0 items-center pl-2.5 ${big ? "flex-[1_1_170px]" : "flex-1"}`}>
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
            className="min-h-12 w-full min-w-0 bg-transparent px-1.5 text-[17px] font-semibold outline-none placeholder:font-medium placeholder:text-muted-foreground"
          />
        </span>
        <button
          type="submit"
          className={`min-h-12 rounded-[11px] bg-pink-strong font-bold text-primary-foreground transition-[transform,background-color] hover:brightness-90 active:scale-[0.98] ${big ? "flex-[1_0_auto] px-6 text-[16px]" : "shrink-0 px-4 text-[15px]"}`}
        >
          Get my 3 Reels
        </button>
      </div>
      <p id={`${id}-e`} aria-live="polite" className={`text-[14px] font-semibold ${error ? "mt-2" : ""} ${dark ? "text-ink-foreground" : "text-crowded"}`}>
        {error}
      </p>
      {big && (
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-5 text-[14px] text-muted-foreground">
          <span>Free. No login, no password.</span>
          {onNoReels && (
            <button type="button" onClick={onNoReels} className="min-h-11 font-semibold text-foreground underline underline-offset-4">
              I don't post Reels yet
            </button>
          )}
        </div>
      )}
      {hero && kept && (
        <Link to="/picks" search={{ h: kept.handle, c: kept.names }} onClick={() => unlockPreview()} className="inline-flex min-h-11 items-center text-[14.5px] font-semibold underline underline-offset-4">
          See my results for @{kept.handle}
        </Link>
      )}
      <input type="hidden" name="preview" value={PREVIEW_KEY} />
    </form>
  );
}
