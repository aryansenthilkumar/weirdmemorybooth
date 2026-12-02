import { useEffect, useRef, useState } from 'react';
import logoUrl from '../../assets/memory-booth-logo.png';
import { useIntro } from '../../state/introStore';
import { isBooth, isCinematic } from '../../state/introMachine';
import { usePhotoStore } from '../../state/photoStore';
import {
  applyPickedFile,
  beginCamera,
  cameraFailed,
  continueWithoutCamera,
  releaseCamera,
  useBooth,
} from '../../state/boothStore';
import { cameraMessages } from '../../lib/camera';
import { cropToSource, PHOTO_ASPECT } from '../../lib/photoCanvas';
import { skipIntro } from './IntroController';
import { useReducedMotion } from '../../lib/useReducedMotion';

const CAPTIONS: Record<string, string> = {
  printing: 'Printing your moment…',
  assembly: 'Turning it into a keychain…',
  duplication: 'One memory…',
  attachment: '…everywhere you go.',
};

export function BoothOverlay() {
  const state = useIntro((s) => s.state);
  const mode = useIntro((s) => s.mode);
  const booth = isBooth(state);
  const cinematic = isCinematic(state) && mode === 'intro';
  const showSkip = mode === 'intro' && (booth || cinematic || state === 'initializing');

  return (
    <>
      {(booth || state === 'initializing') && <Booth />}
      {cinematic && (
        <div className="cine-caption" aria-live="polite">
          <span key={state}>{CAPTIONS[state] ?? ''}</span>
        </div>
      )}
      {showSkip && (
        <button type="button" className="skip-intro" onClick={skipIntro} data-testid="skip-intro">
          Skip intro
        </button>
      )}
    </>
  );
}

function Booth() {
  const state = useIntro((s) => s.state);
  const mode = useIntro((s) => s.mode);
  const send = useIntro((s) => s.send);
  const source = usePhotoStore((s) => s.source);
  const preview = usePhotoStore((s) => s.previewUrl);
  const failure = useBooth((s) => s.failure);
  const reduced = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState(false);

  // Move focus to the most useful control for each step.
  useEffect(() => {
    const el = dialogRef.current?.querySelector<HTMLElement>('[data-autofocus]');
    el?.focus({ preventScroll: true });
  }, [state]);

  // Esc cancels the camera step (never traps the visitor).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const s = useIntro.getState();
      if (s.mode === 'retake') {
        releaseCamera();
        s.send({ type: 'CLOSE' });
      } else if (['awaitingPermission', 'cameraReady', 'countdown', 'cameraUnavailable'].includes(s.state)) {
        releaseCamera();
        s.send({ type: 'BACK' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const pick = () => fileRef.current?.click();
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const ok = await applyPickedFile(f);
    setFileError(!ok);
  };
  const close = () => {
    releaseCamera();
    send({ type: 'CLOSE' });
  };

  const hasPersonal = source !== 'brand';
  const isLoading = state === 'initializing';

  return (
    <div
      className={`booth ${mode === 'retake' ? 'booth--retake' : ''} ${isLoading ? 'is-loading' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="booth-title"
      ref={dialogRef}
      data-state={state}
      data-testid="booth"
    >
      <div className="booth__paper" aria-hidden="true" />
      <header className="booth__top">
        <img className="booth__logo" src={logoUrl} alt="The Memory Booth" width={884} height={752} />
        {mode === 'retake' && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={close}>
            Close
          </button>
        )}
      </header>

      <div className="booth__grid">
        <div className="booth__copy">
          {(state === 'welcome' || isLoading) && (
            <>
              <p className="eyebrow">The Memory Booth · now open</p>
              <h1 id="booth-title" className="booth__title">
                Smile, you’re <em>on camera!</em>
              </h1>
              <p className="booth__lede">Let’s turn this moment into something you can carry.</p>
              <ul className="booth__chips" aria-label="How the camera works">
                <li>Optional — your choice</li>
                <li>Takes exactly one photo</li>
                <li>Stays on your device</li>
              </ul>
              <div className="booth__actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  data-autofocus
                  disabled={isLoading}
                  onClick={() => beginCamera('TAKE_PHOTO')}
                  data-testid="take-photo"
                >
                  <CameraIcon /> Take my photo
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  disabled={isLoading}
                  onClick={continueWithoutCamera}
                  data-testid="no-camera"
                >
                  Continue without camera
                </button>
              </div>
              <div className="booth__links">
                <button type="button" className="link" onClick={pick} disabled={isLoading}>
                  Use a photo from my device
                </button>
                {hasPersonal && (
                  <button type="button" className="link" onClick={() => send({ type: 'UPLOADED' }) && send({ type: 'START' })}>
                    Keep my current photo
                  </button>
                )}
              </div>
              <p className="booth__privacy">
                <LockIcon /> Your photo stays on your device. We never upload or store it.
              </p>
            </>
          )}

          {state === 'awaitingPermission' && (
            <>
              <p className="eyebrow">Step 1 of 2</p>
              <h1 id="booth-title" className="booth__title">
                Waiting for your <em>okay…</em>
              </h1>
              <p className="booth__lede" aria-live="polite">
                Your browser is asking to use the camera. We only ask for video — never the microphone.
              </p>
              <div className="booth__actions">
                <button type="button" className="btn btn--secondary" data-autofocus onClick={continueWithoutCamera} data-testid="cancel-camera">
                  Continue without camera
                </button>
                {mode === 'intro' && (
                  <button type="button" className="btn btn--ghost" onClick={() => { releaseCamera(); send({ type: 'BACK' }); }}>
                    Back
                  </button>
                )}
              </div>
              <p className="booth__privacy">
                <LockIcon /> One photo, kept in this tab only. Close or refresh and it’s gone.
              </p>
            </>
          )}

          {(state === 'cameraReady' || state === 'countdown' || state === 'capturing') && (
            <>
              <p className="eyebrow">Step 2 of 2</p>
              <h1 id="booth-title" className="booth__title">
                {state === 'cameraReady' ? (
                  <>
                    Getting the <em>light right…</em>
                  </>
                ) : (
                  <>
                    Strike a <em>pose!</em>
                  </>
                )}
              </h1>
              <p className="booth__lede">Look at the camera. We’ll take one photo when the countdown ends.</p>
              <div className="booth__actions">
                <button type="button" className="btn btn--ghost" data-autofocus onClick={() => { releaseCamera(); mode === 'retake' ? send({ type: 'CLOSE' }) : send({ type: 'BACK' }); }} data-testid="cancel-countdown">
                  Cancel
                </button>
                <button type="button" className="btn btn--ghost" onClick={continueWithoutCamera}>
                  Continue without camera
                </button>
              </div>
            </>
          )}

          {state === 'photoReady' && (
            <>
              <p className="eyebrow">Fresh out of the booth</p>
              <h1 id="booth-title" className="booth__title">
                {source === 'brand' ? 'Ready to print.' : <>That’s a <em>keeper.</em></>}
              </h1>
              <p className="booth__lede">
                {mode === 'retake'
                  ? 'Your new photo is on every keychain on this page.'
                  : 'Next: we print it and turn it into your keychain.'}
              </p>
              <div className="booth__actions">
                <button type="button" className="btn btn--primary" data-autofocus onClick={() => send({ type: 'START' })} data-testid="confirm-photo">
                  {mode === 'retake' ? 'Looks good' : 'Make my keychain'}
                </button>
                <button type="button" className="btn btn--secondary" onClick={() => beginCamera('TAKE_PHOTO')} data-testid="retake">
                  Retake
                </button>
              </div>
              {mode === 'intro' && <AutoAdvance onDone={() => send({ type: 'START' })} seconds={reduced ? 6 : 4.5} />}
            </>
          )}

          {state === 'cameraUnavailable' && (
            <>
              <p className="eyebrow">No camera? No problem.</p>
              <h1 id="booth-title" className="booth__title">
                We’ll use our <em>booth photo.</em>
              </h1>
              <p className="booth__lede" role="status">
                {cameraMessages[failure ?? 'unknown']}
              </p>
              <div className="booth__actions">
                <button type="button" className="btn btn--primary" data-autofocus onClick={continueWithoutCamera} data-testid="continue-brand">
                  Continue
                </button>
                <button type="button" className="btn btn--secondary" onClick={pick}>
                  Use a photo from my device
                </button>
              </div>
              {mode === 'intro' && <AutoAdvance onDone={continueWithoutCamera} seconds={6} />}
            </>
          )}
          {fileError && (
            <p className="booth__error" role="alert">
              That file couldn’t be opened as an image. Try a JPG or PNG.
            </p>
          )}
        </div>

        <BoothMachine state={state} preview={preview} />
      </div>

      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} data-testid="file-input" />
    </div>
  );
}

function AutoAdvance({ onDone, seconds }: { onDone: () => void; seconds: number }) {
  const [paused, setPaused] = useState(false);
  const cb = useRef(onDone);
  cb.current = onDone;
  useEffect(() => {
    if (paused) return;
    const id = window.setTimeout(() => cb.current(), seconds * 1000);
    return () => window.clearTimeout(id);
  }, [paused, seconds]);
  return (
    <div className="autoadvance">
      <span className={`autoadvance__bar ${paused ? 'is-paused' : ''}`} style={{ animationDuration: `${seconds}s` }} />
      <button type="button" className="link link--small" onClick={() => setPaused((p) => !p)}>
        {paused ? 'Continue automatically' : 'Wait, don’t continue yet'}
      </button>
    </div>
  );
}

/** The booth "machine": live viewfinder, countdown, flash and the fresh print. */
function BoothMachine({ state, preview }: { state: string; preview: string | null }) {
  const stream = useBooth((s) => s.stream);
  const mirrored = useBooth((s) => s.mirrored);
  const send = useIntro((s) => s.send);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [count, setCount] = useState<string>('');
  const [flash, setFlash] = useState(false);
  const live = state === 'cameraReady' || state === 'countdown' || state === 'capturing';

  // Attach the stream; wait for REAL frames before starting the countdown.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !stream || !live) return;
    let cancelled = false;
    v.srcObject = stream;
    const ready = () => {
      if (cancelled || v.videoWidth === 0) return;
      cancelled = true;
      window.clearTimeout(timeout);
      useIntro.getState().send({ type: 'FRAMES' });
    };
    const anyV = v as HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number };
    const onPlaying = () => {
      if (anyV.requestVideoFrameCallback) anyV.requestVideoFrameCallback(() => ready());
      else ready();
    };
    v.addEventListener('playing', onPlaying);
    v.addEventListener('loadeddata', onPlaying);
    v.play().catch(() => undefined);
    const timeout = window.setTimeout(() => {
      if (!cancelled && useIntro.getState().state === 'cameraReady') cameraFailed('timeout');
    }, 10000);
    const track = stream.getVideoTracks()[0];
    const onEnded = () => cameraFailed('in-use');
    track?.addEventListener('ended', onEnded);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      v.removeEventListener('playing', onPlaying);
      v.removeEventListener('loadeddata', onPlaying);
      track?.removeEventListener('ended', onEnded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stream, live]);

  // Countdown → "Say cheese!" → capture exactly one frame.
  useEffect(() => {
    if (state !== 'countdown') return;
    const steps = ['3', '2', '1', 'Say cheese!'];
    let i = 0;
    setCount(steps[0]);
    const id = window.setInterval(() => {
      i++;
      if (i < steps.length) setCount(steps[i]);
      else {
        window.clearInterval(id);
        send({ type: 'SHUTTER' });
      }
    }, 850);
    return () => window.clearInterval(id);
  }, [state, send]);

  useEffect(() => {
    if (state !== 'capturing') return;
    const v = videoRef.current;
    if (!v || v.videoWidth === 0) {
      cameraFailed('unknown');
      return;
    }
    setFlash(true);
    const src = cropToSource(v, v.videoWidth, v.videoHeight, { mirror: useBooth.getState().mirrored });
    // Stop every camera track immediately after the one capture.
    releaseCamera();
    v.srcObject = null;
    usePhotoStore
      .getState()
      .setPhoto(src, 'camera')
      .then(() => useIntro.getState().send({ type: 'CAPTURED' }));
    const id = window.setTimeout(() => setFlash(false), 420);
    return () => window.clearTimeout(id);
  }, [state]);

  useEffect(() => {
    if (state !== 'countdown') setCount('');
  }, [state]);

  return (
    <div className="machine" aria-hidden={state === 'welcome' ? undefined : undefined}>
      <div className="machine__marquee" aria-hidden="true">
        <span>Photo</span>
        <i />
        <span>Booth</span>
      </div>
      <div className="machine__body">
        <div className="machine__viewport" style={{ aspectRatio: String(PHOTO_ASPECT) }}>
          {live && (
            <video
              ref={videoRef}
              className="machine__video"
              playsInline
              muted
              autoPlay
              style={{ transform: mirrored ? 'scaleX(-1)' : undefined }}
              data-testid="live-video"
            />
          )}
          {state === 'awaitingPermission' && (
            <div className="machine__waiting" role="status">
              <span className="spinner" aria-hidden="true" />
              <span>Waiting for camera permission…</span>
            </div>
          )}
          {(state === 'welcome' || state === 'initializing' || state === 'cameraUnavailable') && (
            <div className="machine__idle" aria-hidden="true">
              <CameraIcon big />
              <span>Ready when you are</span>
            </div>
          )}
          {state === 'photoReady' && preview && (
            <div className="machine__print">
              <img src={preview} alt="Your instant print preview" data-testid="print-preview" />
            </div>
          )}
          {live && <span className="vf vf--tl" />}
          {live && <span className="vf vf--tr" />}
          {live && <span className="vf vf--bl" />}
          {live && <span className="vf vf--br" />}
          {live && (
            <span className="machine__rec">
              <i /> Camera on
            </span>
          )}
          {state === 'cameraReady' && (
            <div className="machine__waiting machine__waiting--soft" role="status">
              <span className="spinner" aria-hidden="true" /> <span>Warming up the camera…</span>
            </div>
          )}
          {count && (
            <div className={`machine__count ${count.length > 2 ? 'is-cheese' : ''}`} key={count}>
              {count}
            </div>
          )}
          <div className={`machine__flash ${flash ? 'is-on' : ''}`} />
        </div>
        <div className="machine__slot" aria-hidden="true" />
        <div className="sr-only" aria-live="assertive">
          {count}
        </div>
      </div>
    </div>
  );
}

function CameraIcon({ big }: { big?: boolean }) {
  return (
    <svg width={big ? 56 : 20} height={big ? 56 : 20} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.1-1.6A1.5 1.5 0 0 1 10 3.8h4a1.5 1.5 0 0 1 1.2.6L16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-8Z"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <circle cx="12" cy="12.4" r="3.6" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" stroke="currentColor" strokeWidth="2" />
      <path d="M8 10.5V8a4 4 0 1 1 8 0v2.5" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
