import logoUrl from '../../assets/memory-booth-logo.png';
import { useIntro } from '../../state/introStore';
import { isDone } from '../../state/introMachine';
import { site } from '../../config/site';
import { StoryButton } from '../StoryMaker';

export function Hero() {
  const state = useIntro((s) => s.state);
  const revealed = state === 'reveal' || isDone(state);
  return (
    <section id="home" className={`hero ${revealed ? 'is-revealed' : ''}`} aria-labelledby="hero-title">
      <div className="hero__zone" data-hero-zone aria-hidden="true" />
      <div className="hero__inner" data-hero-safe>
        <div className="hero__stage" data-hero-zone-mobile>
          <h1 id="hero-title" className="hero__logo-wrap">
            <img className="hero__logo" src={logoUrl} alt={site.name} width={884} height={752} data-hero-safe-mobile data-protect />
          </h1>
        </div>
        <div className="hero__text">
          <p className="hero__tag" data-protect>{site.tagline}</p>
          <p className="hero__sub" data-protect>Your favorite memories. Everywhere you go.</p>
          <p className="hero__small" data-protect>
            Personalized photo keychains, made on the spot. <strong>Just {site.priceLabel}.</strong>
          </p>
          <div className="hero__ctas" data-protect>
            <a className="btn btn--primary" href="#customize">
              Make it yours
            </a>
            <a className="btn btn--secondary" href="#about">
              Learn more
            </a>
            <StoryButton />
          </div>
        </div>
      </div>
      <a className="scroll-cue" href="#story">
        <span>Scroll</span>
        <i aria-hidden="true" />
      </a>
    </section>
  );
}
