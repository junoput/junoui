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
  contextOptions: { reducedMotion: 'reduce' },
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
  await expect(bar).toHaveCSS('top', '64px');
  await bar.evaluate((el) => el.style.removeProperty('--juno-status-clearance'));
  await expect(bar).toHaveCSS('top', '52px');
  await expect(portal).toHaveCSS('top', '52px');
});

test('a legacy Home Screen icon can opt in to clearance after removing the meta tag', async ({
  page,
}) => {
  const {
    systemInstall: { freshIcon, previousIcon },
  } = JSON.parse(readFileSync('docs/research/iphone.json', 'utf8'));
  await page.setContent(`<!doctype html><html data-juno-status-inset>
    <style>
      html { --juno-safe-top:${previousIcon.safeTop}px; --juno-safe-bottom:${freshIcon.safeBottom}px }
      header { position:fixed; top:calc(var(--juno-frame-top) + 4px) }
    </style>
    <body><main><header>Viewer</header></main><aside><header>Portal</header></aside></body>
  </html>`);
  const root = page.locator('html');
  const top = page.locator('main header');
  const portal = page.locator('aside header');
  const set = (key, value) =>
    root.evaluate((el, [k, v]) => el.style.setProperty(k, v), [key, value]);
  const sheet = await page.addStyleTag({ content: standalone(css) });
  await expect(top).toHaveCSS('top', '66px');
  await set('--juno-status-clearance', previousIcon.configuredClearance + 'px');
  await expect(top).toHaveCSS('top', previousIcon.controlTopInPage + 'px');
  await expect(portal).toHaveCSS('top', '78px');
  await expect(root).toHaveCSS('--juno-safe-bottom', '34px');
  await set('--juno-safe-top', freshIcon.safeTop + 'px');
  await expect(top).toHaveCSS('top', freshIcon.controlTopInPage + 'px');
  await set('--juno-safe-top', '5px');
  await expect(top).toHaveCSS('top', '14px');
  await set('--juno-safe-top', '62px');
  await set('--juno-status-clearance', '-12px');
  await expect(top).toHaveCSS('top', '66px');
  await set('--juno-status-clearance', '12px');
  await page.setViewportSize({ width: 874, height: 402 });
  await expect(top).toHaveCSS('top', '66px');
  await page.setViewportSize({ width: 402, height: 874 });
  await expect(top).toHaveCSS('top', '78px');
  await sheet.evaluate((style, source) => (style.textContent = source), css);
  await expect(top).toHaveCSS('top', '66px');
});

for (const layer of ['css/juno.css', 'themes/css/juno.css', 'themes/css/juno-scoped.css']) {
  test(
    'instant layout updates in the same read and leaves child transitions alone in ' + layer,
    async ({ page }) => {
      expect(
        await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches),
      ).toBe(true);
      const skin = readFileSync('dist/' + layer, 'utf8');
      await page.setContent(`<!doctype html><html><body>
      <div class="juno-theme">
        <div id="layout" data-juno-instant-layout data-juno-status-inset>
          <button type="button" id="action">Save</button>
        </div>
      </div>
      </body></html>`);
      await page.addStyleTag({ content: skin });
      await page.addStyleTag({ content: css });
      await page.addStyleTag({
        content: `
      #layout {
        --juno-safe-top:44px;
        padding-top:calc(var(--juno-frame-top) + 16px);
        height:calc(550px + var(--juno-frame-top));
        clip-path:inset(var(--juno-frame-top) 0 0);
        transition:all 400ms;
      }
      #layout::before { content:""; top:var(--juno-frame-top); position:absolute; }
      #action { opacity:1; transition:opacity 200ms; }
    `,
      });
      const result = await page.evaluate(async () => {
        const owner = document.querySelector('#layout');
        const child = document.querySelector('#action');
        const style = getComputedStyle(owner);
        const pseudo = getComputedStyle(owner, '::before');
        const frame = () => new Promise(requestAnimationFrame);
        const props = [
          style.transitionProperty,
          pseudo.transitionProperty,
          getComputedStyle(child).transitionProperty,
        ];
        const ends = [];
        child.addEventListener('transitionend', (event) => ends.push(event.propertyName));
        await frame();
        await frame();
        child.style.opacity = '0.7';
        const samples = [];
        for (const top of [62, 44, 62, 0, 62, 44, 62]) {
          owner.style.setProperty('--juno-safe-top', top + 'px');
          samples.push([
            style.paddingTop,
            style.height,
            style.clipPath,
            pseudo.top,
            owner.getAnimations().length,
          ]);
          await frame();
        }
        window.completedTransitions = ends;
        return { samples, props };
      });
      expect(result.props).toEqual(['none', 'none', 'opacity']);
      expect(result.samples).toEqual(
        [62, 44, 62, 0, 62, 44, 62].map((n) => [
          n + 16 + 'px',
          n + 550 + 'px',
          n ? 'inset(' + n + 'px 0px 0px)' : 'inset(0px)',
          n + 'px',
          0,
        ]),
      );
      await expect
        .poll(() => page.evaluate(() => window.completedTransitions))
        .toEqual(['opacity']);
      // Whole-screen opt-in includes nested tiles, while a plain marker
      // above preserved the button event. Neither affects normal motion.
      await page.locator('#layout').evaluate((el) => (el.dataset.junoInstantLayout = 'subtree'));
      await expect(page.locator('#action')).toHaveCSS('transition-property', 'none');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await expect(page.locator('#action')).toHaveCSS('transition-property', 'opacity');
      await expect(page.locator('#layout')).toHaveCSS('transition-property', 'all');
      await expect(page.locator('#layout')).toHaveCSS('transition-duration', '0.4s');
    },
  );
}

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
