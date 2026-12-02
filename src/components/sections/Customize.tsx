import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { CHARMS, FINISHES, useScene, type CharmType } from '../../state/sceneStore';
import { usePhotoStore } from '../../state/photoStore';
import { applyPickedFile, beginCamera } from '../../state/boothStore';
import type { Treatment } from '../../lib/photoCanvas';
import { site } from '../../config/site';
import { included } from '../../config/content';
import { CssKeychain } from '../fallback/CssKeychain';
import { CharmIcon } from '../CharmIcon';

const CustomizerCanvas = lazy(() => import('../../three/CustomizerCanvas'));

const TREATMENTS: { id: Treatment; label: string }[] = [
  { id: 'original', label: 'Original' },
  { id: 'warm', label: 'Warm film' },
  { id: 'mono', label: 'Black & white' },
  { id: 'faded', label: 'Faded' },
];

export interface CustomizerApi {
  showSide: (side: 'front' | 'back') => void;
  savePreview: () => Promise<Blob | null>;
}

export function Customize() {
  const charm = useScene((s) => s.charm);
  const finish = useScene((s) => s.finish);
  const setCharm = useScene((s) => s.setCharm);
  const setFinish = useScene((s) => s.setFinish);
  const webgl = useScene((s) => s.webgl);
  const treatment = usePhotoStore((s) => s.treatment);
  const source = usePhotoStore((s) => s.source);
  const setTreatment = usePhotoStore((s) => s.setTreatment);
  const clearPhoto = usePhotoStore((s) => s.clearPhoto);
  const fileRef = useRef<HTMLInputElement>(null);
  const api = useRef<CustomizerApi | null>(null);
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [status, setStatus] = useState('');
  const [near, setNear] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  // Only mount the studio's WebGL canvas when the section is close.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const ok = await applyPickedFile(f);
    setStatus(ok ? 'Photo replaced — every keychain on the page now uses it.' : 'That file couldn’t be opened as an image.');
  };

  const save = async () => {
    setStatus('Saving your preview…');
    const blob = await api.current?.savePreview();
    if (!blob) {
      setStatus('Sorry — the preview couldn’t be saved on this device.');
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'my-memory-booth-keychain.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setStatus('Saved to your device. (It never left it.)');
  };

  const pickCharm = (c: CharmType) => {
    setCharm(c);
    setStatus(`${CHARMS.find((x) => x.id === c)?.label} charm attached.`);
  };

  return (
    <section id="customize" className="studio" ref={sectionRef} aria-labelledby="studio-title">
      <div className="wrap studio__wrap">
        <div className="studio__head" data-reveal>
          <p className="eyebrow">Customize Your Keychain</p>
          <h2 id="studio-title" className="display">
            Make a little <em>piece of you.</em>
          </h2>
        </div>

        <div className="studio__grid">
          <div className="studio__view">
            <div className="studio__light" aria-hidden="true" />
            {webgl && near ? (
              <Suspense fallback={<div className="studio__loading">Setting up the studio…</div>}>
                <CustomizerCanvas apiRef={api} side={side} onSideChange={setSide} />
              </Suspense>
            ) : webgl === false ? (
              <div className="studio__css">
                <CssKeychain size="xl" flipped={side === 'back'} />
              </div>
            ) : null}
            <div className="studio__viewbar">
              <span className="studio__hint" aria-hidden="true">
                Drag to spin
              </span>
              <div className="seg" role="group" aria-label="View side">
                <button type="button" aria-pressed={side === 'front'} onClick={() => setSide('front')}>
                  Front
                </button>
                <button type="button" aria-pressed={side === 'back'} onClick={() => setSide('back')}>
                  Back
                </button>
              </div>
            </div>
          </div>

          <div className="studio__panel">
            <fieldset className="opt">
              <legend>Charm</legend>
              <div className="opt__row opt__row--charms">
                {CHARMS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="chip chip--charm"
                    aria-pressed={charm === c.id}
                    onClick={() => pickCharm(c.id)}
                    data-testid={`charm-${c.id}`}
                  >
                    <CharmIcon type={c.id} />
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="opt">
              <legend>Metal finish</legend>
              <div className="opt__row">
                {FINISHES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className="chip chip--finish"
                    aria-pressed={finish === f.id}
                    onClick={() => setFinish(f.id)}
                    data-testid={`finish-${f.id}`}
                  >
                    <i style={{ background: `radial-gradient(circle at 30% 30%, #fff 0, ${f.swatch} 45%, ${f.swatch} 70%, rgba(0,0,0,.25) 100%)` }} aria-hidden="true" />
                    <span>{f.label}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="opt">
              <legend>Photo treatment</legend>
              <div className="opt__row">
                {TREATMENTS.map((t) => (
                  <button key={t.id} type="button" className="chip" aria-pressed={treatment === t.id} onClick={() => setTreatment(t.id)}>
                    {t.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="opt">
              <legend>Your photo</legend>
              <div className="opt__row">
                <button type="button" className="chip" onClick={() => beginCamera('RETAKE')} data-testid="studio-retake">
                  {source === 'camera' ? 'Retake photo' : 'Take a photo'}
                </button>
                <button type="button" className="chip" onClick={() => fileRef.current?.click()}>
                  Replace with a file
                </button>
                <button
                  type="button"
                  className="chip"
                  onClick={async () => {
                    await clearPhoto();
                    setStatus('Back to the booth photo. Your photo was removed from every scene.');
                  }}
                  disabled={source === 'brand' && treatment === 'original'}
                  data-testid="studio-reset"
                >
                  {source === 'brand' ? 'Reset' : 'Remove my photo'}
                </button>
              </div>
              <p className="opt__note">Your photo stays on your device. We never upload or store it.</p>
            </fieldset>

            <div className="price">
              <div className="price__tag">
                <span className="price__num">{site.priceLabel}</span>
                <span className="price__per">per keychain</span>
              </div>
              <div>
                <p className="price__what">What you get</p>
                <ul className="price__list">
                  {included.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                <p>Made on the spot at the booth. This studio is a free, just-for-fun preview — we don’t take orders online.</p>
              </div>
            </div>
            <div className="studio__save">
              <button type="button" className="btn btn--primary" onClick={save} disabled={!webgl} data-testid="save-preview">
                Save my preview
              </button>
              <p className="opt__note">
                Charms and finishes shown here are design ideas — what’s on the table at the booth may vary. Licensed characters are never used.
              </p>
            </div>
            <p className="sr-only" role="status" aria-live="polite">
              {status}
            </p>
            {status && (
              <p className="studio__status" aria-hidden="true">
                {status}
              </p>
            )}
          </div>
        </div>
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
    </section>
  );
}
