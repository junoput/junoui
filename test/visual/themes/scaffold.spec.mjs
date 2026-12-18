import { test, expect } from '@playwright/test';

test('scoped styles leave the host page and neighboring controls alone', async ({
  page,
  baseURL,
}) => {
  await page.setContent(`<!doctype html>
    <html lang="en">
    <style>
      body {font: 18px serif; margin:23px; background: lavender}
      .outside {padding:13px; margin:9px}
    </style>
    <body>
      <div class="outside"><button class="juno-btn">Existing button</button></div>
      <section class="juno-theme" id="ink" data-juno-style="ink" data-juno-palette="mono" data-juno-mode="light">
        <button class="juno-btn"><span>Save</span></button>
        <span class="juno-spinner"></span>
        <div data-juno-text="large"><button class="juno-btn" id="large">Increase</button></div>
      </section>
      <section class="juno-theme" id="custom" data-juno-style="mist" data-juno-palette="standard" data-juno-mode="dark" data-juno-text="xl" data-juno-density="compact">
        <label class="juno-field">Name<input class="juno-input" value="Here"></label>
        <button class="juno-btn">Apply</button>
      </section>
    </body></html>`);
  const outside = () =>
    page.evaluate(() =>
      ['html', 'body', '.outside', '.outside button'].map((selector) => {
        const style = getComputedStyle(document.querySelector(selector));
        return [
          style.margin,
          style.padding,
          style.backgroundColor,
          style.fontFamily,
          style.borderRadius,
          style.colorScheme,
          style.getPropertyValue('--juno-data'),
        ];
      }),
    );
  const original = await outside();
  await page.addStyleTag({ url: baseURL + '/dist/themes/css/juno-scoped.css' });
  expect(await outside()).toEqual(original);
  await expect(page.locator('#ink > button')).toHaveCSS('border-radius', '10px');
  await expect(page.locator('#ink > button')).toHaveCSS('background-color', 'rgb(21, 21, 21)');
  await page
    .locator('#ink > button')
    .evaluate((button) => button.setAttribute('aria-busy', 'true'));
  await expect(page.locator('#ink > button')).toHaveAccessibleName('Save');
  await expect(page.locator('#ink .juno-spinner')).toHaveCSS('animation-name', 'juno-arc-rot');
  await expect(page.locator('#custom button')).toHaveCSS('border-radius', '999px');
  await expect(page.locator('#custom input')).toHaveCSS('color-scheme', 'dark');
  await expect(page.locator('#custom button')).toHaveCSS('font-size', '17.5px');
  await expect(page.locator('#custom button')).toHaveCSS('padding-block-start', '4px');
  await expect(page.locator('#ink > button')).toHaveCSS('font-size', '14px');
  await expect(page.locator('#large')).toHaveCSS('font-size', '15.75px');
  await page.emulateMedia({ contrast: 'more' });
  for (const id of ['#ink', '#custom']) {
    const borders = await page.locator(id).evaluate((el) => {
      const css = getComputedStyle(el);
      return ['--juno-border', '--juno-border-strong'].map((token) =>
        css.getPropertyValue(token).trim(),
      );
    });
    expect(borders[0]).toBe(borders[1]);
  }
  await page.locator('#custom input').fill('A change');
  await page.locator('#custom').evaluate((node) => {
    node.dataset.junoStyle = 'graphite';
    node.dataset.junoPalette = 'mono';
    node.dataset.junoMode = 'light';
  });
  await expect(page.locator('#custom input')).toHaveValue('A change');
  await expect(page.locator('#custom button')).toHaveCSS('border-radius', '6px');
  await expect(page.locator('#ink > button')).toHaveCSS('border-radius', '10px');
  expect(await outside()).toEqual(original);
});

test('an independent scaffold reflows on its own width and accepts a replacement stylesheet', async ({
  page,
  baseURL,
}) => {
  await page.setContent(`<!doctype html>
  <html lang="en">
    <body class="juno-frame">
      <main class="juno-frame__main">
        <form class="juno-split">
          <section>Content</section>
          <aside class="juno-flow">
            <label>Title<input class="juno-input"></label>
            <button type="button" class="juno-btn">Save</button>
          </aside>
        </form>
      </main>
    </body>
  </html>`);
  await page.addStyleTag({ url: baseURL + '/dist/css/juno-scaffold.css' });
  const editor = page.getByLabel('Title');
  await editor.fill('New project');
  const sameRow = () =>
    page.evaluate(
      () =>
        document.querySelector('section').getBoundingClientRect().top ===
        document.querySelector('aside').getBoundingClientRect().top,
    );
  expect(await sameRow()).toBe(true);
  const theme = await page.addStyleTag({
    content: '.juno-btn { background: navy; color: white; border-radius: 20px; }',
  });
  await expect(page.getByRole('button')).toHaveCSS('border-radius', '20px');
  expect(await sameRow()).toBe(true);
  await page.locator('main').evaluate((main) => (main.style.inlineSize = '400px'));
  expect(await sameRow()).toBe(false);
  await theme.evaluate((link) => link.remove());
  expect(await sameRow()).toBe(false);
  await expect(editor).toHaveValue('New project');
});
