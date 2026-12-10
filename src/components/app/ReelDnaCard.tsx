import { useEffect, useState } from "react";
import { Download, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { fmtReach } from "@/lib/format";
import { dnaTraits, type IgFirstWin } from "@/lib/igAuth";

const W = 1080;
const H = 1920;

/** Wraps text onto lines no wider than `max` pixels. */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > max && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draws the Story-sized card. Text only: Instagram's images can't be drawn onto a canvas that we then export. */
function draw(d: IgFirstWin, traits: string[]): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#F58529");
  g.addColorStop(0.5, "#DD2A7B");
  g.addColorStop(1, "#8134AF");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const font = (px: number, weight = 800) => `${weight} ${px}px Inter, system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = "#fff";
  ctx.textBaseline = "top";

  ctx.font = font(44, 700);
  ctx.globalAlpha = 0.9;
  ctx.fillText(`@${d.creator?.username ?? "me"}`, 96, 170);
  ctx.globalAlpha = 1;
  ctx.font = font(120);
  ctx.fillText("My Reel DNA", 96, 240);
  ctx.font = font(40, 600);
  ctx.globalAlpha = 0.9;
  ctx.fillText(`What my best Reels have in common`, 96, 390);
  ctx.globalAlpha = 1;

  let y = 540;
  for (const t of traits) {
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.font = font(58, 800);
    const lines = wrap(ctx, t, W - 96 * 2 - 150);
    const h = 70 * lines.length + 80;
    ctx.beginPath();
    ctx.roundRect(96, y, W - 192, h, 40);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(96 + 75, y + h / 2, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#DD2A7B";
    ctx.font = font(40, 800);
    ctx.fillText("✓", 96 + 60, y + h / 2 - 22);
    ctx.fillStyle = "#fff";
    ctx.font = font(58, 800);
    lines.forEach((l, i) => ctx.fillText(l, 96 + 140, y + 40 + i * 70));
    y += h + 32;
  }

  if (d.best?.x_usual) {
    y += 40;
    ctx.font = font(44, 600);
    ctx.globalAlpha = 0.9;
    ctx.fillText("My best Reel got", 96, y);
    ctx.globalAlpha = 1;
    ctx.font = font(150);
    ctx.fillText(`${fmtReach(d.best.x_usual)}`, 96, y + 60);
    ctx.font = font(44, 600);
    ctx.fillText("my usual views", 96, y + 230);
  }

  ctx.font = font(40, 700);
  ctx.globalAlpha = 0.95;
  ctx.fillText("Find your Reel DNA on Riyaz.ai", 96, H - 190);
  ctx.globalAlpha = 1;
  return c;
}

export function ReelDnaCard({ d }: { d: IgFirstWin }) {
  const traits = dnaTraits(d);
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (traits.length < 2) return;
    let made: string | null = null;
    void document.fonts.ready.then(() => {
      draw(d, traits).toBlob((b) => {
        if (!b) return;
        made = URL.createObjectURL(b);
        setBlob(b);
        setUrl(made);
      }, "image/png");
    });
    return () => {
      if (made) URL.revokeObjectURL(made);
    };
    // the card only depends on the creator's data, which doesn't change on this screen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d]);

  if (traits.length < 2) return null;
  const name = `reel-dna-${d.creator?.username ?? "me"}.png`;

  const share = async () => {
    if (!blob) return;
    setBusy(true);
    try {
      const file = new File([blob], name, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "My Reel DNA" });
      } else {
        save();
        toast("Saved. Post it to your Story from your gallery.");
      }
    } catch {
      /* the creator closed the share sheet */
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
  };

  return (
    <div className="space-y-3">
      <p className="text-[15px] font-extrabold">Your Reel DNA</p>
      <p className="text-[13px] text-muted-foreground">What your best Reels have in common, ready for your Story.</p>
      <div className="mx-auto w-48 overflow-hidden rounded-2xl shadow-ig" style={{ aspectRatio: "9 / 16" }}>
        {url ? <img src={url} alt={`Reel DNA: ${traits.join(", ")}`} className="size-full object-cover" /> : <div className="size-full animate-pulse bg-ig-gradient" />}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => void share()} disabled={!blob || busy} className={igButton}>
          {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Share2 className="size-5" aria-hidden />} Share
        </button>
        <button type="button" onClick={save} disabled={!url} className={secondaryButton}>
          <Download className="size-5" aria-hidden /> Save
        </button>
      </div>
    </div>
  );
}
