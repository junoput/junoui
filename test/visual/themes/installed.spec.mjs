// Replay the measured insets against production CSS. This reproduces app
// geometry only. The iOS status bar, shadow and rotation still need a device.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const readings = JSON.parse(readFileSync('docs/research/iphone.json', 'utf8'));
const photos = '/themes/showcase/starter/photos/';

async function orient(page, devtools, { visible, safe }) {
  const [width, height] = visible;
  const [top, right, bottom, left] = safe;
  await page.setViewportSize({ width, height });
  await devtools.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { top, right, bottom, left },
  });
}

async function homeScreen(page, sample) {
  const { largeHeight } = sample;
  const devtools = await page.context().newCDPSession(page);
  await orient(page, devtools, sample);
  // Replay one display mode at a time. Leave actual layout rules intact.
  await page.route('**/*.css', async (route) => {
    const response = await route.fetch();
    let css = (await response.text())
      .replace(/\(display-mode:\s*browser\)/g, '(max-width: 0px)')
      .replace(/\(display-mode:\s*standalone\)/g, '(min-width: 1px)');
    if (largeHeight) css = css.replaceAll('100lvh', largeHeight + 'px');
    await route.fulfill({ response, body: css });
  });
  return devtools;
}

async function checkHeader(page, y) {
  const button = page.locator('#library');
  await expect.poll(() => button.boundingBox()).toEqual({ x: 16, y, width: 44, height: 44 });
  await expect(page.locator('header')).toHaveCSS('background-image', 'none');
  await expect(page.locator('h1')).toHaveCSS('text-shadow', 'none');
  for (const item of ['h1', '#library', '#add']) {
    await expect(page.locator(item)).toHaveCSS('backdrop-filter', 'none');
    await expect(page.locator(item)).toHaveCSS('filter', 'none');
  }
  await expect(button).toBeInViewport({ ratio: 1 });
  await button.click({ trial: true });
}

test.use({ serviceWorkers: 'block', contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(({ browserName }) => {
  test.skip(browserName !== 'chromium', 'Requires Chromium safe area overrides');
});

for (const [device, record] of Object.entries(readings.devices)) {
  const sample = readings.fit.find((s) => s.device === device && s.name === 'initialHome');
  test(
    record.model + ' — the status-bar allowance clears on rotation and returns upright',
    async ({ page }) => {
      const upright = { visible: record.screen, safe: sample.safe };
      const wide = readings.fit.find((s) => s.device === device && s.name === 'landscape');
      const [width, height] = wide.visible;
      const [top, right, bottom, left] = wide.safe;
      const devtools = await homeScreen(page, upright);
      await page.goto(photos);
      await expect(page.locator('body')).toHaveCSS('position', 'fixed');
      await page.locator('#next').click();
      await orient(page, devtools, wide);
      const viewer = page.locator('#viewer');
      const controls = page.locator('.controls');
      await expect(controls).toHaveCSS('flex-direction', 'column');
      await expect.poll(() => viewer.boundingBox()).toEqual({ x: 0, y: 0, width, height });
      await expect.poll(() => viewer.evaluate((e) => e.scrollLeft)).toBe(width);
      const library = await page.locator('#library').boundingBox();
      const actions = await controls.boundingBox();
      expect(library.y).toBe(top + 8);
      expect(library.x).toBeGreaterThanOrEqual(left);
      expect(actions.x).toBeGreaterThan(width / 2);
      expect(actions.x + actions.width).toBeLessThanOrEqual(width - right);
      expect(actions.y + actions.height).toBeLessThanOrEqual(height - bottom);
      await page.locator('#fit').click();
      const fit = { x: left, y: top, width: width - left - right, height: height - top - bottom };
      await expect.poll(() => viewer.boundingBox()).toEqual(fit);
      await expect.poll(() => viewer.evaluate((e) => e.scrollLeft)).toBe(fit.width);
      expect(await controls.boundingBox()).toEqual(actions);
      await page.locator('#fit').click();
      await orient(page, devtools, upright);
      await checkHeader(page, sample.safe[0] + 32);
      await expect(controls).toHaveCSS('flex-direction', 'row');
      await expect(page.locator('#title')).toHaveText('Tide line');
      await expect.poll(() => viewer.evaluate((e) => e.scrollLeft)).toBe(record.screen[0]);
    },
  );

  test(record.model + ' — fill and fit keep the action bars in the clear', async ({ page }) => {
    const [width, height] = record.screen;
    const [top, , bottom] = sample.safe;
    const clear = top + 24;
    await homeScreen(page, { visible: record.screen, safe: sample.safe });
    await page.goto(photos);
    const viewer = page.locator('#viewer');
    const full = { x: 0, y: 0, width, height };
    await expect.poll(() => viewer.boundingBox()).toEqual(full);
    await checkHeader(page, clear + 8);
    const info = page.locator('#info');
    const original = await info.boundingBox();
    expect(original).toMatchObject({ y: height - bottom - 65, width: 44, height: 44 });
    await page.locator('#fit').click();
    const fitted = { x: 0, y: clear, width, height: height - bottom - clear };
    await expect.poll(() => viewer.boundingBox()).toEqual(fitted);
    await page.locator('#next').click();
    await expect(page.locator('#title')).toHaveText('Tide line');
    const current = page.locator('#viewer button[tabindex="0"] img');
    await expect(current).toHaveCSS('object-fit', 'contain');
    await expect.poll(() => current.boundingBox()).toEqual(fitted);
    await page.locator('#fit').click();
    await expect.poll(() => current.boundingBox()).toEqual(full);
    await expect(current).toHaveCSS('object-fit', 'cover');
    expect(await info.boundingBox()).toEqual(original);
  });

  test(
    record.model + ' — a short translucent window only expands the root by the missing inset',
    async ({ page }) => {
      const height = sample.visible[1];
      const full = sample.units[2];
      await homeScreen(page, { ...sample, largeHeight: full });
      await page.goto(photos);
      expect(
        await page.evaluate(() => [
          document.documentElement.offsetHeight,
          document.body.offsetHeight,
        ]),
      ).toEqual([full, height]);
      const info = await page.locator('#info').boundingBox();
      expect(info.y + info.height).toBe(height - 21);
      await checkHeader(page, sample.safe[0] + 32);
    },
  );
}

test('the system status bar keeps controls high without an extra inset or a fade', async ({
  page,
}) => {
  const sample = readings.photos.find((s) => s.home && s.statusBar === 'system');
  const [width, height] = sample.visible;
  await homeScreen(page, { ...sample, largeHeight: readings.devices.phone.screen[1] });
  await page.goto(photos + 'system.html');
  await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveCount(0);
  await checkHeader(page, 8);
  const color = () =>
    page.evaluate(() => document.documentElement.style.getPropertyValue('--photo-edge'));
  await expect.poll(color).toMatch(/^#[0-9a-f]{6}$/);
  const first = await color();
  const edge = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    return [
      getComputedStyle(document.body, '::before').content,
      body.position,
      body.backgroundColor === getComputedStyle(document.documentElement).backgroundColor,
      document.documentElement.offsetHeight,
    ];
  });
  expect(edge).toEqual(['none', 'fixed', true, height]);
  expect(await page.locator('#viewer').boundingBox()).toEqual({ x: 0, y: 0, width, height });
  await page.locator('#next').click();
  await expect.poll(color).not.toBe(first);
  await expect.poll(color).toMatch(/^#[0-9a-f]{6}$/);
  await page.locator('#fit').click();
  await expect.poll(color).toBe('#101114');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#101114');
  await checkHeader(page, 8);
});

test('Fit compares the same title at the inset and clear of it on an installed phone', async ({
  page,
}) => {
  const sample = readings.fit.find((s) => s.device === 'phone' && s.name === 'home');
  await homeScreen(page, sample);
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await page.goto('/themes/showcase/device/fit/');
  const slider = page.getByRole('slider', { name: 'Extra space below the clock' });
  const header = page.locator('header');
  const y = async () => (await header.boundingBox()).y;
  const footer = await page.locator('footer').boundingBox();
  await expect(slider).toHaveValue('24');
  expect(await y()).toBe(68);
  await slider.press('Home');
  await expect(slider).toHaveAttribute('aria-valuetext', '0 px');
  expect(await y()).toBe(44);
  await slider.press('ArrowRight');
  expect(await y()).toBe(45);
  await page.getByRole('button', { name: 'Use default spacing' }).click();
  await expect(slider).toHaveValue('24');
  expect(await y()).toBe(68);
  expect(await page.locator('footer').boundingBox()).toEqual(footer);
  expect(await page.evaluate(() => [window.scrollX, window.scrollY])).toEqual([0, 0]);
});

for (const file of ['index.html', 'system.html']) {
  test(file + ' has the sky colour before the opening image loads', async ({ page }) => {
    const sample =
      file === 'system.html'
        ? readings.photos.find((s) => s.home && s.statusBar === 'system')
        : readings.fit.find((s) => s.name === 'initialHome');
    await homeScreen(page, sample);
    let release;
    const ready = new Promise((resolve) => {
      release = resolve;
    });
    await page.route('**/images/matterhorn.jpg', async (route) => {
      await ready;
      await route.continue();
    });
    try {
      await page.goto(photos + file, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#viewer img').first()).toHaveJSProperty('complete', false);
      await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(106, 126, 177)');
      await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#6a7eb1');
    } finally {
      release();
    }
    await page.waitForLoadState('load');
    await page.locator('#library').click();
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(16, 17, 20)');
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#101114');
  });
}
