/**
 * Explicit state machine for the opening experience.
 *
 * Booth states  : initializing → welcome → awaitingPermission → cameraReady →
 *                 countdown → capturing → photoReady
 * Cinematic     : printing → assembly → duplication → attachment → reveal → complete
 * Side exits    : cameraUnavailable (always moves on), skipped (terminal, like complete)
 *
 * `transition` is pure (unit-tested). Invalid events are ignored, which is
 * what makes double clicks, late timers and Strict-Mode double effects harmless.
 */

export type IntroState =
  | 'initializing'
  | 'welcome'
  | 'awaitingPermission'
  | 'cameraReady'
  | 'countdown'
  | 'capturing'
  | 'photoReady'
  | 'printing'
  | 'assembly'
  | 'duplication'
  | 'attachment'
  | 'reveal'
  | 'complete'
  | 'cameraUnavailable'
  | 'skipped';

/** `intro` = the opening sequence; `retake` = booth reopened from the site. */
export type BoothMode = 'intro' | 'retake';

export type CinematicPhase = 'printing' | 'assembly' | 'duplication' | 'attachment' | 'reveal';
export const CINEMATIC: CinematicPhase[] = ['printing', 'assembly', 'duplication', 'attachment', 'reveal'];

export type IntroEvent =
  | { type: 'READY' }
  | { type: 'TAKE_PHOTO' }
  | { type: 'GRANTED' }
  | { type: 'CAMERA_FAILED' }
  | { type: 'FRAMES' }
  | { type: 'SHUTTER' }
  | { type: 'CAPTURED' }
  | { type: 'USE_BRAND' }
  | { type: 'UPLOADED' }
  | { type: 'BACK' }
  | { type: 'START' }
  | { type: 'PHASE'; phase: CinematicPhase }
  | { type: 'FINISH' }
  | { type: 'SKIP' }
  | { type: 'REPLAY' }
  | { type: 'RETAKE' }
  | { type: 'CLOSE' };

export interface Machine {
  state: IntroState;
  mode: BoothMode;
}

export const BOOTH_STATES: IntroState[] = [
  'welcome',
  'awaitingPermission',
  'cameraReady',
  'countdown',
  'capturing',
  'photoReady',
  'cameraUnavailable',
];
const PRE_PHOTO: IntroState[] = ['welcome', 'awaitingPermission', 'cameraReady', 'countdown', 'cameraUnavailable'];
const CAMERA_LIVE: IntroState[] = ['awaitingPermission', 'cameraReady', 'countdown', 'capturing'];

export const isBooth = (s: IntroState) => BOOTH_STATES.includes(s);
export const isCinematic = (s: IntroState) => (CINEMATIC as IntroState[]).includes(s);
export const isDone = (s: IntroState) => s === 'complete' || s === 'skipped';

export function transition(m: Machine, e: IntroEvent): Machine | null {
  const { state, mode } = m;
  const to = (s: IntroState, md: BoothMode = mode): Machine => ({ state: s, mode: md });

  switch (e.type) {
    case 'READY':
      return state === 'initializing' ? to('welcome') : null;
    case 'TAKE_PHOTO':
      return state === 'welcome' || state === 'cameraUnavailable' || state === 'photoReady'
        ? to('awaitingPermission')
        : null;
    case 'GRANTED':
      return state === 'awaitingPermission' ? to('cameraReady') : null;
    case 'CAMERA_FAILED':
      return CAMERA_LIVE.includes(state) ? to('cameraUnavailable') : null;
    case 'FRAMES':
      return state === 'cameraReady' ? to('countdown') : null;
    case 'SHUTTER':
      return state === 'countdown' ? to('capturing') : null;
    case 'CAPTURED':
      return state === 'capturing' ? to('photoReady') : null;
    case 'USE_BRAND':
    case 'UPLOADED':
      return PRE_PHOTO.includes(state) || state === 'photoReady' ? to('photoReady') : null;
    case 'BACK':
      return ['awaitingPermission', 'cameraReady', 'countdown', 'cameraUnavailable'].includes(state)
        ? to('welcome')
        : null;
    case 'START':
      if (state !== 'photoReady') return null;
      return mode === 'retake' ? to('complete', 'intro') : to('printing');
    case 'PHASE': {
      const i = CINEMATIC.indexOf(e.phase);
      const cur = CINEMATIC.indexOf(state as CinematicPhase);
      return i > 0 && cur === i - 1 ? to(e.phase) : null;
    }
    case 'FINISH':
      return isCinematic(state) ? to('complete') : null;
    case 'SKIP':
      if (isDone(state)) return null;
      return mode === 'retake' ? to('complete', 'intro') : to('skipped');
    case 'REPLAY':
      return isDone(state) ? to('welcome', 'intro') : null;
    case 'RETAKE':
      return isDone(state) ? to('awaitingPermission', 'retake') : null;
    case 'CLOSE':
      return mode === 'retake' && isBooth(state) ? to('complete', 'intro') : null;
  }
}
