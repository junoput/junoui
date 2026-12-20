import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const route = '/themes/showcase/starter/photos/';
test.use({
  viewport: { width: 375, height: 812 },
  hasTouch: true,
  contextOptions: { reducedMotion: 'reduce' },
});

async function edges(page, insets) {
  return page.evaluate(({ top, right, bottom, left }) => {
    for (const [edge, n] of Object.entries({ top, right, bottom, left }))
      document.body.style.setProperty('--juno-safe-' + edge, n + 'px');
    const box = (s) => document.querySelector(s).getBoundingClientRect();
    const rect = box('#viewer');
    const footer = box('.controls');
    return {
      photo: [rect.top, innerWidth - rect.right, innerHeight - rect.bottom, rect.left],
      controls: [
        box('#library').top - top,
        innerWidth - box('#add').right - right,
        innerHeight - footer.bottom - bottom,
        box('#library').left - left,
      ],
      scroll: [
        scrollX,
        scrollY,
        document.body.scrollLeft,
        document.querySelector('main').scrollLeft,
        document.documentElement.scrollWidth - innerWidth,
      ],
      footer: [footer.left, footer.top, footer.right, footer.bottom],
    };
  }, insets);
}

test('the photo fills all four physical edges while the overlay tracks insets and stays still', async ({
  page,
}) => {
  await page.goto(route);
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height, top, right, bottom, left] of [
    [375, 812, 44, 0, 34, 0],
    [874, 402, 0, 62, 20, 62],
    [402, 874, 62, 0, 34, 0],
    [640, 320, 0, 20, 12, 44],
    [320, 480, 0, 0, 0, 0],
  ]) {
    await page.setViewportSize({ width, height });
    const safe = { top, right, bottom, left };
    const before = await edges(page, safe);
    expect(before.photo).toEqual([0, 0, 0, 0]);
    expect(before.controls.every((px) => px >= 8)).toBe(true);
    expect(before.scroll).toEqual([0, 0, 0, 0, 0]);
    // Rotation re-anchors the current photo in ResizeObserver. Scroll
    // after that layout pass, just as a swipe on the new layout would.
    const track = page.locator('#viewer');
    const start = await track.evaluate(
      (el) =>
        new Promise((resolve) => {
          const observer = new ResizeObserver(() => {
            observer.disconnect();
            requestAnimationFrame(() => resolve(el.scrollLeft));
          });
          observer.observe(el);
        }),
    );
    expect(start).toBe(0);
    await track.evaluate((el) => {
      el.scrollLeft = el.clientWidth * 2;
    });
    await expect(page.locator('#title')).toHaveText('Cloud level');
    await page.evaluate(() => window.scrollTo(400, 400));
    expect(await edges(page, safe)).toEqual(before);
    const photo = page.locator('#viewer button[tabindex="0"] img');
    await expect(photo).toHaveCSS('object-fit', 'cover');
    await expect.poll(() => photo.boundingBox()).toEqual({ x: 0, y: 0, width, height });
    await page.locator('#viewer').evaluate((track) => {
      track.scrollLeft = 0;
    });
    await expect(page.locator('#title')).toHaveText('Matterhorn');
  }
});

test('the library scrolls behind the controls, preserves favorites and opens the right photo', async ({
  page,
}) => {
  await page.goto(route);
  await page.getByRole('button', { name: 'Next photo' }).click();
  await expect(page.locator('#title')).toHaveText('Tide line');
  await page.locator('#heart').click();
  await page.reload();
  await page.getByRole('button', { name: 'Open library' }).click();
  const bar = page.locator('.filters');
  const initial = await bar.boundingBox();
  const scroll = await page.locator('#grid').evaluate((grid) => {
    grid.scrollTop = grid.scrollHeight;
    return [grid.scrollTop, grid.scrollLeft, window.scrollY];
  });
  expect(scroll[0]).toBeGreaterThan(40);
  expect(scroll.slice(1)).toEqual([0, 0]);
  expect(await bar.boundingBox()).toEqual(initial);
  await page.locator('#favorites').click();
  await expect(page.locator('#grid button:visible')).toHaveCount(1);
  await page.getByRole('button', { name: 'Open Tide line' }).click();
  await expect(page.locator('#heart')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#title')).toHaveText('Tide line');
  await page.locator('#fit').click();
  await expect(page.locator('#viewer img').nth(1)).toHaveCSS('object-fit', 'contain');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#title')).toHaveText('Cloud level');
  await page.locator('#viewer button[tabindex="0"]').click();
  await expect(page.locator('header')).toBeHidden();
  await expect(page.locator('footer')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('header')).toBeVisible();
  await page.locator('#info').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.locator('#style').click();
  await expect(page.locator('html')).toHaveAttribute('data-juno-style', 'orbit');
  await expect(page.locator('#name')).toHaveText('Cloud level');
  await page.keyboard.press('Escape');
  await expect(page.locator('#info')).toBeFocused();
  await expect(page.locator('#title')).toHaveText('Cloud level');
});

test('a local file can be viewed and saved without a network upload or a persistent copy', async ({
  page,
}) => {
  const requests = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET') requests.push(r.method());
  });
  await page.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    window.sampledLocalPhoto = false;
    CanvasRenderingContext2D.prototype.drawImage = function (source, ...args) {
      if (source.src?.startsWith('blob:')) window.sampledLocalPhoto = true;
      return draw.call(this, source, ...args);
    };
  });
  await page.goto(route);
  const image = await readFile('themes/showcase/starter/photos/images/forest.jpg');
  const name = 'Personal <example>.jpg';
  await page.locator('#files').setInputFiles({ name, mimeType: 'image/jpeg', buffer: image });
  await expect(page.locator('#title')).toHaveText(name);
  await expect(page.locator('#number')).toHaveText('9 of 9');
  const photo = page.locator('#viewer button[tabindex="0"] img');
  await expect(photo).toHaveAttribute('src', /^blob:/);
  await expect(photo).toBeInViewport();
  await expect(photo).toHaveJSProperty('complete', true);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#101114');
  expect(await page.evaluate(() => window.sampledLocalPhoto)).toBe(false);
  await page.locator('#heart').click();
  await page.locator('#info').click();
  const pending = page.waitForEvent('download');
  await page.locator('#save').click();
  const data = await readFile(await (await pending).path());
  expect(data.equals(image)).toBe(true);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('Personal');
  await page.reload();
  await expect(page.locator('#number')).toHaveText('1 of 8');
  expect(requests).toEqual([]);
});

test('the offline viewer caches the supplied gallery and no personal files', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'The offline network emulation here requires Chromium.');
  await page.goto(route);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'View Pine forest' }).click();
  await expect(page.locator('#title')).toHaveText('Pine forest');
  await expect
    .poll(() =>
      page
        .locator('#viewer img')
        .last()
        .evaluate((image) => image.naturalWidth),
    )
    .toBeGreaterThan(500);
  await page.goto(route + 'library.html');
  await page.getByRole('link', { name: 'Tide line' }).click();
  await expect(page.locator('#title')).toHaveText('Tide line');
  await page.getByRole('button', { name: 'Back to Landscapes' }).click();
  await expect(page.getByRole('link', { name: 'Tide line' })).toBeVisible();
  await page.goto('/themes/showcase/starter/photos/system.html');
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute(
    'content',
    'Juno Clear',
  );
  await expect(page.locator('#title')).toHaveText('Matterhorn');
  await page.locator('#files').setInputFiles('themes/showcase/starter/mobile/icon-192.png');
  await expect(page.locator('#title')).toHaveText('icon-192.png');
  await page.evaluate(async () => {
    const rail = await caches.match(new URL('../../../dist/js/rail-edge.js', location.href));
    if (!rail?.ok) throw Error('Missing offline rail module');
    for (const name of await caches.keys()) {
      const entries = await (await caches.open(name)).keys();
      if (
        entries.some(
          (r) => !r.url.startsWith(location.origin) || r.url.includes('mobile/icon-192.png'),
        )
      )
        throw Error('Unexpected file in offline cache');
    }
  });
  await context.setOffline(false);
});

test('a touchscreen swipe moves one image, never the page', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Touch dispatch uses Chromium CDP.');
  await page.goto(route);
  const bounds = { top: 44, right: 0, bottom: 34, left: 0 };
  const before = await edges(page, bounds);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    });
  await touch('touchStart', 312, 362);
  for (let i = 1; i <= 12; i++) {
    await touch('touchMove', 312 - i * 21, 362 - i * 2);
    await page.waitForTimeout(18);
  }
  await touch('touchEnd');
  await expect.poll(() => page.locator('#viewer').evaluate((track) => track.scrollLeft)).toBe(375);
  await expect(page.locator('#title')).toHaveText('Tide line');
  expect(await edges(page, bounds)).toEqual(before);
});

test('actions target the selected photo during a smooth transition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(route);
  // Interact during motion, including when the scroll runs over many images.
  await page.evaluate(() => document.getElementById('next').click());
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await page.evaluate(() => document.getElementById('heart').click());
  await expect
    .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('junoui:photo-favorites'))))
    .toEqual(['waves']);
  await page.getByRole('button', { name: 'View Pine forest' }).click();
  await expect(page.locator('#title')).toHaveText('Pine forest');
  await expect.poll(() => page.locator('#viewer').evaluate((el) => el.scrollLeft)).toBe(375 * 7);
  await page.keyboard.press('Home');
  await expect.poll(() => page.locator('#viewer').evaluate((el) => el.scrollLeft)).toBe(0);
});

test('Zoom in, pan, reset and zoom preference work without a multi-touch gesture', async ({
  page,
}) => {
  await page.goto(route);
  const safe = { top: 44, right: 0, bottom: 34, left: 0 };
  const before = await edges(page, safe);
  await page.locator('#info').click();
  await page.locator('label').filter({ hasText: 'Pinch to zoom' }).click();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  const image = page.locator('#viewer img[data-zoomed]');
  await expect(image).toBeVisible();
  const box = await image.boundingBox();
  expect(box.width).toBeGreaterThan(740);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(async () => (await image.boundingBox()).x).toBeGreaterThan(box.x);
  await page.keyboard.press('Escape');
  await expect(image).toHaveCount(0);
  await expect(page.locator('#title')).toHaveText('Matterhorn');
  await page.keyboard.press('+');
  await expect(image).toBeVisible();
  await page.getByRole('button', { name: 'Reset zoom' }).click();
  await expect(image).toHaveCount(0);
  expect(await edges(page, safe)).toEqual(before);
  await page.reload();
  await page.locator('#info').click();
  await expect(page.getByRole('switch', { name: 'Pinch to zoom' })).not.toBeChecked();
});

test('a two-finger gesture changes only the photo and can be turned off', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Multi-touch dispatch uses Chromium CDP.');
  await page.goto(route);
  const cdp = await page.context().newCDPSession(page);
  const safe = { top: 44, right: 0, bottom: 34, left: 0 };
  const before = await edges(page, safe);
  async function pinch() {
    const touch = (type, d) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: d
          ? [
              { id: 1, x: 173 - d, y: 331 - d },
              { id: 2, x: 173 + d, y: 331 + d },
            ]
          : [],
      });
    await touch('touchStart', 34);
    for (const delta of [41, 52, 68, 81, 90]) await touch('touchMove', delta);
    await touch('touchEnd');
  }
  const unchanged = async () => {
    expect(await edges(page, safe)).toEqual(before);
    expect(
      await page.evaluate(() => [
        visualViewport.scale,
        visualViewport.offsetLeft,
        visualViewport.offsetTop,
      ]),
    ).toEqual([1, 0, 0]);
    await expect(page.locator('#title')).toHaveText('Matterhorn');
  };
  await pinch();
  const enlarged = page.locator('#viewer img[data-zoomed]');
  await expect(enlarged).toBeVisible();
  expect((await enlarged.boundingBox()).width).toBeGreaterThan(900);
  await unchanged();
  await page.locator('#fit').tap();
  await expect(enlarged).toHaveCount(0);
  await page.locator('#info').tap();
  await page.locator('label').filter({ hasText: 'Pinch to zoom' }).tap();
  await page.getByRole('button', { name: 'Close details' }).tap();
  await pinch();
  await expect(enlarged).toHaveCount(0);
  await page.locator('#heart').tap();
  await page.locator('#heart').tap();
  await expect(page.locator('#heart')).toHaveAttribute('aria-pressed', 'false');
  await unchanged();
});

test('double tapping an image zooms locally and panning cannot change the selected picture', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Programmatic touch sequences use Chromium CDP.');
  // Drive the gesture clock explicitly. Round trips to a busy test
  // browser can otherwise take longer than the gesture itself.
  await page.clock.install();
  await page.goto(route);
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  const start = await page.evaluate(() => Date.now() + 5000);
  await page.clock.pauseAt(new Date(start));
  const safe = { top: 44, right: 0, bottom: 34, left: 0 };
  const before = await edges(page, safe);
  const cdp = await page.context().newCDPSession(page);
  let elapsed = 0;
  const touch = async (type, x, y, delta = 20) => {
    elapsed += delta;
    await page.clock.runFor(delta);
    await cdp.send('Input.dispatchTouchEvent', {
      type,
      timestamp: (start + elapsed) / 1000,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    });
  };
  const tap = async (x, y, wait = 20, hold = 45) => {
    await touch('touchStart', x, y, wait);
    await touch('touchEnd', x, y, hold);
  };
  const double = async (gap, hold) => {
    await tap(130, 300);
    await tap(130, 300, gap, hold);
    await page.clock.runFor(300);
    elapsed += 300;
    await expect(page.locator('footer')).toBeVisible();
  };
  const enlarged = page.locator('#viewer img[data-zoomed]');
  // The second press starts before the single-tap timeout, then
  // releases after it. This must still be one zoom, with no toolbar toggle.
  await double(210, 110);
  await expect(enlarged).toBeVisible();
  const initial = await enlarged.boundingBox();
  await touch('touchStart', 125, 365);
  for (let x = 140; x < 275; x += 20) await touch('touchMove', x, 365);
  await touch('touchEnd');
  expect((await enlarged.boundingBox()).x).toBeGreaterThan(initial.x);
  await expect(page.locator('#title')).toHaveText('Matterhorn');
  await double(90, 40);
  await expect(enlarged).toHaveCount(0);
  expect(await edges(page, safe)).toEqual(before);
  await tap(130, 300);
  await page.clock.runFor(300);
  elapsed += 300;
  await expect(page.locator('footer')).toBeHidden();
  await tap(130, 300);
  await page.clock.runFor(300);
  elapsed += 300;
  await expect(page.locator('footer')).toBeVisible();
  expect(await edges(page, safe)).toEqual(before);
});
