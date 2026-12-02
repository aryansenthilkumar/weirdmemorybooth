import { useEffect, useState } from 'react';
import { getMomentCards, type MomentCard } from '../../lib/moments';
import { usePhotoStore } from '../../state/photoStore';
import { useReveal } from '../../lib/useScrollProgress';

const TILTS = [-4, 3, -2, 5, -5, 2, -3, 4];

export function MemoriesWall() {
  const [cards, setCards] = useState<MomentCard[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const preview = usePhotoStore((s) => s.previewUrl);
  const source = usePhotoStore((s) => s.source);
  useReveal();

  useEffect(() => {
    let alive = true;
    // Render the illustrations once the browser is idle (keeps the intro smooth).
    const go = () => getMomentCards().then((c) => alive && setCards(c));
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(go, { timeout: 2500 });
    else setTimeout(go, 800);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <section id="memories" className="wall" aria-labelledby="wall-title">
      <div className="wrap">
        <div className="wall__head" data-reveal>
          <p className="eyebrow">Gallery · The memories wall</p>
          <h2 id="wall-title" className="display">
            The nights we <em>built this for.</em>
          </h2>
          <p className="wall__note">Illustrated moments, made for this site — tap one to take a closer look.</p>
        </div>
        <ul className="wall__board" onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
          {cards.map((c, i) => (
            <li key={c.id} className="wall__item" style={{ ['--tilt' as string]: `${TILTS[i % TILTS.length]}deg`, ['--d' as string]: `${i * 60}ms` }}>
              <button
                type="button"
                className={`polaroid ${open === c.id ? 'is-open' : ''}`}
                aria-pressed={open === c.id}
                aria-label={`${c.theme}: “${c.caption}”`}
                onClick={() => setOpen(open === c.id ? null : c.id)}
              >
                <span className="polaroid__tape" aria-hidden="true" />
                <img src={c.url} alt="" loading="lazy" width={512} height={638} />
                <span className="polaroid__cap">{c.theme}</span>
              </button>
            </li>
          ))}
          {preview && source !== 'brand' && (
            <li className="wall__item wall__item--you" style={{ ['--tilt' as string]: '-1.5deg' }}>
              <button
                type="button"
                className={`polaroid polaroid--you ${open === 'you' ? 'is-open' : ''}`}
                aria-pressed={open === 'you'}
                aria-label="Your private preview, only visible on this device"
                onClick={() => setOpen(open === 'you' ? null : 'you')}
              >
                <span className="polaroid__tape" aria-hidden="true" />
                <img src={preview} alt="Your photo as an instant print" width={512} height={638} />
                <span className="polaroid__cap">Your private preview · only on this device</span>
              </button>
            </li>
          )}
          {!cards.length &&
            Array.from({ length: 8 }).map((_, i) => (
              <li key={i} className="wall__item" style={{ ['--tilt' as string]: `${TILTS[i]}deg` }}>
                <div className="polaroid polaroid--developing" aria-hidden="true" />
              </li>
            ))}
        </ul>
      </div>
    </section>
  );
}
