/**
 * Mutable (non-React) page measurements read every frame by the 3D director.
 * Measured from the DOM so the 3D composition always respects the real text.
 */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Section {
  top: number;
  h: number;
}
export type SectionId = 'home' | 'story' | 'how' | 'customize' | 'everywhere' | 'memories' | 'about' | 'visit';

export const layout = {
  vw: typeof window !== 'undefined' ? window.innerWidth : 1280,
  vh: typeof window !== 'undefined' ? window.innerHeight : 800,
  /** Protected hero text area (viewport px at scroll 0). */
  heroSafe: { x: 0, y: 0, w: 0, h: 0 } as Rect,
  /** Area where the hero orbit may live (viewport px at scroll 0). */
  heroZone: { x: 0, y: 0, w: 0, h: 0 } as Rect,
  /** Individual protected elements (logo, each text line, buttons). */
  heroProtect: [] as Rect[],
  sections: {} as Partial<Record<SectionId, Section>>,
  mobile: false,
  portrait: false,
  version: 0,
};

const IDS: SectionId[] = ['home', 'story', 'how', 'customize', 'everywhere', 'memories', 'about', 'visit'];

export function measureLayout() {
  layout.vw = window.innerWidth;
  layout.vh = window.innerHeight;
  layout.portrait = layout.vw / layout.vh < 0.85;
  layout.mobile = layout.vw < 760 || layout.portrait;
  const sy = window.scrollY;
  for (const id of IDS) {
    const el = document.getElementById(id);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    layout.sections[id] = { top: r.top + sy, h: r.height };
  }
  const home = layout.sections.home?.top ?? 0;
  const safe = document.querySelector(layout.mobile ? '[data-hero-safe-mobile]' : '[data-hero-safe]');
  const zone = document.querySelector(layout.mobile ? '[data-hero-zone-mobile]' : '[data-hero-zone]');
  if (safe) {
    const r = safe.getBoundingClientRect();
    layout.heroSafe = { x: r.left, y: r.top + sy - home, w: r.width, h: r.height };
  }
  if (zone) {
    const r = zone.getBoundingClientRect();
    layout.heroZone = { x: r.left, y: r.top + sy - home, w: r.width, h: r.height };
  }
  layout.heroProtect = [];
  document.querySelectorAll(layout.mobile ? '[data-hero-safe-mobile]' : '[data-protect]').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width > 0) layout.heroProtect.push({ x: r.left, y: r.top + sy - home, w: r.width, h: r.height });
  });
  layout.version++;
}
