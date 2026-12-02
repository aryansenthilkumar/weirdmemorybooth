import { create } from 'zustand';
import { transition, type IntroEvent, type IntroState, type BoothMode } from './introMachine';

/** Seconds — length of the cinematic after the photo is ready. */
export const INTRO_DURATION = 9.6;

interface IntroStore {
  state: IntroState;
  mode: BoothMode;
  /** Cinematic clock (0 … INTRO_DURATION). Drives every 3D pose in the intro. */
  t: number;
  /** Increments every time a new cinematic run starts (used to reset effects). */
  run: number;
  /** Time (performance.now()/1000) the hero orbit started, for calm idle motion. */
  orbitStart: number;
  /** True once the 3D stage has compiled its shaders (or there is no WebGL). */
  stageReady: boolean;
  send: (e: IntroEvent) => boolean;
  setT: (t: number) => void;
}

export const useIntro = create<IntroStore>((set, get) => ({
  state: 'initializing',
  mode: 'intro',
  t: 0,
  run: 0,
  orbitStart: 0,
  stageReady: false,
  send: (e) => {
    const { state, mode } = get();
    const next = transition({ state, mode }, e);
    if (!next) return false;
    const patch: Partial<IntroStore> = { state: next.state, mode: next.mode };
    if (next.state === 'printing') {
      patch.t = 0;
      patch.run = get().run + 1;
    }
    if ((next.state === 'complete' || next.state === 'skipped') && state !== 'complete') {
      if (mode === 'intro' || get().t < INTRO_DURATION) patch.t = INTRO_DURATION;
      if (!get().orbitStart) patch.orbitStart = performance.now() / 1000;
    }
    if (next.state === 'welcome' && e.type === 'REPLAY') patch.t = 0;
    set(patch);
    if (typeof window !== 'undefined' && import.meta.env?.DEV) {
      // eslint-disable-next-line no-console
      console.debug('[intro]', state, '→', next.state, e.type);
    }
    return true;
  },
  setT: (t) => set({ t }),
}));

// Expose read-only state for automated QA (no photo data is exposed).
if (typeof window !== 'undefined') {
  (window as unknown as { __mbIntro?: () => { state: IntroState; t: number } }).__mbIntro = () => ({
    state: useIntro.getState().state,
    t: useIntro.getState().t,
  });
}
