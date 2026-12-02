import { expect, test } from '@playwright/test';
import { collectProblems, waitForState } from './helpers';

test('31 · production build works from a GitHub Pages sub-path (/weirdmemorybooth/)', async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: /Smile, you’re on camera!/ })).toBeVisible();
  await page.getByTestId('skip-intro').click();
  await waitForState(page, 'skipped');
  await expect(page.locator('.hero__logo')).toBeVisible();
  const logoOk = await page.locator('.hero__logo').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
  expect(logoOk).toBe(true);
  await page.evaluate(() => document.getElementById('memories')!.scrollIntoView());
  await page.waitForTimeout(1500);
  expect(problems).toEqual([]);
});
