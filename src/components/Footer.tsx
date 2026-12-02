import logoUrl from '../assets/memory-booth-logo.png';
import { useIntro } from '../state/introStore';
import { usePhotoStore } from '../state/photoStore';
import { contact, site } from '../config/site';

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
          <a href="#home">Home</a>
          <a href="#how">How it works</a>
          <a href="#customize">Customize</a>
          <a href="#about">About</a>
          {contact.email && <a href={`mailto:${contact.email}`}>Email us</a>}
          {contact.instagram && <a href={contact.instagram}>Instagram</a>}
        </nav>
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
