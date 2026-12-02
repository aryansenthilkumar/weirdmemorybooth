import type { CharmType } from '../state/sceneStore';

/** Small illustrated charm icons used in the studio and the CSS fallback. */
export function CharmIcon({ type, size = 26 }: { type: CharmType; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 32 32', 'aria-hidden': true as const };
  switch (type) {
    case 'heart':
      return (
        <svg {...common}>
          <path d="M16 27C9 21.5 4.5 17.6 4.5 12.3 4.5 9 7 6.5 10.2 6.5c2.3 0 4.3 1.3 5.8 3.4 1.5-2.1 3.5-3.4 5.8-3.4C25 6.5 27.5 9 27.5 12.3c0 5.3-4.5 9.2-11.5 14.7Z" fill="#EF728F" />
          <ellipse cx="10.5" cy="11" rx="2.4" ry="1.4" fill="#fff" opacity=".6" transform="rotate(-30 10.5 11)" />
        </svg>
      );
    case 'star':
      return (
        <svg {...common}>
          <path d="m16 3.5 3.7 8 8.6.9-6.4 5.9 1.8 8.5L16 22.4l-7.7 4.4 1.8-8.5-6.4-5.9 8.6-.9L16 3.5Z" fill="#F6D46E" stroke="#E2B53C" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      );
    case 'daisy':
      return (
        <svg {...common}>
          {Array.from({ length: 8 }).map((_, i) => (
            <ellipse key={i} cx="16" cy="8.5" rx="3.6" ry="6" fill="#FFFBF2" stroke="#E8DCC6" strokeWidth=".8" transform={`rotate(${i * 45} 16 16)`} />
          ))}
          <circle cx="16" cy="16" r="4" fill="#F6D46E" />
        </svg>
      );
    case 'bow':
      return (
        <svg {...common}>
          <path d="M16 15c-3-5-10-7-11-3s3 8 11 4c8 4 12 0 11-4s-8-2-11 3Z" fill="#EF728F" />
          <path d="M15 17l-4 9 3-1 2 2 0-9zM17 17l4 9-3-1-2 2 0-9z" fill="#E05A7A" />
          <circle cx="16" cy="15.5" r="2.4" fill="#E05A7A" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...common}>
          <path d="M20.5 4.5A11.5 11.5 0 1 0 27 22a9.5 9.5 0 0 1-6.5-17.5Z" fill="#C8B5F0" />
        </svg>
      );
    case 'bead':
      return (
        <svg {...common}>
          <path d="M16 4 24 14 16 28 8 14Z" fill="#8CCBEB" />
          <path d="M16 4 24 14H8Z" fill="#B9E3F5" />
          <path d="M16 4 19 14 16 28 13 14Z" fill="#fff" opacity=".35" />
        </svg>
      );
  }
}
