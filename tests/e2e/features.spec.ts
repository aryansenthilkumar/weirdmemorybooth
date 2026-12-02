import { expect, test, type Page } from '@playwright/test';
import { collectProblems, denyCamera, waitForState } from './helpers';

async function enter(page: Page) {
  await denyCamera(page);
  await page.goto('./');
  await page.getByTestId('skip-intro').click();
  await waitForState(page, 'skipped');
}
const to = (page: Page, id: string) =>
  page.evaluate((i) => document.getElementById(i)!.scrollIntoView({ behavior: 'instant' as ScrollBehavior }), id);

test('Our Journey: company timeline frames open, step and close; completed vs planned is labeled', async ({ page }) => {
  const problems = collectProblems(page);
  await enter(page);
  await to(page, 'journey');
  await expect(page.getByRole('heading', { name: /From a camera roll/ })).toBeVisible();
  await expect(page.getByText('Our Journey · company timeline')).toBeVisible();
  await expect(page.locator('.frame')).toHaveCount(8);
  await expect(page.locator('.frame--done')).not.toHaveCount(0);
  await expect(page.locator('.frame--planned')).not.toHaveCount(0);
  await page.getByTestId('milestone-survey').click();
  const dlg = page.getByRole('dialog', { name: '102 students surveyed' });
  await expect(dlg).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog', { name: 'From print to keychain' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.mdialog')).toHaveCount(0);
  // Dot navigation scrolls the strip.
  await page.getByRole('button', { name: /Milestone 7: Market Day/ }).click();
  await expect.poll(() => page.locator('.frame.is-active .frame__title').textContent(), { timeout: 8000 }).toBe('Market Day');
  expect(problems).toEqual([]);
});

test('FAQ: 14 questions, expand/collapse by mouse and keyboard, answers readable', async ({ page }) => {
  await enter(page);
  await to(page, 'faq');
  await expect(page.getByRole('heading', { name: /Questions\?/ })).toBeVisible();
  const qs = page.locator('.sleeve button');
  expect(await qs.count()).toBeGreaterThanOrEqual(12);
  const q = page.getByRole('button', { name: /How much does a keychain cost/ });
  await q.click();
  await expect(q).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText(/\$5 per personalized keychain/).first()).toBeVisible();
  await q.click();
  await expect(q).toHaveAttribute('aria-expanded', 'false');
  const priv = page.getByRole('button', { name: /What happens to the photograph/ });
  await priv.focus();
  await page.keyboard.press('Enter');
  await expect(priv).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText(/never upload or store it, it is never shared/)).toBeVisible();
});

test('Newsletter: validation, consent, loading, clearly-labeled demo success, duplicate prevention', async ({ page }) => {
  const posts: string[] = [];
  page.on('request', (r) => r.method() !== 'GET' && posts.push(r.url()));
  await enter(page);
  await to(page, 'newsletter');
  await expect(page.getByRole('heading', { name: /Good memories\. Good mail\./ })).toBeVisible();
  const email = page.getByLabel('Email address');
  await page.getByTestId('newsletter-submit').click();
  await expect(page.getByRole('alert')).toHaveText(/enter your email/);
  await email.fill('not-an-email');
  await page.getByTestId('newsletter-submit').click();
  await expect(page.getByRole('alert')).toHaveText(/doesn’t look like an email/);
  await email.fill('friend@example.com');
  await page.getByTestId('newsletter-submit').click();
  await expect(page.getByRole('alert')).toHaveText(/tick the box/);
  await page.getByTestId('newsletter-consent').check();
  await page.getByTestId('newsletter-submit').click();
  await expect(page.getByTestId('newsletter-submit')).toHaveText(/Sealing/);
  await expect(page.getByTestId('newsletter-done')).toContainText('Demo confirmation');
  await page.getByRole('button', { name: 'Sign up another email' }).click();
  await page.getByLabel('Email address').fill('FRIEND@example.com');
  await page.getByTestId('newsletter-consent').check();
  await page.getByTestId('newsletter-submit').click();
  await expect(page.getByTestId('newsletter-done')).toContainText('already on the list');
  expect(posts).toEqual([]);
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
});

test('Contact postcard: field validation, focus on first error, demo confirmation', async ({ page }) => {
  await enter(page);
  await to(page, 'contact');
  await expect(page.getByRole('heading', { name: /Send us a postcard/ })).toBeVisible();
  await page.getByTestId('contact-submit').click();
  await expect(page.getByText('Please tell us your name.')).toBeVisible();
  await expect(page.getByText('We need an email to write back.')).toBeVisible();
  await expect(page.getByTestId('contact-name')).toBeFocused();
  await page.getByTestId('contact-name').fill('Sam Lee');
  await page.getByTestId('contact-email').fill('sam@');
  await page.getByTestId('contact-message').fill('Could the booth come to our dance?');
  await page.getByTestId('contact-submit').click();
  await expect(page.getByText('That email doesn’t look quite right.')).toBeVisible();
  await page.getByTestId('contact-email').fill('sam@example.com');
  await page.getByTestId('contact-submit').click();
  await expect(page.getByTestId('contact-done')).toContainText('Thanks, Sam!');
  await expect(page.getByTestId('contact-done')).toContainText('Demo confirmation');
});

test('Memory Mate chatbot: opens, answers many phrasings, admits unknowns, navigates, closes with Esc', async ({ page }) => {
  await enter(page);
  await page.getByTestId('chat-launcher').click();
  const panel = page.getByTestId('chat-panel');
  await expect(panel).toBeVisible();
  await expect(panel).toContainText('I’m Memory Mate');
  await expect(panel).toContainText('Automated website assistant · demo');
  await expect(page.getByTestId('chat-input')).toBeFocused();
  // Suggested question.
  await panel.getByRole('button', { name: 'How much does it cost?' }).click();
  await expect(page.getByTestId('chat-log')).toContainText('Each personalized keychain is $5');
  const ask = async (q: string, expectText: RegExp) => {
    await page.getByTestId('chat-input').fill(q);
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('chat-log').locator('.mate__msg--bot').last()).toHaveText(expectText, { timeout: 5000 });
  };
  await ask('is it expensive??', /\$5/);
  await ask('can i upload a pic from my camera roll', /already have/);
  await ask('do you store my data', /never upload or store/);
  await ask('when is market day', /haven’t published an exact date/);
  await ask('what charms do you have', /charm/);
  await ask('what is the capital of france', /not sure/);
  // In-chat navigation.
  await page.getByTestId('chat-log').getByRole('button', { name: /Read the FAQ/ }).click();
  await expect.poll(() => page.evaluate(() => Math.abs(document.getElementById('faq')!.getBoundingClientRect().top))).toBeLessThan(200);
  // History persists across close/open in the session.
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(page.getByTestId('chat-launcher')).toBeFocused();
  await page.getByTestId('chat-launcher').click();
  await expect(page.getByTestId('chat-log')).toContainText('capital of france');
});

test('Sharing + footer: real external share links, every footer anchor resolves', async ({ page }) => {
  await enter(page);
  const footer = page.locator('footer');
  for (const name of ['X / Twitter', 'Facebook', 'Pinterest']) {
    const a = footer.getByRole('link', { name });
    await expect(a).toHaveAttribute('href', /^https:\/\//);
    await expect(a).toHaveAttribute('rel', /noopener/);
  }
  const anchors = await footer.locator('a[href^="#"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')!));
  expect(anchors.length).toBeGreaterThanOrEqual(10);
  for (const h of anchors) expect(await page.locator(h).count(), h).toBe(1);
  // Deferred sections stay hidden (no placeholders) until content is added.
  await expect(page.locator('#team, #blog, #video')).toHaveCount(0);
});

test('Story maker: subtle hero button → editable tagline → Instagram story/post PNG made on-device', async ({ page }) => {
  await enter(page);
  await page.getByTestId('story-open').click();
  const dlg = page.getByTestId('story-maker');
  await expect(dlg).toBeVisible();
  await expect(page.getByTestId('story-tagline')).toBeFocused();
  await page.getByTestId('story-tagline').fill('Best night ever.');
  await dlg.getByRole('button', { name: 'Post 4:5' }).click();
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByTestId('story-download').click()]);
  expect(d.suggestedFilename()).toBe('memory-booth-post.png');
  await page.keyboard.press('Escape');
  await expect(dlg).toHaveCount(0);
});
