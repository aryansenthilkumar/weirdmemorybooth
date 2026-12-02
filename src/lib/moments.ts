import { MOMENTS } from './illustrations';
import { renderMoment } from './illustrations';
import { canvasToObjectUrl, drawCard } from './photoCanvas';

export interface MomentCard {
  id: string;
  caption: string;
  theme: string;
  canvas: HTMLCanvasElement;
  url: string;
}

let cards: Promise<MomentCard[]> | null = null;

/** Lazily renders every illustrated instant print once and shares it site-wide. */
export function getMomentCards(): Promise<MomentCard[]> {
  if (!cards) {
    cards = (async () => {
      try {
        await document.fonts.load('600 70px "Caveat"');
      } catch {
        /* ignore */
      }
      const out: MomentCard[] = [];
      for (const m of MOMENTS) {
        const src = renderMoment(m, 0.5);
        const canvas = document.createElement('canvas');
        await drawCard(canvas, src, { treatment: 'original', personal: false, caption: m.caption, scale: 0.5 });
        src.width = src.height = 0;
        const url = await canvasToObjectUrl(canvas, 'image/jpeg', 0.86);
        out.push({ id: m.id, caption: m.caption, theme: m.theme, canvas, url });
        // Yield so the first paint and the intro stay smooth.
        await new Promise((r) => setTimeout(r, 0));
      }
      return out;
    })();
  }
  return cards;
}
