/**
 * Owns the ONE master cinematic timeline. Starting it always kills any
 * previous instance first, so replays/skips can never stack animations.
 */
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { INTRO_DURATION, useIntro } from '../../state/introStore';
import { isDone, type CinematicPhase } from '../../state/introMachine';
import { usePhotoStore } from '../../state/photoStore';
import { stopCamera } from '../../lib/camera';
import { beginCamera, continueWithoutCamera } from '../../state/boothStore';
import { prefersReducedMotion } from '../../lib/env';

const PHASES: [number, CinematicPhase][] = [
  [2.6, 'assembly'],
  [5.9, 'duplication'],
  [6.8, 'attachment'],
  [8.1, 'reveal'],
];

export function IntroController() {
  const state = useIntro((s) => s.state);
  const run = useIntro((s) => s.run);
  const tl = useRef<gsap.core.Timeline | null>(null);

  // Boot: prepare the branded fallback print, then show the welcome screen.
  useEffect(() => {
    let alive = true;
    usePhotoStore
      .getState()
      .init()
      .catch(() => undefined)
      .finally(() => alive && useIntro.getState().send({ type: 'READY' }));
    return () => {
      alive = false;
    };
  }, []);

  const stageReady = useIntro((s) => s.stageReady);
  const [waited, setWaited] = useState(false);

  // Opening: ask for the camera right away. The browser's permission prompt
  // is the visitor's choice — allow → photo, block/dismiss → booth photo.
  const prev = useRef<string>('');
  useEffect(() => {
    const p = prev.current;
    prev.current = state;
    const { mode } = useIntro.getState();
    if (state === 'welcome' && mode === 'intro' && (p === 'initializing' || p === 'complete' || p === 'skipped')) {
      beginCamera('TAKE_PHOTO');
    }
  }, [state]);

  // If the permission prompt is ignored, don't wait forever.
  useEffect(() => {
    if (state !== 'awaitingPermission' || useIntro.getState().mode !== 'intro') return;
    const id = window.setTimeout(continueWithoutCamera, 20000);
    return () => window.clearTimeout(id);
  }, [state]);

  // Fresh print → start the keychain cinematic automatically.
  useEffect(() => {
    if (state !== 'photoReady' || useIntro.getState().mode !== 'intro') return;
    const id = window.setTimeout(() => useIntro.getState().send({ type: 'START' }), 1200);
    return () => window.clearTimeout(id);
  }, [state]);

  // Give the stage a moment to finish compiling shaders (max 6 s).
  useEffect(() => {
    if (state !== 'printing') {
      setWaited(false);
      return;
    }
    const id = window.setTimeout(() => setWaited(true), 6000);
    return () => window.clearTimeout(id);
  }, [state]);

  // Start the cinematic exactly once per run (Strict-Mode and re-render safe).
  const startedRun = useRef(-1);
  useEffect(() => () => void tl.current?.kill(), []);
  useEffect(() => {
    if (state !== 'printing' || (!stageReady && !waited)) return;
    if (startedRun.current === run) return;
    startedRun.current = run;
    tl.current?.kill();
    const { send, setT } = useIntro.getState();
    if (prefersReducedMotion()) {
      setT(INTRO_DURATION);
      send({ type: 'FINISH' });
      return;
    }
    const proxy = { t: 0 };
    const t = gsap.timeline({
      onComplete: () => useIntro.getState().send({ type: 'FINISH' }),
    });
    t.to(proxy, {
      t: INTRO_DURATION,
      duration: INTRO_DURATION,
      ease: 'none',
      onUpdate: () => setT(proxy.t),
    }, 0);
    for (const [at, phase] of PHASES) t.call(() => useIntro.getState().send({ type: 'PHASE', phase }), [], at);
    tl.current = t;
    // QA hook: pause the cinematic at an exact time (used by automated tests).
    (window as unknown as { __mbSeek?: (s: number) => void }).__mbSeek = (sec: number) => {
      if (sec >= INTRO_DURATION) {
        t.progress(1, false); // runs remaining phase callbacks + onComplete
        return;
      }
      t.pause();
      t.seek(sec, false);
      setT(sec);
    };
    // `run` changes on every new cinematic start.
  }, [state, run, stageReady, waited]);

  // Skip / finish / replay: make sure nothing is left running.
  useEffect(() => {
    if (isDone(state) || state === 'welcome') {
      tl.current?.kill();
      tl.current = null;
    }
    if (isDone(state)) stopCamera();
  }, [state]);

  // Lock page scroll while the opening is on screen.
  useEffect(() => {
    const locked = !isDone(state);
    document.documentElement.classList.toggle('is-locked', locked);
    return () => document.documentElement.classList.remove('is-locked');
  }, [state]);

  // Release the camera if the page is hidden or closed mid-booth.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        const s = useIntro.getState().state;
        if (['awaitingPermission', 'cameraReady', 'countdown', 'capturing'].includes(s)) continueWithoutCamera();
      }
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', stopCamera);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', stopCamera);
      stopCamera();
    };
  }, []);

  return null;
}

export function skipIntro() {
  stopCamera();
  useIntro.getState().send({ type: 'SKIP' });
}
