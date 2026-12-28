import { HandleForm } from "@/components/explore/HandleForm";
import { myHandleStore } from "@/lib/explore";
import { useLocal } from "@/lib/local";

/** For people who came in without a handle: the way back to ideas made from their own page. */
export function AddHandleCard({ className = "" }: { className?: string }) {
  const mine = useLocal(myHandleStore);
  if (mine) return null;
  return (
    <section aria-labelledby="add-handle-h" className={`rounded-2xl bg-pink-soft p-4 ${className}`}>
      <h2 id="add-handle-h" className="text-[18px] font-extrabold tracking-tight">
        Posted your first Reel?
      </h2>
      <p className="mb-3 mt-0.5 text-[14.5px] text-foreground/80">Add your handle and get ideas made from your own page.</p>
      <HandleForm from="app" button="Get my 3 Reels" />
    </section>
  );
}
