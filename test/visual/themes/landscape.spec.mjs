import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
const { devices, fit, landscapeCamera, safariCamera, systemInstall, statusColorTrial } = JSON.parse(
  readFileSync('docs/research/iphone.json', 'utf8'),
);
const phone = fit.find((r) => r.device === 'phone' && r.name === 'landscape');
const island = fit.find((r) => r.device === 'simulator' && r.name === 'landscape');
const safari = fit.find((r) => r.name === 'safariLandscape');
const upright = fit.find((r) => r.device === 'phone' && r.name === 'home');
const photos = '/themes/showcase/starter/photos/';
const flight = '/themes/showcase/starter/mobile/';

test.use({
  viewport: { width: 375, height: 812 },
  hasTouch: true,
  contextOptions: { reducedMotion: 'reduce' },
  serviceWorkers: 'block',
});

async function turn(page, { visible: [width, height], safe }, dir = 'ltr') {
  await page.setViewportSize({ width, height });
  await page.evaluate(
    async ({ dir, safe }) => {
      document.documentElement.dir = dir;
      ['top', 'right', 'bottom', 'left'].forEach((name, i) =>
        document.body.style.setProperty('--juno-safe-' + name, safe[i] + 'px'),
      );
      await document.fonts.ready;
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    },
    { dir, safe },
  );
  expect(
    await page.evaluate(() => [
      scrollX,
      scrollY,
      document.documentElement.scrollWidth,
      document.body.scrollWidth,
    ]),
  ).toEqual([0, 0, width, width]);
}

async function targets(page, selector, { visible: [width, height], safe: [t, r, b, l] }) {
  const list = await page.locator(selector).evaluateAll((nodes) =>
    nodes.map((node) => {
      const { left, top, width, height, right, bottom } = node.getBoundingClientRect();
      const hit = document.elementFromPoint(left + width / 2, top + height / 2);
      return {
        id: node.id || node.textContent.trim(),
        left,
        top,
        height,
        width,
        right,
        bottom,
        hit: node.contains(hit),
      };
    }),
  );
  for (const [i, box] of list.entries()) {
    expect(box.width, box.id).toBeGreaterThanOrEqual(44);
    expect(box.height, box.id).toBeGreaterThanOrEqual(44);
    expect(box.left, box.id).toBeGreaterThanOrEqual(l);
    expect(box.top, box.id).toBeGreaterThanOrEqual(t);
    expect(box.right, box.id).toBeLessThanOrEqual(width - r);
    expect(box.bottom, box.id).toBeLessThanOrEqual(height - b);
    expect(box.hit, box.id).toBe(true);
    for (const other of list.slice(i + 1))
      expect(
        box.left >= other.right ||
          box.right <= other.left ||
          box.top >= other.bottom ||
          box.bottom <= other.top,
        box.id + ' overlaps ' + other.id,
      ).toBeTruthy();
  }
  return list;
}

for (const file of ['index.html', 'system.html']) {
  test(
    'both photo rails preserve the active picture and hit areas on rotation — ' + file,
    async ({ page }) => {
      await page.goto(photos + file);
      await page.keyboard.press('End');
      await expect(page.locator('#title')).toHaveText('Pine forest');
      await page.locator('#heart').tap();
      const rail = page.locator('#strip');
      const group = page.locator('.controls');
      for (const sample of [phone, safari, island, { visible: [568, 236], safe: [0, 0, 0, 0] }]) {
        await turn(page, sample);
        const [width, height] = sample.visible;
        await expect(page.locator('#title')).toHaveText('Pine forest');
        await expect(page.locator('#heart')).toHaveAttribute('aria-pressed', 'true');
        await expect(rail).toHaveCSS('flex-direction', 'column');
        await expect(rail).toHaveCSS('touch-action', 'pan-y');
        await expect(group).toHaveCSS('flex-direction', 'column');
        expect(await group.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
        const viewer = await page.locator('#viewer').boundingBox();
        expect(viewer).toMatchObject({ x: 0, y: 0, width });
        // WebKit can round 100dvh down by one layout unit (1/64 CSS px).
        expect(viewer.height).toBeCloseTo(height, 1);
        await expect
          .poll(() => page.locator('#viewer').evaluate((e) => e.scrollLeft))
          .toBe(7 * width);
        const boxes = await targets(page, '#library,#add,.controls button', sample);
        expect(boxes).toHaveLength(7);
        expect(boxes.slice(2).every((b) => b.left > width / 2)).toBe(true);
        expect(boxes[0].left).toBe(boxes[1].left);
        expect(boxes[0].bottom).toBeLessThan(boxes[1].top);
        await expect(rail.locator('[aria-current]')).toBeInViewport({ ratio: 1 });
      }
      await turn(page, phone);
      await page.locator('#prev').tap();
      await expect(page.locator('#title')).toHaveText('Alpine valley');
      const before = await group.boundingBox();
      await page.locator('#info').tap();
      await page.locator('#zoom').tap();
      await expect(page.locator('#viewer [data-zoomed]')).toBeVisible();
      expect(await group.boundingBox()).toEqual(before);
      await page.locator('#fit').tap();
      await page.locator('#library').tap();
      await expect(page.locator('#grid')).toBeVisible();
      await targets(page, '#library,#add,.filters button', phone);
      await page.locator('#favorites').tap();
      await page.getByRole('button', { name: 'Open Pine forest' }).tap();
      await expect(page.locator('#title')).toHaveText('Pine forest');
      await turn(page, upright);
      await expect(group).toHaveCSS('flex-direction', 'row');
      await expect(rail).toHaveCSS('flex-direction', 'row');
      await expect(rail.locator('[aria-current]')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('#title')).toHaveText('Pine forest');
    },
  );
}

test('the library fits both rows between the rails with Safari bars expanded', async ({ page }) => {
  await page.goto(photos);
  await page.locator('#library').click();
  for (const sample of [phone, safari, island]) {
    await turn(page, sample);
    const boxes = await targets(page, '#library,#add,#grid button,.filters button', sample);
    expect(boxes).toHaveLength(12);
    expect(
      await page.locator('#grid').evaluate((grid) => grid.scrollHeight - grid.clientHeight),
    ).toBe(0);
  }
  await page.getByRole('button', { name: 'Open Pine forest' }).click();
  await expect(page.locator('#title')).toHaveText('Pine forest');
});

test('media controls mirror in RTL while the physical insets stay on the same side', async ({
  page,
}) => {
  await page.goto(photos);
  for (const settings of [
    { visible: [812, 375], safe: [0, 12, 20, 62] },
    { visible: [812, 375], safe: [0, 62, 20, 12] },
  ]) {
    await turn(page, settings, 'rtl');
    const boxes = await targets(page, '#library,#add,.controls button', settings);
    expect(boxes[0].left).toBeGreaterThan(406);
    expect(boxes.slice(2).every((b) => b.right < 406)).toBe(true);
  }
  await page.locator('#next').tap();
  await expect(page.locator('#title')).toHaveText('Tide line');
  await expect.poll(() => page.locator('#viewer').evaluate((e) => e.scrollLeft)).toBe(-812);
});

test('landscape keeps the route, times, trip details and tabs on screen', async ({ page }) => {
  await page.goto(flight);
  for (const sample of [phone, island, safari, { visible: [568, 320], safe: [0, 0, 0, 0] }]) {
    await turn(page, sample);
    const choices = await targets(page, 'nav a', sample);
    expect(choices).toHaveLength(3);
    expect(choices.every((choice) => choice.left === choices[0].left)).toBe(true);
    await expect(page.locator('.course')).toBeInViewport({ ratio: 1 });
    const a = await page.locator('.course').boundingBox(),
      b = await page.locator('.info').boundingBox();
    expect(a.x + a.width).toBeLessThan(b.x);
    await expect(page.locator('.times')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.info .next')).toBeInViewport({ ratio: 1 });
    expect(await page.locator('main').evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  }
  await turn(page, phone);
  await page.locator('nav a[href="#checklist"]').tap();
  await page.getByLabel('Collect checked bag').check();
  const main = page.locator('main');
  await expect.poll(() => main.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
  await page.locator('nav a[href="#notes"]').tap();
  await page.getByLabel('New note').fill('Landing');
  await turn(page, upright);
  await expect(page.getByLabel('New note')).toHaveValue('Landing');
  const row = await targets(page, 'nav a', upright);
  expect(row.every((r) => r.top === row[0].top)).toBe(true);
  await turn(page, island);
  await page.locator('nav a[href="#checklist"]').tap();
  await expect(page.getByLabel('Collect checked bag')).toBeChecked();
  await expect(page.locator('output')).toHaveText('2 of 4');
  await expect.poll(() => main.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
});

test('showing controls after a turn reveals the selected thumbnail', async ({ page }) => {
  await page.goto(photos);
  await page.getByRole('button', { name: 'Hide controls' }).click();
  await page.keyboard.press('End');
  await turn(page, phone);
  await expect(page.locator('footer')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('#title')).toHaveText('Pine forest');
  await expect(page.locator('#strip [aria-current]')).toBeInViewport({ ratio: 1 });
});

test('the phone preview changes orientation and profile without reloading either example', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/themes/showcase/landscape.html');
  const gallery = page.frameLocator('#photos');
  const log = page.frameLocator('#flight');
  const rotate = page.getByRole('button', { name: 'Rotate' });
  const output = page.locator('output');
  await expect(output).toContainText('812 × 375');
  await gallery.locator('#next').click();
  await expect(gallery.locator('#title')).toHaveText('Tide line');
  await rotate.click();
  await expect(output).toContainText('375 × 812');
  await expect(gallery.locator('#strip')).toHaveCSS('flex-direction', 'row');
  await page.getByLabel('Screen size').selectOption('island');
  await expect(output).toContainText('402 × 874');
  await expect(gallery.locator('body')).toHaveCSS('--juno-safe-top', '62px');
  await page.getByText('Flight log', { exact: true }).click();
  await expect(page.locator('#open')).toHaveAttribute('href', /starter\/mobile\/$/);
  await log.locator('nav a[href="#notes"]').click();
  await log.getByLabel('New note').fill('Carry on');
  await rotate.click();
  await expect(output).toContainText('874 × 402');
  await expect(log.locator('nav')).toHaveCSS('flex-direction', 'column');
  await expect(log.getByLabel('New note')).toHaveValue('Carry on');
  await page.getByText('Photos', { exact: true }).click();
  await expect(gallery.locator('#strip')).toHaveCSS('flex-direction', 'column');
  await expect(gallery.locator('#title')).toHaveText('Tide line');
  await expect(gallery.locator('body')).toHaveCSS('--juno-safe-left', '62px');
  await expect.poll(() => gallery.locator('#viewer').evaluate((e) => e.scrollLeft)).toBe(874);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 640 });
    await expect(page.locator('#device')).toBeInViewport({ ratio: 0.99 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

// Replay the installed 17 Pro observations. A half turn fires a change
// event without requiring a resize or unequal physical safe insets.
async function phoneAngles(page, legacy = false) {
  await page.addInitScript(
    ({ turn, legacy }) => {
      Object.defineProperty(navigator, 'standalone', { value: true });
      const screenData = new EventTarget();
      screenData.type = turn.screenType;
      screenData.angle = turn.screenAngle;
      Object.defineProperty(screen, 'orientation', { value: legacy ? undefined : screenData });
      Object.defineProperty(window, 'orientation', { value: turn.windowAngle, writable: true });
    },
    { turn: landscapeCamera.turns[0], legacy },
  );
}

async function flipTo(page, turn) {
  await page.evaluate(({ screenAngle, screenType, windowAngle }) => {
    window.orientation = windowAngle;
    if (screen.orientation) {
      screen.orientation.angle = screenAngle;
      screen.orientation.type = screenType;
      screen.orientation.dispatchEvent(new Event('change'));
    } else window.dispatchEvent(new Event('orientationchange'));
  }, turn);
}

test('a browser tab keeps physical safe areas when the reported angle is stale', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const orientation = Object.assign(new EventTarget(), { angle: 90, type: 'landscape-primary' });
    Object.defineProperty(screen, 'orientation', { value: orientation });
    Object.defineProperty(window, 'orientation', { value: 90, writable: true });
  });
  await page.goto(photos + '?actions=bottom');
  const stage = page.locator('body');
  // Even a host with a compact rail preference cannot trust the camera
  // side in this test. Preserve both physical insets through a half turn.
  await stage.evaluate((el) => el.style.setProperty('--juno-rail-inset', '16px'));
  // Replay the 874 × 296 tab at both physical camera positions. The
  // measured flip changed neither JS reading and delivered no event.
  await turn(page, safari);
  expect(safariCamera.layout).toEqual(safari.visible);
  for (const observation of [safariCamera.before, safariCamera.after]) {
    expect(await page.evaluate(() => [screen.orientation.angle, window.orientation])).toEqual([
      observation.screenAngle,
      observation.windowAngle,
    ]);
    await expect(stage).not.toHaveAttribute('data-juno-rail-edge', /.+/);
    const controls = await targets(
      page,
      '#library,#add,.controls button,#strip [aria-current]',
      safari,
    );
    for (const control of controls) {
      const space =
        observation.camera === 'left' ? control.left : safari.visible[0] - control.right;
      expect(space).toBeGreaterThanOrEqual(62);
    }
  }
  // A taller browser with a narrow-rail preference stays safe too.
  await turn(page, island);
  const safety = async () => {
    await expect(stage).not.toHaveAttribute('data-juno-rail-edge', /.+/);
    const thumb = page.locator('#strip');
    await expect
      .poll(async () => {
        const { x, width } = await thumb.boundingBox();
        return Math.min(x, island.visible[0] - x - width);
      })
      .toBe(80);
    await targets(page, '#library,#add,.controls button,#strip [aria-current]', island);
  };
  await safety();
  await page.evaluate(() => {
    window.orientation = -90;
    window.dispatchEvent(new Event('orientationchange'));
    screen.orientation.dispatchEvent(new Event('change'));
  });
  await safety();
});

test('tab placement follows a turn through portrait and pageshow without tightening either edge', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const orientation = Object.assign(new EventTarget(), { angle: 90, type: 'landscape-primary' });
    Object.defineProperty(screen, 'orientation', { value: orientation });
    Object.defineProperty(window, 'orientation', { value: 90, writable: true });
  });
  await page.route('**/starter/**/index.html*', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      'data-juno-auto-rail',
      'data-juno-auto-rail="placement"',
    );
    await route.fulfill({ response, body });
  });
  for (const [url, rail, buttons] of [
    [
      photos + 'index.html?actions=bottom',
      '#strip',
      '#library,#add,.controls button,#strip [aria-current]',
    ],
    [flight + 'index.html', 'footer nav', 'nav a'],
  ]) {
    await page.goto(url);
    const frame = page.locator('body');
    await frame.evaluate((el) => el.style.setProperty('--juno-rail-inset', '16px'));
    async function check(edge) {
      await expect(frame).toHaveAttribute('data-juno-rail-edge', edge);
      await expect(frame).toHaveAttribute('data-juno-rail-source', 'tab');
      const box = await page.locator(rail).boundingBox();
      const distance = edge === 'right' ? island.visible[0] - box.x - box.width : box.x;
      expect(distance).toBeGreaterThanOrEqual(62);
      expect(distance).toBeLessThan(110);
      await targets(page, buttons, island);
    }
    await turn(page, island);
    await check('right');
    await turn(page, upright);
    await expect(frame).not.toHaveAttribute('data-juno-rail-edge', /.+/);
    await expect(frame).not.toHaveAttribute('data-juno-rail-source', /.+/);
    await flipTo(page, landscapeCamera.turns[1]);
    await turn(page, island);
    await check('left');
    await page.evaluate(() => {
      screen.orientation.angle = window.orientation = 90;
      window.dispatchEvent(new Event('pageshow'));
    });
    await check('right');
    // Safari may leave the old angle after the hardware has moved. The
    // opposite side may now be obstructed, so both insets still apply.
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await check('right');
  }
});

test('conflicting installed angles restore the safe fallback until the readings agree', async ({
  page,
}) => {
  await phoneAngles(page);
  await page.goto(photos + '?actions=bottom');
  await turn(page, island);
  const body = page.locator('body');
  await expect(body).toHaveAttribute('data-juno-rail-edge', 'right');
  await page.evaluate(() => {
    window.orientation = -90;
    window.dispatchEvent(new Event('orientationchange'));
  });
  await expect(body).not.toHaveAttribute('data-juno-rail-edge', /.+/);
  await flipTo(page, landscapeCamera.turns[1]);
  await expect(body).toHaveAttribute('data-juno-rail-edge', 'left');
});

test('a direct half turn moves the photo rail and preserves the physical bottom action row', async ({
  page,
}) => {
  await phoneAngles(page);
  await page.goto(photos + 'index.html?actions=bottom');
  await page.locator('#next').click();
  await expect(page.locator('#title')).toHaveText('Tide line');
  const actions = page.locator('.controls');
  const selected = page.locator('#strip [aria-current]');
  for (const dir of ['ltr', 'rtl']) {
    await turn(page, island, dir);
    let last;
    for (const sample of landscapeCamera.turns) {
      await flipTo(page, sample);
      const right = sample.camera === 'left';
      await expect(page.locator('body')).toHaveAttribute(
        'data-juno-rail-edge',
        right ? 'right' : 'left',
      );
      await expect(actions).toHaveCSS('flex-direction', 'row');
      const boxes = await targets(
        page,
        '#library,#add,#strip [aria-current],.controls button',
        island,
      );
      const {
        visible: [width, height],
        safe: [, , bottom],
      } = island;
      for (const item of boxes.slice(0, 3)) expect(item.left > width / 2).toBe(right);
      await expect(selected).toBeInViewport({ ratio: 1 });
      const row = await actions.boundingBox();
      expect(row.x + row.width / 2).toBe(width / 2);
      expect(height - row.y - row.height).toBe(bottom + 8);
      if (last) expect(row).toEqual(last);
      last = row;
      await expect(page.locator('#title')).toHaveText('Tide line');
      await page.locator('#library').click();
      await targets(page, '#library,#add,.filters button,#grid button', island);
      await page.keyboard.press('Escape');
    }
  }
  await turn(page, upright);
  await expect(page.locator('body')).not.toHaveAttribute('data-juno-rail-edge', /.+/);
  await expect(page.locator('#strip')).toHaveCSS('flex-direction', 'row');
  await expect(page.locator('#title')).toHaveText('Tide line');
});

test('bottom actions are optional, keep 44px targets on short screens and survive reopening', async ({
  page,
}) => {
  await phoneAngles(page);
  await page.goto(photos);
  await turn(page, phone);
  const controls = page.locator('.controls');
  await expect(controls).toHaveCSS('flex-direction', 'column');
  await page.locator('#info').click();
  await page.getByText('Bottom actions in landscape').click();
  await page.getByRole('button', { name: 'Close details' }).click();
  await expect(controls).toHaveCSS('flex-direction', 'row');
  await page.reload();
  await expect(controls).toHaveCSS('flex-direction', 'row');
  for (const sample of [
    phone,
    safari,
    { visible: [568, 236], safe: [0, 0, 0, 0] },
    { visible: [480, 230], safe: [0, 44, 20, 44] },
  ]) {
    await turn(page, sample);
    await targets(page, '#library,#add,.controls button', sample);
    await expect(controls).toHaveCSS('flex-direction', 'row');
    expect(await controls.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  }
  await page.goto(photos + '?actions=side');
  await expect(controls).toHaveCSS('flex-direction', 'column');
});

test('legacy angles move flight and library navigation independently of text direction', async ({
  page,
}) => {
  await phoneAngles(page, true);
  for (const [url, selector] of [
    [flight, 'footer'],
    [photos + 'library.html', 'nav'],
  ]) {
    await page.goto(url);
    for (const dir of ['ltr', 'rtl']) {
      await turn(page, island, dir);
      for (const sample of landscapeCamera.turns) {
        await flipTo(page, sample);
        const rail = await page.locator(selector).boundingBox();
        expect(rail.x > island.visible[0] / 2).toBe(sample.camera === 'left');
        await targets(page, selector + ' a, ' + selector + ' button', island);
        if (selector === 'nav') {
          const title = await page.locator('h1').boundingBox();
          expect(title.x > island.visible[0] / 2).toBe(sample.camera === 'right');
        }
      }
    }
    await flipTo(page, { windowAngle: 0 });
    await expect(page.locator('body')).not.toHaveAttribute('data-juno-rail-edge', /.+/);
  }
});

test('the preview flips both phone profiles and switches layout without remounting the photo', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1170, height: 860 });
  await page.goto(photos + '../../landscape.html?phone=17');
  const gallery = page.frameLocator('#photos');
  await gallery.locator('#next').click();
  await expect(gallery.locator('#title')).toHaveText('Tide line');
  for (const profile of ['island', 'notch']) {
    await page.getByLabel('Screen size').selectOption(profile);
    for (const edge of ['right', 'left']) {
      await expect(gallery.locator('body')).toHaveAttribute('data-juno-rail-edge', edge);
      await expect(page.locator('output')).toContainText(
        edge === 'left' ? 'Camera right' : 'Camera left',
      );
      await page.getByRole('button', { name: 'Flip' }).click();
    }
  }
  await page.getByLabel('Landscape actions').selectOption('side');
  await expect(gallery.locator('.controls')).toHaveCSS('flex-direction', 'column');
  await page.getByLabel('Landscape actions').selectOption('bottom');
  await expect(gallery.locator('.controls')).toHaveCSS('flex-direction', 'row');
  await page.getByRole('button', { name: 'Rotate' }).click();
  await expect(page.getByRole('button', { name: 'Flip' })).toBeDisabled();
  await expect(gallery.locator('#title')).toHaveText('Tide line');
});

test('the status bar comparison moves the photo controls without reloading the viewer', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1180, height: 900 });
  await page.goto(photos + '../../landscape.html?orientation=portrait&status=system');
  const image = page.frameLocator('#photos');
  const bar = page.getByLabel('Portrait status bar');
  const read = () =>
    page.locator('#photos').evaluate((frame) => {
      const button = frame.contentDocument.getElementById('library').getBoundingClientRect();
      return {
        height: frame.contentWindow.innerHeight,
        strip: frame.offsetTop,
        top: frame.offsetTop + button.top,
      };
    });
  await expect(bar).toHaveValue('system');
  await expect(page.locator('#open')).toHaveAttribute(
    'href',
    /photos\/system\.html\?actions=bottom/,
  );
  await expect.poll(read).toEqual({ height: 768, strip: 44, top: 52 });
  await image.locator('#next').click();
  await expect(image.locator('#title')).toHaveText('Tide line');
  await bar.selectOption('edge');
  await expect.poll(read).toEqual({ height: 812, strip: 0, top: 76 });
  await expect(page.locator('#open')).toHaveAttribute('href', /photos\/\?actions=bottom/);
  await bar.selectOption('system');
  await page.getByLabel('Screen size').selectOption('island');
  const [, height] = systemInstall.freshIcon.visible;
  const strip = devices[systemInstall.device].screen[1] - height;
  await expect.poll(read).toEqual({ height, strip, top: strip + 8 });
  await expect(image.locator('body')).toHaveCSS('--juno-safe-top', '0px');
  const tint = await page.locator('.screen').evaluate((el) => getComputedStyle(el).backgroundColor);
  await image.locator('#next').click();
  await expect(image.locator('#title')).toHaveText('Cloud level');
  await expect(page.locator('.screen')).toHaveCSS('background-color', tint);
  const rgb = statusColorTrial.withInitialColor.match(/[a-f0-9]{2}/gi).map((v) => parseInt(v, 16));
  expect(tint).toBe('rgb(' + rgb.join(', ') + ')');
  await image.locator('#prev').click();
  await page.getByRole('button', { name: 'Rotate' }).click();
  await expect(bar).toBeHidden();
  await expect(page.getByLabel('Landscape actions')).toBeVisible();
  await expect.poll(read).toEqual({ height: 402, strip: 0, top: 8 });
  await expect(image.locator('#title')).toHaveText('Tide line');
  await page.getByRole('button', { name: 'Rotate' }).click();
  await expect(bar).toHaveValue('system');
  await expect.poll(read).toEqual({ height: 812, strip: 62, top: 70 });
  for (const [width, height] of [
    [390, 844],
    [375, 670],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('#device')).toBeInViewport({ ratio: 0.99 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test('a measured inset moves only the centred rail on the selected phone', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 890 });
  await page.goto(photos + '../../landscape.html?phone=17&inset=20');
  const inset = page.getByLabel('Rail spacing');
  const flip = page.getByRole('button', { name: 'Flip' });
  for (const id of ['photos', 'flight']) {
    if (id === 'flight') await page.getByText('Flight log', { exact: true }).click();
    const frame = page.frameLocator('#' + id);
    const rail = frame.locator(id === 'photos' ? '#strip' : 'nav');
    for (const gap of [20, 16, 'safe']) {
      await inset.selectOption(String(gap));
      const expected = gap === 'safe' ? (id === 'photos' ? 80 : 70) : gap;
      for (const edge of ['right', 'left']) {
        // A size container can finish layout on the frame after the attribute changes.
        await expect
          .poll(() =>
            rail.evaluate((el, edge) => {
              const box = el.getBoundingClientRect();
              return edge === 'left' ? box.left : innerWidth - box.right;
            }, edge),
          )
          .toBe(expected);
        const metrics = await rail.evaluate((el, edge) => {
          const rect = (node) => node.getBoundingClientRect();
          const gap = (box) => (edge === 'left' ? box.left : innerWidth - box.right);
          const inside = (node) => {
            const box = rect(node);
            return box.top >= rect(el).top && box.bottom <= rect(el).bottom;
          };
          const buttons = Array.from(el.querySelectorAll('button,a')).filter(inside);
          const hit = buttons.every((node) => {
            const { x, y, width, height } = rect(node);
            return (
              width >= 44 &&
              height >= 44 &&
              y >= 62 &&
              y + height <= innerHeight - 62 &&
              [0.12, 0.5, 0.88].every((f) =>
                node.contains(document.elementFromPoint(x + width * f, y + height / 2)),
              )
            );
          });
          const style = getComputedStyle(document.body);
          const physical = ['left', 'right', 'bottom'].map((k) =>
            style.getPropertyValue('--juno-safe-' + k),
          );
          const corners = Array.from(document.querySelectorAll('#library,#add'), (node) =>
            gap(rect(node)),
          );
          const actions = document.querySelector('.controls');
          return {
            physical,
            hit,
            count: buttons.length,
            corners,
            bottom: actions && innerHeight - rect(actions).bottom,
          };
        }, edge);
        expect(metrics.physical).toEqual(['62px', '62px', '20px']);
        expect(metrics.count).toBeGreaterThanOrEqual(3);
        expect(metrics.hit).toBe(true);
        if (id === 'photos') {
          expect(metrics.corners).toEqual([82, 82]);
          expect(metrics.bottom).toBe(28);
        }
        await flip.click();
      }
    }
  }
  await inset.selectOption('16');
  await page.getByLabel('Screen size').selectOption('notch');
  await expect(inset).toBeHidden();
  const frame = page.frameLocator('#flight');
  await expect(frame.locator('body')).toHaveCSS('--juno-rail-inset', '');
  await expect
    .poll(() =>
      frame.locator('nav').evaluate((el) => innerWidth - el.getBoundingClientRect().right),
    )
    .toBe(52);
});

test('a vertical swipe on thumbnails and a horizontal swipe on the photo stay independent', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Touch dispatch uses Chromium CDP.');
  await page.goto(photos);
  await turn(page, phone);
  const cdp = await page.context().newCDPSession(page);
  async function drag(x, y, dx, dy) {
    const touch = (type, point) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
    await touch('touchStart', { x, y });
    for (let step = 1; step <= 12; step++) {
      await touch('touchMove', { x: x + (dx * step) / 12, y: y + (dy * step) / 12 });
      await page.waitForTimeout(18);
    }
    await touch('touchEnd');
  }
  const rail = page.locator('#strip');
  const controls = await page.locator('.controls').boundingBox();
  const { x, y, height, width } = await rail.boundingBox();
  await drag(x + width / 2, y + height - 10, 0, 20 - height);
  await expect(rail.getByLabel('View Pine forest')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#title')).toHaveText('Matterhorn');
  await drag(664, 180, -521, -6);
  await expect.poll(() => page.locator('#viewer').evaluate((e) => e.scrollLeft)).toBe(812);
  await expect(page.locator('#title')).toHaveText('Tide line');
  await expect(rail.locator('[aria-current]')).toBeInViewport({ ratio: 1 });
  expect(await page.locator('.controls').boundingBox()).toEqual(controls);
  expect(await page.evaluate(() => [scrollX, scrollY, visualViewport.scale])).toEqual([0, 0, 1]);
});

test('a short landscape keyboard keeps the draft and all navigation reachable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const mock = Object.assign(new EventTarget(), { height: 375, offsetTop: 0, scale: 1 });
    Object.defineProperty(window, 'visualViewport', { value: mock, configurable: true });
  });
  await page.goto(flight + '#notes');
  await turn(page, phone);
  const note = page.getByLabel('New note');
  await note.fill('Bag at belt 04');
  const keyboard = (height, offsetTop) =>
    page.evaluate(
      ([height, offsetTop]) => {
        Object.assign(window.visualViewport, { height, offsetTop });
        window.visualViewport.dispatchEvent(new Event('resize'));
      },
      [height, offsetTop],
    );
  await keyboard(150, 32);
  await expect(page.locator('body')).toHaveAttribute('data-juno-keyboard', '');
  await expect(note).toBeFocused();
  await targets(page, 'nav a, #new-note input, #new-note button', {
    visible: [812, 182],
    safe: [32, 44, 0, 44],
  });
  expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0]);
  await keyboard(375, 0);
  await expect(page.locator('body')).not.toHaveAttribute('data-juno-keyboard', '');
  await expect(note).toHaveValue('Bag at belt 04');
  await targets(page, 'nav a, #new-note input, #new-note button', phone);
});

test('side navigation is opt-in and leaves a tall desktop alone', async ({ page, browser }) => {
  const desktop = await browser.newPage({
    viewport: { width: 1260, height: 800 },
    hasTouch: false,
    serviceWorkers: 'block',
  });
  try {
    await page.goto(flight);
    await desktop.goto(page.url());
    await expect(desktop.locator('nav')).toHaveCSS('flex-direction', 'row');
    await desktop.setViewportSize({ width: 812, height: 375 });
    await expect(desktop.locator('nav')).toHaveCSS('flex-direction', 'column');
    await desktop.locator('body').evaluate((el) => el.classList.remove('juno-frame--side-rail'));
    await expect(desktop.locator('nav')).toHaveCSS('flex-direction', 'row');
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(page.locator('nav')).toHaveCSS('flex-direction', 'column');
  } finally {
    await desktop.close();
  }
});

test('a plain screen can add or remove its side rail without a theme or scripts', async ({
  page,
  baseURL,
}) => {
  await page.setContent(`<!doctype html><html><head>
    <link rel="stylesheet" href="${baseURL}/dist/css/juno-scaffold.css"></head>
    <body class="juno-frame juno-frame--screen juno-frame--side-rail" style="--juno-frame-rail-width:108px">
      <main class="juno-frame__main">Workspace</main>
      <footer class="juno-frame__footer"><nav>
        <a href="#start">Start</a><button type="button">Choose</button>
      </nav></footer>
    </body></html>`);
  for (const dir of ['ltr', 'rtl']) {
    await turn(page, phone, dir);
    const buttons = await targets(page, 'nav a, nav button', phone);
    expect(buttons[0].left).toBe(buttons[1].left);
    const rail = await page.locator('footer').boundingBox();
    const main = await page.locator('main').boundingBox();
    expect(rail.width).toBe(108);
    expect(rail.x).toBe(dir === 'ltr' ? 44 : 812 - 44 - 108);
    expect(main.width).toBe(812 - 88 - 108);
    expect(main.x).toBe(dir === 'ltr' ? 44 + 108 : 44);
    await page.locator('footer').evaluate((e) => (e.hidden = true));
    expect(await page.locator('main').boundingBox()).toMatchObject({ x: 44, width: 812 - 88 });
    await page.locator('footer').evaluate((e) => (e.hidden = false));
  }
});
