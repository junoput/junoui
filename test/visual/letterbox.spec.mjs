// Run the consumer example in the document head against the shipped base CSS.
// iOS can keep the screen dimensions in portrait while rotating the viewport.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const example = readFileSync('docs/research/letterbox.js', 'utf8');
const base = readFileSync('dist/css/juno.css', 'utf8');
const measurements = JSON.parse(readFileSync('docs/research/iphone.json', 'utf8'));

async function load(page, device, [width, height], installed = true, top) {
  const screen = measurements.devices[device].screen;
  top ??= measurements.fit.find((m) => m.device === device && m.name === 'initialHome').safe[0];
  await page.setViewportSize({ width, height });
  await page.setContent(`<!doctype html><html lang="en"><head>
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <script>
      Object.defineProperty(navigator, 'standalone', { value: ${installed} });
      window.physical = ${JSON.stringify(screen)};
      Object.defineProperties(screen, {
        width: { get: () => window.physical[0] },
        height: { get: () => window.physical[1] },
      });
    </script>
    <style>${base}</style>
    <style>
      /* Substitute the measured environmental values, leaving the actual
         attribute override and all variable lookups in the bundle. */
      :root { --juno-safe-top:${top}px; --juno-safe-bottom:34px; }
      @media (orientation:landscape) { :root { --juno-safe-bottom:20px; } }
      footer { padding-block-end:var(--juno-safe-bottom) }
    </style>
    <script>${example}</script>
    <script>window.atBoot = document.documentElement.hasAttribute('data-juno-letterboxed')</script>
    </head><body><footer>Photo actions</footer></body></html>`);
}

async function check(page, flag, padding) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.hasAttribute('data-juno-letterboxed')))
    .toBe(flag);
  await expect(page.locator('footer')).toHaveCSS('padding-bottom', padding + 'px');
}

for (const device of Object.keys(measurements.devices)) {
  const sample = (name) => measurements.fit.find((m) => m.device === device && m.name === name);
  const short = sample('initialHome').layout;
  const wide = sample('landscape').layout;
  const full = measurements.devices[device].screen;
  const model = measurements.devices[device].model;

  test(
    model + ' releases the bottom override on rotation and restores it only for a short portrait',
    async ({ page }) => {
      await load(page, device, short);
      expect(await page.evaluate(() => window.atBoot)).toBe(true);
      await check(page, true, 0);
      for (const [[width, height], flag, bottom] of [
        [wide, false, 20],
        [full, false, 34],
        [short, true, 0],
        [[full[0], full[1] - 1], false, 34],
        [[full[0] - 60, short[1]], false, 34],
      ]) {
        await page.setViewportSize({ width, height });
        await check(page, flag, bottom);
      }
    },
  );

  test(
    model + ' can launch sideways and resume with either screen dimension order',
    async ({ page }) => {
      await load(page, device, wide);
      expect(await page.evaluate(() => window.atBoot)).toBe(false);
      await check(page, false, 20);
      await page.evaluate(() => {
        window.physical.reverse();
        window.dispatchEvent(new Event('orientationchange'));
      });
      await check(page, false, 20);
      await page.setViewportSize({ width: short[0], height: short[1] });
      await check(page, true, 0);
      await page.evaluate(() => {
        window.physical = [0, 0];
        window.dispatchEvent(new Event('pageshow'));
      });
      await check(page, false, 34);
      await page.evaluate((screen) => {
        window.physical = screen;
        window.visualViewport.dispatchEvent(new Event('resize'));
      }, full);
      await check(page, true, 0);
    },
  );
}

test('a fresh system icon preserves the home indicator inside a short window', async ({ page }) => {
  const { device, freshIcon } = measurements.systemInstall;
  await load(page, device, freshIcon.visible, true, freshIcon.safeTop);
  expect(await page.evaluate(() => window.atBoot)).toBe(false);
  await check(page, false, freshIcon.safeBottom);

  // The same window size can have a genuine bottom gap. A zero, unknown
  // or mismatched top inset never justifies removing the bottom padding.
  for (const [top, active] of [
    ['62px', true],
    ['0px', false],
    ['unknown', false],
    ['44px', false],
  ]) {
    await page.evaluate((value) => {
      document.documentElement.style.setProperty('--juno-safe-top', value);
      window.dispatchEvent(new Event('pageshow'));
    }, top);
    await check(page, active, active ? 0 : freshIcon.safeBottom);
  }
});

test('the browser toolbar does not request an override', async ({ page }) => {
  await load(page, 'simulator', [402, 714], false);
  expect(await page.evaluate(() => window.atBoot)).toBe(false);
  await check(page, false, 34);
});

test('the keyboard can shrink the visual viewport without hiding a real bottom inset', async ({
  page,
}) => {
  await load(page, 'simulator', [402, 874]);
  expect(await page.evaluate(() => navigator.standalone)).toBe(true);
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport, 'height', { value: 341 });
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  await check(page, false, 34);
});
