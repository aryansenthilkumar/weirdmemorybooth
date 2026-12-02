/**
 * Centralised, in-memory photo state.
 *
 * Privacy: the photograph lives only in this page's memory (canvases + an
 * object URL). It is never uploaded, never written to localStorage /
 * IndexedDB / cookies, and disappears when the tab is refreshed or closed.
 *
 * A single shared card canvas backs every 3D texture and HTML preview, so a
 * change here updates every keychain on the site at once.
 */
import { create } from 'zustand';
import {
  canvasToObjectUrl,
  drawCard,
  drawCardBack,
  makeBrandPhoto,
  type Treatment,
} from '../lib/photoCanvas';

export type PhotoSource = 'brand' | 'camera' | 'upload';

interface PhotoState {
  source: PhotoSource;
  treatment: Treatment;
  /** Increments whenever the shared card canvas is redrawn. */
  version: number;
  /** Object URL of the finished print for HTML previews (local blob: URL only). */
  previewUrl: string | null;
  ready: boolean;
  setPhoto: (src: HTMLCanvasElement, kind: Exclude<PhotoSource, 'brand'>) => Promise<void>;
  clearPhoto: () => Promise<void>;
  setTreatment: (t: Treatment) => Promise<void>;
  init: () => Promise<void>;
}

/** The one canvas every texture samples from. */
export const cardCanvas: HTMLCanvasElement | null =
  typeof document !== 'undefined' ? document.createElement('canvas') : null;
export const cardBackCanvas: HTMLCanvasElement | null =
  typeof document !== 'undefined' ? document.createElement('canvas') : null;

let personalSource: HTMLCanvasElement | null = null;
let brandSource: HTMLCanvasElement | null = null;
let queue: Promise<unknown> = Promise.resolve();

function wipe(c: HTMLCanvasElement | null) {
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx?.clearRect(0, 0, c.width, c.height);
  c.width = 0;
  c.height = 0;
}

export const usePhotoStore = create<PhotoState>((set, get) => {
  const render = () => {
    const job = queue.then(async () => {
      if (!cardCanvas) return;
      const { source, treatment } = get();
      if (!brandSource) brandSource = await makeBrandPhoto();
      const src = source !== 'brand' && personalSource ? personalSource : brandSource;
      await drawCard(cardCanvas, src, { treatment, personal: source !== 'brand' });
      const url = await canvasToObjectUrl(cardCanvas);
      const old = get().previewUrl;
      set({ previewUrl: url, version: get().version + 1, ready: true });
      if (old) URL.revokeObjectURL(old);
    });
    queue = job.catch(() => undefined);
    return job;
  };

  return {
    source: 'brand',
    treatment: 'original',
    version: 0,
    previewUrl: null,
    ready: false,
    init: async () => {
      if (get().ready) return;
      if (cardBackCanvas) await drawCardBack(cardBackCanvas);
      await render();
    },
    setPhoto: async (src, kind) => {
      if (personalSource && personalSource !== src) wipe(personalSource);
      personalSource = src;
      set({ source: kind });
      await render();
    },
    clearPhoto: async () => {
      wipe(personalSource);
      personalSource = null;
      set({ source: 'brand', treatment: 'original' });
      await render();
    },
    setTreatment: async (t) => {
      set({ treatment: t });
      await render();
    },
  };
});

// Discard the photo the moment the page goes away (belt and braces — memory
// is released on unload anyway, nothing is persisted).
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    wipe(personalSource);
    personalSource = null;
    const url = usePhotoStore.getState().previewUrl;
    if (url) URL.revokeObjectURL(url);
  });
}

// Read-only QA hook (exposes metadata only — never pixels or URLs).
if (typeof window !== 'undefined') {
  (window as unknown as { __mbPhoto?: () => object }).__mbPhoto = () => {
    const s = usePhotoStore.getState();
    return { source: s.source, treatment: s.treatment, version: s.version, ready: s.ready };
  };
}
