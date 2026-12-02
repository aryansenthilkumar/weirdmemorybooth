import logoUrl from '../../assets/memory-booth-logo.png';
import { marketDay, site } from '../../config/site';
import { useScene } from '../../state/sceneStore';
import { CssKeychain } from '../fallback/CssKeychain';
import { Share } from '../Share';

export function Visit() {
  const webgl = useScene((s) => s.webgl);
  const hasDetails = marketDay.date || marketDay.location;
  return (
    <section id="visit" className="visit" aria-labelledby="visit-title">
      <div className="visit__glow" aria-hidden="true" />
      <div className="wrap visit__wrap">
        <div className="visit__copy" data-reveal>
          <img className="visit__logo" src={logoUrl} alt="The Memory Booth" width={884} height={752} loading="lazy" />
          <h2 id="visit-title" className="visit__title">
            Good times don’t have to stay in your <em>camera roll.</em>
          </h2>
          <p className="visit__tag">{site.tagline}</p>
          <p className="visit__price">
            <strong>{site.priceLabel}</strong> per personalized keychain.
          </p>
          <div className="visit__event">
            <span className="visit__badge">Find us at {marketDay.name}</span>
            {hasDetails && (
              <p>
                {[marketDay.date, marketDay.location].filter(Boolean).join(' · ')}
              </p>
            )}
            {marketDay.link && marketDay.linkLabel && (
              <a className="link" href={marketDay.link}>
                {marketDay.linkLabel}
              </a>
            )}
          </div>
          <div className="visit__ctas">
            <a className="btn btn--primary" href="#customize">
              Make your preview
            </a>
            <a className="btn btn--secondary" href="#newsletter">
              Get booth updates
            </a>
          </div>
          <Share />
        </div>
        {webgl === false && (
          <div className="visit__fallback">
            <CssKeychain size="lg" />
          </div>
        )}
      </div>
    </section>
  );
}
