import { useId, useState } from 'react';
import { forms } from '../../config/content';
import { contact, social } from '../../config/site';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TOPICS = ['A question about the booth', 'Bring the booth to an event', 'Feedback', 'Something else'];

interface Errors {
  name?: string;
  email?: string;
  message?: string;
}

/** Contact as a postcard. Without a configured endpoint it is a clearly-labeled demo. */
export function Contact() {
  const id = useId();
  const [f, setF] = useState({ name: '', email: '', topic: TOPICS[0], message: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setF((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k as keyof Errors]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (!f.name.trim()) e.name = 'Please tell us your name.';
    if (!f.email.trim()) e.email = 'We need an email to write back.';
    else if (!EMAIL.test(f.email.trim())) e.email = 'That email doesn’t look quite right.';
    if (f.message.trim().length < 10) e.message = 'Write us at least a short note (10+ characters).';
    return e;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    const errs = validate();
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    setStatus('sending');
    try {
      if (forms.contactEndpoint) {
        const res = await fetch(forms.contactEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(f),
        });
        if (!res.ok) throw new Error(String(res.status));
      } else {
        await new Promise((r) => setTimeout(r, 1000));
      }
      setStatus('sent');
    } catch {
      setStatus('failed');
    }
  };

  const demo = !forms.contactEndpoint;

  return (
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <div className="wrap">
        <div className="contact__head" data-reveal>
          <p className="eyebrow">Contact Us</p>
          <h2 id="contact-title" className="display">
            Send us a <em>postcard.</em>
          </h2>
          <p className="contact__sub">
            Questions, ideas, or an event you’d love to see the booth at? Drop us a line.
            {contact.email && (
              <>
                {' '}
                Or email <a href={`mailto:${contact.email}`}>{contact.email}</a>.
              </>
            )}
          </p>
        </div>

        <dl className="contact__info">
          <div>
            <dt>Location</dt>
            <dd>
              {contact.location}
              <br />
              <span>{contact.where}</span>
            </dd>
          </div>
          {contact.email && (
            <div>
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </dd>
            </div>
          )}
          {Object.entries(social).some(([, v]) => v) && (
            <div>
              <dt>Social</dt>
              <dd>
                {Object.entries(social)
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <a key={k} href={v!} target="_blank" rel="noopener noreferrer">
                      {k[0].toUpperCase() + k.slice(1)}
                    </a>
                  ))}
              </dd>
            </div>
          )}
        </dl>

        <div className={`postcard ${status === 'sent' ? 'is-sent' : ''}`}>
          {status !== 'sent' ? (
            <form className="postcard__form" onSubmit={submit} noValidate data-testid="contact-form">
              <div className="postcard__left">
                <label htmlFor={`${id}-message`} className="postcard__label">
                  Your message
                </label>
                <textarea
                  id={`${id}-message`}
                  rows={6}
                  value={f.message}
                  onChange={set('message')}
                  placeholder="Dear Memory Booth…"
                  aria-invalid={!!errors.message}
                  aria-describedby={errors.message ? `${id}-message-err` : undefined}
                  maxLength={1200}
                  data-testid="contact-message"
                />
                {errors.message && (
                  <p id={`${id}-message-err`} className="form-msg" role="alert">
                    {errors.message}
                  </p>
                )}
              </div>
              <div className="postcard__right">
                <div className="postcard__stamp" aria-hidden="true">
                  <span>THE</span>
                  <span>MEMORY</span>
                  <span>BOOTH</span>
                </div>
                <div className="field">
                  <label htmlFor={`${id}-name`}>Your name</label>
                  <input id={`${id}-name`} value={f.name} onChange={set('name')} autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name ? `${id}-name-err` : undefined} data-testid="contact-name" />
                  {errors.name && (
                    <p id={`${id}-name-err`} className="form-msg" role="alert">
                      {errors.name}
                    </p>
                  )}
                </div>
                <div className="field">
                  <label htmlFor={`${id}-email`}>Your email</label>
                  <input id={`${id}-email`} type="email" value={f.email} onChange={set('email')} autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? `${id}-email-err` : undefined} data-testid="contact-email" />
                  {errors.email && (
                    <p id={`${id}-email-err`} className="form-msg" role="alert">
                      {errors.email}
                    </p>
                  )}
                </div>
                <div className="field">
                  <label htmlFor={`${id}-topic`}>Topic</label>
                  <select id={`${id}-topic`} value={f.topic} onChange={set('topic')}>
                    {TOPICS.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="btn btn--primary" disabled={status === 'sending'} data-testid="contact-submit">
                  {status === 'sending' ? 'Posting…' : 'Send postcard'}
                </button>
                {status === 'failed' && (
                  <p className="form-msg" role="alert">
                    That didn’t go through. Please try again.
                  </p>
                )}
                <p className="postcard__note">
                  {demo
                    ? 'Demo form: messages aren’t connected to an inbox yet, so nothing is sent or stored.'
                    : 'We only use your details to reply to you.'}
                </p>
              </div>
            </form>
          ) : (
            <div className="postcard__sent" role="status" data-testid="contact-done">
              <div className="postcard__postmark" aria-hidden="true">
                POSTED
              </div>
              <h3>Thanks, {f.name.trim().split(' ')[0]}!</h3>
              <p>
                {demo
                  ? 'Demo confirmation: your postcard looks great, but this form isn’t connected to an inbox yet — nothing was sent or saved.'
                  : 'Your postcard is on its way. We’ll write back soon.'}
              </p>
              <button
                type="button"
                className="link"
                onClick={() => {
                  setF({ name: '', email: '', topic: TOPICS[0], message: '' });
                  setStatus('idle');
                }}
              >
                Write another
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
