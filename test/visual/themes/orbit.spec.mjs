import { test, expect } from '@playwright/test';

test('Orbit and Restore keep focus and restore every preference across navigation', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('juno:themes:style')) {
      for (const [k, v] of Object.entries({
        style: 'mist',
        palette: 'soft',
        mode: 'auto',
        density: 'compact',
        text: 'xl',
      }))
        localStorage.setItem('juno:themes:' + k, v);
    }
  });
  await page.goto('/themes/showcase/index.html');
  const root = page.locator('html');
  const previous = await root.evaluate((el) => ({ ...el.dataset }));
  const toggle = page.locator('[data-orbit]');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAccessibleName('Restore Mist');
  await expect(root).toHaveAttribute('data-juno-style', 'orbit');
  await expect(root).toHaveAttribute('data-juno-mode', 'dark');
  await expect(root).toHaveAttribute('data-juno-palette', 'flight');
  await page.getByRole('link', { name: 'Compare styles' }).first().click();
  await expect(toggle).toHaveAccessibleName('Restore Mist');
  await toggle.click();
  await expect(toggle).toHaveAccessibleName('Try Orbit');
  expect(await root.evaluate((el) => ({ ...el.dataset }))).toEqual(previous);
  await expect(root).not.toHaveAttribute('data-juno-mode', /.+/);
});

test('the comparison switch restores a separate starter selection without replacing form controls', async ({
  page,
}) => {
  await page.goto('/themes/showcase/starter.html?preview=graphite');
  const name = page.frameLocator('iframe').getByLabel('File name');
  await name.fill('Same form');
  const control = page.locator('[data-orbit]');
  await control.click();
  await expect(page.locator('[data-photos]')).toHaveAttribute('href', /style=orbit/);
  await expect(page.locator('[data-system]')).toHaveAttribute('href', /system\.html\?style=orbit/);
  await expect(page.locator('[data-flight]')).toHaveAttribute('href', /style=orbit/);
  await expect(page.frameLocator('iframe').locator('html')).toHaveAttribute(
    'data-juno-style',
    'orbit',
  );
  await control.click();
  await expect(page.frameLocator('iframe').locator('html')).toHaveAttribute(
    'data-juno-style',
    'graphite',
  );
  await expect(name).toHaveValue('Same form');
});

test('Orbit toggle works at phone width without persistent storage', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 670 });
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage blocked');
      },
    }),
  );
  await page.goto('/themes/showcase/index.html?style=orbit');
  const toggle = page.locator('[data-orbit]');
  await expect(toggle).toHaveAccessibleName('Restore Ink');
  await expect(toggle.locator('.short-label')).toBeVisible();
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-juno-style', 'ink');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('Orbit instrumentation stays inside the closest scoped style', async ({ page, baseURL }) => {
  await page.setContent(`<!doctype html><section class="juno-theme" data-juno-style="orbit" data-juno-mode="dark" data-juno-palette="flight">
    <button class="juno-btn">Send</button><div class="juno-value" id="value">45</div>
    <div data-juno-style="mist"><button class="juno-btn">Nested</button></div>
    </section><div class="juno-value" id="host">Number</div>`);
  const host = await page.locator('#host').evaluate((el) => getComputedStyle(el).fontFamily);
  await page.addStyleTag({ url: baseURL + '/dist/themes/css/juno-scoped.css' });
  await expect(page.locator('#value')).toHaveCSS('font-family', /B612 Mono/);
  await expect(page.locator('#host')).toHaveCSS('font-family', host);
  await expect(page.getByText('Send')).toHaveCSS('border-radius', '4px');
  await expect(page.getByText('Nested')).toHaveCSS('border-radius', '999px');
  await expect(page.getByText('Nested')).not.toHaveCSS('font-weight', '600');
});

test('Classic and Orbit keep separate preferences on the same origin', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/showcase/index.html');
  await page.evaluate(() => {
    localStorage.setItem('juno:palette', 'soft');
    localStorage.setItem('juno:mode', 'dark');
  });
  await page.goto('/themes/showcase/index.html');
  await page.locator('[data-orbit]').click();
  await expect(page.locator('html')).toHaveAttribute('data-juno-palette', 'flight');
  await page.getByRole('link', { name: 'Classic', exact: true }).click();
  await page.waitForURL('**/showcase/index.html');
  await expect(page.locator('#demo-settings')).toBeAttached();
  await expect(page.locator('html')).toHaveAttribute('data-juno-palette', 'soft');
  await expect(page.locator('html')).toHaveAttribute('data-juno-mode', 'dark');
  await page.evaluate(() => localStorage.setItem('juno:palette', 'mono'));
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-juno-palette', 'standard');
  await page.goto('/themes/showcase/index.html');
  await expect(page.locator('html')).toHaveAttribute('data-juno-palette', 'flight');
  await expect(page.locator('[data-orbit]')).toHaveAccessibleName('Restore Ink');
  expect(errors).toEqual([]);
});
