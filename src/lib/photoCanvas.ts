/**
 * Everything that turns a photograph into the "instant print" artwork used
 * by every keychain, print and preview on the site. Runs entirely in the
 * browser — nothing here ever leaves the device.
 */
import logoUrl from '../assets/memory-booth-logo.png';
import { rng } from './anim';

export type Treatment = 'original' | 'warm' | 'mono' | 'faded';

/** Card (instant print) texture size and the photo window inside it. */
export const CARD_W = 1024;
export const CARD_H = 1276;
export const WIN = { x: 64, y: 64, w: 896, h: 940 } as const;
/** Width / height of the photo window — the camera crop uses the same ratio. */
export const PHOTO_ASPECT = WIN.w / WIN.h;
/** Source photos are kept at 1.25× the window for crisp texture sampling. */
export const SRC_W = Math.round(WIN.w * 1.25);
export const SRC_H = Math.round(WIN.h * 1.25);

let logoPromise: Promise<HTMLImageElement> | null = null;
export function loadLogo(): Promise<HTMLImageElement> {
  if (!logoPromise) {
    logoPromise = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = logoUrl;
    });
  }
  return logoPromise;
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

let grainCanvas: HTMLCanvasElement | null = null;
function grain(): HTMLCanvasElement {
  if (grainCanvas) return grainCanvas;
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(256, 256);
  const r = rng(7);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 110 + r() * 40;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  grainCanvas = c;
  return c;
}

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.22;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The branded "camera-free" photograph: a little booth set with the real logo. */
export async function makeBrandPhoto(): Promise<HTMLCanvasElement> {
  const c = makeCanvas(SRC_W, SRC_H);
  const ctx = c.getContext('2d')!;
  const W = c.width;
  const H = c.height;

  // Booth backdrop — vintage pink with studio light falloff.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#F38AA3');
  bg.addColorStop(1, '#E8657F');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft curtain pleats.
  for (let i = 0; i < 14; i++) {
    const x = (i / 14) * W;
    const g = ctx.createLinearGradient(x, 0, x + W / 14, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.07)');
    g.addColorStop(1, 'rgba(120,20,40,0.07)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, W / 14 + 1, H);
  }
  const light = ctx.createRadialGradient(W * 0.35, H * 0.3, 10, W * 0.5, H * 0.45, W * 0.85);
  light.addColorStop(0, 'rgba(255,243,212,0.55)');
  light.addColorStop(0.55, 'rgba(255,243,212,0.08)');
  light.addColorStop(1, 'rgba(60,10,20,0.18)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, W, H);

  // Floor line of the booth.
  ctx.fillStyle = 'rgba(30,26,23,0.10)';
  ctx.fillRect(0, H * 0.86, W, H * 0.14);

  try {
    const logo = await loadLogo();
    const lw = W * 0.86;
    const lh = (logo.height / logo.width) * lw;
    ctx.save();
    ctx.shadowColor = 'rgba(80,20,35,0.35)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 18;
    ctx.drawImage(logo, (W - lw) / 2, (H - lh) / 2 - H * 0.03, lw, lh);
    ctx.restore();
  } catch {
    /* the logo is bundled locally; if it somehow fails the backdrop still reads well */
  }

  const r = rng(3);
  for (let i = 0; i < 9; i++) {
    const x = r() * W;
    const y = r() * H * 0.85;
    if (Math.abs(x - W / 2) < W * 0.33 && Math.abs(y - H / 2) < H * 0.3) continue;
    sparkle(ctx, x, y, 10 + r() * 22, i % 3 === 0 ? '#1E1A17' : '#FFF3D4');
  }
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,243,212,0.8)' : 'rgba(30,26,23,0.5)';
    ctx.beginPath();
    ctx.arc(r() * W, r() * H, 2 + r() * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

/** Cover-crop any drawable into a new source canvas with the photo aspect. */
export function cropToSource(
  src: CanvasImageSource,
  sw: number,
  sh: number,
  opts: { mirror?: boolean } = {},
): HTMLCanvasElement {
  const c = makeCanvas(SRC_W, SRC_H);
  const ctx = c.getContext('2d')!;
  const target = SRC_W / SRC_H;
  let cw = sw;
  let ch = sw / target;
  if (ch > sh) {
    ch = sh;
    cw = sh * target;
  }
  const cx = (sw - cw) / 2;
  const cy = (sh - ch) / 2;
  ctx.save();
  if (opts.mirror) {
    ctx.translate(SRC_W, 0);
    ctx.scale(-1, 1);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, cx, cy, cw, ch, 0, 0, SRC_W, SRC_H);
  ctx.restore();
  return c;
}

/** Per-pixel colour treatment (works in every browser — no ctx.filter needed). */
function applyTreatment(ctx: CanvasRenderingContext2D, w: number, h: number, t: Treatment) {
  if (t === 'original') return;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];
    if (t === 'mono') {
      const l = 0.3 * r + 0.59 * g + 0.11 * b;
      const c = (l - 128) * 1.12 + 128;
      r = c + 6;
      g = c + 3;
      b = c - 2;
    } else if (t === 'warm') {
      r = r * 1.06 + 12;
      g = g * 1.0 + 4;
      b = b * 0.86;
    } else if (t === 'faded') {
      const l = 0.3 * r + 0.59 * g + 0.11 * b;
      r = (r * 0.7 + l * 0.3) * 0.8 + 46;
      g = (g * 0.7 + l * 0.3) * 0.78 + 40;
      b = (b * 0.7 + l * 0.3) * 0.74 + 44;
    }
    d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }
  ctx.putImageData(img, 0, 0);
}

function dateStamp(): string {
  const d = new Date();
  const yy = String(d.getFullYear()).slice(2);
  const mm = String(d.getMonth() + 1).padStart(2, ' ');
  const dd = String(d.getDate()).padStart(2, ' ');
  return `'${yy} ${mm} ${dd}`;
}

/**
 * Draws the complete instant print (border, photo, film finish, handwriting)
 * into `target`, which is the single canvas shared by every 3D texture.
 */
export async function drawCard(
  target: HTMLCanvasElement,
  source: HTMLCanvasElement,
  opts: { treatment: Treatment; personal: boolean; caption?: string; scale?: number },
) {
  const sc = opts.scale ?? 1;
  target.width = Math.round(CARD_W * sc);
  target.height = Math.round(CARD_H * sc);
  const ctx = target.getContext('2d')!;
  ctx.setTransform(sc, 0, 0, sc, 0, 0);

  // Paper.
  ctx.fillStyle = '#FBF6EA';
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  const paper = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  paper.addColorStop(0, 'rgba(255,255,255,0.5)');
  paper.addColorStop(1, 'rgba(225,210,185,0.25)');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Photo with treatment.
  const photo = makeCanvas(source.width, source.height);
  const pctx = photo.getContext('2d', { willReadFrequently: true })!;
  pctx.drawImage(source, 0, 0);
  applyTreatment(pctx, photo.width, photo.height, opts.treatment);
  ctx.drawImage(photo, WIN.x, WIN.y, WIN.w, WIN.h);
  photo.width = photo.height = 0;

  ctx.save();
  ctx.beginPath();
  ctx.rect(WIN.x, WIN.y, WIN.w, WIN.h);
  ctx.clip();
  // Instant-film finish: gentle vignette + very fine grain.
  const v = ctx.createRadialGradient(
    WIN.x + WIN.w / 2, WIN.y + WIN.h / 2, WIN.w * 0.35,
    WIN.x + WIN.w / 2, WIN.y + WIN.h / 2, WIN.w * 0.78,
  );
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(40,20,10,0.22)');
  ctx.fillStyle = v;
  ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
  ctx.globalAlpha = 0.07;
  ctx.globalCompositeOperation = 'overlay';
  const pat = ctx.createPattern(grain(), 'repeat');
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  if (opts.personal) {
    ctx.font = '600 34px ui-monospace, "Courier New", monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,150,60,0.9)';
    ctx.shadowColor = 'rgba(255,110,30,0.8)';
    ctx.shadowBlur = 8;
    ctx.fillText(dateStamp(), WIN.x + WIN.w - 34, WIN.y + WIN.h - 34);
    ctx.shadowBlur = 0;
  }
  ctx.restore();

  // Inner edge shadow where the emulsion meets the frame.
  ctx.strokeStyle = 'rgba(60,40,20,0.18)';
  ctx.lineWidth = 3;
  ctx.strokeRect(WIN.x + 1.5, WIN.y + 1.5, WIN.w - 3, WIN.h - 3);

  // Handwritten lip.
  try {
    await document.fonts.load('64px "Caveat"');
  } catch {
    /* fall back to cursive */
  }
  ctx.fillStyle = '#5E5049';
  ctx.font = '600 70px "Caveat", "Segoe Print", cursive';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (opts.caption) {
    ctx.fillText(opts.caption, CARD_W / 2, WIN.y + WIN.h + 132);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return;
  }
  ctx.fillText('carry the moment', CARD_W / 2 - 24, WIN.y + WIN.h + 132);
  // Little heart doodle.
  ctx.save();
  ctx.translate(CARD_W / 2 + 230, WIN.y + WIN.h + 128);
  ctx.rotate(0.18);
  ctx.fillStyle = '#EF728F';
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.bezierCurveTo(-30, -6, -16, -30, 0, -14);
  ctx.bezierCurveTo(16, -30, 30, -6, 0, 16);
  ctx.fill();
  ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/** Back of the print — visible through the clear back plate. */
export async function drawCardBack(target: HTMLCanvasElement) {
  target.width = 512;
  target.height = 638;
  const ctx = target.getContext('2d')!;
  ctx.fillStyle = '#F7EEDD';
  ctx.fillRect(0, 0, target.width, target.height);
  ctx.globalAlpha = 0.05;
  const pat = ctx.createPattern(grain(), 'repeat');
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, target.width, target.height);
  }
  ctx.globalAlpha = 1;
  try {
    const logo = await loadLogo();
    const lw = 300;
    const lh = (logo.height / logo.width) * lw;
    ctx.globalAlpha = 0.92;
    ctx.drawImage(logo, (512 - lw) / 2, 150, lw, lh);
    ctx.globalAlpha = 1;
  } catch {
    /* ignore */
  }
  try {
    await document.fonts.load('40px "Caveat"');
  } catch {
    /* ignore */
  }
  ctx.fillStyle = '#7A6A60';
  ctx.font = '600 40px "Caveat", cursive';
  ctx.textAlign = 'center';
  ctx.fillText('made on the spot ♡', 256, 520);
}

export function canvasToObjectUrl(c: HTMLCanvasElement, type = 'image/jpeg', q = 0.9): Promise<string> {
  return new Promise((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(URL.createObjectURL(b)) : reject(new Error('toBlob failed'))), type, q);
  });
}

/** Loads a user-selected file (client-side only) into a cropped source canvas. */
export async function fileToSource(file: File): Promise<HTMLCanvasElement> {
  if (!file.type.startsWith('image/')) throw new Error('not-an-image');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error('decode'));
      img.src = url;
    });
    return cropToSource(img, img.naturalWidth, img.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}
