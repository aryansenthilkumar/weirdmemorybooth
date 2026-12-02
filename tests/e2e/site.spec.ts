import { expect, test } from '@playwright/test';
import { collectProblems, denyCamera, holdCamera, introState, photoInfo, seek, stageInfo, waitForState } from './helpers';

async function enterSite(page: import('@playwright/test').Page) {
  await page.goto('./');
  await page.getByTestId('skip-intro').click();
  await waitForState(page, 'skipped');
}

test('15 · skip works during every cinematic phase and lands on the finished hero', async ({ page }) => {
  await denyCamera(page);
  for (const t of [0.5, 3.2, 6.2, 7.3, 8.6]) {
    await page.goto('./');
    await waitForState(page, ['printing', 'assembly']);
    await seek(page, t);
    await page.getByTestId('skip-intro').click();
    await waitForState(page, 'skipped');
    await expect(page.locator('.hero.is-revealed')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Make it yours' }).first()).toBeVisible();
    await expect(page.getByTestId('booth')).toHaveCount(0);
  }
});

test('16 · replay intro restarts cleanly without stacking timelines', async ({ page }) => {
  await holdCamera(page);
  await enterSite(page);
  await page.getByTestId('replay-intro').click();
  await waitForState(page, ['welcome', 'awaitingPermission']);
  await expect(page.getByTestId('booth')).toBeVisible();
  await page.getByTestId('no-camera').click();
  await waitForState(page, ['printing', 'assembly']);
  const a = (await introState(page)).t;
  await page.waitForTimeout(1500);
  const b = (await introState(page)).t;
  expect(b).toBeGreaterThan(a);
  // One timeline only: seeking to the end finishes exactly once.
  await seek(page, 9.6);
  await waitForState(page, 'complete');
  await page.waitForTimeout(500);
  expect((await introState(page)).state).toBe('complete');
});

test('17/28 · navigation links reach their sections', async ({ page }) => {
  await enterSite(page);
  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const [label, id] of [
    ['About Us', 'about'],
    ['Products', 'products'],
    ['Gallery', 'memories'],
    ['Our Journey', 'journey'],
    ['FAQ', 'faq'],
    ['Contact Us', 'contact'],
    ['Home', 'home'],
  ] as const) {
    await nav.getByRole('link', { name: label, exact: true }).click();
    await expect.poll(() => page.evaluate((i) => Math.abs(document.getElementById(i)!.getBoundingClientRect().top), id), { timeout: 8000 }).toBeLessThan(120);
  }
  // Every in-page link points at an element that exists.
  const broken = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')].map((a) => a.getAttribute('href')!).filter((h) => h.length > 1 && !document.querySelector(h)),
  );
  expect(broken).toEqual([]);
});

test('18 · scroll transitions run forwards and backwards', async ({ page }) => {
  const problems = collectProblems(page);
  await enterSite(page);
  const ids = ['story', 'how', 'products', 'customize', 'everywhere', 'journey', 'memories', 'about', 'faq', 'newsletter', 'contact', 'visit'];
  for (const id of ids) {
    await page.evaluate((i) => document.getElementById(i)!.scrollIntoView({ behavior: 'instant' as ScrollBehavior }), id);
    await page.waitForTimeout(400);
  }
  for (const id of [...ids].reverse()) {
    await page.evaluate((i) => document.getElementById(i)!.scrollIntoView({ behavior: 'instant' as ScrollBehavior }), id);
    await page.waitForTimeout(400);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1200);
  await expect.poll(async () => (await stageInfo(page))?.visibleObjects).toBe(5);
  expect(problems).toEqual([]);
});

test('19 · the customiser changes real 3D materials and charm geometry', async ({ page }) => {
  await enterSite(page);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Make it yours' }).click();
  await expect(page.getByTestId('studio-canvas')).toBeVisible();
  await page.getByTestId('charm-star').click();
  await expect(page.getByTestId('charm-star')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await stageInfo(page))?.charms).toEqual(['star', 'star', 'star', 'star', 'star']);
  const before = (await stageInfo(page))?.metal;
  await page.getByTestId('finish-gold').click();
  await expect.poll(async () => (await stageInfo(page))?.metal).not.toBe(before);
  const v = (await photoInfo(page)).version;
  await page.getByRole('button', { name: 'Black & white' }).click();
  await expect.poll(async () => (await photoInfo(page)).version).toBeGreaterThan(v);
  expect((await photoInfo(page)).treatment).toBe('mono');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toHaveAttribute('aria-pressed', 'true');
  // Save my preview downloads a PNG generated on the device.
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('save-preview').click()]);
  expect(download.suggestedFilename()).toBe('my-memory-booth-keychain.png');
});

test('20/21 · replacing the photo updates every scene; clearing removes it everywhere', async ({ page }) => {
  await enterSite(page);
  // A generated local image file (client-side only).
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 300;
    c.height = 200;
    const x = c.getContext('2d')!;
    x.fillStyle = '#2b6';
    x.fillRect(0, 0, 300, 200);
    x.fillStyle = '#fff';
    x.fillRect(100, 50, 100, 100);
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Make it yours' }).click();
  const v0 = (await photoInfo(page)).version;
  await page.locator('#customize input[type=file]').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await expect.poll(async () => (await photoInfo(page)).source).toBe('upload');
  // The shared print is redrawn (asynchronously) for every scene.
  await expect.poll(async () => (await photoInfo(page)).version).toBeGreaterThan(v0);
  const info = await stageInfo(page);
  expect(info).toMatchObject({ uniquePhotoMaterials: 1, uniquePhotoTextures: 1, textureImageIsCardCanvas: true });
  // Private preview appears on the wall (local only), and in the floating pill.
  await page.evaluate(() => document.getElementById('memories')!.scrollIntoView({ behavior: 'instant' as ScrollBehavior }));
  await expect(page.getByRole('button', { name: /Your private preview/ })).toBeVisible();
  // Clear it.
  await page.getByTestId('footer-clear').click();
  await expect.poll(async () => (await photoInfo(page)).source).toBe('brand');
  await expect(page.getByRole('button', { name: /Your private preview/ })).toHaveCount(0);
});

test('23 · resizing re-solves the hero composition without errors', async ({ page }) => {
  const problems = collectProblems(page);
  await enterSite(page);
  await page.waitForTimeout(800);
  const a = await page.evaluate(() => JSON.stringify((window as unknown as { __mbOrbit: unknown }).__mbOrbit));
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.waitForTimeout(1500);
  const b = await page.evaluate(() => JSON.stringify((window as unknown as { __mbOrbit: unknown }).__mbOrbit));
  expect(b).not.toBe(a);
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.waitForTimeout(1200);
  expect(problems).toEqual([]);
});

test('24 · reduced motion: immediate product reveal, no cinematic', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await denyCamera(page);
  await page.goto('./');
  await waitForState(page, 'complete', 8000);
  await expect(page.locator('.hero.is-revealed')).toBeVisible();
  await ctx.close();
});

test('25 · WebGL unavailable → CSS fallback keeps the site usable and personal', async ({ page }) => {
  const problems = collectProblems(page);
  await denyCamera(page);
  await page.goto('./?nowebgl');
  await expect(page.getByTestId('css-stage')).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.getByTestId('skip-intro').click();
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Make it yours' }).click();
  await expect(page.locator('.studio__css .csskey')).toBeVisible();
  expect(problems).toEqual([]);
});

test('27/29 · no missing assets and no console errors on a full visit', async ({ page }) => {
  const problems = collectProblems(page);
  await denyCamera(page);
  await page.goto('./');
  await waitForState(page, ['printing', 'assembly']);
  await seek(page, 9.6);
  await waitForState(page, 'complete');
  for (const id of ['story', 'how', 'customize', 'everywhere', 'journey', 'memories', 'about', 'faq', 'newsletter', 'contact', 'visit']) {
    await page.evaluate((i) => document.getElementById(i)!.scrollIntoView({ behavior: 'instant' as ScrollBehavior }), id);
    await page.waitForTimeout(500);
  }
  expect(problems).toEqual([]);
});

test('a11y basics: dialog, heading, and Escape continues without the camera', async ({ page }) => {
  await holdCamera(page);
  await page.goto('./');
  await waitForState(page, 'awaitingPermission');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await expect(page.getByRole('heading', { level: 1, name: /Smile, you’re on camera!/ })).toBeVisible();
  await expect(page.getByTestId('no-camera')).toBeFocused();
  await page.keyboard.press('Escape');
  await waitForState(page, ['printing', 'assembly']);
});

test('14 · the hero orbit never crosses the title, tagline or calls to action', async ({ page }) => {
  for (const [w, h] of [[1440, 900], [1280, 720], [1920, 1080], [1024, 768]]) {
    await page.setViewportSize({ width: w, height: h });
    await enterSite(page);
    await page.waitForTimeout(800);
    const ok = await page.evaluate(() => (window as unknown as { __mbOrbit: { ok?: boolean } }).__mbOrbit.ok);
    expect(ok, `${w}x${h}`).toBe(true);
  }
});
