/**
 * Renders the visitor's keychain as a shareable Instagram post (1080×1350)
 * or story (1080×1920). Pure 2D canvas, entirely on the device.
 */
import { cardCanvas } from '../state/photoStore';
import { loadLogo } from './photoCanvas';
import type { CharmType } from '../state/sceneStore';

export type StoryFormat = 'story' | 'post';
export type StoryTheme = 'cream' | 'pink' | 'night';

const THEMES: Record<StoryTheme, { bg: [string, string]; blob: string; ink: string; sub: string; accent: string }> = {
  cream: { bg: ['#FFF8E4', '#FBE2B9'], blob: 'rgba(239,114,143,0.22)', ink: '#1E1A17', sub: '#6B5D55', accent: '#D2506F' },
  pink: { bg: ['#F7A3B6', '#E8657F'], blob: 'rgba(255,243,212,0.35)', ink: '#1E1A17', sub: '#4A2730', accent: '#FFF3D4' },
  night: { bg: ['#2A2320', '#16120F'], blob: 'rgba(239,114,143,0.25)', ink: '#FFF3D4', sub: 'rgba(255,243,212,0.7)', accent: '#EF728F' },
};

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function metal(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#F4F6F8');
  g.addColorStop(0.35, '#A9AEB5');
  g.addColorStop(0.55, '#FFFFFF');
  g.addColorStop(1, '#8D939B');
  return g;
}

function charm(ctx: CanvasRenderingContext2D, type: CharmType, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = 'rgba(60,20,20,0.3)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 8;
  const fills: Record<CharmType, string> = { heart: '#EF728F', star: '#F6D46E', daisy: '#FFFBF2', bow: '#EF728F', moon: '#C8B5F0', bead: '#8CCBEB' };
  ctx.fillStyle = fills[type];
  ctx.beginPath();
  if (type === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? s * 0.45 : s;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
  } else if (type === 'bead') {
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.7, 0);
    ctx.lineTo(0, s * 1.1);
    ctx.lineTo(-s * 0.7, 0);
  } else if (type === 'moon') {
    ctx.arc(0, 0, s, Math.PI * 0.3, Math.PI * 1.7);
    ctx.arc(s * 0.4, 0, s * 0.8, Math.PI * 1.6, Math.PI * 0.4, true);
  } else if (type === 'daisy') {
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i / 8) * Math.PI * 2);
      ctx.ellipse(0, -s * 0.55, s * 0.28, s * 0.5, 0, 0, Math.PI * 2);
      ctx.restore();
    }
  } else {
    // heart (and bow fallback)
    ctx.moveTo(0, s * 0.9);
    ctx.bezierCurveTo(-s * 1.4, -s * 0.1, -s * 0.7, -s * 1.1, 0, -s * 0.4);
    ctx.bezierCurveTo(s * 0.7, -s * 1.1, s * 1.4, -s * 0.1, 0, s * 0.9);
  }
  ctx.fill();
  ctx.shadowColor = 'transparent';
  if (type === 'daisy') {
    ctx.fillStyle = '#F6D46E';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gloss.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-s * 0.35, -s * 0.3, s * 0.22, s * 0.12, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

export async function renderStory(
  out: HTMLCanvasElement,
  opts: { format: StoryFormat; theme: StoryTheme; tagline: string; charm: CharmType },
) {
  const W = 1080;
  const H = opts.format === 'story' ? 1920 : 1350;
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d')!;
  const th = THEMES[opts.theme];
  try {
    await Promise.all([
      document.fonts.load('italic 600 100px "Fraunces Variable"'),
      document.fonts.load('600 40px "Fredoka Variable"'),
    ]);
  } catch {
    /* fall back to system fonts */
  }

  // Background + soft blob + grain.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, th.bg[0]);
  bg.addColorStop(1, th.bg[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const cy = opts.format === 'story' ? H * 0.47 : H * 0.48;
  const blob = ctx.createRadialGradient(W / 2, cy, 40, W / 2, cy, W * 0.62);
  blob.addColorStop(0, th.blob);
  blob.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = blob;
  ctx.fillRect(0, 0, W, H);
  let seed = 9;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${0.03 + rnd() * 0.03})`;
    ctx.fillRect(rnd() * W, rnd() * H, 2, 2);
  }

  // Logo.
  const top = opts.format === 'story' ? 140 : 60;
  const lw = opts.format === 'story' ? 280 : 200;
  let logoBottom = top + lw * 0.85;
  try {
    const logo = await loadLogo();
    const lh = (logo.height / logo.width) * lw;
    ctx.drawImage(logo, (W - lw) / 2, top, lw, lh);
    logoBottom = top + lh;
  } catch {
    /* ignore */
  }

  // Keychain geometry, stacked below the logo.
  const scale = opts.format === 'story' ? 1 : 0.7;
  const plateW = 520 * scale;
  const plateH = 640 * scale;
  const plateX = (W - plateW) / 2;
  const tabR = 64 * scale;
  const ringR = 92 * scale;
  const ringCY = logoBottom + (opts.format === 'story' ? 70 : 36) + ringR;
  const holeY = ringCY + 230 * scale;
  const plateY = holeY + tabR * 0.35;

  ctx.save();
  ctx.shadowColor = 'rgba(40,20,10,0.35)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 40;
  // Acrylic plate with tab.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  rr(ctx, plateX, plateY, plateW, plateH, 46 * scale);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(W / 2, plateY, tabR, Math.PI, 0);
  ctx.fill();
  ctx.restore();

  // The print inside (the visitor's real photo).
  if (cardCanvas && cardCanvas.width) {
    const cw = plateW * 0.83;
    const ch = cw * (cardCanvas.height / cardCanvas.width);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 10;
    ctx.drawImage(cardCanvas, (W - cw) / 2, plateY + (plateH - ch) / 2, cw, ch);
    ctx.restore();
  }

  // Acrylic: edge, bevel highlight, gloss sweep.
  ctx.save();
  rr(ctx, plateX, plateY, plateW, plateH, 46 * scale);
  ctx.lineWidth = 10 * scale;
  ctx.strokeStyle = 'rgba(214,240,233,0.85)';
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.stroke();
  ctx.clip();
  const gl = ctx.createLinearGradient(plateX, plateY, plateX + plateW, plateY + plateH);
  gl.addColorStop(0, 'rgba(255,255,255,0.55)');
  gl.addColorStop(0.28, 'rgba(255,255,255,0)');
  gl.addColorStop(0.72, 'rgba(255,255,255,0)');
  gl.addColorStop(1, 'rgba(255,255,255,0.25)');
  ctx.fillStyle = gl;
  ctx.fillRect(plateX, plateY, plateW, plateH);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(W / 2, plateY, tabR, Math.PI * 1.05, Math.PI * 1.95);
  ctx.lineWidth = 8 * scale;
  ctx.strokeStyle = 'rgba(214,240,233,0.85)';
  ctx.stroke();
  // Hole.
  ctx.beginPath();
  ctx.arc(W / 2, holeY, 20 * scale, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fill();

  // Jump ring, chain, split ring.
  ctx.lineCap = 'round';
  ctx.lineWidth = 9 * scale;
  ctx.strokeStyle = metal(ctx, W / 2 - 30, holeY - 60, W / 2 + 30, holeY);
  ctx.beginPath();
  ctx.ellipse(W / 2, holeY - 26 * scale, 14 * scale, 40 * scale, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 2; i++) {
    const y = holeY - 95 * scale - i * 60 * scale;
    ctx.beginPath();
    if (i % 2) ctx.ellipse(W / 2, y, 22 * scale, 38 * scale, 0, 0, Math.PI * 2);
    else ctx.ellipse(W / 2, y, 7 * scale, 38 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.lineWidth = 14 * scale;
  ctx.strokeStyle = metal(ctx, W / 2 - ringR, ringCY - ringR, W / 2 + ringR, ringCY + ringR);
  ctx.beginPath();
  ctx.arc(W / 2, ringCY, ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 5 * scale;
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.arc(W / 2, ringCY, ringR + 6 * scale, Math.PI * 1.1, Math.PI * 1.6);
  ctx.stroke();
  // Charm on the ring.
  ctx.lineWidth = 6 * scale;
  ctx.strokeStyle = metal(ctx, 0, 0, 40, 40);
  const cx = W / 2 - ringR * 0.8;
  const cyc = ringCY + ringR * 0.62;
  ctx.beginPath();
  ctx.arc(cx, cyc, 16 * scale, 0, Math.PI * 2);
  ctx.stroke();
  charm(ctx, opts.charm, cx - 6 * scale, cyc + 80 * scale, 62 * scale);

  // Tagline.
  const tagY = plateY + plateH + (opts.format === 'story' ? 150 : 95);
  ctx.fillStyle = th.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const size = opts.format === 'story' ? 96 : 70;
  ctx.font = `italic 560 ${size}px "Fraunces Variable", Georgia, serif`;
  const text = opts.tagline.trim() || 'Carry the moment.';
  const lines = wrap(ctx, text, W - 160).slice(0, opts.format === 'story' ? 3 : 2);
  lines.forEach((l, i) => ctx.fillText(l, W / 2, tagY + i * size * 1.05));

  // Footer line.
  ctx.font = `500 ${opts.format === 'story' ? 36 : 32}px "Fredoka Variable", system-ui, sans-serif`;
  ctx.fillStyle = th.sub;
  const foot = H - (opts.format === 'story' ? 170 : 66);
  ctx.fillText('Personalized photo keychains · made on the spot · $5', W / 2, foot);
  ctx.fillStyle = th.accent;
  ctx.font = `600 ${opts.format === 'story' ? 34 : 30}px "Fredoka Variable", system-ui, sans-serif`;
  ctx.fillText('THE MEMORY BOOTH', W / 2, foot + 52);
}
