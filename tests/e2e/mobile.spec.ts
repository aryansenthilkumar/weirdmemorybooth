import { expect, test } from '@playwright/test';
import { collectProblems, seek, waitForState } from './helpers';

test('22 · mobile: booth, cinematic, menu and scrolling all work', async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: /Smile, you’re on camera!/ })).toBeVisible();
  await page.getByTestId('take-photo').tap();
  await waitForState(page, 'photoReady');
  await page.getByTestId('confirm-photo').tap();
  await waitForState(page, ['printing', 'assembly']);
  await seek(page, 9.6);
  await waitForState(page, 'complete');
  await expect(page.locator('.hero.is-revealed')).toBeVisible();
  // Menu.
  await page.getByRole('button', { name: 'Open menu' }).tap();
  await page.locator('#mobile-menu').getByRole('link', { name: 'How it works' }).tap();
  await expect.poll(() => page.evaluate(() => Math.abs(document.getElementById('how')!.getBoundingClientRect().top))).toBeLessThan(120);
  // Smooth vertical scroll through the page without errors.
  for (let y = 0; y < 12; y++) {
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(150);
  }
  // Nothing wider than the screen.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  expect(problems).toEqual([]);
});

test('14m · mobile hero orbit clears the logo and text', async ({ page }) => {
  await page.goto('./');
  await page.getByTestId('skip-intro').tap();
  await waitForState(page, 'skipped');
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => (window as unknown as { __mbOrbit: { ok?: boolean } }).__mbOrbit.ok)).toBe(true);
});
