/**
 * Public website content, sourced from the team's Ideate, Feasibility and
 * Pitch presentations and the Brand Identity Sheet. Nothing here invents
 * dates, contacts, testimonials or guarantees.
 *
 * Team, blog and video arrays are intentionally empty: their sections and nav
 * links appear automatically once real content is added.
 */

export const mission = 'Make preserving moments fun, affordable, and accessible to all.';
export const vision =
  'The Memory Booth helps Northview students hold on to the moments that matter. Over time, we want to give our students an easy way to keep their favorite high school memories close.';
export const values = [
  { title: 'Privacy first', body: 'Consent before every photo. No unwanted pictures of other people — on the website, your photo never leaves your device.' },
  { title: 'Honest pricing', body: 'One clear price: $5 per keychain. No add-on surprises.' },
  { title: 'Less waste', body: 'Keepsakes people actually keep, with supplies planned carefully to avoid leftovers.' },
];

export const included = [
  'Photos with your friends at the booth — backdrop and props included',
  'Your favorite shot, printed instantly',
  'A clear acrylic keychain with your photo inside',
  'A decorative charm you pick (never licensed characters)',
];

export type MilestoneStatus = 'done' | 'next' | 'planned';
export interface Milestone {
  id: string;
  label: string;
  title: string;
  summary: string;
  detail: string;
  status: MilestoneStatus;
  icon: 'idea' | 'concept' | 'survey' | 'prototype' | 'popup' | 'refine' | 'market' | 'future';
}

/** Update `status` as milestones happen. No exact dates are claimed. */
export const milestones: Milestone[] = [
  {
    id: 'idea',
    label: 'The spark',
    title: 'Memories get lost',
    summary: 'Teens take countless photos — and most stay buried in camera rolls.',
    detail:
      'It started with a simple problem: meaningful moments become forgotten in endless camera rolls, and most keychains don’t tell your story. We wanted a keepsake that was actually personal.',
    status: 'done',
    icon: 'idea',
  },
  {
    id: 'concept',
    label: 'The concept',
    title: 'A booth that makes keychains',
    summary: 'Take a photo with friends, print it, and turn it into a keychain you can carry.',
    detail:
      'We combined the fun of a photo booth with the personalization of a custom keepsake — without the wait. Backdrop, props, instant printing, charms, and a keychain you help make yourself.',
    status: 'done',
    icon: 'concept',
  },
  {
    id: 'survey',
    label: 'Research',
    title: '102 students surveyed',
    summary: 'We asked our classmates before building anything.',
    detail:
      'We surveyed 102 students, and most responses leaned toward being likely to purchase. We also designed the booth around how teens already capture moments together.',
    status: 'done',
    icon: 'survey',
  },
  {
    id: 'prototype',
    label: 'Prototype',
    title: 'From print to keychain',
    summary: 'Building and testing the printing and assembly process.',
    detail:
      'Instant printing, acrylic frames, rings and charms — we built sample keychains to make sure the whole process is simple and quick enough to do on the spot.',
    status: 'done',
    icon: 'prototype',
  },
  {
    id: 'popup',
    label: 'Pop-up test',
    title: 'Try it with real customers',
    summary: 'A pop-up booth before Market Day to test with students.',
    detail:
      'Our plan includes a pop-up booth before Market Day so students can try the experience early — and so we can watch, listen and collect feedback.',
    status: 'next',
    icon: 'popup',
  },
  {
    id: 'refine',
    label: 'Refine',
    title: 'Listen and improve',
    summary: 'Fix what slows the line down, keep what makes people smile.',
    detail:
      'Feedback from testing shapes the final booth: the flow from photo to print to keychain, the props, and the charm selection.',
    status: 'planned',
    icon: 'refine',
  },
  {
    id: 'market',
    label: 'Launch',
    title: 'Market Day',
    summary: 'Our planned official launch — a limited run, made on the spot.',
    detail:
      'Market Day is the planned launch of The Memory Booth: photos with friends, instant prints and personalized keychains for $5 each, with a limited number available on the day.',
    status: 'planned',
    icon: 'market',
  },
  {
    id: 'future',
    label: 'What’s next',
    title: 'More school events',
    summary: 'Bringing keepsakes to games, dances, homecoming and senior nights.',
    detail:
      'After Market Day we want to bring the booth to the events students already love — football games, dances, homecoming and senior nights — so more moments get carried, not forgotten.',
    status: 'planned',
    icon: 'future',
  },
];

export interface Faq {
  q: string;
  a: string;
  link?: { href: string; label: string };
}

export const faqs: Faq[] = [
  {
    q: 'What is The Memory Booth?',
    a: 'A student-run photo booth that turns your favorite photo with friends into a personalized acrylic photo keychain — made right there, while you wait.',
  },
  { q: 'How much does a keychain cost?', a: '$5 per personalized keychain. That includes the photo, the print, the acrylic keychain and a charm.' },
  {
    q: 'How does the photo booth experience work?',
    a: 'Snap photos with your friends using our backdrop and props, choose your favorite shot, we print it instantly, then it goes inside a clear acrylic keychain with the charm you pick.',
    link: { href: '#how', label: 'See how it works' },
  },
  { q: 'Can I take a picture with my friends?', a: 'Absolutely — that’s the whole idea. The booth is made for friend groups, clubs and teams.' },
  {
    q: 'Can I use a photograph I already have?',
    a: 'Yes. You can take a picture at the booth or send us a picture you already have. On this website you can also preview your keychain with a photo from your device.',
  },
  {
    q: 'How are the photographs turned into keychains?',
    a: 'Your chosen photo is printed instantly and placed inside a clear acrylic keychain. Then we add the ring and the charm you picked — right in front of you.',
  },
  {
    q: 'Can I personalize my keychain with charms?',
    a: 'Yes — you pick a decorative charm to finish your keychain. Our charms are original designs; we don’t use licensed characters. The exact selection at the booth may vary.',
    link: { href: '#customize', label: 'Try the customizer' },
  },
  { q: 'Do I receive my keychain immediately?', a: 'Yes. Keychains are made on the spot, so you walk away carrying your moment.' },
  {
    q: 'Do I have to enable my camera to use this website?',
    a: 'No. The camera is optional. If you block it or don’t have one, the site uses our booth photo — and you can still upload a photo from your device instead.',
  },
  {
    q: 'What happens to the photograph captured by the website?',
    a: 'It stays on your device. We never upload or store it, it is never shared, and it disappears when you close or refresh the page. You can remove it any time.',
  },
  {
    q: 'Where can I experience The Memory Booth?',
    a: 'Our planned launch is Market Day. We also plan a pop-up booth beforehand, and we’d love to bring the booth to more school events after that.',
    link: { href: '#journey', label: 'See our journey' },
  },
  {
    q: 'Can I preview my keychain without purchasing anything?',
    a: 'Yes. The customization studio on this site is a free, just-for-fun preview — try charms, finishes and photo styles, and save an image. We don’t take orders online.',
    link: { href: '#customize', label: 'Open the studio' },
  },
  {
    q: 'Do you take orders online?',
    a: 'Not right now. Keychains are made in person at the booth.',
  },
  {
    q: 'Is there a limit on how many keychains are available?',
    a: 'Yes — supplies are limited on Market Day, so come early if you can.',
  },
];

/** Deferred content — add real entries and the sections appear automatically. */
export interface TeamMember {
  name: string;
  role: string;
  bio: string;
  funFact: string;
  /** Image path in /public (e.g. 'team/eesha.jpg') or an imported asset. */
  photo?: string;
}
export const team: TeamMember[] = [];

export interface BlogPost {
  title: string;
  /** e.g. '2026-12-01' */
  date: string;
  /** Paragraphs of reflection. */
  body: string[];
  /** Image path in /public (e.g. 'blog/prototype.jpg'). */
  image?: string;
  imageAlt?: string;
  author?: string;
}
export const blog: BlogPost[] = [];

export const video: { src: string | null; poster: string | null; title: string } = {
  src: null,
  poster: null,
  title: 'The Memory Booth',
};

/** Set an endpoint (e.g. a form service URL) to send for real; null = clearly-labeled demo. */
export const forms = {
  newsletterEndpoint: null as string | null,
  contactEndpoint: null as string | null,
};

/** "Why we're different" — Ideate presentation. */
export const compare = {
  them: ['Take a picture', 'Receive a print', 'Standard experience', 'Photo may get put away'],
  us: ['Take a picture — or send one', 'Receive a usable keepsake', 'Personalize it with a charm', 'Carry your memory with you'],
};

/** Customer benefits — Ideate presentation ("Why someone would buy it"). */
export const benefits = [
  { title: 'An experience + a keepsake', body: 'A photo booth moment with friends that ends with something you keep.' },
  { title: 'Made with your people', body: 'An experience shared with friends, clubs and teams.' },
  { title: 'Goes where you go', body: 'Carry it on your backpack, keys or bag.' },
  { title: 'A physical reminder', body: 'A real object that brings the memory right back.' },
];
