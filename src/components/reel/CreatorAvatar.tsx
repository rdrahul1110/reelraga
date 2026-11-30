export function CreatorAvatar({ handle, ring, size = 36 }: { handle: string; ring: boolean; size?: number }) {
  const initials = handle
    .split(/[._]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full ${ring ? "bg-ig-gradient p-[2px]" : "bg-border p-px"}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <span className="grid size-full place-items-center rounded-full border-2 border-card bg-secondary text-[11px] font-bold text-foreground">
        {initials}
      </span>
    </span>
  );
}
