import { create } from 'zustand';

export type CharmType = 'heart' | 'star' | 'daisy' | 'bow' | 'moon' | 'bead';
export type Finish = 'silver' | 'gold' | 'rose' | 'gunmetal';

export const CHARMS: { id: CharmType; label: string }[] = [
  { id: 'heart', label: 'Heart' },
  { id: 'star', label: 'Star' },
  { id: 'daisy', label: 'Daisy' },
  { id: 'bow', label: 'Bow' },
  { id: 'moon', label: 'Moon' },
  { id: 'bead', label: 'Glass bead' },
];

export const FINISHES: { id: Finish; label: string; swatch: string; concept: boolean }[] = [
  { id: 'silver', label: 'Silver', swatch: '#D6DADF', concept: false },
  { id: 'gold', label: 'Gold', swatch: '#E2BC6C', concept: true },
  { id: 'rose', label: 'Rose gold', swatch: '#E7A895', concept: true },
  { id: 'gunmetal', label: 'Gunmetal', swatch: '#6A6D74', concept: true },
];

interface SceneStore {
  charm: CharmType;
  finish: Finish;
  setCharm: (c: CharmType) => void;
  setFinish: (f: Finish) => void;
  /** True when the WebGL stage is running (false → CSS fallback). */
  webgl: boolean | null;
  setWebgl: (v: boolean) => void;
}

export const useScene = create<SceneStore>((set) => ({
  charm: 'heart',
  finish: 'silver',
  setCharm: (charm) => set({ charm }),
  setFinish: (finish) => set({ finish }),
  webgl: null,
  setWebgl: (webgl) => set({ webgl }),
}));
