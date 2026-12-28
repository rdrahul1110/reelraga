import { useNavigate } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { APP_NICHES } from "@/lib/explore";
import { logEvent, startAsNewcomer } from "@/lib/landing";

/** "I don't post Reels yet": one question, then the app opens in that niche. */
export function NicheDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[calc(100%-32px)] max-w-[420px] gap-1 rounded-3xl sm:rounded-3xl">
        <DialogTitle className="pr-8 text-[26px] font-extrabold leading-tight tracking-tight">What do you want to make?</DialogTitle>
        <DialogDescription className="text-[16px]">We'll show you a few Reels. Like the ones you'd want to make.</DialogDescription>
        <div className="mt-4 grid gap-2">
          {APP_NICHES.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                logEvent("niche_tap", { niche: n.id, from: "no_reels" });
                startAsNewcomer(n.id);
                void navigate({ to: "/explore" });
              }}
              className="flex min-h-14 items-center justify-between rounded-2xl border border-border bg-card px-5 text-left text-[17px] font-bold transition-colors hover:border-pink-strong hover:bg-pink-soft active:scale-[0.99]"
            >
              {n.label}
              <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
