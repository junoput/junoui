// Replay the layout only. Browser tabs cannot emulate the iOS status-bar compositor.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const photos = '/themes/showcase/starter/photos/';
const css = readFileSync('dist/css/juno-scaffold.css', 'utf8');
const standalone = (source) =>
  source.replace(/\(display-mode:\s*standalone\)/g, '(min-width: 1px)');

test.use({
  hasTouch: true,
  viewport: { width: 402, height: 874 },
  serviceWorkers: 'block',
  reducedMotion: 'reduce',
});

test('a custom toolbar can borrow only the status inset, including in a sibling portal', async ({
  page,
}) => {
  await page.setContent(`<!doctype html><html lang="en"><head>
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <style>
      html { --juno-safe-top:62px }
      body { margin:0 }
      header { position:fixed; top:calc(var(--juno-frame-top, 0px) + 8px); color:tomato; height:44px }
      #portal { right:0 }
    </style></head><body>
    <div id="app"><header data-juno-status-inset>App</header></div>
    <header id="portal">Dialog</header>
    </body></html>`);
  const bar = page.locator('#app header');
  const portal = page.locator('#portal');
  const style = await page.addStyleTag({ content: css });
  await expect(bar).toHaveCSS('top', '70px');
  await expect(portal).toHaveCSS('top', '8px');
  await style.evaluate((s, text) => (s.textContent = text), standalone(css));
  await expect(bar).toHaveCSS('top', '94px');
  await expect(bar).toHaveCSS('color', 'rgb(255, 99, 71)');
  await expect(bar).toHaveCSS('position', 'fixed');
  await expect(bar).toHaveCSS('padding-top', '0px');
  await expect(page.locator('body')).toHaveCSS('position', 'static');
  await page.locator('html').evaluate((el) => el.setAttribute('data-juno-status-inset', ''));
  await expect(portal).toHaveCSS('top', '94px');
  await expect(bar).toHaveCSS('top', '94px');
  await bar.evaluate((el) => el.style.setProperty('--juno-status-clearance', '12px'));
  await expect(bar).toHaveCSS('top', '82px');
  await expect(portal).toHaveCSS('top', '94px');
  await page.setViewportSize({ width: 874, height: 402 });
  await expect(bar).toHaveCSS('top', '70px');
  await page.setViewportSize({ width: 402, height: 874 });
  await expect(bar).toHaveCSS('top', '82px');
  await page.locator('html').evaluate((el) => el.style.setProperty('--juno-safe-top', '0px'));
  await expect(bar).toHaveCSS('top', '8px');
  await expect(portal).toHaveCSS('top', '8px');
  await page
    .locator('meta[name="apple-mobile-web-app-status-bar-style"]')
    .evaluate((el) => el.remove());
  await page.locator('html').evaluate((el) => el.style.setProperty('--juno-safe-top', '44px'));
  await expect(bar).toHaveCSS('top', '52px');
  await expect(portal).toHaveCSS('top', '52px');
});

async function checkTransparentBars(page) {
  const layers = await page.evaluate(() => {
    const faults = [];
    for (const name of ['body', 'header', 'footer']) {
      const el = document.querySelector(name);
      for (const pseudo of [null, '::before', '::after']) {
        if (!pseudo && name === 'body') continue;
        const cs = getComputedStyle(el, pseudo);
        if (pseudo && ['none', 'normal'].includes(cs.content)) continue;
        if (
          cs.backgroundImage !== 'none' ||
          cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
          cs.boxShadow !== 'none' ||
          cs.filter !== 'none' ||
          (cs.backdropFilter || cs.webkitBackdropFilter || 'none') !== 'none'
        )
          faults.push(name + (pseudo || ''));
      }
    }
    return faults;
  });
  expect(layers).toEqual([]);
  for (const selector of ['#library', '#add', '#info']) {
    const bounds = await page.locator(selector).boundingBox();
    expect(bounds.width).toBeGreaterThanOrEqual(44);
    expect(bounds.height).toBeGreaterThanOrEqual(44);
  }
}

test('the system viewer keeps photo controls and dialog backgrounds free of blur', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 768 });
  await page.goto(photos + 'system.html');
  await expect(page.locator('#library')).toBeVisible();
  const before = await page.locator('#library').boundingBox();
  expect(before.y).toBe(8);
  await page.locator('#info').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const blurred = await page.evaluate(() => {
    const faults = [];
    const targets =
      'header, h1, .tool, .controls, .filters, .notice, #strip, #grid .juno-icon, #details';
    for (const node of document.querySelectorAll(targets)) {
      const style = getComputedStyle(node, node.matches('#details') ? '::backdrop' : null);
      if (
        (style.backdropFilter || style.webkitBackdropFilter || 'none') !== 'none' ||
        style.filter !== 'none'
      )
        faults.push(node.id || node.className);
    }
    return faults;
  });
  expect(blurred).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(await page.locator('#library').boundingBox()).toEqual(before);
});

for (const file of ['index.html', 'system.html']) {
  test(
    file + ' keeps photos under transparent bars and matches the browser edge',
    async ({ page }) => {
      await page.goto(photos + file);
      const manifestURL = await page.locator('link[rel="manifest"]').evaluate((link) => link.href);
      const response = await page.request.get(manifestURL);
      expect(response.ok()).toBe(true);
      const manifest = await response.json();
      expect(new URL(manifest.start_url, manifestURL).href).toBe(page.url());
      expect(manifest.theme_color).toBe('#6a7eb1');
      expect(manifest.background_color).toBe(manifest.theme_color);
      await checkTransparentBars(page);
      const edge = () => page.locator('meta[name="theme-color"]').getAttribute('content');
      const pageColor = () =>
        page.evaluate(() => {
          const el = document.createElement('div');
          el.style.color = document.querySelector('meta[name="theme-color"]').content;
          document.body.append(el);
          const expected = getComputedStyle(el).color;
          el.remove();
          return [document.documentElement, document.body].every(
            (node) => getComputedStyle(node).backgroundColor === expected,
          );
        });
      const first = await edge();
      expect(first).not.toBe('#101114');
      expect(await pageColor()).toBe(true);
      expect(
        await page.evaluate(() => {
          const title = document.querySelector('h1').getBoundingClientRect();
          return [4, title.top + 10, innerHeight - 3].every((y) =>
            document.elementFromPoint(innerWidth / 2, y).closest('#viewer'),
          );
        }),
      ).toBe(true);
      await page.locator('#next').click();
      await expect.poll(edge).not.toBe(first);
      expect(await pageColor()).toBe(true);
      await page.locator('#fit').click();
      await expect.poll(edge).toBe('#101114');
      await page.locator('#fit').click();
      await expect.poll(edge).not.toBe('#101114');
      await page.locator('#library').click();
      await expect.poll(edge).toBe('#101114');
      await page.locator('#library').click();
      await expect.poll(edge).not.toBe('#101114');
      await page.setViewportSize({ width: 874, height: 402 });
      await expect(page.locator('#strip')).toHaveCSS('flex-direction', 'column');
      await checkTransparentBars(page);
    },
  );
}
