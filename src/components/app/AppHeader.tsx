import type { ReactNode } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { LogoMark } from "./Logo";

const STEPS = ["Niche", "Stage", "Reels", "Plan", "Shoot"] as const;

interface Props {
  step?: number;
  back?: boolean;
  title?: string;
  /** Optional control in the top-right corner (e.g. Skip). */
  action?: ReactNode;
  /** Extra sticky content shown under the title row (context bars, filters). */
  children?: ReactNode;
}

export function AppHeader({ step, back = false, title, action, children }: Props) {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur-md">
      <div className="grid h-12 grid-cols-[40px_minmax(0,1fr)_40px] items-center px-2">
        <div>
          {back && (
            <button
              type="button"
              aria-label="Go back"
              onClick={() => router.history.back()}
              className="grid size-9 place-items-center rounded-full text-foreground active:scale-95"
            >
              <ChevronLeft className="size-6" />
            </button>
          )}
        </div>
        <Link to="/" className="flex min-w-0 items-center justify-center gap-2">
          <LogoMark className="size-6 shrink-0" />
          <span className="truncate text-[17px] font-bold tracking-tight">{title ?? "ReelRaga"}</span>
        </Link>
        <div className="flex justify-end">{action}</div>
      </div>
      {step !== undefined && (
        <div className="flex items-center gap-1 px-4 pb-2" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <div key={s} className="flex flex-1 flex-col gap-1">
              <div
                className={`h-[3px] rounded-full transition-colors ${i <= step ? "bg-ig-gradient" : "bg-secondary"}`}
              />
              <span
                className={`text-center text-[10px] font-medium uppercase tracking-wide ${i === step ? "text-foreground" : "text-muted-foreground"}`}
              >
                {s}
              </span>
            </div>
          ))}
        </div>
      )}
      {children}
    </header>
  );
}
