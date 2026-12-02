import { useScrollProgress } from '../../lib/useScrollProgress';
import { useScene } from '../../state/sceneStore';
import { CssKeychain } from '../fallback/CssKeychain';

const STEPS = [
  { n: '01', title: 'Snap it.', body: 'Take a photo with your friends — grab the props, squeeze into the booth, be ridiculous.' },
  { n: '02', title: 'Print it.', body: 'Choose your favorite shot and watch it become a real, physical photograph in seconds.' },
  { n: '03', title: 'Make it yours.', body: 'Your print goes inside a clear acrylic keychain. Pick a charm to finish it off.' },
  { n: '04', title: 'Carry it.', body: 'Clip it to your backpack, keys or bag and take your favorite memory wherever you go.' },
];

export function HowItWorks() {
  const { ref, index } = useScrollProgress<HTMLElement>(4);
  const webgl = useScene((s) => s.webgl);
  return (
    <section id="how" className="how" ref={ref} aria-labelledby="how-title">
      <div className="sticky">
        <div className="wrap how__wrap">
          <div className="how__copy">
            <p className="eyebrow">How It Works</p>
            <h2 id="how-title" className="how__title">
              Four steps. <em>About two minutes.</em>
            </h2>
            <ol className="how__steps">
              {STEPS.map((s, i) => (
                <li key={s.n} className={`how__step ${i === index ? 'is-active' : ''} ${i < index ? 'is-past' : ''}`} aria-current={i === index ? 'step' : undefined}>
                  <span className="how__n">{s.n}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="how__rail" aria-hidden="true">
              <span style={{ transform: `scaleX(var(--p, 0))` }} />
            </div>
          </div>
          {webgl === false && (
            <div className="how__fallback">
              <CssKeychain size="lg" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
