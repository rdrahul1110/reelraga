import { Bookmark } from "lucide-react";
import { useSave, type StyleSave } from "@/lib/saves";

/** "tile" sits on a cover in the feed; "dock" sits beside the main button on the Reel's page. */
export function SaveButton({ reel, from, variant }: { reel: StyleSave; from: string; variant: "tile" | "dock" }) {
  const { saved, toggle } = useSave(reel, from);
  const look =
    variant === "tile"
      ? "absolute bottom-0 right-0 size-11 text-white drop-shadow active:scale-90"
      : `h-13 w-15 shrink-0 rounded-xl border border-border bg-card active:scale-95 ${saved ? "text-primary-strong" : "text-foreground"}`;
  return (
    <button type="button" aria-pressed={saved} aria-label={`${saved ? "Remove saved" : "Save"} Reel by @${reel.handle}`} onClick={() => void toggle()} className={`grid place-items-center ${look}`}>
      <Bookmark key={saved ? "on" : "off"} className={`size-6 ${saved ? "animate-pop fill-current" : ""}`} aria-hidden />
    </button>
  );
}
