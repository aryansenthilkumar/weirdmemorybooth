import { describe, expect, it } from 'vitest';
import { transition, type IntroEvent, type IntroState, type Machine } from '../../src/state/introMachine';

const m = (state: IntroState, mode: 'intro' | 'retake' = 'intro'): Machine => ({ state, mode });
const run = (start: Machine, events: IntroEvent[]) =>
  events.reduce<Machine>((acc, e) => transition(acc, e) ?? acc, start);

describe('intro state machine', () => {
  it('happy path with the camera reaches complete', () => {
    const end = run(m('initializing'), [
      { type: 'READY' },
      { type: 'TAKE_PHOTO' },
      { type: 'GRANTED' },
      { type: 'FRAMES' },
      { type: 'SHUTTER' },
      { type: 'CAPTURED' },
      { type: 'START' },
      { type: 'PHASE', phase: 'assembly' },
      { type: 'PHASE', phase: 'duplication' },
      { type: 'PHASE', phase: 'attachment' },
      { type: 'PHASE', phase: 'reveal' },
      { type: 'FINISH' },
    ]);
    expect(end.state).toBe('complete');
  });

  it('never starts the countdown before permission and real frames', () => {
    expect(transition(m('awaitingPermission'), { type: 'FRAMES' })).toBeNull();
    expect(transition(m('welcome'), { type: 'SHUTTER' })).toBeNull();
    expect(transition(m('cameraReady'), { type: 'SHUTTER' })).toBeNull();
  });

  it('camera failure always has a way forward', () => {
    for (const s of ['awaitingPermission', 'cameraReady', 'countdown', 'capturing'] as IntroState[]) {
      expect(transition(m(s), { type: 'CAMERA_FAILED' })?.state).toBe('cameraUnavailable');
    }
    expect(transition(m('cameraUnavailable'), { type: 'USE_BRAND' })?.state).toBe('photoReady');
    expect(transition(m('cameraUnavailable'), { type: 'TAKE_PHOTO' })?.state).toBe('awaitingPermission');
  });

  it('continuing without a camera works from every pre-photo state', () => {
    for (const s of ['welcome', 'awaitingPermission', 'cameraReady', 'countdown', 'cameraUnavailable'] as IntroState[]) {
      expect(transition(m(s), { type: 'USE_BRAND' })?.state).toBe('photoReady');
    }
  });

  it('skip works from every phase and is idempotent', () => {
    const all: IntroState[] = [
      'initializing', 'welcome', 'awaitingPermission', 'cameraReady', 'countdown', 'capturing',
      'photoReady', 'printing', 'assembly', 'duplication', 'attachment', 'reveal', 'cameraUnavailable',
    ];
    for (const s of all) expect(transition(m(s), { type: 'SKIP' })?.state).toBe('skipped');
    expect(transition(m('skipped'), { type: 'SKIP' })).toBeNull();
    expect(transition(m('complete'), { type: 'SKIP' })).toBeNull();
  });

  it('ignores duplicate / out-of-order events (no double capture, no skipped phases)', () => {
    expect(transition(m('photoReady'), { type: 'CAPTURED' })).toBeNull();
    expect(transition(m('printing'), { type: 'PHASE', phase: 'duplication' })).toBeNull();
    expect(transition(m('assembly'), { type: 'PHASE', phase: 'assembly' })).toBeNull();
    expect(transition(m('printing'), { type: 'START' })).toBeNull();
  });

  it('replay returns to the welcome screen only when finished', () => {
    expect(transition(m('complete'), { type: 'REPLAY' })?.state).toBe('welcome');
    expect(transition(m('skipped'), { type: 'REPLAY' })?.state).toBe('welcome');
    expect(transition(m('printing'), { type: 'REPLAY' })).toBeNull();
  });

  it('retake mode reopens the booth and closes without the cinematic', () => {
    const open = transition(m('complete'), { type: 'RETAKE' });
    expect(open).toEqual({ state: 'awaitingPermission', mode: 'retake' });
    const done = run(open!, [{ type: 'GRANTED' }, { type: 'FRAMES' }, { type: 'SHUTTER' }, { type: 'CAPTURED' }, { type: 'START' }]);
    expect(done).toEqual({ state: 'complete', mode: 'intro' });
    expect(transition(m('countdown', 'retake'), { type: 'CLOSE' })).toEqual({ state: 'complete', mode: 'intro' });
  });
});
