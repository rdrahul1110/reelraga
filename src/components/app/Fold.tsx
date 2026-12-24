import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

/**
 * A section people can open and close. The header row is one button (title, a one-line summary, chevron);
 * anything interactive that must stay visible when closed (e.g. "Add all") goes in `actions`, outside that button.
 */
export function Fold({
  title,
  summary,
  icon,
  actions,
  defaultOpen = false,
  children,
  className = "",
  onToggle,
}: {
  title: ReactNode;
  summary?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
  onToggle?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className={`rounded-xl border border-border bg-card ${className}`}>
      <div className="flex items-center gap-2 p-3.5">
        <button
          type="button"
          onClick={() => {
            setOpen(!open);
            onToggle?.(!open);
          }}
          aria-expanded={open}
          aria-controls={`${id}-body`}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          {icon}
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold leading-tight">{title}</span>
            {summary && <span className="block truncate text-[12px] text-muted-foreground">{summary}</span>}
          </span>
          <ChevronDown className={`size-5 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
        {actions}
      </div>
      <div id={`${id}-body`} hidden={!open} className="px-4 pb-4">
        {children}
      </div>
    </section>
  );
}

/** A small "Why?" link that reveals one extra line, so the plan shows actions first and reasons on tap. */
export function MoreLine({ label = "Why?", children }: { label?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="mt-0.5 text-[12px] font-semibold text-muted-foreground underline-offset-2 hover:underline">
        {open ? "Hide" : label}
      </button>
      {open && <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">{children}</p>}
    </>
  );
}
