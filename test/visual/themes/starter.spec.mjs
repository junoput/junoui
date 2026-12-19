import { test, expect } from '@playwright/test';
import { ZipReader, Uint8ArrayReader, Uint8ArrayWriter } from '@zip.js/zip.js';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

test('switching styles and viewport preserves form values, artwork and document identity', async ({
  page,
}) => {
  await page.goto('/themes/showcase/starter.html');
  const frame = page.frameLocator('iframe');
  const name = frame.getByLabel('File name');
  await name.fill('Fresh print');
  await frame.getByText('4×').click();
  await expect(frame.locator('output')).toHaveText('3200 × 1440 px');
  await expect(frame.locator('#art')).toHaveAttribute('width', '3200');
  await frame.getByText('SVG', { exact: true }).click();
  await frame.getByText('Show sun').click();
  const firstLine = frame.locator('#art path').first();
  const path = await firstLine.getAttribute('d');
  await frame.getByText('New landscape').click();
  await expect(firstLine).not.toHaveAttribute('d', path);
  const latest = await firstLine.getAttribute('d');
  await name.evaluate((el) => el.setAttribute('data-marker', 'same'));
  for (const [label, style] of [
    ['Scaffold only', 'bare'],
    ['Graphite', 'graphite'],
    ['Orbit', 'orbit'],
    ['Mist', 'mist'],
    ['Ink', 'ink'],
  ]) {
    await page.locator('.preview-tools').getByText(label, { exact: true }).click();
    await expect(frame.locator('html')).toHaveAttribute('data-juno-style', style);
    await expect(name).toHaveAttribute('data-marker', 'same');
    await expect(name).toHaveValue('Fresh print');
    await expect(frame.locator('output')).toHaveText('3200 × 1440 px');
    await expect(frame.locator('input[value="svg"]')).toBeChecked();
    await expect(frame.locator('#art circle')).toHaveCount(0);
    await expect(firstLine).toHaveAttribute('d', latest);
    await expect
      .poll(() =>
        frame
          .locator('link[data-theme]')
          .last()
          .evaluate((el) => el.disabled),
      )
      .toBe(style === 'bare');
    const coords = await frame.locator('main').evaluate((el) => {
      const r = el.getBoundingClientRect();
      return [
        r.x + parseFloat(getComputedStyle(el).paddingLeft),
        el.querySelector('figure').getBoundingClientRect().x,
      ];
    });
    expect(coords[0]).toBeGreaterThan(12);
    expect(Math.abs(coords[0] - coords[1])).toBeLessThan(1);
  }
  await page.locator('[title="Phone"]').click();
  await expect
    .poll(() =>
      frame
        .locator('section')
        .evaluate(
          (el) =>
            el.getBoundingClientRect().top >
            document.querySelector('figure').getBoundingClientRect().bottom,
        ),
    )
    .toBeTruthy();
  await expect(name).toHaveValue('Fresh print');
  await frame.getByText('Reset', { exact: true }).click();
  await expect(name).toHaveValue('Alpine study');
  await expect(frame.locator('output')).toHaveText('1600 × 720 px');
  await expect(frame.locator('#art circle')).toHaveCount(1);
  await expect(firstLine).toHaveAttribute('d', path);
});

async function extract(page, testInfo) {
  const downloaded = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download starter' }).click();
  const archive = new ZipReader(
    new Uint8ArrayReader(await readFile(await (await downloaded).path())),
  );
  for (const entry of await archive.getEntries()) {
    const file = testInfo.outputPath('starter', entry.filename);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, await entry.getData(new Uint8ArrayWriter()));
  }
  await archive.close();
  return (file) => pathToFileURL(testInfo.outputPath('starter', file)).href;
}

// Close the online gallery before cutting the network. A font request
// for its code sample may still be in flight. Measure every request from
// the extracted project in a fresh offline page.
async function fromDisk(gallery, context) {
  await gallery.close();
  const webkit = context.browser().browserType().name() === 'webkit';
  // Playwright's offline emulation in WebKit also rejects file: navigation.
  // Block HTTP(S) explicitly there. Any network request still fails the test.
  if (webkit) await context.route(/^https?:/, (route) => route.abort('internetdisconnected'));
  else await context.setOffline(true);
  const page = await context.newPage();
  const failures = [];
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('requestfailed', (request) => {
    // WebKit disallows installation manifests from a file: origin. Check
    // these separately over HTTP, where an install is actually possible.
    if (
      webkit &&
      /^file:.*\.webmanifest$/.test(request.url()) &&
      request.failure()?.errorText.includes('Origin null is not allowed')
    ) {
      test
        .info()
        .annotations.push({ type: 'local manifest', description: request.failure().errorText });
      return;
    }
    failures.push(request.url() + ' ' + request.failure()?.errorText);
  });
  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) failures.push(request.url());
  });
  return { page, failures };
}

test('downloaded architecture guide keeps a live draft while the editor changes shape', async ({
  page: gallery,
  context,
}, testInfo) => {
  await gallery.goto('/themes/showcase/starter.html');
  await gallery.locator('.preview-tools').getByText('Orbit', { exact: true }).click();
  const url = await extract(gallery, testInfo);
  const { page, failures } = await fromDisk(gallery, context);
  await page.setViewportSize({ width: 1366, height: 940 });
  await page.goto(url('guide.html'));
  const example = page.frameLocator('iframe');
  const name = example.getByLabel('Album name');
  await expect(example.locator('#theme')).toHaveValue('orbit');
  await name.fill('Harbour');
  await page.getByText('Landscape', { exact: true }).click();
  await expect(example.locator('footer')).toHaveCSS('container-name', 'juno-rail');
  await page.getByText('Appearance', { exact: true }).click();
  await expect(page.getByText('theme.css + ../theme.js')).toBeVisible();
  await example.locator('#theme').selectOption('bare');
  await page.getByText('Portrait', { exact: true }).click();
  await expect(name).toHaveValue('Harbour');
  await expect(example.locator('#save')).toBeEnabled();
  await page.getByRole('link', { name: 'Roadmap' }).click();
  await expect(page.locator('#roadmap')).toBeInViewport();
  await expect(page.locator('#roadmap .stage-step')).toHaveCount(6);
  expect(failures).toEqual([]);
});

test('downloaded starter works from disk, without network or theme', async ({
  page: gallery,
  context,
}, testInfo) => {
  await gallery.goto('/themes/showcase/starter.html');
  const url = await extract(gallery, testInfo);
  // Use a real snippet instead of hand-writing a second version in this test.
  await gallery.goto('/themes/showcase/buttons.html');
  await gallery.getByRole('button', { name: 'Code for Action hierarchy' }).click();
  const html = await gallery.locator('#source-hierarchy code').textContent();
  const { page, failures } = await fromDisk(gallery, context);
  await page.goto(url('blank.html'));
  await expect(page.locator('main')).toHaveCSS('container-type', 'inline-size');
  await page
    .locator('main section')
    .evaluate((section, markup) => section.insertAdjacentHTML('beforeend', markup), html);
  const save = page.getByRole('button', { name: 'Save changes' });
  await expect(save).toBeVisible();
  expect(await save.locator('svg').evaluate((svg) => svg.getBBox().width)).toBeGreaterThan(0);
  await expect(page.locator('#juno-icon-sprite')).toHaveCount(1);
  await page.goto(url('index.html'));
  await page.getByLabel('File name').fill('First print');
  await page.getByText('1×').click();
  await expect(page.locator('output')).toHaveText('800 × 360 px');
  await page.locator('#theme').selectOption('bare');
  await expect(page.locator('[name="sun"]')).toBeVisible();
  await page.getByText('Show sun').click();
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download' }).click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe('First print.png');
  const bytes = await readFile(await file.path());
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([800, 360]);
  await page.locator('#theme').selectOption('mist');
  await expect(page.getByLabel('File name')).toHaveValue('First print');
  await expect(page.locator('#art circle')).toHaveCount(0);
  await expect(page.locator('.juno-btn').first()).toHaveCSS('border-radius', '999px');
  expect(failures).toEqual([]);
});

for (const [label, key, mode] of [
  ['Ink', 'ink', 'light'],
  ['Mist', 'mist', 'light'],
  ['Graphite', 'graphite', 'dark'],
  ['Orbit', 'orbit', 'dark'],
  ['Scaffold only', 'bare', 'light'],
]) {
  test(
    'download keeps preview choice for ' + label,
    async ({ page: gallery, context }, testInfo) => {
      await gallery.goto('/themes/showcase/starter.html');
      await gallery.locator('.preview-tools').getByText(label, { exact: true }).click();
      const url = await extract(gallery, testInfo);
      const { page, failures } = await fromDisk(gallery, context);
      for (const name of ['blank.html', 'settings/index.html', 'index.html']) {
        await page.goto(url(name));
        await expect(page.locator('html')).toHaveAttribute('data-juno-style', key);
        await expect(page.locator('html')).toHaveAttribute('data-juno-mode', mode);
        await expect
          .poll(() =>
            page
              .locator('link[data-theme]')
              .last()
              .evaluate((el) => el.disabled),
          )
          .toBe(key === 'bare');
        await expect(page.locator('main')).toHaveCSS('container-type', 'inline-size');
      }
      await expect(page.locator('#theme')).toHaveValue(key);
      await page.locator('#theme').selectOption('graphite');
      await expect(page.locator('.juno-btn').first()).toHaveCSS('border-radius', '6px');
      expect(failures).toEqual([]);
    },
  );
}

test('the downloaded mobile examples still work directly from disk', async ({
  page: gallery,
  context,
}, testInfo) => {
  await gallery.goto('/themes/showcase/starter.html');
  await gallery.locator('.preview-tools').getByText('Orbit', { exact: true }).click();
  const url = await extract(gallery, testInfo);
  const { page, failures } = await fromDisk(gallery, context);
  await page.setViewportSize({ width: 375, height: 768 });
  await page.goto(url('mobile/index.html'));
  await expect(page.locator('html')).toHaveAttribute('data-juno-style', 'orbit');
  await page.getByRole('navigation').getByText('Notes').click();
  await page.getByLabel('New note').fill('Meeting point');
  await page.getByLabel('New note').press('Enter');
  await expect(page.locator('#notes')).toContainText('Meeting point');
  await page.goto(url('photos/library.html'));
  await expect(page.locator('html')).toHaveAttribute('data-juno-style', 'orbit');
  await page.getByRole('link', { name: 'Tide line' }).click();
  await expect(page.locator('#title')).toHaveText('Tide line');
  await page.getByRole('button', { name: 'Back to Landscapes' }).click();
  await expect(page.getByRole('link', { name: 'Tide line' })).toBeVisible();
  // A visible link can arrive before the file font. Wait for the page to
  // finish using it before navigating again. Keep every request failure.
  const interLoaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].some(
      (face) => face.family.includes('Inter Variable') && face.status === 'loaded',
    );
  });
  expect(interLoaded).toBe(true);
  await page.goto(url('photos/index.html'));
  await expect(page.locator('html')).toHaveAttribute('data-juno-style', 'orbit');
  await expect(page.locator('#viewer')).toHaveCSS('scroll-snap-type', 'x mandatory');
  await page.getByRole('button', { name: 'View Tide line' }).click();
  await expect(page.locator('#title')).toHaveText('Tide line');
  await expect
    .poll(() =>
      page
        .locator('#viewer img')
        .nth(1)
        .evaluate((img) => img.naturalWidth),
    )
    .toBeGreaterThan(500);
  await page.locator('#info').click();
  await page.locator('#zoom').click();
  await expect(page.locator('#viewer img[data-zoomed]')).toBeVisible();
  await page.goto(url('photos/system.html'));
  await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('data-juno-style', 'orbit');
  await page.locator('#next').click();
  await expect(page.locator('#title')).toHaveText('Tide line');
  expect(failures).toEqual([]);
});
