import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

/** Loaded by the page before the scene starts, so canvas lettering never falls back to a system font. */
export const SIGN_FONT = '"Baloo 2 Variable", system-ui, sans-serif';

function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  const c = el.getContext("2d");
  if (!c) throw new Error("2D canvas is not available");
  draw(c);
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Metres of road, shoulders included, covered by the texture's width and by one repeat of its length. */
export const ROAD_TEXTURE = { width: 11, length: 12 };

export function roadTexture(): CanvasTexture {
  const w = 512;
  const px = w / ROAD_TEXTURE.width;
  const t = canvas(w, 512, (c) => {
    c.fillStyle = "#d9a873";
    c.fillRect(0, 0, w, 512);
    c.fillStyle = "#6d6780";
    c.fillRect(0.75 * px, 0, w - 1.5 * px, 512);
    for (let i = 0; i < 2600; i++) {
      const x = (i * 197.3) % w;
      const y = (i * 91.7 + ((i * i) % 53)) % 512;
      c.fillStyle = i % 2 ? "rgba(255,255,255,.055)" : "rgba(30,15,60,.075)";
      c.fillRect(x, y, 3 + (i % 3), 3);
    }
    // Slightly worn wheel tracks
    c.fillStyle = "rgba(30,15,60,.07)";
    for (const m of [2.05, 3.2, 4.95, 6.1, 7.85, 9.0]) c.fillRect((m - 0.22) * px, 0, 0.44 * px, 512);
    c.fillStyle = "#ffd65c";
    c.fillRect(1.0 * px, 0, 0.16 * px, 512);
    c.fillRect(w - 1.16 * px, 0, 0.16 * px, 512);
    c.fillStyle = "#fff8ea";
    for (const m of [-1.45, 1.45]) c.fillRect((5.5 + m - 0.08) * px, 90, 0.16 * px, 230);
  });
  t.wrapT = RepeatWrapping;
  return t;
}

export type SignStyle = { bg: string; ink: string; accent: string };

export function signTexture(lines: string[], style: SignStyle, w = 768, h = 384): CanvasTexture {
  return canvas(w, h, (c) => {
    c.fillStyle = style.bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = style.accent;
    c.lineWidth = h * 0.035;
    c.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1);
    c.textAlign = "center";
    c.textBaseline = "middle";
    const room = (h * 0.8) / lines.length;
    lines.forEach((line, i) => {
      let size = room * 0.92;
      c.font = `800 ${size}px ${SIGN_FONT}`;
      size *= Math.min(1, (w * 0.86) / c.measureText(line).width);
      c.font = `800 ${size}px ${SIGN_FONT}`;
      const y = h * 0.1 + room * (i + 0.5) + size * 0.06;
      c.fillStyle = style.accent;
      c.fillText(line, w / 2 + size * 0.045, y + size * 0.045);
      c.fillStyle = style.ink;
      c.fillText(line, w / 2, y);
    });
  });
}
