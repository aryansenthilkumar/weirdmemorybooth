import { expect, type Page } from '@playwright/test';

export const introState = (page: Page) =>
  page.evaluate(() => (window as unknown as { __mbIntro: () => { state: string; t: number } }).__mbIntro());

export const photoInfo = (page: Page) =>
  page.evaluate(() => (window as unknown as { __mbPhoto: () => { source: string; version: number; treatment: string } }).__mbPhoto());

export const stageInfo = (page: Page) =>
  page.evaluate(() => (window as unknown as { __mbStageInfo?: () => Record<string, unknown> }).__mbStageInfo?.() ?? null);

export async function waitForState(page: Page, states: string | string[], timeout = 30_000) {
  const list = Array.isArray(states) ? states : [states];
  await expect.poll(async () => (await introState(page)).state, { timeout }).toMatch(new RegExp(`^(${list.join('|')})$`));
}

/** Jump the cinematic clock (QA hook) — software WebGL in CI is far slower than real devices. */
export async function seek(page: Page, t: number) {
  await page.waitForFunction(() => typeof (window as unknown as { __mbSeek?: unknown }).__mbSeek === 'function');
  await page.evaluate((s) => (window as unknown as { __mbSeek: (n: number) => void }).__mbSeek(s), t);
}

/**
 * Instruments getUserMedia so tests can see every stream the page received
 * and whether its tracks were stopped. Does not change behaviour.
 */
export async function trackStreams(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __streams: MediaStream[]; __gumCalls: MediaStreamConstraints[] };
    w.__streams = [];
    w.__gumCalls = [];
    const md = navigator.mediaDevices;
    if (!md?.getUserMedia) return;
    const orig = md.getUserMedia.bind(md);
    md.getUserMedia = async (c?: MediaStreamConstraints) => {
      w.__gumCalls.push(JSON.parse(JSON.stringify(c ?? {})));
      const s = await orig(c);
      w.__streams.push(s);
      return s;
    };
  });
}

export const liveTracks = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { __streams: MediaStream[] }).__streams.flatMap((s) => s.getTracks()).filter((t) => t.readyState === 'live').length,
  );

export function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    // Chromium's fake-device / software GL noise is not an app error.
    if (/GPU stall|GL Driver|WebGL-/.test(t)) return;
    problems.push(`console: ${t}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url()}`);
  });
  return problems;
}

/** The browser permission prompt stays open (visitor hasn't answered yet). */
export async function holdCamera(page: Page) {
  await page.addInitScript(() => {
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => new Promise<MediaStream>(() => undefined);
  });
}

/** The visitor blocks the camera. */
export async function denyCamera(page: Page) {
  await page.addInitScript(() => {
    if (navigator.mediaDevices)
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied', 'NotAllowedError'));
  });
}
