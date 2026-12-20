import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const fit = '/themes/showcase/device/fit/';
const mobile = '/themes/showcase/starter/mobile/';
test.use({
  viewport: { width: 375, height: 670 },
  hasTouch: true,
  contextOptions: { reducedMotion: 'reduce' },
});

async function geometry(page) {
  return page.evaluate(() => {
    const box = (el) => el.getBoundingClientRect();
    const main = document.querySelector('main');
    const header = document.querySelector('header');
    const footer = document.querySelector('footer');
    const root = document.documentElement;
    const side = getComputedStyle(footer).containerName === 'juno-rail';
    const rtl = getComputedStyle(footer).direction === 'rtl';
    return {
      document: [
        scrollX,
        scrollY,
        root.scrollWidth - root.clientWidth,
        root.scrollHeight - root.clientHeight,
      ],
      overflow: [document.body, main, header, footer].map((el) => el.scrollWidth - el.clientWidth),
      side,
      top: box(header).top,
      left: side ? Math.min(box(footer).left, box(header).left) : box(header).left,
      right:
        innerWidth - (side ? Math.max(box(footer).right, box(header).right) : box(header).right),
      bottom: innerHeight - box(footer).bottom,
      gaps: side
        ? [
            box(main).top - box(header).bottom,
            box(header).top - box(footer).top,
            box(main).bottom - box(footer).bottom,
            box(main).left - box(header).left,
            box(main).right - box(header).right,
            rtl ? box(footer).left - box(main).right : box(main).left - box(footer).right,
          ]
        : [box(main).top - box(header).bottom, box(footer).top - box(main).bottom],
      height: main.clientHeight,
      scroll: main.scrollTop,
    };
  });
}
function aligned(value, edges) {
  expect(value.document).toEqual([0, 0, 0, 0]);
  expect(value.overflow).toEqual([0, 0, 0, 0]);
  expect(value.height).toBeGreaterThan(40);
  for (const gap of value.gaps) expect(Math.abs(gap)).toBeLessThan(1);
  for (const [key, expected] of Object.entries(edges))
    expect(value[key], key).toBeCloseTo(expected, 0);
}

for (const path of [fit, mobile]) {
  test(path + ' bars stay in the safe area on rotation, scroll and RTL', async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    // The landscape summary now fits at rest. Keep a genuine scroll range
    // here to verify that long content cannot dislodge either layout.
    if (path === mobile)
      await page.locator('main').evaluate((main) => {
        const more = document.createElement('div');
        more.style.height = '900px';
        main.append(more);
      });
    // Deliberately asymmetric synthetic insets verify physical edges in RTL.
    for (const [width, height, top, right, bottom, left, dir] of [
      [375, 670, 0, 0, 0, 0, 'ltr'],
      [375, 812, 44, 0, 34, 0, 'ltr'],
      [812, 375, 0, 24, 21, 44, 'rtl'],
      [812, 375, 0, 44, 21, 24, 'ltr'],
      [402, 874, 62, 0, 34, 0, 'ltr'],
      [320, 480, 0, 0, 0, 0, 'rtl'],
      [375, 670, 0, 0, 0, 0, 'ltr'],
    ]) {
      const edges = { top, right, bottom, left };
      await page.setViewportSize({ width, height });
      await page.evaluate(
        ({ dir, edges }) => {
          document.documentElement.dir = dir;
          for (const [edge, value] of Object.entries(edges))
            document.body.style.setProperty('--juno-safe-' + edge, value + 'px');
          document.querySelector('main').scrollTop = 0;
        },
        { dir, edges },
      );
      const before = await geometry(page);
      expect(before.side).toBe(path === mobile && width > height);
      // Large screens can center a bounded content column.
      if (path === fit && width - left - right > 560) {
        const free = (width - left - right - 560) / 2;
        edges.left += free;
        edges.right += free;
      }
      aligned(before, edges);
      await page.evaluate(() => {
        window.scrollTo(80, 75);
        const main = document.querySelector('main');
        main.scrollTo(75, main.scrollHeight);
      });
      const after = await geometry(page);
      aligned(after, edges);
      if (height < 700) expect(after.scroll).toBeGreaterThan(40);
      expect(after.top).toBe(before.top);
      expect(after.bottom).toBe(before.bottom);
    }
  });
}

test('Home Screen detection, scroll exercise and private measurements', async ({ page }) => {
  await page.goto(fit + 'index.html?launch=home');
  await expect(page.locator('#mode')).toHaveText('Browser');
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await page.reload();
  await expect(page.locator('#mode')).toHaveText('Home Screen');
  await page.getByRole('button', { name: 'Run scroll test' }).click();
  await expect(page.locator('#result')).toContainText('Passed');
  const input = page.getByRole('textbox');
  await input.fill('Never include this text');
  await input.press('Enter');
  await expect(input).not.toBeFocused();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save measurements' }).click();
  const raw = await readFile(await (await download).path(), 'utf8');
  expect(raw).not.toContain('Never include');
  expect(raw).not.toContain('http:');
  const samples = JSON.parse(raw);
  const end = samples.find((row) => row.reason === 'scrolled');
  expect(end.scroll).toBeGreaterThan(0);
  expect(end).toMatchObject({
    standalone: 1,
    pageX: 0,
    pageY: 0,
    overflow: 0,
    headerGap: 0,
    footerGap: 0,
  });
  expect(samples.find((row) => row.reason === 'returned').scroll).toBe(0);
});

test('visual viewport enhancement fits the keyboard, retains focus and releases pinch zoom', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const mock = new EventTarget();
    Object.assign(mock, { height: 670, width: 375, pageTop: 0, offsetTop: 0, scale: 1 });
    Object.defineProperty(window, 'visualViewport', { value: mock, configurable: true });
  });
  await page.goto(fit);
  const resize = (height, offsetTop = 0, scale = 1) =>
    page.evaluate(
      (values) => {
        Object.assign(window.visualViewport, values);
        window.visualViewport.dispatchEvent(new Event('resize'));
        return new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
      },
      { height, offsetTop, pageTop: offsetTop, scale },
    );
  await resize(367);
  expect((await geometry(page)).bottom).toBe(0);
  await page.locator('#field').focus();
  await resize(367);
  aligned(await geometry(page), { top: 0, bottom: 303 });
  await expect(page.locator('#field')).toBeFocused();
  await resize(367, 60);
  aligned(await geometry(page), { top: 60, bottom: 243 });
  await expect(page.locator('#drift')).toHaveText('0 / 0 px');
  for (const [height, offset] of [
    [-33554432, 0],
    [367, NaN],
  ]) {
    await resize(height, offset);
    expect(await page.locator('body').getAttribute('data-juno-keyboard')).toBeNull();
    aligned(await geometry(page), { top: 0, bottom: 0 });
    await resize(367, 60);
    aligned(await geometry(page), { top: 60, bottom: 243 });
  }
  await resize(250, 106, 2);
  await expect(page.locator('body')).not.toHaveAttribute('data-juno-keyboard', '');
  aligned(await geometry(page), { top: 0, bottom: 0 });
  await resize(367, 0);
  await page.locator('#field').blur();
  await resize(367);
  aligned(await geometry(page), { top: 0, bottom: 303 });
  await resize(670);
  await expect(page.locator('body')).not.toHaveAttribute('data-juno-keyboard', '');
  aligned(await geometry(page), { top: 0, bottom: 0 });
});

test('the screen scaffold works without the helper, a skin or script', async ({
  page,
  baseURL,
}) => {
  await page.setContent(`<!doctype html><html><head><link rel="stylesheet" href="${baseURL}/dist/css/juno-scaffold.css"></head>
    <body class="juno-frame juno-frame--screen"><header class="juno-frame__header">Heading</header>
    <main class="juno-frame__main" tabindex="0"><p>${'VeryLongString'.repeat(500)}</p><button>Last item</button></main>
    <footer class="juno-frame__footer">Foot</footer></body></html>`);
  const before = await geometry(page);
  await page.getByRole('button').focus();
  await expect(page.getByRole('button')).toBeInViewport();
  const after = await geometry(page);
  aligned(after, { top: 0, bottom: 0 });
  expect(after.scroll).toBeGreaterThan(before.scroll);
});

test('checklist, note, history and keyboard order survive a skin change', async ({
  page,
  browserName,
}) => {
  await page.goto(mobile);
  const nav = page.getByRole('navigation');
  await nav.getByText('Checklist').click();
  const task = page.getByLabel('Collect checked bag');
  await task.check();
  await expect(page.locator('output')).toHaveText('2 of 4');
  const style = page.locator('#style');
  await style.focus();
  await page.keyboard.press('Enter');
  await expect(style).toBeFocused();
  await expect(task).toBeChecked();
  const path = async () => {
    await style.focus();
    const trail = [];
    for (let i = 0; i < 9; i++) {
      // With the default macOS Safari preference, Option+Tab traverses
      // clickable items too. Leave the browser's keyboard settings alone.
      await page.keyboard.press(
        browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab',
      );
      trail.push(
        await page.evaluate(() => {
          const el = document.activeElement;
          return (
            el.labels?.[0]?.textContent ||
            el.textContent.trim().replace(/\s+/g, ' ').slice(0, 24) ||
            el.tagName
          );
        }),
      );
    }
    return trail;
  };
  const ink = await path();
  expect(ink.slice(1, 5)).toEqual([
    'Save hotel address',
    'Collect checked bag',
    'Pick up rental car',
    'Check in at hotel',
  ]);
  await style.click();
  expect(await path()).toEqual(ink);
  await nav.getByText('Notes').click();
  const note = page.getByLabel('New note');
  await note.fill('A very long note ' + 'x'.repeat(190));
  await style.click();
  await expect(note).toHaveValue(/^A very long note/);
  await note.press('Enter');
  await expect(page.locator('#notes li')).toHaveCount(1);
  aligned(await geometry(page), { top: 0, bottom: 0 });
  await page.reload();
  await expect(page.locator('#notes li')).toHaveCount(1);
  await nav.getByText('Flight').click();
  await expect(page.getByRole('link', { name: /Arrival checklist/ })).toContainText('2 of 4');
  await page.goBack();
  await expect(page.locator('#view-notes')).toBeVisible();
  await page.getByRole('button', { name: /Delete note/ }).click();
  await expect(note).toBeFocused();
  await expect(page.locator('#notes li')).toHaveCount(0);
});

test('Flight log reopens offline and scopes the worker to its own folder', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'Chromium provides deterministic offline emulation for service workers.',
  );
  await page.goto(mobile);
  const scope = await page.evaluate(
    async () => new URL((await navigator.serviceWorker.ready).scope).pathname,
  );
  expect(scope).toBe(mobile);
  await page.getByRole('navigation').getByText('Checklist').click();
  await page.getByLabel('Pick up rental car').check();
  await context.setOffline(true);
  const offline = await context.newPage();
  const failures = [];
  offline.on('requestfailed', (request) => failures.push(request.url()));
  await offline.goto(mobile + 'index.html#checklist');
  await expect(offline.getByLabel('Pick up rental car')).toBeChecked();
  await expect(offline.locator('body')).toHaveCSS('position', 'fixed');
  await offline.evaluate(() => document.fonts.ready);
  expect(failures).toEqual([]);
  await context.setOffline(false);
  await offline.goto(fit);
  expect(await offline.evaluate(() => navigator.serviceWorker.controller)).toBeNull();
});

test('Fit keeps camera buttons in the pane with the Safari bars expanded', async ({ page }) => {
  await page.setViewportSize({ width: 874, height: 296 });
  await page.goto(fit + '#rotation');
  const before = await geometry(page);
  await page.getByText('Rotation readings').tap();
  const controls = page.locator('#mark-side button');
  await expect(controls).toHaveCount(2);
  for (const button of await controls.all()) {
    await expect(button).toBeInViewport({ ratio: 1 });
    const box = await button.boundingBox();
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  }
  await controls.last().tap();
  await expect(page.locator('#side-result')).toHaveText('Right edge recorded.');
  await expect(page.locator('#side-result')).toBeInViewport({ ratio: 1 });
  const after = await geometry(page);
  expect(after.top).toBe(before.top);
  expect(after.bottom).toBe(before.bottom);
  expect(after.document).toEqual([0, 0, 0, 0]);
  expect(after.overflow).toEqual([0, 0, 0, 0]);
});

test('Fit records both camera edges when only the orientation angle changes', async ({ page }) => {
  await page.addInitScript(() => {
    const rotation = new EventTarget();
    rotation.type = 'landscape-primary';
    rotation.angle = 90;
    Object.defineProperty(screen, 'orientation', { value: rotation });
    Object.defineProperty(window, 'orientation', { get: () => (rotation.angle === 90 ? 90 : -90) });
  });
  await page.setViewportSize({ width: 874, height: 402 });
  await page.goto(fit + '#rotation');
  await page.getByText('Rotation readings').click();
  await expect(page.locator('#screenAngle')).toHaveText('90°');
  await expect(page.locator('#windowAngle')).toHaveText('90°');
  await expect(page.locator('#direction')).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Left', exact: true }).click();
  await expect(page.locator('#side-result')).toContainText('Left');
  await page.evaluate(() => {
    screen.orientation.angle = 270;
    screen.orientation.type = 'landscape-secondary';
    screen.orientation.dispatchEvent(new Event('change'));
  });
  await expect(page.locator('#screenAngle')).toHaveText('270°');
  await expect(page.locator('#windowAngle')).toHaveText('-90°');
  await expect(page.locator('#side-result')).toBeEmpty();
  await page.getByRole('button', { name: 'Right', exact: true }).click();
  await expect(page.locator('#side-result')).toContainText('Right');
  await page.setViewportSize({ width: 402, height: 874 });
  await expect(page.locator('#mark-side')).toBeHidden();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save measurements' }).click();
  const samples = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  const sides = samples.filter((s) => s.reason.startsWith('camera-'));
  expect(sides).toMatchObject([
    { reason: 'camera-left', screenType: 'landscape-primary', screenAngle: 90, windowAngle: 90 },
    {
      reason: 'camera-right',
      screenType: 'landscape-secondary',
      screenAngle: 270,
      windowAngle: -90,
    },
  ]);
});

test('orientation prompt preserves the task on rotation and releases a granted lock', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const orientation = new EventTarget();
    orientation.lock = async (value) => {
      window.requestedOrientation = value;
    };
    orientation.unlock = () => {
      window.requestedOrientation = null;
    };
    Object.defineProperty(screen, 'orientation', { value: orientation });
  });
  await page.goto(fit + '#rotation');
  const rotation = page.locator('#rotation');
  await rotation.getByText('Landscape', { exact: true }).click();
  await expect(rotation.locator('.juno-orientation__prompt')).toBeVisible();
  await expect(rotation.locator('.juno-orientation__content')).toBeHidden();
  await expect(page.locator('#lock')).toContainText('accepted');
  expect(await page.evaluate(() => window.requestedOrientation)).toBe('landscape');
  await page.setViewportSize({ width: 812, height: 375 });
  await expect(rotation.locator('.juno-orientation__prompt')).toBeHidden();
  await expect(rotation.locator('.juno-orientation__content')).toBeVisible();
  await rotation.getByRole('button', { name: 'Either', exact: true }).click();
  expect(await page.evaluate(() => window.requestedOrientation)).toBeNull();
  await page.evaluate(() => {
    screen.orientation.lock = () => Promise.reject(new Error('Not allowed'));
  });
  await rotation.getByText('Portrait', { exact: true }).click();
  await expect(page.locator('#lock')).toContainText('declined');
  await expect(rotation.locator('.juno-orientation__prompt')).toBeVisible();
  await rotation.getByRole('button', { name: 'Either', exact: true }).click();
  await expect(rotation.locator('.juno-orientation__content')).toBeVisible();
});

test('navigation and fixed actions avoid the physical notch, even with RTL text', async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 812, height: 375 });
  // Load the theme before first layout, as the starter does. Injecting it
  // later can measure the RTL flex column mid-transition at zero width.
  await page.setContent(`<!doctype html><html dir="rtl" style="--juno-safe-top:44px; --juno-safe-left:18px; --juno-safe-right:44px">
  <head><link rel="stylesheet" href="${baseURL}/dist/themes/css/juno.css"></head>
  <body>
    <div class="juno-app-shell"><div class="juno-app-shell__body">
      <header class="juno-app-shell__topbar">Title</header>
      <main class="juno-app-shell__main"><p>Hello</p></main>
    </div></div>
    <nav class="juno-dock juno-dock--fixed"><a class="juno-dock__item">One</a></nav>
    <div class="juno-pillbar juno-pillbar--top-right">Search</div>
  </body></html>`);
  const header = await page.locator('header').boundingBox();
  expect(header.x).toBe(18);
  expect(header.width).toBe(750);
  expect(header.height).toBeGreaterThanOrEqual(90);
  for (const mod of ['fixed', 'float', 'pill']) {
    const nav = page.locator('nav');
    await nav.evaluate((el, mod) => (el.className = 'juno-dock juno-dock--' + mod), mod);
    const dock = await nav.boundingBox();
    expect(dock.x).toBeGreaterThanOrEqual(18);
    expect(dock.x + dock.width).toBeLessThanOrEqual(768);
  }
  const search = await page.locator('.juno-pillbar').boundingBox();
  expect(search.x + search.width).toBe(756);
});
