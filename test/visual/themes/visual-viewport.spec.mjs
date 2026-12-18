import { test, expect } from '@playwright/test';

test('a fixed shell and a sibling portal share the visible rectangle without junoui markup', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/dist/js/visual-viewport.js');
  await page.setContent(`<!DOCTYPE html>
    <html data-juno-letterboxed style="--juno-safe-bottom:0px"><head>
    <style>
    #app,#portal { position:fixed; top:var(--juno-viewport-offset,0px); height:var(--juno-viewport-height,100dvh); inset-inline:0; }
    #portal { pointer-events:none; }
    #portal input { position:absolute; bottom:0; pointer-events:auto; height:44px; box-sizing:border-box; }
    </style></head><body><main id="app">Existing app</main>
    <div id="portal" role="dialog"><input aria-label="Portal field"></div></body></html>`);
  await page.evaluate(async () => {
    window.mock = Object.assign(new EventTarget(), { height: 812, offsetTop: 0, scale: 1 });
    Object.defineProperty(window, 'visualViewport', { value: window.mock, configurable: true });
    const module = await import('/dist/js/visual-viewport.js');
    window.mount = module.bindViewport;
    window.stopBinding = window.mount();
    window.changes = 0;
    new MutationObserver((records) => {
      window.changes += records.length;
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
  });
  const update = (height, offsetTop, scale = 1) =>
    page.evaluate(
      async (data) => {
        Object.assign(window.mock, data);
        window.mock.dispatchEvent(new Event('resize'));
        window.mock.dispatchEvent(new Event('scroll'));
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      },
      { height, offsetTop, scale },
    );
  const check = async (top, height) => {
    for (const selector of ['#app', '#portal'])
      expect(await page.locator(selector).boundingBox()).toEqual({
        x: 0,
        y: top,
        width: 375,
        height,
      });
  };
  await check(0, 812);
  await page.locator('input').focus();
  await update(443, 46);
  await check(46, 443);
  await expect(page.locator('input')).toBeFocused();
  expect(await page.locator('input').boundingBox()).toMatchObject({ y: 445, height: 44 });
  const count = () => page.evaluate(() => window.changes);
  const calls = await count();
  await update(443, 46);
  expect(await count()).toBe(calls);
  await update(443, 60);
  expect(await count()).toBe(calls + 1);
  await check(60, 443);
  await update(200, 101, 2);
  await check(0, 812);
  await update(443, 46);
  await check(46, 443);
  await page.evaluate(() => window.stopBinding());
  await update(330, 20);
  await check(0, 812);
  expect(
    await page.evaluate(() => [
      document.documentElement.hasAttribute('data-juno-letterboxed'),
      getComputedStyle(document.body).getPropertyValue('--juno-safe-bottom').trim(),
      scrollX,
      scrollY,
    ]),
  ).toEqual([true, '0px', 0, 0]);
  await page.evaluate(() => {
    window.stopBinding = window.mount(document.querySelector('#portal'));
  });
  expect(await page.locator('#app').boundingBox()).toMatchObject({ y: 0, height: 812 });
  expect(await page.locator('#portal').boundingBox()).toMatchObject({ y: 20, height: 330 });
  await page.evaluate(() => window.stopBinding());
});
