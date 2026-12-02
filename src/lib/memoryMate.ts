/**
 * Memory Mate — a small, local, rule-based website assistant.
 * No external AI service. It only knows what's in the business materials,
 * and says so when it doesn't know something. It never sees the visitor's photo.
 */
import { site } from '../config/site';

export type ChatAction =
  | { kind: 'link'; label: string; href: string }
  | { kind: 'retake'; label: string }
  | { kind: 'replay'; label: string };

export interface BotReply {
  intent: string;
  text: string;
  actions?: ChatAction[];
}

interface Intent {
  id: string;
  /** Phrases (normalized). Multi-word phrases score higher. */
  phrases: string[];
  reply: string;
  actions?: ChatAction[];
}

const P = site.priceLabel;

const INTENTS: Intent[] = [
  {
    id: 'price',
    phrases: ['price', 'cost', 'costs', 'how much', 'dollar', 'dollars', '$', 'expensive', 'cheap', 'afford', 'pricing', 'charge', 'fee'],
    reply: `Each personalized keychain is ${P}. That covers the photo, the instant print, the acrylic keychain and your charm.`,
    actions: [{ kind: 'link', label: 'Preview yours', href: '#customize' }],
  },
  {
    id: 'how',
    phrases: ['how does it work', 'how it works', 'how does this work', 'process', 'steps', 'step', 'what happens', 'explain', 'work', 'works', 'procedure'],
    reply:
      'Four steps: 1) snap photos with your friends using our props, 2) pick your favorite and we print it instantly, 3) it goes inside a clear acrylic keychain with a charm you choose, 4) you carry it everywhere.',
    actions: [{ kind: 'link', label: 'See how it works', href: '#how' }],
  },
  {
    id: 'about',
    phrases: ['memory booth', 'who are you', 'what do you do', 'what do you sell', 'about you', 'about the booth', 'company', 'business', 'what is this'],
    reply:
      'The Memory Booth is a student-run photo booth that turns your favorite photo with friends into a personalized acrylic photo keychain, made on the spot. Our tagline says it best: carry the moment.',
    actions: [{ kind: 'link', label: 'Our story', href: '#story' }],
  },
  {
    id: 'own-photo',
    phrases: ['own photo', 'my own', 'my photo', 'existing photo', 'already have', 'upload', 'camera roll', 'from my phone', 'send a picture', 'send a photo', 'use a photo', 'use my picture', 'old photo', 'bring a photo'],
    reply:
      'Yes! At the booth you can take a new picture or send us one you already have. Here on the site, the customization studio lets you preview a keychain with a photo from your device.',
    actions: [{ kind: 'link', label: 'Open the studio', href: '#customize' }],
  },
  {
    id: 'privacy',
    phrases: ['private', 'privacy', 'safe', 'secure', 'store', 'stored', 'save my photo', 'keep my photo', 'data', 'delete', 'who sees', 'see my photo', 'upload my', 'facial', 'face', 'tracking'],
    reply:
      'Your camera photo stays on your device. We never upload or store it, it isn’t shared with anyone (me included — I can’t see it), and it disappears when you close or refresh the page. You can remove it any time from the “Your memory” menu.',
    actions: [{ kind: 'link', label: 'Privacy details', href: '#faq' }],
  },
  {
    id: 'where',
    phrases: ['where', 'location', 'find you', 'find your', 'booth be', 'market day', 'when', 'date', 'event', 'events', 'pop up', 'popup', 'visit', 'come', 'open'],
    reply:
      'Our planned launch is Market Day, with a pop-up booth planned beforehand. We haven’t published an exact date or spot yet — I don’t want to guess, so check back here or join the newsletter.',
    actions: [
      { kind: 'link', label: 'Our journey', href: '#journey' },
      { kind: 'link', label: 'Get updates', href: '#newsletter' },
    ],
  },
  {
    id: 'customize',
    phrases: ['customize', 'customise', 'custom', 'personalize', 'personalise', 'charm', 'charms', 'design', 'finish', 'gold', 'silver', 'color', 'colour', 'style', 'options', 'decorate'],
    reply:
      'You pick a decorative charm to finish your keychain. Try charms, metal finishes and photo styles in our studio — it’s a free preview, and you can save an image of your design.',
    actions: [{ kind: 'link', label: 'Customize my keychain', href: '#customize' }],
  },
  {
    id: 'friends',
    phrases: ['friend', 'friends', 'group', 'together', 'team photo', 'club', 'squad', 'people'],
    reply: 'Bring your people! The booth is made for friend groups, clubs and teams — grab some props and squeeze in.',
  },
  {
    id: 'timing',
    phrases: ['how long', 'wait', 'immediately', 'right away', 'same day', 'ready', 'take long', 'minutes', 'fast', 'quick', 'instant', 'instantly'],
    reply: 'Keychains are made on the spot, so you leave carrying your moment — no waiting days for an order.',
  },
  {
    id: 'order',
    phrases: ['order online', 'buy online', 'online', 'ship', 'shipping', 'delivery', 'deliver', 'mail it', 'website order', 'purchase online', 'checkout', 'cart'],
    reply: 'We don’t take orders online right now — keychains are made in person at the booth. The studio here is just a preview.',
  },
  {
    id: 'payment',
    phrases: ['pay with', 'payment', 'card', 'cash', 'venmo', 'apple pay', 'zelle', 'credit'],
    reply: 'We haven’t published payment details yet, so I don’t want to guess. We’ll share them before the booth opens.',
    actions: [{ kind: 'link', label: 'Get updates', href: '#newsletter' }],
  },
  {
    id: 'camera',
    phrases: ['camera', 'webcam', 'permission', 'need my camera', 'allow camera', 'without camera', 'no camera', 'block'],
    reply: 'The camera is totally optional. If you skip it, we use our booth photo. Want to take a new one now?',
    actions: [{ kind: 'retake', label: 'Take a new photo' }],
  },
  {
    id: 'retake',
    phrases: ['retake', 'new photo', 'another photo', 'take a picture', 'take my photo', 'try again', 'redo'],
    reply: 'Sure — I’ll open the booth camera. Your photo stays on your device.',
    actions: [{ kind: 'retake', label: 'Open the booth camera' }],
  },
  {
    id: 'replay',
    phrases: ['replay', 'intro again', 'watch again', 'restart', 'animation again'],
    reply: 'Here you go — one more time from the top.',
    actions: [{ kind: 'replay', label: 'Replay the intro' }],
  },
  {
    id: 'team',
    phrases: ['who made', 'who runs', 'students', 'student', 'team', 'founder', 'founders', 'owner', 'started'],
    reply: 'We’re a team of students who wanted to make meaningful moments easier to keep — by students, for students.',
    actions: [{ kind: 'link', label: 'About us', href: '#about' }],
  },
  {
    id: 'contact',
    phrases: ['contact', 'email', 'reach', 'message you', 'talk to', 'get in touch', 'phone', 'call', 'question for'],
    reply: 'You can send us a postcard from the Contact section on this page.',
    actions: [{ kind: 'link', label: 'Go to Contact', href: '#contact' }],
  },
  {
    id: 'newsletter',
    phrases: ['newsletter', 'updates', 'subscribe', 'mailing list', 'news', 'notify', 'sign up'],
    reply: 'Join “Good memories. Good mail.” for booth updates and upcoming events.',
    actions: [{ kind: 'link', label: 'Join the newsletter', href: '#newsletter' }],
  },
  {
    id: 'licensed',
    phrases: ['disney', 'hello kitty', 'character', 'characters', 'anime', 'marvel', 'pokemon', 'sanrio'],
    reply: 'Our charms are original designs — we don’t use licensed characters. Think hearts, stars, flowers and bows.',
  },
  {
    id: 'limited',
    phrases: ['sold out', 'how many', 'limited', 'supply', 'run out', 'stock'],
    reply: 'Supplies are limited on Market Day, so come early if you can.',
  },
  {
    id: 'material',
    phrases: ['material', 'acrylic', 'plastic', 'size', 'big', 'small', 'durable', 'waterproof', 'last', 'quality'],
    reply: 'It’s a clear acrylic keychain with your printed photo inside, plus a metal ring and a charm. We haven’t published exact dimensions, so I won’t guess on size.',
  },
  {
    id: 'faq',
    phrases: ['faq', 'questions', 'help'],
    reply: 'Our FAQ covers pricing, the booth, privacy and more.',
    actions: [{ kind: 'link', label: 'Open the FAQ', href: '#faq' }],
  },
  {
    id: 'greeting',
    phrases: ['hi', 'hello', 'hey', 'yo', 'sup', 'hiya', 'good morning', 'good afternoon', 'good evening'],
    reply: 'Hey! Ask me anything about The Memory Booth — prices, how it works, privacy, or customizing your keychain.',
  },
  {
    id: 'thanks',
    phrases: ['thanks', 'thank you', 'thx', 'ty', 'appreciate', 'cool', 'awesome', 'nice', 'love it'],
    reply: 'Anytime! Carry the moment. ✶',
  },
];

export const GREETING =
  'Hey! I’m Memory Mate. Want to know how to turn your favorite moments into something you can carry?';

export const SUGGESTIONS = [
  'How much does it cost?',
  'How does it work?',
  'Can I use my own photo?',
  'Is my camera photo private?',
  'Where can I find your booth?',
  'How can I customize my keychain?',
];

export function normalize(s: string): string {
  return ` ${s
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/\$/g, ' $ ')
    .replace(/[^a-z0-9$ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;
}

/** Light stemming so "charms"/"charming"/"photos" still match. */
function variants(word: string): string[] {
  const out = [word];
  if (word.endsWith('s')) out.push(word.slice(0, -1));
  else out.push(`${word}s`);
  return out;
}

export function matchIntent(input: string): { intent: Intent | null; score: number } {
  const text = normalize(input);
  let best: Intent | null = null;
  let bestScore = 0;
  for (const intent of INTENTS) {
    let score = 0;
    for (const phrase of intent.phrases) {
      const words = phrase.split(' ');
      const forms = words.length === 1 ? variants(phrase) : [phrase];
      if (forms.some((f) => text.includes(` ${f} `))) score += words.length === 1 ? 1 : 1.6 * words.length;
    }
    // Small tie-breaker: greetings/thanks only win when nothing else matches.
    if (intent.id === 'greeting' || intent.id === 'thanks') score *= 0.6;
    if (score > bestScore) {
      bestScore = score;
      best = intent;
    }
  }
  return { intent: bestScore >= 0.6 ? best : null, score: bestScore };
}

export function reply(input: string): BotReply {
  if (!input.trim()) return { intent: 'empty', text: 'Ask me anything about The Memory Booth!' };
  const { intent } = matchIntent(input);
  if (!intent) {
    return {
      intent: 'fallback',
      text: 'Hmm, I’m not sure about that one — I only know about The Memory Booth, and I’d rather not guess. You could try one of these, or send the team a postcard.',
      actions: [
        { kind: 'link', label: 'Read the FAQ', href: '#faq' },
        { kind: 'link', label: 'Contact us', href: '#contact' },
      ],
    };
  }
  return { intent: intent.id, text: intent.reply, actions: intent.actions };
}
