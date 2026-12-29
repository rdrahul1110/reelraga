/** Instagram's official embed for a public post/Reel link, or null if the link isn't one. */
export function igEmbedUrl(link: string | null | undefined): string | null {
  if (!link) return null;
  const m = link.match(/instagram\.com\/(?:[\w.]+\/)?(reel|reels|p|tv)\/([\w-]+)/i);
  if (!m) return null;
  const kind = m[1]!.toLowerCase() === "reels" ? "reel" : m[1]!.toLowerCase();
  return `https://www.instagram.com/${kind}/${m[2]}/embed/`;
}

/** Height Instagram's embed asks for (it posts {"type":"MEASURE","details":{"height":N}}), else null. */
export function igMeasuredHeight(data: unknown): number | null {
  try {
    const d = typeof data === "string" ? JSON.parse(data) : data;
    const h = (d as { type?: string; details?: { height?: unknown } })?.type === "MEASURE" ? Number((d as { details: { height: unknown } }).details.height) : NaN;
    return Number.isFinite(h) && h > 100 && h < 3000 ? Math.round(h) : null;
  } catch {
    return null;
  }
}
