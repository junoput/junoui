// Browser checks cover the page and the sticky controls. Only Safari on
// an iPhone can show what the browser composites behind its own bars.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const { devices, fit } = JSON.parse(readFileSync('docs/research/iphone.json', 'utf8'));
const reading = (device, name) =>
  fit.find((sample) => sample.device === device && sample.name === name);
const safari = reading('simulator', 'safari');

const photos = '/themes/showcase/starter/photos/';
const library = photos + 'library.html';

test.use({
  viewport: { width: safari.visible[0], height: safari.visible[1] },
  isMobile: true,
  hasTouch: true,
  contextOptions: { reducedMotion: 'reduce' },
  serviceWorkers: 'block',
});

async function bounds(page) {
  return page.evaluate(() => {
    function rect(selector) {
      const { x, y, width, height } = document.querySelector(selector).getBoundingClientRect();
      return [x, y, width, height].map(Math.round);
    }
    const wall = document.querySelector('main');
    return {
      size: [innerWidth, innerHeight],
      document: [document.scrollingElement.scrollWidth, document.scrollingElement.scrollHeight],
      top: window.scrollY,
      locked: ['html', 'body', 'main'].filter((selector) => {
        const el = document.querySelector(selector);
        const css = getComputedStyle(el);
        return (
          css.position === 'fixed' ||
          css.overflow !== 'visible' ||
          (el !== document.scrollingElement && el.scrollTop !== 0)
        );
      }),
      behind: [1, innerHeight - 2].every(
        (y) => document.elementFromPoint(10, y)?.closest('main') === wall,
      ),
      sticky: ['header', 'nav'].map(
        (selector) => getComputedStyle(document.querySelector(selector)).position,
      ),
      wall: rect('main'),
      last: rect('main a:last-child'),
      title: rect('h1'),
      buttons: ['#grid', '#large', '#style'].map(rect),
      bar: rect('nav'),
    };
  });
}

test('the initial HTML reserves a real scrolling page before JS and photos load', async ({
  page,
}) => {
  let release;
  const wait = new Promise((resolve) => {
    release = resolve;
  });
  await page.route(/\.(?:js|jpg)$/, async (route) => {
    await wait;
    await route.continue();
  });
  try {
    await page.goto(library, { waitUntil: 'commit' });
    await expect(page.locator('main a')).toHaveCount(8);
    await expect(page.locator('nav')).toHaveCSS('position', 'sticky');
    await expect(page.locator('main img').first()).toHaveJSProperty('complete', false);
    await expect(page.locator('main a').first()).toHaveAttribute('href', './images/matterhorn.jpg');
    const initial = await bounds(page);
    expect(initial.size).toEqual(safari.visible);
    expect(initial.document[0]).toBe(safari.visible[0]);
    expect(initial.document[1]).toBeGreaterThan(devices.simulator.screen[1]);
    expect(initial.wall).toEqual([0, 0, ...initial.document]);
    expect(initial.locked).toEqual([]);
    expect(initial.behind).toBe(true);
    expect(initial.sticky).toEqual(['sticky', 'sticky']);
    expect(initial.bar[2]).toBeLessThan(safari.visible[0]);
  } finally {
    release();
  }
  await page.waitForLoadState();
  await expect(page.locator('main a').first()).toHaveAttribute(
    'href',
    /index\.html\?photo=matterhorn/,
  );
});

test('only the document scrolls while the narrow controls stay put through rotation', async ({
  page,
}) => {
  // Exercise the logical fallback. The angle-driven physical edges
  // have separate coverage in landscape.spec.mjs.
  await page.addInitScript(() => {
    Object.defineProperty(screen, 'orientation', { value: undefined });
    Object.defineProperty(window, 'orientation', { value: undefined });
  });
  await page.goto(library);
  for (const {
    visible: [width, height],
    safe: [top, right, bottom, left],
    rtl = false,
  } of [
    safari,
    { visible: [320, 568], safe: [0, 0, 0, 0] },
    { visible: [568, 320], safe: [0, 0, 0, 0] },
    { visible: [768, 1024], safe: [0, 0, 20, 0] },
    { visible: [1024, 768], safe: [0, 0, 20, 0] },
    reading('phone', 'home'),
    reading('simulator', 'safariLandscape'),
    { ...reading('phone', 'landscape'), rtl: true },
    {
      visible: devices.simulator.screen,
      safe: reading('simulator', 'initialHome').safe,
      rtl: true,
    },
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(
      ({ top, right, bottom, left, rtl }) => {
        document.documentElement.dir = rtl ? 'rtl' : 'ltr';
        for (const [key, n] of Object.entries({ top, right, bottom, left }))
          document.body.style.setProperty('--juno-safe-' + key, n + 'px');
        scrollTo(0, 0);
      },
      { top, right, bottom, left, rtl },
    );
    await expect.poll(async () => (await bounds(page)).size).toEqual([width, height]);
    const start = await bounds(page);
    expect(start.locked).toEqual([]);
    expect(start.wall).toEqual([0, 0, ...start.document]);
    expect(Math.abs(start.last[1] + start.last[3] - start.document[1])).toBeLessThanOrEqual(1);
    expect(start.behind).toBe(true);
    expect(start.document[0]).toBe(width);
    expect(start.bar[2]).toBeLessThan(width);
    expect(start.title[1]).toBe(top + 8);
    if (width > height) {
      expect(start.buttons[1][1]).toBeGreaterThan(start.buttons[0][1]);
      expect(start.buttons[0][0] < width / 2).toBe(rtl);
    } else {
      expect(start.buttons[0][1]).toBe(start.buttons[1][1]);
      expect(start.bar[1] + start.bar[3]).toBe(height - bottom - 8);
    }
    for (const [x, y, w, h] of [start.title, ...start.buttons]) {
      expect(x).toBeGreaterThanOrEqual(left);
      expect(y).toBeGreaterThanOrEqual(top);
      expect(x + w).toBeLessThanOrEqual(width - right);
      expect(y + h).toBeLessThanOrEqual(height - bottom);
      expect(Math.min(w, h)).toBeGreaterThanOrEqual(44);
    }
    for (const fraction of [0.4, 1]) {
      await page.evaluate(
        (f) => scrollTo(0, (document.scrollingElement.scrollHeight - innerHeight) * f),
        fraction,
      );
      const moved = await bounds(page);
      expect(moved.top).toBeGreaterThan(0);
      expect(moved.locked).toEqual([]);
      expect(moved.behind).toBe(true);
      expect(moved.title).toEqual(start.title);
      expect(moved.buttons).toEqual(start.buttons);
      expect(moved.wall[1]).toBe(-Math.round(moved.top));
    }
  }
});

test('photo size, theme and place survive opening a slide and going back', async ({ page }) => {
  await page.goto(library);
  await page.getByRole('button', { name: 'Large' }).click();
  await page.getByRole('button', { name: 'Try Orbit' }).click();
  const tile = page.getByRole('link', { name: 'Alpine valley' });
  await tile.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const y = await page.evaluate(() => scrollY);
  expect(y).toBeGreaterThan(1000);
  await tile.click();
  await expect(page.locator('#title')).toHaveText('Alpine valley');
  await expect(page.locator('html')).toHaveAttribute('data-juno-style', 'orbit');
  await expect(page.locator('#viewer button[tabindex="0"]')).toBeInViewport();
  await page.getByRole('button', { name: 'Next photo' }).click();
  await expect(page.locator('#title')).toHaveText('Pine forest');
  await page.getByRole('button', { name: 'Back to Landscapes' }).click();
  await expect(page.locator('main a')).toHaveCount(8);
  await expect(page.locator('#large')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-juno-style', 'orbit');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(y, 0);
  await expect(tile).toBeInViewport();
  await page.locator('#grid').click();
  await expect(tile).toBeInViewport();
});

test('only an opted-in browser viewer takes one dynamic viewport', async ({ page }) => {
  await page.setContent(`<!doctype html>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>body { margin:0 } section { position:fixed; inset:0; block-size:160px; overflow:hidden }</style>
    <section><div style="height:200vh"></div></section>
    <aside class="juno-frame juno-frame--screen juno-frame--bleed"></aside>`);
  await page.addStyleTag({ content: readFileSync('dist/css/juno-scaffold.css', 'utf8') });
  const stage = page.locator('section');
  const other = page.locator('aside');
  await expect(stage).toHaveCSS('position', 'fixed');
  await expect(stage).toHaveCSS('height', '160px');
  await stage.evaluate((el) => el.toggleAttribute('data-juno-tab-viewer', true));
  for (const [width, height] of [safari.visible, [874, 296], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await expect(stage).toHaveCSS('position', 'relative');
    await expect(stage).toHaveCSS('overflow', 'clip');
    await expect.poll(() => stage.boundingBox()).toEqual({ x: 0, y: 0, width, height });
    await expect(other).toHaveCSS('position', 'fixed');
    await expect(other).toHaveCSS('overflow', 'hidden');
  }
  await stage.evaluate((el) => el.removeAttribute('data-juno-tab-viewer'));
  await expect(stage).toHaveCSS('position', 'fixed');
  await expect(stage).toHaveCSS('height', '160px');
  await expect(stage).toHaveCSS('overflow', 'hidden');
});

test('a browser viewer keeps its own bounds on repeated trips back to the library', async ({
  page,
}) => {
  await page.goto(library);
  for (const id of ['waves', 'valley']) {
    const tile = page.locator('#' + id);
    await tile.evaluate((item) => item.scrollIntoView({ block: 'center' }));
    const before = await bounds(page);
    await tile.click();
    await expect(page.locator('#viewer')).toBeVisible();
    // Browser chrome is outside this test. Check the layout that let the
    // iOS 26.3 library paint under it again on Back.
    const stage = await page.evaluate(() => {
      const style = getComputedStyle(document.body);
      const { x, y, width, height } = document.body.getBoundingClientRect();
      window.scrollBy(24, 24);
      return {
        position: style.position,
        overflow: style.overflow,
        rect: [x, y, width, height],
        scroll: [window.scrollX, window.scrollY],
        matchesRoot:
          style.backgroundColor === getComputedStyle(document.documentElement).backgroundColor,
      };
    });
    expect(stage).toEqual({
      position: 'relative',
      overflow: 'clip',
      rect: [0, 0, ...before.size],
      scroll: [0, 0],
      matchesRoot: true,
    });
    if (id === 'waves') await page.goBack();
    else await page.getByRole('button', { name: 'Back to Landscapes' }).click();
    await expect(tile).toBeInViewport();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(before.top, 0);
    const after = await bounds(page);
    expect(after.locked).toEqual([]);
    expect(after.behind).toBe(true);
    expect(after.buttons).toEqual(before.buttons);
    expect(after.title).toEqual(before.title);
  }
});

test('the narrow library stays readable at twice the default text size', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(library);
  await page.locator('html').evaluate((root) => {
    root.style.fontSize = '32px';
  });
  await page.evaluate(() => document.fonts.ready);
  for (const style of ['ink', 'orbit']) {
    await expect(page.locator('html')).toHaveAttribute('data-juno-style', style);
    const layout = await bounds(page);
    expect(layout.document[0]).toBe(320);
    for (const [x, y, w, h] of layout.buttons) {
      expect(w).toBeGreaterThanOrEqual(44);
      expect(h).toBeGreaterThanOrEqual(44);
      expect(x + w).toBeLessThanOrEqual(320);
      expect(y + h).toBeLessThanOrEqual(568);
    }
    const labels = await page.locator('nav div button span').evaluateAll((spans) =>
      spans.map((span) => {
        const text = document.createRange();
        text.selectNodeContents(span);
        const rect = span.parentElement.getBoundingClientRect();
        const words = text.getBoundingClientRect();
        return (
          text.getClientRects().length === 1 && words.left >= rect.left && words.right <= rect.right
        );
      }),
    );
    expect(labels).toEqual([true, true]);
    await page.locator('#style').click();
  }
});

test('the system bar survives a direct image link, the return trip and a standalone launch', async ({
  page,
}) => {
  await page.goto(photos + 'system.html?photo=forest&actions=bottom');
  await page.getByRole('button', { name: 'Back to Landscapes' }).click();
  await expect(page.locator('#forest')).toBeInViewport();
  expect(new URL(page.url()).searchParams.get('status')).toBe('system');
  await page.locator('#style').click();
  await page.locator('#waves').click();
  expect(new URL(page.url()).pathname).toBe(photos + 'system.html');
  await expect(page.locator('#title')).toHaveText('Tide line');
  await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveCount(0);
  await expect(page.locator('.controls')).toHaveAttribute('data-juno-bottom-actions', '');
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await page.goto(library);
  await expect(page.locator('#forest')).toHaveAttribute('href', /system\.html\?photo=forest/);
});

test('direct photo links have a safe return and unknown photos keep the normal viewer', async ({
  page,
}) => {
  await page.goto(photos + 'index.html?photo=forest&size=large');
  await expect(page.locator('#title')).toHaveText('Pine forest');
  await page.keyboard.press('Escape');
  await expect(page.locator('#large')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#forest')).toBeInViewport();
  await page.goto(photos + 'index.html?photo=not-in-the-library');
  await expect(page.locator('#title')).toHaveText('Matterhorn');
  await page.getByRole('button', { name: 'Open library' }).click();
  await expect(page.locator('#grid')).toBeVisible();
});
