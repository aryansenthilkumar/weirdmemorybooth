import { useState } from 'react';
import { social } from '../config/site';

const TEXT = 'The Memory Booth — personalized photo keychains, made on the spot. Carry the moment.';

/** Share the site (no invented accounts). Official profiles render when configured. */
export function Share({ compact = false }: { compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined' ? window.location.href.split('#')[0] : '';
  const enc = encodeURIComponent;
  const canNative = typeof navigator !== 'undefined' && 'share' in navigator;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt('Copy this link:', url);
    }
  };

  const profiles = Object.entries(social).filter(([, v]) => !!v) as [string, string][];

  return (
    <div className={`share ${compact ? 'share--compact' : ''}`}>
      <p className="share__title">Share the booth</p>
      <div className="share__row">
        {canNative && (
          <button type="button" className="share__btn" onClick={() => navigator.share({ title: 'The Memory Booth', text: TEXT, url }).catch(() => undefined)}>
            Share…
          </button>
        )}
        <a className="share__btn" href={`https://twitter.com/intent/tweet?text=${enc(TEXT)}&url=${enc(url)}`} target="_blank" rel="noopener noreferrer">
          X / Twitter
        </a>
        <a className="share__btn" href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`} target="_blank" rel="noopener noreferrer">
          Facebook
        </a>
        <a className="share__btn" href={`https://pinterest.com/pin/create/button/?url=${enc(url)}&description=${enc(TEXT)}`} target="_blank" rel="noopener noreferrer">
          Pinterest
        </a>
        <a className="share__btn" href={`mailto:?subject=${enc('The Memory Booth')}&body=${enc(`${TEXT}\n${url}`)}`}>
          Email a friend
        </a>
        <button type="button" className="share__btn" onClick={copy} aria-live="polite">
          {copied ? 'Link copied ✓' : 'Copy link'}
        </button>
      </div>
      {profiles.length > 0 && (
        <div className="share__row share__profiles">
          {profiles.map(([k, v]) => (
            <a key={k} className="share__btn" href={v} target="_blank" rel="noopener noreferrer">
              Follow on {k[0].toUpperCase() + k.slice(1)}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
