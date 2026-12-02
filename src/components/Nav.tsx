import { useEffect, useRef, useState } from 'react';
import logoUrl from '../assets/memory-booth-logo.png';
import { useIntro } from '../state/introStore';
import { isDone } from '../state/introMachine';
import { deferredLinks } from './sections/Deferred';

const LINKS = [
  { href: '#home', label: 'Home', id: 'home' },
  { href: '#about', label: 'About Us', id: 'about' },
  ...deferredLinks.filter((l) => l.href === '#team').map((l) => ({ ...l, id: 'team' })),
  { href: '#products', label: 'Products', id: 'products' },
  { href: '#memories', label: 'Gallery', id: 'memories' },
  { href: '#journey', label: 'Our Journey', id: 'journey' },
  ...deferredLinks.filter((l) => l.href === '#blog').map((l) => ({ ...l, id: 'blog' })),
  { href: '#faq', label: 'FAQ', id: 'faq' },
  { href: '#contact', label: 'Contact Us', id: 'contact' },
];

export function Nav() {
  const state = useIntro((s) => s.state);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('home');
  const [scrolled, setScrolled] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const ids = ['home', 'story', 'how', 'products', 'customize', 'everywhere', 'journey', 'memories', 'about', 'team', 'blog', 'faq', 'newsletter', 'contact', 'visit'];
    const map: Record<string, string> = { story: 'home', how: 'products', customize: 'products', everywhere: 'products', newsletter: '', visit: '' };
    const on = () => {
      setScrolled(window.scrollY > 24);
      const mid = window.innerHeight * 0.4;
      let cur = 'home';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= mid) cur = id;
      }
      setActive(map[cur] ?? cur);
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuBtn.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const visible = isDone(state);

  return (
    <header className={`nav ${visible ? 'is-visible' : ''} ${scrolled ? 'is-scrolled' : ''}`} inert={!visible ? true : undefined}>
      <nav className="nav__inner" aria-label="Main">
        <a href="#home" className="nav__brand" aria-label="The Memory Booth — home">
          <img src={logoUrl} alt="" width={884} height={752} />
        </a>
        <ul className="nav__links">
          {LINKS.map((l) => (
            <li key={l.id}>
              <a href={l.href} aria-current={active === l.id ? 'true' : undefined}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <a href="#customize" className="btn btn--primary btn--sm nav__cta">
          Make it yours
        </a>
        <button
          ref={menuBtn}
          type="button"
          className="nav__menu"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
          <i aria-hidden="true" />
          <i aria-hidden="true" />
        </button>
      </nav>
      <div id="mobile-menu" className={`nav__sheet ${open ? 'is-open' : ''}`} hidden={!open}>
        <ul>
          {LINKS.map((l) => (
            <li key={l.id}>
              <a href={l.href} onClick={() => setOpen(false)} aria-current={active === l.id ? 'true' : undefined}>
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <a href="#customize" className="btn btn--primary" onClick={() => setOpen(false)}>
              Make it yours
            </a>
          </li>
        </ul>
      </div>
    </header>
  );
}
