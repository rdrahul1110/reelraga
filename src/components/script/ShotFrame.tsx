import type { Shot } from "@/lib/shotList";

/** Plain-word labels and the small framing drawing for one take of a shot list. */
export const SIZE: Record<string, string> = { extreme_close: "Face fills frame", close: "Head and shoulders", medium: "Chest up", waist: "Waist up", full: "Full body", wide: "Whole room", hands_only: "Hands only", top_down: "From above", text_card: "Text card" };
export const ANGLE: Record<string, string> = { eye: "Phone at eye level", low: "Phone below, tilted up", high: "Phone above, tilted down", overhead: "Phone straight above" };
export const LAYOUT: Record<string, string> = { full: "", top_inset: "Split: your photo on top", text_card: "Full-screen text" };
export const CUT: Record<string, string> = { start: "Opens the Reel", hard_cut: "Straight cut in", jump_cut: "Jump cut in", punch_in: "Punch in (tighter)", whip: "Whip pan in" };

/* framing drawing (SVG markup): how much of the person is in a 9:16 frame */
function person(size: string) {
  const P = ({ extreme_close: [45, 82, 40], close: [45, 64, 22], medium: [45, 56, 15], waist: [45, 46, 11], full: [45, 30, 6.5], wide: [52, 78, 4.2] } as Record<string, number[]>)[size];
  if (!P) return "";
  const [x, y, r] = P as [number, number, number], sw = r * 3.3, top = y + r * 1.05;
  const legs = size === "full" ? `<rect x="${x - r * 1.1}" y="${y + r * 9}" width="${r * 0.9}" height="${r * 8}" rx="2" fill="#2a2a3a"/><rect x="${x + r * 0.2}" y="${y + r * 9}" width="${r * 0.9}" height="${r * 8}" rx="2" fill="#2a2a3a"/>` : "";
  const torsoH = size === "full" ? r * 8 : size === "wide" ? r * 7 : 160;
  return `${legs}<path d="M${x - sw / 2} ${top + r * 0.9} Q${x - sw / 2} ${top} ${x - r * 0.6} ${top} L${x + r * 0.6} ${top} Q${x + sw / 2} ${top} ${x + sw / 2} ${top + r * 0.9} L${x + sw / 2 - r * 0.2} ${top + torsoH} L${x - sw / 2 + r * 0.2} ${top + torsoH} Z" fill="#e1306c"/>
  <rect x="${x - r * 0.35}" y="${y + r * 0.6}" width="${r * 0.7}" height="${r * 0.7}" fill="#c98f74"/><circle cx="${x}" cy="${y}" r="${r}" fill="#dea585"/>
  <path d="M${x - r} ${y - r * 0.1} Q${x - r} ${y - r * 1.15} ${x} ${y - r * 1.1} Q${x + r} ${y - r * 1.15} ${x + r} ${y - r * 0.1} Q${x + r * 0.6} ${y - r * 0.7} ${x} ${y - r * 0.65} Q${x - r * 0.6} ${y - r * 0.7} ${x - r} ${y - r * 0.1} Z" fill="#241a1a"/>
  ${r > 9 ? `<circle cx="${x - r * 0.35}" cy="${y + r * 0.05}" r="${r * 0.08}" fill="#241a1a"/><circle cx="${x + r * 0.35}" cy="${y + r * 0.05}" r="${r * 0.08}" fill="#241a1a"/>` : ""}`;
}
function room(size: string, small = false) {
  let s = `<rect width="90" height="160" fill="#3b3146"/>${small ? "" : `<rect x="62" y="10" width="22" height="34" rx="2" fill="#6f6280" opacity=".6"/>`}`;
  if (size === "full" || size === "wide") s += `<rect y="128" width="90" height="32" fill="#2b2333"/>`;
  if (size === "wide") s += `<rect x="6" y="104" width="40" height="26" rx="3" fill="#574869"/>`;
  if (size === "waist") s += `<rect x="0" y="132" width="90" height="28" fill="#5a4636"/>`;
  return s;
}
function frameSVG(sh: Pick<Shot, "size" | "layout">) {
  if (sh.layout === "text_card" || sh.size === "text_card") return `<rect width="90" height="160" fill="#e1306c"/><rect x="14" y="62" width="62" height="7" rx="3" fill="#fff"/><rect x="20" y="74" width="50" height="7" rx="3" fill="#fff"/>`;
  if (sh.size === "hands_only" || sh.size === "top_down") return `<rect width="90" height="160" fill="#5a4636"/><rect x="25" y="62" width="40" height="30" rx="4" fill="#d9d0c3"/><ellipse cx="20" cy="104" rx="10" ry="15" fill="#dea585"/><ellipse cx="70" cy="104" rx="10" ry="15" fill="#dea585"/>`;
  if (sh.layout === "top_inset") {
    const s = 0.5625;
    return `<rect width="90" height="160" fill="#3b3146"/><rect x="7" y="9" width="76" height="52" rx="4" fill="#59486a"/><path d="M14 54 L32 32 L44 46 L54 36 L76 54 Z" fill="#7d6a93"/><circle cx="66" cy="22" r="5" fill="#9b88b3"/>
      <g transform="translate(${(90 - 90 * s) / 2} 68) scale(${s})">${room(sh.size, true)}${person(sh.size)}</g>`;
  }
  return room(sh.size) + person(sh.size);
}
export const Frame = ({ shot, className }: { shot: Pick<Shot, "size" | "layout">; className?: string }) => (
  <svg viewBox="0 0 90 160" aria-hidden className={className} dangerouslySetInnerHTML={{ __html: frameSVG(shot) }} />
);

