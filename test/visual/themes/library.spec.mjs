import { test, expect } from '@playwright/test';

const open = (page, example) => page.goto('/themes/showcase/' + example + '.html');
const button = (scope, name) => scope.getByRole('button', { name, exact: true });

test('gallery filters and list view survive reload without rebuilding the controls', async ({
  page,
}) => {
  await open(page, 'index');
  await expect(page.locator('.tile:visible')).toHaveCount(12);
  const favorite = button(page, 'Favorite');
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Controls').click();
  await expect(page.locator('.tile:visible')).toHaveCount(3);
  await button(page, 'List view').click();
  await expect(page.locator('.tile__preview:visible')).toHaveCount(0);
  await button(page, 'Grid view').click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'List view').click();
  await page.reload();
  await expect(page.locator('.tile:visible')).toHaveCount(3);
  await expect(button(page, 'List view')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: /Selection controls/ }).click();
  await expect(page).toHaveURL(/forms\.html#choices$/);
  await expect(page.locator('#choices')).toBeInViewport();
});

test('a dialog keeps focus inside, dismisses safely and accepts a valid folder name', async ({
  page,
}) => {
  await open(page, 'index');
  const create = button(page, 'Create');
  await create.click();
  const dialog = page.getByRole('dialog', { name: 'New folder' });
  await expect(dialog.getByLabel('Folder name')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(create).toBeFocused();
  await create.click();
  await dialog.getByLabel('Folder name').fill('   ');
  await button(dialog, 'Create folder').click();
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Folder name').fill('Clouds');
  await button(dialog, 'Create folder').click();
  await expect(page.locator('.juno-toast')).toContainText('Clouds');
  await button(page, 'Share').click();
  await expect(page.locator('#share-url')).toHaveValue(page.url());
  await button(page, 'Close').click();
});

test('search works with keyboard navigation and component synonyms', async ({ page }) => {
  await open(page, 'buttons');
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: 'Search library' });
  const search = dialog.getByRole('searchbox');
  await expect(search).toBeFocused();
  await search.fill('not-in-the-catalogue');
  await expect(dialog.getByText(/No matches/)).toBeVisible();
  await search.fill('spinner');
  await page.keyboard.press('ArrowDown');
  await expect(dialog.getByRole('link', { name: /Loaders/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/loaders\.html$/);
});

test('appearance preferences persist across guides and reset to the system mode', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, 'forms');
  const root = page.locator('html');
  await expect(root).not.toHaveAttribute('data-juno-mode');
  const project = page.getByLabel('Project name');
  await project.fill('A first draft');
  await button(page, 'Appearance').click();
  const panel = page.getByRole('dialog', { name: 'Appearance' });
  await button(panel, 'Mist').click();
  await button(panel, '125%').click();
  await button(panel, 'Compact').click();
  await expect(project).toHaveValue('A first draft');
  await expect(root).toHaveAttribute('data-juno-palette', 'standard');
  await expect(root).toHaveAttribute('data-juno-mode', 'light');
  await page.keyboard.press('Escape');
  await open(page, 'styles');
  await expect(root).toHaveAttribute('data-juno-density', 'compact');
  await expect(root).toHaveAttribute('data-juno-text', 'xl');
  const corners = await page
    .locator('.look__stage .juno-seg')
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).borderRadius));
  expect(new Set(corners).size).toBe(4);
  await button(page, 'Use Graphite').click();
  await expect(root).toHaveAttribute('data-juno-style', 'graphite');
  await expect(root).toHaveAttribute('data-juno-mode', 'dark');
  await button(page, 'Appearance').click();
  await button(panel, 'Reset').click();
  await expect(root).toHaveAttribute('data-juno-palette', 'mono');
  await expect(root).toHaveAttribute('data-juno-style', 'ink');
  await expect(root).not.toHaveAttribute('data-juno-mode');
});

test('guide code captures the original example and busy states reject repeat clicks', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text) => (window.copied = text) },
    }),
  );
  await open(page, 'buttons');
  const save = button(page, 'Save changes');
  const initial = await save.boundingBox();
  await save.click();
  await expect(save).toHaveAttribute('aria-busy', 'true');
  expect((await save.boundingBox()).width).toBeCloseTo(initial.width, 0);
  await save.evaluate((el) => el.click());
  await expect(save).not.toHaveAttribute('aria-busy');
  await expect(page.locator('.juno-toast')).toHaveCount(1);
  await button(page, 'Code for Action hierarchy').click();
  const code = page.locator('#source-hierarchy code');
  await expect(code).toContainText('class="juno-btn"');
  await expect(code).not.toContainText('data-demo');
  await button(page, 'Copy Action hierarchy HTML').click();
  expect(await page.evaluate(() => window.copied)).toEqual(await code.textContent());
  await button(page, 'Delete draft').click();
  await expect(button(page, 'Cancel')).toBeFocused();
  await button(page.getByRole('dialog'), 'Delete draft').click();
  await button(page, 'Restore draft').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(button(page, 'Delete draft')).toBeVisible();
});

test('form labels, validation, switches and slider input', async ({ page }) => {
  await open(page, 'forms');
  const email = page.getByLabel('Invite by email', { exact: false });
  await button(page, 'Add to list').click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await email.fill('alex@example.com');
  await button(page, 'Add to list').click();
  await expect(page.locator('#invite output')).toHaveText('Added alex@example.com');
  await button(page, 'Reset').click();
  await expect(page.locator('#invite output')).toBeHidden();
  await page.getByText('Offline mode', { exact: true }).click();
  await expect(page.getByRole('switch', { name: 'Offline mode' })).toBeChecked();
  const slider = page.getByRole('slider', { name: 'Opacity' });
  await slider.press('End');
  await expect(slider).toHaveAttribute('aria-valuenow', '100');
  await slider.press('Home');
  await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow', '1');
  await slider.evaluate((el) => (el.dir = 'rtl'));
  await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow', '0');
  await slider.click();
  await expect(slider).toHaveAttribute('aria-valuenow', '50');
  await expect(page.locator('.js-sval')).toHaveText('50');
});

test('loading examples have distinct paused, completed, retry and empty states', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'loaders');
  await expect(page.locator('.juno-bar--indeterminate .juno-bar__fill')).toHaveCSS(
    'animation-name',
    'none',
  );
  const progress = page.getByRole('progressbar', { name: 'Export' });
  await button(page, 'Resume').click();
  await expect(progress).not.toHaveAttribute('aria-valuenow', '42');
  await button(page, 'Pause').click();
  await expect(page.locator('#transfer [role=status]')).toHaveText('Export paused');
  await button(page, 'Resume').click();
  await expect(progress).toHaveAttribute('aria-valuenow', '100', { timeout: 10000 });
  await expect(button(page, 'Replay')).toBeVisible();
  await button(page, 'Reset').click();
  await expect(progress).toHaveAttribute('aria-valuenow', '0');
  await button(page, 'Try again').click();
  await expect(page.getByText('No recent files yet.', { exact: true })).toBeVisible();
  await button(page, 'Replay example').click();
  await expect(button(page, 'Try again')).toBeFocused();
});

test('tabs, disclosure, messages and popovers work from a keyboard', async ({ page }) => {
  await open(page, 'tabs');
  await page.getByRole('tab', { name: 'Overview' }).press('ArrowRight');
  await expect(page.getByRole('tabpanel')).toContainText('3 files');
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: 'Activity' })).toBeFocused();
  await page.getByText('Can I use my own CSS?', { exact: true }).press('Enter');
  await expect(
    page.locator('.juno-accordion__body').filter({ hasText: 'Yes. Keep the scaffold' }),
  ).toBeVisible();
  await open(page, 'alerts');
  await button(page, 'Dismiss message').click();
  await button(page, 'Show message again').click();
  await expect(button(page, 'Dismiss message')).toBeFocused();
  await button(page, 'Retry sync').click();
  await expect(page.getByText('Sync complete')).toBeVisible();
  await open(page, 'overlays');
  await button(page, 'Preferences').click();
  await expect(page.getByRole('dialog', { name: 'Preferences' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Preferences')).toBeFocused();
  await button(page, 'Sheet').click();
  await expect(page.getByRole('dialog', { name: 'Get the starter' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Sheet')).toBeFocused();
});

test('filter, sort, select across pages, edit and recover from no matches', async ({ page }) => {
  await open(page, 'tables');
  const files = page.locator('#files');
  const table = files.getByRole('table');
  const visible = table.locator('tbody tr:visible');
  await expect(visible).toHaveCount(5);
  await table.locator('th button').last().press('Enter');
  await expect(visible.first()).toContainText('72 KB');
  await table.getByLabel('Select Horizon').check();
  await button(files, 'Next page').click();
  await expect(files.locator('.juno-table__bulk-count')).toContainText('1 on other pages');
  await table.getByLabel('Select this page').check();
  await expect(files.locator('.juno-table__bulk-count')).toContainText('6 selected');
  await button(files, 'Publish').click();
  await expect(files.locator('.juno-table__bulk')).toBeHidden();
  const search = files.getByRole('searchbox');
  await search.fill('Horizon');
  await expect(visible).toHaveCount(1);
  await expect(visible.first()).toContainText('Published');
  await button(files, 'Rename Horizon').press('Enter');
  await table.getByRole('textbox').fill('Cancel me');
  await page.keyboard.press('Escape');
  await expect(button(files, 'Rename Horizon')).toBeFocused();
  await button(files, 'Rename Horizon').click();
  await table.getByRole('textbox').fill('New title');
  await page.keyboard.press('Enter');
  await expect(files.getByText('No matching files.')).toBeVisible();
  await button(files, 'Clear search').click();
  await expect(search).toBeFocused();
  await expect(button(files, 'Rename New title')).toBeVisible();
  await files.locator('select').selectOption('all');
  await expect(visible).toHaveCount(12);
});

test('mobile list carries changes through favorites, archive and restore', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'mobile');
  const demo = page.locator('#library');
  const notes = demo.getByRole('button', { name: /Field notes/ });
  await notes.click();
  await demo.getByText('Favorite', { exact: true }).click();
  await button(demo, 'Favorites').click();
  await expect(notes).toBeVisible();
  await notes.click();
  await button(demo.locator('#file-detail'), 'Archive').click();
  await expect(notes).toBeHidden();
  await button(demo, 'Archive').click();
  await notes.click();
  await button(demo, 'Restore file').click();
  await button(demo, 'Files').click();
  await expect(notes).toBeVisible();
  await notes.click();
  await button(demo, 'Back to files').click();
  await expect(notes).toBeFocused();
  await page.locator('.juno-pillbar__input').fill('cloud');
  await button(page, 'Find icons').click();
  await expect(page.locator('#find-icon')).toHaveValue('cloud');
  await expect(button(page, 'Copy cloud-check')).toBeVisible();
});

test('searchable SVG export, copy fallback and live design tokens', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text) => (window.copied = text) },
    }),
  );
  await open(page, 'icons');
  const search = page.locator('#find-icon');
  await search.fill('settings');
  const gear = button(page, 'Copy gear');
  await gear.click();
  await expect.poll(() => page.evaluate(() => window.copied)).toContain('href="#juno-i-gear"');
  await page.getByText('SVG', { exact: true }).click();
  await page.getByText('32', { exact: true }).click();
  await gear.click();
  await expect.poll(() => page.evaluate(() => window.copied)).toContain('width="32"');
  const standalone = await page.evaluate(() => window.copied);
  expect(standalone).toContain('<path');
  expect(standalone).not.toContain('<use');
  await search.fill('---no-such-symbol');
  await button(page, 'Clear search').click();
  await expect(gear).toBeVisible();
  await open(page, 'foundations');
  const swatch = page.locator('[data-token="active"]');
  const before = await swatch.innerText();
  await page.locator('input[value="Color"] + span').click();
  await expect.poll(() => swatch.innerText()).not.toEqual(before);
  await swatch.click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBe('var(--juno-active)');
  await page.getByText('One section', { exact: true }).click();
  await button(page, 'Copy imports').click();
  await expect.poll(() => page.evaluate(() => window.copied)).toContain('junoui/scoped');
  expect(await page.evaluate(() => window.copied)).not.toMatch(/junoui\/(scaffold|css)/);
  await page.getByText('Whole page', { exact: true }).click();
  await page.evaluate(
    () =>
      (navigator.clipboard.writeText = async () => {
        throw new Error('Unavailable');
      }),
  );
  await button(page, 'Copy imports').click();
  await expect(
    page.getByRole('dialog', { name: 'Copy manually' }).getByRole('textbox'),
  ).toHaveValue(/junoui\/scaffold/);
});

test('a stepper can open a phone preview without changing the library style', async ({ page }) => {
  await open(page, 'layout');
  const form = page.locator('#preview-steps');
  await form.getByText('Mist').click();
  await button(form, 'Next').click();
  await form.getByText('Phone').click();
  await button(form, 'Next').click();
  await expect(form).toContainText('Mist · Phone preview');
  await button(form, 'Back').click();
  await expect(form.getByLabel('Phone')).toBeChecked();
  await button(form, 'Next').click();
  await button(form, 'Open starter').click();
  await expect(page.locator('.stage')).toHaveAttribute('data-device', 'phone');
  await expect(page.locator('html')).toHaveAttribute('data-juno-style', 'ink');
  await expect(page.frameLocator('iframe').locator('html')).toHaveAttribute(
    'data-juno-style',
    'mist',
  );
});

test('gallery navigation has a working narrow-screen alternative', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, 'index');
  await page.getByRole('combobox', { name: 'Component category' }).selectOption('Feedback');
  await expect(page.locator('.tile:visible')).toHaveCount(3);
  await button(page, 'Navigation').click();
  const nav = page.getByRole('navigation', { name: 'Library menu' });
  await nav.getByRole('link', { name: 'Styles' }).click();
  await expect(page.getByRole('heading', { name: 'Compare styles' })).toBeVisible();
});
