import { useEffect, useRef, useState } from 'react';
import { milestones, type Milestone } from '../../config/content';
import { prefersReducedMotion } from '../../lib/env';

const STATUS: Record<Milestone['status'], string> = { done: 'Completed', next: 'Up next', planned: 'Planned' };

/**
 * "Our Journey" — a strip of film that advances as you scroll (desktop) or
 * reads top-to-bottom (mobile). Frames are buttons: tap one to open it.
 */
export function Journey() {
  const ref = useRef<HTMLElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [desktop, setDesktop] = useState(() => typeof window !== 'undefined' && window.innerWidth > 900);

  useEffect(() => {
    const on = () => setDesktop(window.innerWidth > 900);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  // Native scroll drives the strip — no hijacking.
  useEffect(() => {
    const el = ref.current;
    const tr = track.current;
    if (!el || !tr) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (desktop) {
        const total = Math.max(1, r.height - vh);
        const p = Math.min(1, Math.max(0, -r.top / total));
        const max = tr.scrollWidth - tr.parentElement!.clientWidth;
        tr.style.transform = `translate3d(${-p * max}px,0,0)`;
        el.style.setProperty('--p', p.toFixed(4));
        setActive(Math.min(milestones.length - 1, Math.round(p * (milestones.length - 1))));
      } else {
        tr.style.transform = '';
        const frames = [...tr.children] as HTMLElement[];
        let idx = 0;
        frames.forEach((f, i) => {
          if (f.getBoundingClientRect().top < vh * 0.55) idx = i;
        });
        const p = Math.min(1, Math.max(0, (vh * 0.55 - r.top) / Math.max(1, r.height)));
        el.style.setProperty('--p', p.toFixed(4));
        setActive(idx);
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
  }, [desktop]);

  /** Jump to a milestone (scrolls the page; the strip follows). */
  const goTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
    if (desktop) {
      const total = el.getBoundingClientRect().height - window.innerHeight;
      const top = el.getBoundingClientRect().top + window.scrollY + (total * i) / (milestones.length - 1);
      window.scrollTo({ top, behavior });
    } else {
      (track.current?.children[i] as HTMLElement | undefined)?.scrollIntoView({ behavior, block: 'center' });
    }
  };

  const doneCount = milestones.filter((m) => m.status === 'done').length;
  const open = milestones.find((m) => m.id === openId) ?? null;

  return (
    <section id="journey" className={`journey ${desktop ? 'journey--h' : 'journey--v'}`} ref={ref} aria-labelledby="journey-title" style={{ ['--n' as string]: milestones.length }}>
      <div className="journey__sticky">
        <div className="wrap journey__head">
          <div>
            <p className="eyebrow">Our Journey · company timeline</p>
            <h2 id="journey-title" className="display">
              From a camera roll <em>to Market Day.</em>
            </h2>
          </div>
          <p className="journey__legend">
            <span className="tag tag--done">Completed</span>
            <span className="tag tag--next">Up next</span>
            <span className="tag tag--planned">Planned</span>
          </p>
        </div>

        <div className="film" aria-label={`${doneCount} of ${milestones.length} milestones completed`}>
          <ol className="film__track" ref={track}>
            {milestones.map((m, i) => (
              <li key={m.id} className={`frame frame--${m.status} ${i === active ? 'is-active' : ''}`}>
                <button type="button" className="frame__btn" onClick={() => setOpenId(m.id)} aria-haspopup="dialog" data-testid={`milestone-${m.id}`}>
                  <span className="frame__no">{String(i + 1).padStart(2, '0')}</span>
                  <span className="frame__pic" aria-hidden="true">
                    <MilestoneArt icon={m.icon} />
                  </span>
                  <span className="frame__label">{m.label}</span>
                  <span className="frame__title">{m.title}</span>
                  <span className="frame__sum">{m.summary}</span>
                  <span className={`tag tag--${m.status}`}>{STATUS[m.status]}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="wrap journey__nav">
          <div className="journey__progress" aria-hidden="true">
            <span />
          </div>
          <ol className="journey__dots" aria-label="Jump to a milestone">
            {milestones.map((m, i) => (
              <li key={m.id}>
                <button type="button" className={`${i === active ? 'is-on' : ''} dot--${m.status}`} aria-label={`Milestone ${i + 1}: ${m.title}`} aria-current={i === active ? 'step' : undefined} onClick={() => goTo(i)} />
              </li>
            ))}
          </ol>
        </div>
      </div>

      {open && <MilestoneDialog m={open} index={milestones.indexOf(open)} onClose={() => setOpenId(null)} onStep={(d) => setOpenId(milestones[(milestones.indexOf(open) + d + milestones.length) % milestones.length].id)} />}
    </section>
  );
}

function MilestoneDialog({ m, index, onClose, onStep }: { m: Milestone; index: number; onClose: () => void; onStep: (d: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const prevFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    prevFocus.current = document.activeElement as HTMLElement;
    return () => prevFocus.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>('[data-close]')?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onStep(1);
      if (e.key === 'ArrowLeft') onStep(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [m, onClose, onStep]);
  return (
    <div className="mdialog" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="mdialog__card" role="dialog" aria-modal="true" aria-labelledby="mdialog-title" ref={box} key={m.id}>
        <div className="mdialog__pic" aria-hidden="true">
          <MilestoneArt icon={m.icon} />
        </div>
        <div className="mdialog__body">
          <p className="eyebrow">
            Milestone {String(index + 1).padStart(2, '0')} · {m.label}
          </p>
          <h3 id="mdialog-title">{m.title}</h3>
          <span className={`tag tag--${m.status}`}>{STATUS[m.status]}</span>
          <p>{m.detail}</p>
          <div className="mdialog__nav">
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => onStep(-1)}>
              ← Previous
            </button>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => onStep(1)}>
              Next →
            </button>
            <button type="button" className="btn btn--primary btn--sm" onClick={onClose} data-close>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Small original line illustrations in the pitch deck's line-art style. */
function MilestoneArt({ icon }: { icon: Milestone['icon'] }) {
  const s = { fill: 'none', stroke: '#1E1A17', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const pink = '#EF728F';
  const butter = '#F6D46E';
  return (
    <svg viewBox="0 0 120 100" width="100%" height="100%">
      {icon === 'idea' && (
        <>
          <rect x="34" y="14" width="44" height="72" rx="8" {...s} fill="#FFF3D4" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={40 + c * 12} y={24 + r * 14} width="9" height="10" rx="1.5" fill={(r + c) % 2 ? pink : '#fff'} opacity={0.4 + 0.2 * r} stroke="#1E1A17" strokeWidth="1" />),
          )}
          <circle cx="86" cy="26" r="12" {...s} fill={butter} />
          <path d="M86 18v4M86 30v.5M80 26h-2M94 26h-2" {...s} />
        </>
      )}
      {icon === 'concept' && (
        <>
          <rect x="18" y="34" width="44" height="32" rx="7" {...s} fill={pink} />
          <circle cx="40" cy="50" r="9" {...s} fill="#FFF3D4" />
          <circle cx="40" cy="50" r="3.5" fill="#1E1A17" />
          <path d="M66 50h12" {...s} strokeDasharray="3 4" />
          <circle cx="94" cy="26" r="8" {...s} />
          <rect x="80" y="38" width="28" height="36" rx="6" {...s} fill="#fff" />
          <rect x="85" y="43" width="18" height="18" fill={pink} opacity=".6" />
        </>
      )}
      {icon === 'survey' && (
        <>
          <rect x="20" y="16" width="56" height="70" rx="6" {...s} fill="#FFF3D4" />
          <path d="M30 32h28M30 44h20M30 56h26M30 68h16" {...s} />
          <circle cx="90" cy="50" r="20" {...s} fill="#fff" />
          <path d="M90 50V30a20 20 0 0 1 17 30Z" fill={pink} stroke="#1E1A17" strokeWidth="2" />
          <path d="M90 50l17 10a20 20 0 0 1-30 2Z" fill={butter} stroke="#1E1A17" strokeWidth="2" />
          <text x="90" y="92" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1E1A17" fontFamily="Fredoka Variable, system-ui">102</text>
        </>
      )}
      {icon === 'prototype' && (
        <>
          <rect x="14" y="40" width="46" height="34" rx="6" {...s} fill="#fff" />
          <path d="M24 40V28h26v12" {...s} />
          <rect x="26" y="20" width="22" height="22" fill={pink} opacity=".5" stroke="#1E1A17" strokeWidth="1.6" />
          <circle cx="88" cy="22" r="8" {...s} />
          <rect x="72" y="34" width="32" height="44" rx="7" {...s} fill="#E7F5F2" />
          <rect x="78" y="40" width="20" height="24" fill={pink} opacity=".7" />
          <path d="M64 58l6 0" {...s} />
        </>
      )}
      {icon === 'popup' && (
        <>
          <path d="M18 44l42-24 42 24" {...s} fill={pink} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M${18 + i * 14} 44q7 10 14 0`} {...s} fill={i % 2 ? '#FFF3D4' : pink} />
          ))}
          <path d="M24 50v36M96 50v36M18 86h84" {...s} />
          <rect x="44" y="58" width="32" height="24" rx="3" {...s} fill="#fff" />
          <circle cx="60" cy="70" r="6" {...s} />
        </>
      )}
      {icon === 'refine' && (
        <>
          <rect x="22" y="22" width="52" height="60" rx="6" {...s} fill="#fff" />
          <path d="M32 38l6 6 12-12M32 58l6 6 12-12" stroke={pink} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M84 30l14 14-30 30H54V60Z" {...s} fill={butter} />
          <path d="M80 34l14 14" {...s} />
        </>
      )}
      {icon === 'market' && (
        <>
          <circle cx="78" cy="42" r="26" {...s} />
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return <path key={i} d={`M78 42L${78 + Math.cos(a) * 26} ${42 + Math.sin(a) * 26}`} stroke="#1E1A17" strokeWidth="1.2" />;
          })}
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return <circle key={i} cx={78 + Math.cos(a) * 26} cy={42 + Math.sin(a) * 26} r="4" fill={i % 2 ? pink : butter} stroke="#1E1A17" strokeWidth="1.4" />;
          })}
          <path d="M66 90l12-48 12 48" {...s} />
          <path d="M14 62l18-12 18 12" {...s} fill={pink} />
          <rect x="18" y="62" width="28" height="26" {...s} fill="#FFF3D4" />
        </>
      )}
      {icon === 'future' && (
        <>
          <path d="M14 76h92" {...s} />
          <path d="M22 76V56h20v20M52 76V44h20v32M82 76V52h18v24" {...s} fill="#FFF3D4" />
          <path d="M60 16l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" {...s} fill={butter} />
          <path d="M28 40l2 4 4 .5-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.5Z" fill={pink} stroke="#1E1A17" strokeWidth="1.4" />
          <path d="M94 34l2 4 4 .5-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.5Z" fill={pink} stroke="#1E1A17" strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
}
