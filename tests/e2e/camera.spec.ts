/**
 * Camera scenarios. All use Chromium's SIMULATED camera (a generated test
 * pattern), not a physical webcam — see README "Manual webcam check".
 */
import { expect, test } from '@playwright/test';
import { collectProblems, introState, liveTracks, photoInfo, seek, stageInfo, trackStreams, waitForState } from './helpers';

test('1/8/9/10/11 · permission granted: one real frame is captured, tracks stop, the same photo is on every keychain', async ({ page }) => {
  const problems = collectProblems(page);
  await trackStreams(page);
  await page.goto('./');
  await page.getByTestId('take-photo').click();
  await expect(page.getByTestId('live-video')).toBeVisible();
  // Countdown only after real frames.
  await waitForState(page, ['countdown', 'capturing', 'photoReady']);
  await waitForState(page, 'photoReady');
  // Video-only request.
  const calls = await page.evaluate(() => (window as unknown as { __gumCalls: MediaStreamConstraints[] }).__gumCalls);
  expect(calls).toHaveLength(1);
  expect(calls[0].audio).toBe(false);
  // Tracks stopped immediately after the single capture.
  expect(await liveTracks(page)).toBe(0);
  expect((await photoInfo(page)).source).toBe('camera');
  const preview = page.getByTestId('print-preview');
  await expect(preview).toBeVisible();
  expect(await preview.getAttribute('src')).toMatch(/^blob:/);

  // The captured print is not blank: it contains the camera test pattern.
  const variance = await preview.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 80;
    const x = c.getContext('2d')!;
    x.drawImage(img, 0, 0, 64, 80);
    const d = x.getImageData(4, 4, 56, 56).data;
    let sum = 0;
    let sq = 0;
    for (let i = 0; i < d.length; i += 4) {
      const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
      sum += l;
      sq += l * l;
    }
    const n = d.length / 4;
    return sq / n - (sum / n) ** 2;
  });
  expect(variance).toBeGreaterThan(50);

  await page.getByTestId('confirm-photo').click();
  await waitForState(page, ['printing', 'assembly']);
  // Five keychains, ONE shared photo material + texture, also used by the print.
  await expect.poll(() => stageInfo(page)).not.toBeNull();
  const info = await stageInfo(page);
  expect(info).toMatchObject({ keychains: 5, uniquePhotoMaterials: 1, uniquePhotoTextures: 1, printCardSharesTexture: true, textureImageIsCardCanvas: true });
  await seek(page, 9.6);
  await waitForState(page, 'complete');
  await expect.poll(async () => (await stageInfo(page))?.visibleKeychains).toBe(5);
  await expect.poll(async () => (await stageInfo(page))?.visibleObjects).toBe(5);
  expect(problems).toEqual([]);
});

test('2 · permission denied → friendly message → booth photo cinematic', async ({ page, context }) => {
  await context.clearPermissions();
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied', 'NotAllowedError'));
  });
  await page.goto('./');
  await page.getByTestId('take-photo').click();
  await waitForState(page, 'cameraUnavailable');
  await expect(page.getByText(/camera access was turned off/i)).toBeVisible();
  await page.getByTestId('continue-brand').click();
  await waitForState(page, ['printing', 'assembly']);
  expect((await photoInfo(page)).source).toBe('brand');
});

test('3 · continue without camera never touches getUserMedia', async ({ page }) => {
  await trackStreams(page);
  await page.goto('./');
  await page.getByTestId('no-camera').click();
  await waitForState(page, ['printing', 'assembly']);
  const calls = await page.evaluate(() => (window as unknown as { __gumCalls: unknown[] }).__gumCalls.length);
  expect(calls).toBe(0);
});

test('4 · no camera on the device → graceful fallback (never stuck)', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('none', 'NotFoundError'));
  });
  await page.goto('./');
  await page.getByTestId('take-photo').click();
  await waitForState(page, 'cameraUnavailable');
  await expect(page.getByText(/couldn’t find a camera/i)).toBeVisible();
  // Auto-advances on its own if the visitor does nothing.
  await waitForState(page, ['photoReady', 'printing', 'assembly'], 15_000);
});

test('4b · browser without mediaDevices (unsupported) → fallback', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true });
  });
  await page.goto('./');
  await page.getByTestId('take-photo').click();
  await waitForState(page, 'cameraUnavailable');
});

test('5/6 · pending permission: cancel works, and a late grant is stopped immediately', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __resolveGum?: () => Promise<void>; __late?: MediaStream };
    const orig = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = (c) =>
      new Promise((resolve) => {
        w.__resolveGum = async () => {
          const s = await orig(c);
          w.__late = s;
          resolve(s);
        };
      });
  });
  await page.goto('./');
  await page.getByTestId('take-photo').click();
  await waitForState(page, 'awaitingPermission');
  await expect(page.getByText(/Waiting for camera permission/i)).toBeVisible();
  await page.getByTestId('cancel-camera').click();
  await waitForState(page, ['printing', 'assembly']);
  // Permission resolves after the visitor already moved on.
  await page.evaluate(() => (window as unknown as { __resolveGum: () => Promise<void> }).__resolveGum());
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __late: MediaStream }).__late.getTracks().every((t) => t.readyState === 'ended')))
    .toBe(true);
  expect((await introState(page)).state).not.toMatch(/cameraReady|countdown/);
});

test('7 · delayed video frames: no countdown until a real frame arrives', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const c = document.createElement('canvas');
      c.width = 640;
      c.height = 480;
      const stream = c.captureStream(15);
      setTimeout(() => {
        const x = c.getContext('2d')!;
        const draw = () => {
          x.fillStyle = '#3a8';
          x.fillRect(0, 0, 640, 480);
          x.fillStyle = '#fff';
          x.fillRect(200 + Math.random() * 10, 140, 240, 200);
          requestAnimationFrame(draw);
        };
        draw();
      }, 3500);
      return stream;
    };
  });
  await page.goto('./');
  await page.getByTestId('take-photo').click();
  await waitForState(page, 'cameraReady');
  await page.waitForTimeout(2000);
  expect((await introState(page)).state).toBe('cameraReady');
  await waitForState(page, ['countdown', 'capturing', 'photoReady'], 20_000);
});

test('12 · tracks stop when the visitor skips mid-countdown', async ({ page }) => {
  await trackStreams(page);
  await page.goto('./');
  await page.getByTestId('take-photo').click();
  await waitForState(page, ['cameraReady', 'countdown']);
  expect(await liveTracks(page)).toBeGreaterThan(0);
  await page.getByTestId('skip-intro').click();
  await waitForState(page, 'skipped');
  await expect.poll(() => liveTracks(page)).toBe(0);
});

test('12b · tracks stop when the visitor cancels the live preview', async ({ page }) => {
  await trackStreams(page);
  await page.goto('./');
  await page.getByTestId('take-photo').click();
  await waitForState(page, ['cameraReady', 'countdown']);
  await page.getByTestId('cancel-countdown').click();
  await waitForState(page, 'welcome');
  await expect.poll(() => liveTracks(page)).toBe(0);
});

test('26 · no photo data leaves the device', async ({ page }) => {
  const requests: { method: string; url: string; body: number }[] = [];
  page.on('request', (r) => requests.push({ method: r.method(), url: r.url(), body: r.postDataBuffer()?.length ?? 0 }));
  await page.goto('./');
  await page.getByTestId('take-photo').click();
  await waitForState(page, 'photoReady');
  await page.getByTestId('confirm-photo').click();
  await waitForState(page, ['printing', 'assembly']);
  await seek(page, 9.6);
  await waitForState(page, 'complete');
  const origin = new URL(page.url()).origin;
  for (const r of requests) {
    expect(r.method, r.url).toBe('GET');
    expect(r.body).toBe(0);
    expect(r.url.startsWith(origin) || r.url.startsWith('blob:') || r.url.startsWith('data:'), r.url).toBe(true);
  }
  // Nothing persisted.
  const stored = await page.evaluate(() => ({ ls: localStorage.length, ss: sessionStorage.length, cookie: document.cookie }));
  expect(stored).toEqual({ ls: 0, ss: 0, cookie: '' });
});
