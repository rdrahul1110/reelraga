import { MessageCircle } from "lucide-react";
import type { ReelOffer } from "@/lib/api";

/**
 * "Comment X to get Y" card. The offer is found by a plain text check on the caption, the spoken words and
 * the on-screen text (no AI), so the keyword and what the viewer gets are exactly what the creator wrote or said.
 */
const COPY: Record<ReelOffer["kind"], { title: string; tip: string }> = {
  comment_to_get: { title: "Comment-to-get trick", tip: "Every viewer who wants it has to comment, and each comment opens a DM with them." },
  dm_to_get: { title: "DM-to-get trick", tip: "Turns viewers into direct conversations, which is where coaching and sales happen." },
  link_in_bio: { title: "Sends viewers to the link in bio", tip: "Simple for sales or tickets, but it asks people to leave the Reel, so fewer follow through." },
  comment_question: { title: "Asks viewers to comment", tip: "An easy question gets comments without giving anything away." },
};

export function OfferCard({ offer }: { offer: ReelOffer | null | undefined }) {
  if (!offer) return null;
  const c = COPY[offer.kind];
  if (!c) return null;
  const word = offer.word ? `“${offer.word}”` : null;
  const line =
    offer.kind === "comment_to_get" ? `Viewers comment ${word ?? "anything"}${offer.gets ? ` to get ${offer.gets}` : ""}.`
    : offer.kind === "dm_to_get" ? `Viewers DM ${word ?? "the creator"}${offer.gets ? ` for ${offer.gets}` : ""}.`
    : offer.kind === "link_in_bio" ? `Link in bio${offer.gets ? `: ${offer.gets}` : ""}.`
    : offer.gets ? `“${offer.gets}”` : "Asks a question to answer in the comments.";
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-1.5 text-[15px] font-bold">
        <MessageCircle className="size-4 text-pink-strong" aria-hidden /> {c.title}
      </h2>
      <p className="mt-1 text-[14px] font-semibold leading-snug">{line}</p>
      <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">{c.tip}</p>
    </section>
  );
}
