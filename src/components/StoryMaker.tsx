import { useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { renderStory, type StoryFormat, type StoryTheme } from '../lib/storyCard';
import { usePhotoStore } from '../state/photoStore';
import { useScene } from '../state/sceneStore';
import { site } from '../config/site';

export const useStoryMaker = create<{ open: boolean; set: (o: boolean) => void }>((set) => ({
  open: false,
  set: (open) => set({ open }),
}));

const THEMES: { id: StoryTheme; label: string; swatch: string }[] = [
  { id: 'cream', label: 'Buttercream', swatch: '#FFF3D4' },
  { id: 'pink', label: 'Vintage pink', swatch: '#EF728F' },
  { id: 'night', label: 'Night out', swatch: '#1E1A17' },
];

/** "Turn it into a story" — an on-device Instagram post/story maker. */
export function StoryMaker() {
  const open = useStoryMaker((s) => s.open);
  const setOpen = useStoryMaker((s) => s.set);
  const version = usePhotoStore((s) => s.version);
  const charm = useScene((s) => s.charm);
  const [format, setFormat] = useState<StoryFormat>('story');
  const [theme, setTheme] = useState<StoryTheme>('cream');
  const [tagline, setTagline] = useState<string>(site.tagline);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement as HTMLElement;
    input.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      opener.current?.focus({ preventScroll: true });
    };
  }, [open, setOpen]);

  // Live preview.
  useEffect(() => {
    if (!open || !canvas.current) return;
    const id = window.setTimeout(() => {
      if (canvas.current) renderStory(canvas.current, { format, theme, tagline, charm });
    }, 60);
    return () => window.clearTimeout(id);
  }, [open, format, theme, tagline, charm, version]);

  if (!open) return null;

  const blob = () =>
    new Promise<Blob | null>((r) => {
      const c = canvas.current;
      if (!c) return r(null);
      c.toBlob((b) => r(b), 'image/png');
    });
  const name = `memory-booth-${format}.png`;

  const download = async () => {
    setBusy(true);
    const b = await blob();
    setBusy(false);
    if (!b) return setMsg('Sorry — couldn’t create the image on this device.');
    const url = URL.createObjectURL(b);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setMsg('Saved! Open Instagram and add it to your story or post.');
  };

  const share = async () => {
    const b = await blob();
    if (!b) return;
    const file = new File([b], name, { type: 'image/png' });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'The Memory Booth' });
        setMsg('');
      } catch {
        /* cancelled */
      }
    } else {
      download();
    }
  };

  return (
    <div className="story-modal" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="storymk" role="dialog" aria-modal="true" aria-labelledby="story-title" data-testid="story-maker">
        <div className={`story__preview story__preview--${format}`}>
          <canvas ref={canvas} aria-label={`Preview of your ${format === 'story' ? 'Instagram story' : 'Instagram post'}`} role="img" />
        </div>
        <div className="story__panel">
          <p className="eyebrow">Share your moment</p>
          <h2 id="story-title">Make it a {format === 'story' ? 'story' : 'post'}.</h2>

          <div className="seg story__seg" role="group" aria-label="Format">
            <button type="button" aria-pressed={format === 'story'} onClick={() => setFormat('story')}>
              Story 9:16
            </button>
            <button type="button" aria-pressed={format === 'post'} onClick={() => setFormat('post')}>
              Post 4:5
            </button>
          </div>

          <label className="story__label" htmlFor="story-tagline">
            Your tagline
          </label>
          <input
            id="story-tagline"
            ref={input}
            className="story__input"
            value={tagline}
            maxLength={60}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Carry the moment."
            data-testid="story-tagline"
          />
          <div className="story__ideas" aria-label="Tagline ideas">
            {['Carry the moment.', 'Best night ever.', 'Friends, framed.', 'Senior szn ✶'].map((t) => (
              <button key={t} type="button" onClick={() => setTagline(t)}>
                {t}
              </button>
            ))}
          </div>

          <p className="story__label">Background</p>
          <div className="story__themes">
            {THEMES.map((t) => (
              <button key={t.id} type="button" aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>
                <i style={{ background: t.swatch }} aria-hidden="true" />
                {t.label}
              </button>
            ))}
          </div>

          <div className="story__actions">
            <button type="button" className="btn btn--primary" onClick={share} disabled={busy} data-testid="story-share">
              Share
            </button>
            <button type="button" className="btn btn--secondary" onClick={download} disabled={busy} data-testid="story-download">
              Download
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
          <p className="story__note" role="status">
            {msg || 'Made on your device — your photo is never uploaded.'}
          </p>
        </div>
      </div>
    </div>
  );
}

/** The subtle hero button. */
export function StoryButton() {
  const setOpen = useStoryMaker((s) => s.set);
  return (
    <button type="button" className="story-cta" onClick={() => setOpen(true)} data-testid="story-open">
      <span aria-hidden="true">✦</span> Turn it into an Instagram story
    </button>
  );
}
