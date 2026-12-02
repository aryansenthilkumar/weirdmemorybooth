/**
 * Public-facing site configuration.
 *
 * Everything here comes from the supplied pitch / brand materials.
 * Details that were NOT confirmed in those materials (event date, location,
 * booking link, contact details, social accounts) are intentionally `null`.
 * Anything left `null` is simply omitted from the public website — fill a
 * value in and it appears automatically.
 */
export const site = {
  name: 'The Memory Booth',
  tagline: 'Carry the moment.',
  price: 5,
  priceLabel: '$5',
  /** From the brand identity sheet's vision statement. */
  community: 'Northview',
} as const;

export interface EventConfig {
  /** Shown as the event headline. Confirmed in the pitch deck. */
  name: string;
  /** e.g. "Friday, May 8" — leave null until confirmed. */
  date: string | null;
  /** e.g. "Main gym, table 12" — leave null until confirmed. */
  location: string | null;
  /** Public booking / info link — leave null until confirmed. */
  link: string | null;
  linkLabel: string | null;
}

export const marketDay: EventConfig = {
  name: 'Market Day',
  date: null,
  location: null,
  link: null,
  linkLabel: null,
};

/** Public contact details — none were confirmed for public use. */
export const contact: { email: string | null; instagram: string | null; location: string; where: string } = {
  email: null,
  instagram: null,
  /** From the brand identity sheet (target audience / school). */
  location: 'Northview High School',
  where: 'At school events and our planned 3DE Market Day launch',
};

/**
 * Official social profiles — none were confirmed in the materials, so none
 * are shown. Add a full profile URL and a "Follow" link appears.
 */
export const social: Record<string, string | null> = {
  instagram: null,
  tiktok: null,
};
