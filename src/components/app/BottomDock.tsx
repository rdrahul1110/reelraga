import type { ReactNode } from "react";

/** Sticky action area that sits above the bottom tab bar (or at the bottom, on a page without tabs), inside the phone column. */
export function BottomDock({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(56px+env(safe-area-inset-bottom))] [body:has([data-no-tabs])_&]:bottom-[env(safe-area-inset-bottom)] z-30 mx-auto w-full max-w-[430px]">
      <div className="pointer-events-auto bg-linear-to-t from-background via-background/95 to-background/0 px-4 pb-3 pt-6">
        {children}
      </div>
    </div>
  );
}
