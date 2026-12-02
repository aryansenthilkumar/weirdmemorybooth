import { useId, useRef, useState } from 'react';
import { forms } from '../../config/content';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** In-memory only — never written to storage. Used to prevent duplicate sign-ups this session. */
const submitted = new Set<string>();

type Status = 'idle' | 'error' | 'loading' | 'success' | 'duplicate';

export function Newsletter() {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const [demo, setDemo] = useState(!forms.newsletterEndpoint);
  const id = useId();
  const input = useRef<HTMLInputElement>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'loading') return;
    const v = email.trim().toLowerCase();
    if (!v) return fail('Please enter your email address.');
    if (!EMAIL.test(v)) return fail('That doesn’t look like an email address — check for a typo?');
    if (!consent) return fail('Please tick the box so we know it’s okay to email you.');
    if (submitted.has(v)) {
      setStatus('duplicate');
      setError('');
      return;
    }
    setStatus('loading');
    setError('');
    try {
      if (forms.newsletterEndpoint) {
        const res = await fetch(forms.newsletterEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: v }),
        });
        if (!res.ok) throw new Error(String(res.status));
        setDemo(false);
      } else {
        await new Promise((r) => setTimeout(r, 900));
        setDemo(true);
      }
      submitted.add(v);
      setStatus('success');
    } catch {
      fail('Something went wrong sending that. Please try again in a moment.');
    }
  };

  const fail = (msg: string) => {
    setStatus('error');
    setError(msg);
    input.current?.focus();
  };

  const done = status === 'success' || status === 'duplicate';

  return (
    <section id="newsletter" className="news" aria-labelledby="news-title">
      <div className="wrap news__wrap">
        <div className="news__copy" data-reveal>
          <p className="eyebrow">Newsletter</p>
          <h2 id="news-title" className="display">
            Good memories. <em>Good mail.</em>
          </h2>
          <p className="news__lede">Stay in the loop for booth updates, upcoming events, and little moments worth keeping.</p>

          {!done ? (
            <form className="news__form" onSubmit={submit} noValidate data-testid="newsletter-form">
              <label htmlFor={`${id}-email`} className="news__label">
                Email address
              </label>
              <div className="news__row">
                <input
                  ref={input}
                  id={`${id}-email`}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status === 'error') setStatus('idle');
                  }}
                  aria-invalid={status === 'error' && !!error}
                  aria-describedby={`${id}-msg ${id}-privacy`}
                  disabled={status === 'loading'}
                  data-testid="newsletter-email"
                />
                <button type="submit" className="btn btn--primary" disabled={status === 'loading'} data-testid="newsletter-submit">
                  {status === 'loading' ? 'Sealing…' : 'Subscribe'}
                </button>
              </div>
              <label className="check">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} data-testid="newsletter-consent" />
                <span>It’s okay to email me Memory Booth updates. I can unsubscribe any time.</span>
              </label>
              <p id={`${id}-msg`} className="form-msg" role={status === 'error' ? 'alert' : undefined} aria-live="polite">
                {status === 'error' ? error : ''}
              </p>
              <p id={`${id}-privacy`} className="news__privacy">
                We’ll only use your email for Memory Booth news — never sold or shared.
                {!forms.newsletterEndpoint && ' (Demo: sign-ups aren’t connected to a mailing list yet, so nothing is sent or stored.)'}
              </p>
            </form>
          ) : (
            <div className="news__done" role="status" data-testid="newsletter-done">
              <h3>{status === 'duplicate' ? 'You’re already on the list!' : 'Sealed and stamped.'}</h3>
              <p>
                {status === 'duplicate'
                  ? 'That email was already signed up during this visit.'
                  : demo
                    ? 'Demo confirmation: this preview isn’t connected to a mailing list yet, so your email was not sent anywhere or saved.'
                    : 'You’re on the list. Watch your inbox for booth news.'}
              </p>
              <button
                type="button"
                className="link"
                onClick={() => {
                  setStatus('idle');
                  setEmail('');
                  setConsent(false);
                }}
              >
                Sign up another email
              </button>
            </div>
          )}
        </div>

        <div className={`envelope ${status === 'success' ? 'is-sealed' : ''} ${status === 'loading' ? 'is-loading' : ''}`} aria-hidden="true">
          <div className="envelope__back" />
          <div className="envelope__print">
            <span className="envelope__photo" />
            <span className="envelope__cap">carry the moment</span>
          </div>
          <div className="envelope__front" />
          <div className="envelope__flap" />
          <div className="envelope__stamp">
            <span>$5</span>
          </div>
          <div className="envelope__postmark">MEMORY BOOTH · GOOD MAIL</div>
        </div>
      </div>
    </section>
  );
}
