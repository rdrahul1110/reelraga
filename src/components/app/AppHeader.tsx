import type { ReactNode } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { LogoMark } from "./Logo";

interface Props {
  /** Kept for old call sites; the step bar is gone (onboarding happens on /start). */
  step?: number;
  back?: boolean;
  /** Where "back" goes when this page was opened by a link. For pages without tabs, so nobody gets stuck. */
  backTo?: "/ready";
  title?: string;
  /** Optional control in the top-right corner (e.g. Skip). */
  action?: ReactNode;
  /** Extra sticky content shown under the title row (context bars, filters). */
  children?: ReactNode;
}

export function AppHeader({ back = false, backTo, title, action, children }: Props) {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur-md">
      <div className="grid h-12 grid-cols-[40px_minmax(0,1fr)_40px] items-center px-2">
        <div>
          {back && (
            <button
              type="button"
              aria-label="Go back"
              onClick={() => (backTo && !router.history.canGoBack() ? void router.navigate({ to: backTo }) : router.history.back())}
              className="grid size-9 place-items-center rounded-full text-foreground active:scale-95"
            >
              <ChevronLeft className="size-6" />
            </button>
          )}
        </div>
        <Link to="/" className="flex min-w-0 items-center justify-center gap-2">
          <LogoMark className="size-6 shrink-0" />
          <span className="truncate text-[17px] font-bold tracking-tight">{title ?? "Riyaz"}</span>
        </Link>
        <div className="flex justify-end">{action}</div>
      </div>
      {children}
    </header>
  );
}
