import { useId, useState } from 'react';
import { faqs } from '../../config/content';

const TILT = [-1.2, 0.8, -0.6, 1.1, -0.9, 0.5, -1.3, 0.9, -0.5, 1.2, -0.8, 0.6, -1, 0.7];

/** FAQ as photo sleeves: each question slides out an instant print with the answer. */
export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const base = useId();
  const half = Math.ceil(faqs.length / 2);
  const cols = [faqs.slice(0, half), faqs.slice(half)];
  return (
    <section id="faq" className="faq" aria-labelledby="faq-title">
      <div className="wrap">
        <div className="faq__head" data-reveal>
          <p className="eyebrow">Frequently Asked Questions</p>
          <h2 id="faq-title" className="display">
            Questions? <em>We’ve got prints.</em>
          </h2>
          <p className="faq__sub">Everything you need to know before you step into the booth.</p>
        </div>
        <div className="faq__cols">
          {cols.map((col, c) => (
            <ul className="faq__list" key={c}>
              {col.map((f, j) => {
                const i = c * half + j;
                const isOpen = open === i;
                return (
                  <li key={f.q} className={`sleeve ${isOpen ? 'is-open' : ''}`} style={{ ['--tilt' as string]: `${TILT[i % TILT.length]}deg` }}>
                    <h3>
                      <button
                        type="button"
                        id={`${base}-q${i}`}
                        aria-expanded={isOpen}
                        aria-controls={`${base}-a${i}`}
                        onClick={() => setOpen(isOpen ? null : i)}
                        data-testid={`faq-q-${i}`}
                      >
                        <span className="sleeve__n">{String(i + 1).padStart(2, '0')}</span>
                        <span className="sleeve__q">{f.q}</span>
                        <span className="sleeve__icon" aria-hidden="true" />
                      </button>
                    </h3>
                    <div className="sleeve__a" id={`${base}-a${i}`} role="region" aria-labelledby={`${base}-q${i}`} inert={!isOpen ? true : undefined} data-open={isOpen}>
                      <div className="sleeve__print">
                        <p>{f.a}</p>
                        {f.link && (
                          <a className="link" href={f.link.href} tabIndex={isOpen ? 0 : -1}>
                            {f.link.label}
                          </a>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
