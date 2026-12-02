import logoUrl from '../assets/memory-booth-logo.png';
import { useIntro } from '../state/introStore';
import { usePhotoStore } from '../state/photoStore';
import { contact, site } from '../config/site';
import { Share } from './Share';
import { deferredLinks } from './sections/Deferred';

export function Footer() {
  const send = useIntro((s) => s.send);
  const source = usePhotoStore((s) => s.source);
  const clear = usePhotoStore((s) => s.clearPhoto);
  const replay = () => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    send({ type: 'REPLAY' });
  };
  return (
    <footer className="foot">
      <div className="wrap foot__wrap">
        <div className="foot__brand">
          <img src={logoUrl} alt="The Memory Booth" width={884} height={752} loading="lazy" />
          <p>{site.tagline}</p>
        </div>
        <nav className="foot__nav" aria-label="Footer">
          <div>
            <h2>Explore</h2>
            <a href="#home">Home</a>
            <a href="#story">Our Story</a>
            <a href="#how">How It Works</a>
            <a href="#products">Products & Services</a>
            <a href="#customize">Customize Your Keychain</a>
            <a href="#everywhere">Everywhere You Go</a>
            <a href="#journey">Our Journey</a>
            <a href="#memories">Gallery</a>
          </div>
          <div>
            <h2>Company</h2>
            <a href="#about">About Us</a>
            {deferredLinks.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
            <a href="#faq">FAQ</a>
            <a href="#newsletter">Newsletter</a>
            <a href="#contact">Contact Us</a>
            {contact.email && <a href={`mailto:${contact.email}`}>Email us</a>}
          </div>
        </nav>
        <Share compact />
        <div className="foot__tools">
          <button type="button" className="link" onClick={replay} data-testid="replay-intro">
            Replay intro
          </button>
          {source !== 'brand' && (
            <button type="button" className="link" onClick={() => clear()} data-testid="footer-clear">
              Clear my photo
            </button>
          )}
        </div>
      </div>
      <div className="wrap foot__fine">
        <p>Privacy: your photo stays on your device. We never upload or store it, and it disappears when you close or refresh this page.</p>
        <p>© {new Date().getFullYear()} {site.name}. Illustrations are original artwork made for this site.</p>
      </div>
    </footer>
  );
}
