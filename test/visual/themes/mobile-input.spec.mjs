import { test, expect } from '@playwright/test';

test.use({
  hasTouch: true,
  viewport: { width: 320, height: 568 },
  contextOptions: { reducedMotion: 'reduce' },
});

const frame = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );

async function viewport(page, height, offsetTop, scale = 1) {
  await page.evaluate(
    (values) => {
      Object.assign(window.probe, values);
      window.probe.dispatchEvent(new Event('resize'));
    },
    { height, offsetTop, scale },
  );
  await frame(page);
}

async function keyboardShell(page) {
  await page.goto('/dist/js/visual-viewport.js');
  await page.setContent(`<!doctype html><html lang="en"><head>
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
    <style>
      body { margin:0; }
      .pane { position:fixed; inset-inline:0; top:var(--juno-viewport-offset,0px); height:var(--juno-viewport-height,100dvh); display:flex; flex-direction:column; }
      header { flex:none; padding-top:47px; block-size:44px }
      .form {overflow:auto; overscroll-behavior:contain; flex:auto; padding-inline:12px}
      .form::before, .form::after {content:'';display:block; height:234px}
      input {display:block; box-sizing:border-box; font-size:16px; block-size:44px; width:100%; margin-block-end:20px}
      [hidden] {display:none}
    </style></head><body>
    <div class="pane" id="app"><header>Account</header><main class="form">
    <input name="base-url" inputmode="url" aria-label="Address"><input name="token" aria-label="Key"></main></div>
    <section class="pane" id="portal" role="dialog" aria-label="Preferences" hidden>
    <header>Preferences</header><div class="form"><input aria-label="Notes"></div></section>
    </body></html>`);
  await page.evaluate(async () => {
    window.probe = Object.assign(new EventTarget(), { height: 568, offsetTop: 0, scale: 1 });
    Object.defineProperty(window, 'visualViewport', { value: window.probe, configurable: true });
    const { bindViewport } = await import('/dist/js/visual-viewport.js');
    window.measure = bindViewport();
    window.enable = () =>
      bindViewport(document.documentElement, {
        revealFocus: true,
        keyboardAttribute: 'data-app-keyboard',
      });
  });
}

test('a 280px keyboard window reveals clipped fields in a fixed shell and a portal only on request', async ({
  page,
}) => {
  await keyboardShell(page);
  const root = page.locator('html');
  const pane = page.locator('main');
  const address = page.getByLabel('Address');
  const key = page.getByLabel('Key');
  const position = () => pane.evaluate((e) => e.scrollTop);
  await address.tap();
  await viewport(page, 280, 35);
  await expect(page.locator('#app')).toHaveCSS('height', '280px');
  expect(await position()).toBe(0);
  expect((await address.boundingBox()).y).toBeGreaterThan(315);
  await expect(root).not.toHaveAttribute('data-app-keyboard', '');
  await page.evaluate(() => {
    window.stopFirst = window.enable();
    window.stopSecond = window.enable();
    window.stopFirst();
  });
  await frame(page);
  await expect(root).toHaveAttribute('data-app-keyboard', '');
  async function visible(field) {
    const box = await field.boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(35 + 47 + 44);
    expect(box.y + box.height).toBeLessThanOrEqual(315);
    await expect(field).toBeFocused();
  }
  await visible(address);
  await key.evaluate((e) => e.focus({ preventScroll: true }));
  await frame(page);
  await visible(key);
  await pane.evaluate((e) => (e.scrollTop = 0));
  await viewport(page, 280, 49);
  expect(await position()).toBe(0);
  await viewport(page, 260, 35, 1.5);
  await expect(root).not.toHaveAttribute('data-app-keyboard', '');
  expect(await position()).toBe(0);
  await viewport(page, 568, 0);
  await page.locator('#portal').evaluate((e) => (e.hidden = false));
  const notes = page.getByLabel('Notes');
  await notes.tap();
  await viewport(page, 280, 35);
  await visible(notes);
  expect(await page.evaluate(() => [scrollX, scrollY, document.body.scrollWidth])).toEqual([
    0, 0, 320,
  ]);
  await viewport(page, 280, 480);
  await expect(page.locator('#portal')).toHaveCSS('top', '288px');
  await page.evaluate(() => window.stopSecond());
  await expect(root).not.toHaveAttribute('data-app-keyboard', '');
  await viewport(page, 300, 21);
  await expect(page.locator('#app')).toHaveCSS('top', '21px');
  await page.evaluate(() => window.measure());
  await expect(page.locator('#portal')).toHaveCSS('height', '568px');
});

test('an invalid keyboard height clears the marker through blur and recovers on the same field', async ({
  page,
}) => {
  await keyboardShell(page);
  const key = page.getByLabel('Key');
  const root = page.locator('html');
  await page.evaluate(() => (window.stopAssist = window.enable()));
  await key.evaluate((field) => field.focus({ preventScroll: true }));
  await viewport(page, 280, 35);
  await expect(root).toHaveAttribute('data-app-keyboard', '');
  expect(await page.locator('main').evaluate((pane) => pane.scrollTop)).toBeGreaterThan(0);

  // A standalone iOS rotation can report this height for multiple frames.
  await key.evaluate((field) => {
    window.probe.height = -33554432;
    window.probe.dispatchEvent(new Event('resize'));
    field.blur();
  });
  await frame(page);
  expect(await root.getAttribute('data-app-keyboard')).toBeNull();
  await expect(page.locator('#app')).toHaveCSS('height', '280px');
  await expect(page.locator('#app')).toHaveCSS('top', '35px');
  await viewport(page, 280, 35);
  expect(await root.getAttribute('data-app-keyboard')).toBeNull();
  await key.evaluate((field) => {
    field.parentElement.scrollTop = 0;
    field.focus({ preventScroll: true });
  });
  await frame(page);
  await expect(root).toHaveAttribute('data-app-keyboard', '');
  const box = await key.boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(315);
  await expect(key).toBeFocused();
});

test('invalid offset between measurement and reveal cancels the scroll and allows a fresh reveal', async ({
  page,
}) => {
  await keyboardShell(page);
  const state = () =>
    page.evaluate(() => ({
      marker: document.documentElement.hasAttribute('data-app-keyboard'),
      scroll: document.querySelector('main').scrollTop,
    }));
  await page.evaluate(async () => {
    window.stopAssist = window.enable();
    document.querySelector('[name=token]').focus({ preventScroll: true });
    Object.assign(window.probe, { height: 280, offsetTop: 35 });
    window.probe.dispatchEvent(new Event('resize'));
    await new Promise(requestAnimationFrame);
    // The previous frame already queued a reveal before the next resize.
    window.probe.offsetTop = NaN;
    window.probe.dispatchEvent(new Event('scroll'));
  });
  await frame(page);
  expect(await state()).toEqual({ marker: false, scroll: 0 });
  await viewport(page, 280, 35);
  const recovered = await state();
  expect(recovered.marker).toBe(true);
  expect(recovered.scroll).toBeGreaterThan(0);
  await expect(page.getByLabel('Key')).toBeFocused();
  await page.evaluate(() => window.stopAssist());
  expect((await state()).marker).toBe(false);
});

test('a fractional keyboard overlap scrolls inward on either edge, with no movement when flush', async ({
  page,
}) => {
  await page.goto('/dist/js/visual-viewport.js');
  await page.setContent(`<!doctype html><html lang="en"><head>
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
    <style>
      body { margin:0 }
      form { position:fixed; inset-inline:0; top:var(--juno-viewport-offset,0px); height:var(--juno-viewport-height,100dvh); overflow:auto }
      form::before,form::after { content:''; display:block; height:300px }
      form::after { height:600px }
      input { display:block; height:44px; box-sizing:border-box; font-size:16px; margin:0 }
    </style></head><body><form><input aria-label="Key"></form></body></html>`);
  await page.evaluate(async () => {
    window.probe = Object.assign(new EventTarget(), { height: 568, offsetTop: 0, scale: 1 });
    Object.defineProperty(window, 'visualViewport', { value: window.probe });
    const { bindViewport } = await import('/dist/js/visual-viewport.js');
    window.cleanup = bindViewport(document.documentElement, { revealFocus: true });
  });
  const field = page.getByLabel('Key');
  for (const [fraction, scrollTop, expected] of [
    [0.28125, 64, 65],
    [-0.28125, 300, 299],
    [0, 64, 64],
    [0, 300, 300],
  ]) {
    await viewport(page, 568, 0);
    const y = await field.evaluate(
      (input, { fraction, scrollTop }) => {
        input.style.transform = 'translateY(' + fraction + 'px)';
        input.form.scrollTop = scrollTop;
        input.focus({ preventScroll: true });
        return input.getBoundingClientRect().y;
      },
      { fraction, scrollTop },
    );
    expect(y).toBe(300 - scrollTop + fraction);
    await viewport(page, 280, 35);
    const box = await field.boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(35);
    expect(box.y + box.height).toBeLessThanOrEqual(315);
    expect(await field.evaluate((input) => input.form.scrollTop)).toBe(expected);
    expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0]);
    await expect(field).toBeFocused();
  }
  await page.evaluate(() => window.cleanup());
});

test('all four points of each 44px corner belong to the right photo, including RTL and flush edges', async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.setContent(`<!doctype html><html><head>
    <link rel="stylesheet" href="${baseURL}/dist/css/juno-scaffold.css">
    <style>
      body { margin:0; display:grid; grid-template-columns:repeat(3,1fr) }
      article { position:relative; overflow:clip; aspect-ratio:1; --juno-hit-inset:3px }
      button { border:0; padding:0; border-radius:4px; inline-size:24px; block-size:24px; }
      .photo { position:absolute; inset:0; width:100%;height:100%; }
      .check { position:absolute; inset-block-start:3px; inset-inline-end:3px }
      .rail { position:absolute; display:flex; inset-block-end:6px; inset-inline-start:6px; pointer-events:none }
      .count { position:relative; margin:-3px; pointer-events:auto }
    </style></head><body>
      ${Array.from(
        { length: 6 },
        (_, i) => `<article>
        <button class="photo">Photo ${i}</button>
        <button class="check" data-juno-hit-corner="top-end">✔</button>
        <div class="rail"><button class="count" data-juno-hit-corner="bottom-start">3</button></div>
      </article>`,
      ).join('')}
    </body></html>`);
  for (const dir of ['ltr', 'rtl']) {
    await page.locator('html').evaluate((el, dir) => (el.dir = dir), dir);
    await frame(page);
    const misses = await page.evaluate(() => {
      const failures = [];
      for (const [i, tile] of [...document.querySelectorAll('article')].entries()) {
        const r = tile.getBoundingClientRect();
        for (const el of tile.querySelectorAll('[data-juno-hit-corner]')) {
          const top = el.classList.contains('check');
          const left = top === (document.documentElement.dir === 'rtl');
          const x = left ? r.left : r.right - 44;
          const y = top ? r.top : r.bottom - 44;
          for (const dx of [1, 43])
            for (const dy of [1, 43]) {
              const hit = document.elementFromPoint(x + dx, y + dy);
              if (!el.contains(hit)) failures.push([i, el.className, dx, dy, hit?.className]);
            }
          const beyond = document.elementFromPoint(x + (left ? 45 : -1), y + 22);
          if (beyond !== tile.querySelector('.photo')) failures.push([i, 'stole adjacent tap']);
        }
      }
      return failures;
    });
    expect(misses).toEqual([]);
  }
});
