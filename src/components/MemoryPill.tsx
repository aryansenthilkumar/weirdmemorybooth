import { useEffect, useRef, useState } from 'react';
import { useIntro } from '../state/introStore';
import { isDone } from '../state/introMachine';
import { usePhotoStore } from '../state/photoStore';
import { beginCamera } from '../state/boothStore';
import { useStoryMaker } from './StoryMaker';

/** Small floating "Your memory" control: customise, retake, clear, replay. */
export function MemoryPill() {
  const state = useIntro((s) => s.state);
  const send = useIntro((s) => s.send);
  const preview = usePhotoStore((s) => s.previewUrl);
  const source = usePhotoStore((s) => s.source);
  const clear = usePhotoStore((s) => s.clearPhoto);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const [pastHero, setPastHero] = useState(false);

  // Stay out of the hero composition; appear once the visitor scrolls on.
  useEffect(() => {
    const on = () => {
      const c = document.getElementById('customize')?.getBoundingClientRect();
      const inStudio = !!c && c.top < window.innerHeight * 0.5 && c.bottom > window.innerHeight * 0.5;
      const compact = window.innerWidth <= 860; // lives in the nav bar there
      setPastHero(compact || (window.scrollY > window.innerHeight * 0.6 && !inStudio));
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btn.current?.focus();
      }
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    root.current?.querySelector<HTMLElement>('.pill__menu button, .pill__menu a')?.focus();
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!isDone(state) || (!pastHero && !open)) return null;
  return (
    <div className="pill" ref={root}>
      {open && (
        <div className="pill__menu" id="pill-menu">
          <a href="#customize" onClick={() => setOpen(false)}>
            Customize my keychain
          </a>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              useStoryMaker.getState().set(true);
            }}
          >
            Make an Instagram story
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              beginCamera('RETAKE');
            }}
          >
            {source === 'camera' ? 'Retake my photo' : 'Take a photo'}
          </button>
          {source !== 'brand' && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                clear();
              }}
              data-testid="pill-clear"
            >
              Clear my photo
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              window.scrollTo({ top: 0, behavior: 'auto' });
              send({ type: 'REPLAY' });
            }}
          >
            Replay intro
          </button>
        </div>
      )}
      <button
        ref={btn}
        type="button"
        className="pill__btn"
        aria-expanded={open}
        aria-controls="pill-menu"
        onClick={() => setOpen((o) => !o)}
        data-testid="memory-pill"
      >
        {preview && <img src={preview} alt="" />}
        <span>Your memory</span>
      </button>
    </div>
  );
}
