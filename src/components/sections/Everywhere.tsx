import { useEffect } from 'react';
import { useScrollProgress } from '../../lib/useScrollProgress';
import { useScene } from '../../state/sceneStore';
import { CssKeychain } from '../fallback/CssKeychain';

const SCENES = [
  { line: 'On your bag.', sub: 'Swinging off a backpack zipper on the way to first period.', tint: '#FFF3D4' },
  { line: 'On your keys.', sub: 'Right there every time you grab your keys and head out.', tint: '#FDE3E6' },
  { line: 'Wherever life takes you.', sub: 'Game night, the mall, a weekend away — it comes along.', tint: '#FBEBD0' },
  { line: 'Even in class.', sub: 'Clipped to a pencil pouch, so the good days are never far.', tint: '#FFF0C2' },
  { line: 'One moment. A thousand places.', sub: 'Carry the moment.', tint: '#FFF3D4' },
];

export function Everywhere() {
  const { ref, index, p } = useScrollProgress<HTMLElement>(5);
  const webgl = useScene((s) => s.webgl);
  const i = index;
  // Each scene gently re-tints the whole page (behind the 3D stage).
  useEffect(() => {
    const root = document.documentElement;
    if (p > 0 && p < 1) root.style.setProperty('--tint', SCENES[i].tint);
    else root.style.removeProperty('--tint');
  }, [i, p]);
  useEffect(
    () => () => {
      document.documentElement.style.removeProperty('--tint');
    },
    [],
  );
  return (
    <section
      id="everywhere"
      className="life"
      ref={ref}
      aria-labelledby="life-title"
    >
      <div className="sticky">
        <div className="wrap life__wrap">
          <div className="life__copy">
            <p className="eyebrow" id="life-title">
              Everywhere you go
            </p>
            <div className="life__lines" aria-live="polite">
              {SCENES.map((s, k) => (
                <div key={s.line} className={`life__line ${k === i ? 'is-on' : ''} ${k === 4 ? 'is-final' : ''}`} aria-hidden={k !== i}>
                  <h2 className="display">{s.line}</h2>
                  <p>{s.sub}</p>
                </div>
              ))}
            </div>
            <ol className="life__dots" aria-hidden="true">
              {SCENES.slice(0, 4).map((s, k) => (
                <li key={s.line} className={k === Math.min(i, 3) ? 'is-on' : ''} />
              ))}
            </ol>
          </div>
          {webgl === false && (
            <div className="life__fallback">
              <CssKeychain size="md" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
