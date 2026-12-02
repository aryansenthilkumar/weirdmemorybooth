import { useEffect, useRef, useState } from 'react';

/**
 * Progress (0..1) of a tall sticky section, written to a CSS variable
 * (`--p`) every frame and exposed as a coarse React index for text steps.
 * Native scroll only — no scroll hijacking.
 */
export function useScrollProgress<T extends HTMLElement>(steps: number) {
  const ref = useRef<T>(null);
  const [index, setIndex] = useState(0);
  const [p, setP] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let last = -1;
    let lastIdx = -1;
    const tick = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = Math.max(1, r.height - vh);
      const prog = Math.min(1, Math.max(0, -r.top / total));
      if (Math.abs(prog - last) > 0.001) {
        last = prog;
        el.style.setProperty('--p', prog.toFixed(4));
        setP(Math.round(prog * 100) / 100);
      }
      const idx = Math.min(steps - 1, Math.floor(prog * steps * 0.9999));
      if (idx !== lastIdx) {
        lastIdx = idx;
        setIndex(idx);
      }
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      cancelAnimationFrame(raf);
    };
  }, [steps]);
  return { ref, index, p };
}

/** Adds `is-in` to elements with [data-reveal] when they enter the viewport. */
export function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-reveal]');
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}
