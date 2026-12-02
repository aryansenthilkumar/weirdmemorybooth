import { describe, expect, it } from 'vitest';
import { reply } from '../../src/lib/memoryMate';

const cases: [string, string][] = [
  ['How much does it cost?', 'price'],
  ['whats the price', 'price'],
  ['is it expensive??', 'price'],
  ['$ for one?', 'price'],
  ['How does it work?', 'how'],
  ['explain the process pls', 'how'],
  ['Can I use my own photo?', 'own-photo'],
  ['can i upload a pic from my camera roll', 'own-photo'],
  ['Is my camera photo private?', 'privacy'],
  ['do you store my data', 'privacy'],
  ['Where can I find your booth?', 'where'],
  ['when is market day', 'where'],
  ['How can I customize my keychain?', 'customize'],
  ['what charms do you have', 'customize'],
  ['can my friends join', 'friends'],
  ['do you ship', 'order'],
  ['can I pay with venmo', 'payment'],
  ['do you have hello kitty charms', 'licensed'],
  ['hey', 'greeting'],
  ['thank you!', 'thanks'],
  ['who made this', 'team'],
  ['how do I contact you', 'contact'],
  ['what is the memory booth', 'about'],
];

describe('Memory Mate', () => {
  it.each(cases)('“%s” → %s', (q, intent) => {
    expect(reply(q).intent).toBe(intent);
  });

  it('admits when it does not know instead of inventing', () => {
    const r = reply('what is the capital of australia');
    expect(r.intent).toBe('fallback');
    expect(r.text).toMatch(/not sure/i);
  });

  it('never states a date or location that was not confirmed', () => {
    const r = reply('where and when exactly?');
    expect(r.text).toMatch(/haven’t published/);
  });
});
