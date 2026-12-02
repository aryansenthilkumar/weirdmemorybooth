import { useEffect, useRef, useState } from 'react';
import { GREETING, SUGGESTIONS, reply, type ChatAction } from '../lib/memoryMate';
import { useIntro } from '../state/introStore';
import { isDone } from '../state/introMachine';
import { beginCamera } from '../state/boothStore';
import { prefersReducedMotion } from '../lib/env';

interface Msg {
  id: number;
  from: 'bot' | 'me';
  text: string;
  actions?: ChatAction[];
}

let nextId = 1;

export function MemoryMate() {
  const state = useIntro((s) => s.state);
  const send = useIntro((s) => s.send);
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, from: 'bot', text: GREETING }]);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [msgs, typing, open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        launcher.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const ask = (q: string) => {
    const t = q.trim();
    if (!t || typing) return;
    setMsgs((m) => [...m, { id: nextId++, from: 'me', text: t }]);
    setText('');
    setTyping(true);
    const r = reply(t);
    const delay = prefersReducedMotion() ? 150 : Math.min(1300, 450 + r.text.length * 6);
    timers.current.push(
      window.setTimeout(() => {
        setTyping(false);
        setMsgs((m) => [...m, { id: nextId++, from: 'bot', text: r.text, actions: r.actions }]);
      }, delay),
    );
  };

  const act = (a: ChatAction) => {
    if (a.kind === 'link') {
      const el = document.querySelector(a.href);
      el?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      if (window.innerWidth < 760) setOpen(false);
    } else if (a.kind === 'retake') {
      setOpen(false);
      beginCamera('RETAKE');
    } else if (a.kind === 'replay') {
      setOpen(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
      send({ type: 'REPLAY' });
    }
  };

  if (!isDone(state)) return null;
  const asked = msgs.some((m) => m.from === 'me');

  return (
    <div className={`mate ${open ? 'is-open' : ''}`}>
      {open && (
        <section className="mate__panel" role="dialog" aria-modal="false" aria-labelledby="mate-title" data-testid="chat-panel">
          <header className="mate__head">
            <span className="mate__avatar" aria-hidden="true">
              <MateIcon />
            </span>
            <div>
              <h2 id="mate-title">Memory Mate</h2>
              <p>Automated website assistant · demo</p>
            </div>
            <button
              type="button"
              className="mate__close"
              aria-label="Close chat"
              onClick={() => {
                setOpen(false);
                launcher.current?.focus();
              }}
            >
              ×
            </button>
          </header>
          <div className="mate__log" ref={logRef} role="log" aria-live="polite" aria-label="Conversation" data-testid="chat-log">
            {msgs.map((m) => (
              <div key={m.id} className={`mate__msg mate__msg--${m.from}`}>
                <p>{m.text}</p>
                {m.actions && (
                  <div className="mate__actions">
                    {m.actions.map((a) => (
                      <button key={a.label} type="button" onClick={() => act(a)}>
                        {a.label} →
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {typing && (
              <div className="mate__msg mate__msg--bot mate__typing" aria-label="Memory Mate is typing">
                <i />
                <i />
                <i />
              </div>
            )}
          </div>
          {!asked && (
            <div className="mate__chips" aria-label="Suggested questions">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => ask(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}
          <form
            className="mate__form"
            onSubmit={(e) => {
              e.preventDefault();
              ask(text);
            }}
          >
            <label htmlFor="mate-input" className="sr-only">
              Ask Memory Mate a question
            </label>
            <input
              id="mate-input"
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ask about prices, privacy, charms…"
              autoComplete="off"
              maxLength={200}
              data-testid="chat-input"
            />
            <button type="submit" aria-label="Send" disabled={!text.trim() || typing}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 12h14M12 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </form>
        </section>
      )}
      <button
        ref={launcher}
        type="button"
        className="mate__launcher"
        aria-expanded={open}
        aria-label={open ? 'Close Memory Mate chat' : 'Chat with Memory Mate'}
        onClick={() => setOpen((o) => !o)}
        data-testid="chat-launcher"
      >
        <MateIcon />
        {!open && !asked && <span className="mate__dot" aria-hidden="true" />}
      </button>
    </div>
  );
}

function MateIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="4" y="9" width="24" height="17" rx="5" fill="#EF728F" stroke="#1E1A17" strokeWidth="1.8" />
      <rect x="7" y="6" width="7" height="4" rx="1.5" fill="#FFF3D4" stroke="#1E1A17" strokeWidth="1.6" />
      <circle cx="16" cy="17.5" r="5.2" fill="#FFF3D4" stroke="#1E1A17" strokeWidth="1.8" />
      <circle cx="16" cy="17.5" r="2.2" fill="#1E1A17" />
      <circle cx="23.5" cy="12.5" r="1.3" fill="#FFF3D4" />
    </svg>
  );
}
