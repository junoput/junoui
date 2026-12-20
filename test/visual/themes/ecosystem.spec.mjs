import { test, expect } from '@playwright/test';

const settings = '/themes/showcase/starter/settings/';
const styles = ['ink', 'mist', 'graphite', 'orbit', 'bare'];

test.use({
  viewport: { width: 320, height: 568 },
  hasTouch: true,
  reducedMotion: 'reduce',
});

test('compact, RTL and enlarged layouts keep the controls reachable without page drift', async ({
  page,
}) => {
  await page.goto(settings);
  await page.evaluate(() => document.fonts.ready);
  const commands = page.locator('.commands');
  const save = page.locator('#save');
  const revert = page.locator('#revert');
  const first = await save.boundingBox();
  expect(first.y).toBe((await revert.boundingBox()).y);
  expect((await commands.boundingBox()).height).toBeLessThan(60);
  for (const [width, height, sideways] of [
    [320, 568, false],
    [812, 375, true],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate((landscape) => {
      const root = document.documentElement;
      root.dir = 'rtl';
      root.style.fontSize = '125%';
      root.setAttribute('data-juno-text', 'xl');
      for (const edge of ['left', 'right']) {
        root.style.setProperty('--juno-safe-' + edge, landscape ? '44px' : '0px');
      }
      root.style.setProperty('--juno-safe-bottom', landscape ? '20px' : '34px');
    }, sideways);
    for (const style of ['orbit', 'bare']) {
      await page.locator('#theme').selectOption(style);
      await page.locator('#name').fill('A very long album name with plenty of words');
      const before = await save.boundingBox();
      await page.locator('main').evaluate((el) => (el.scrollTop = el.scrollHeight));
      const after = await save.boundingBox();
      expect(after).toEqual(before);
      const metrics = await page.evaluate(() => ({
        page: [scrollX, scrollY, document.documentElement.scrollWidth - innerWidth],
        overflow: ['header', 'main', 'footer'].map((tag) => {
          const el = document.querySelector(tag);
          return el.scrollWidth - el.clientWidth;
        }),
      }));
      expect(metrics).toEqual({ page: [0, 0, 0], overflow: [0, 0, 0] });
      for (const selector of [
        '#theme',
        '#name',
        '.covers label',
        '.juno-switch',
        '#revert',
        '#save',
      ]) {
        for (const target of await page.locator(selector).all()) {
          await target.scrollIntoViewIfNeeded();
          const rect = await target.boundingBox();
          expect(rect.width, selector).toBeGreaterThanOrEqual(44);
          expect(rect.height, selector).toBeGreaterThanOrEqual(44);
          expect(rect.x, selector).toBeGreaterThanOrEqual(sideways ? 44 : 0);
          expect(rect.x + rect.width, selector).toBeLessThanOrEqual(
            width - (sideways ? 44 : 0) + 0.5,
          );
          await expect(target).toBeInViewport({ ratio: 0.95 });
        }
      }
    }
  }
});

test('the same draft and tab sequence survive styling, rotation and a return from the dialog', async ({
  page,
  browserName,
}) => {
  await page.goto(settings);
  const name = page.getByLabel('Album name');
  const picker = page.locator('#theme');
  await name.fill('Tide study');
  await page.locator('.covers label').nth(1).click();
  await page.locator('.juno-switch').click();
  await name.evaluate((input) => (window.editing = input));
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  const rail = () => page.locator('footer').evaluate((el) => getComputedStyle(el).containerName);
  const tabs = async () => {
    await picker.focus();
    const names = [];
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press(tab);
      names.push(
        await page.evaluate(() => document.activeElement.id || document.activeElement.name),
      );
    }
    return names;
  };
  const trail = await tabs();
  expect(trail).toEqual(['name', 'cover', 'count', 'revert', 'save']);
  for (const style of styles) {
    await picker.selectOption(style);
    await expect(name).toHaveValue('Tide study');
    expect(await name.evaluate((el) => window.editing === el)).toBe(true);
    await expect(page.getByRole('radio', { name: 'Ocean waves' })).toBeChecked();
    await expect(page.getByRole('switch')).not.toBeChecked();
    await expect(page.locator('#count')).toBeHidden();
    await expect(page.locator('#preview')).toHaveAttribute('src', /waves\.jpg$/);
    expect(await tabs()).toEqual(trail);
    await page.setViewportSize({ width: 812, height: 375 });
    await expect.poll(rail).toBe('juno-rail');
    await expect(page.locator('#save')).toBeFocused();
    await page.setViewportSize({ width: 320, height: 568 });
    await expect.poll(rail).not.toBe('juno-rail');
    await page.getByRole('button', { name: 'Revert' }).click();
    await expect(page.getByRole('button', { name: 'Keep editing' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.locator('#revert')).toBeFocused();
  }

  await page.locator('#save').click();
  await expect(page.getByRole('status')).toHaveText('Saved on this device');
  await page.reload();
  await expect(name).toHaveValue('Tide study');
  await expect(page.getByRole('switch')).not.toBeChecked();
  await name.fill('Discard me');
  await page.locator('#revert').click();
  await page.getByRole('button', { name: 'Discard', exact: true }).click();
  await expect(name).toHaveValue('Tide study');
  await expect(page.locator('#revert')).toBeFocused();
  await expect(page.locator('#save')).toBeDisabled();
});

test('validation, unavailable storage and retry keep the draft in every theme', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const store = Storage.prototype.setItem;
    let fail = true;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'junoui.demo.album.v1') {
        fail = !fail;
        if (!fail) throw new Error('Storage unavailable');
      }
      return store.call(this, key, value);
    };
  });
  await page.goto(settings);
  const name = page.getByLabel('Album name');
  const status = page.getByRole('status');
  for (const style of styles) {
    await page.locator('#theme').selectOption(style);
    await name.fill('  ');
    await page.locator('#save').click();
    await expect(name).toBeFocused();
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#name-error')).toBeVisible();
    await name.fill('Photo ' + style);
    await expect(page.locator('#name-error')).toBeHidden();
    await name.press('Enter');
    await expect(status).toHaveText('Save failed. Try again.');
    await expect(name).toHaveValue('Photo ' + style);
    await page.locator('#save').click();
    await expect(status).toHaveText('Saved on this device');
  }
});

test('keyboard validation keeps the field and message inside the settings pane', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const view = Object.assign(new EventTarget(), { height: 568, offsetTop: 0, scale: 1 });
    Object.defineProperty(window, 'visualViewport', { value: view, configurable: true });
  });
  const settle = () =>
    page.evaluate(async () => {
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    });
  for (const [style, last, open, lines] of [
    ['ink', false, false, 1],
    ['orbit', true, false, 3],
    ['bare', true, true, 2],
    ['mist', false, true, 30],
  ]) {
    await page.goto(settings);
    await page.locator('#theme').selectOption(style);
    await page.evaluate(() => document.fonts.ready);
    const field = page.locator('#name');
    const pane = page.locator('main');
    await field.evaluate(
      (input, { last, lines }) => {
        if (last) input.form.append(input.closest('.juno-field'));
        const message = document.getElementById(input.dataset.error);
        if (lines > 1) message.textContent = 'Choose a different album name. '.repeat(lines);
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus({ preventScroll: true });
      },
      { last, lines },
    );
    const submit = () => field.evaluate((el) => el.form.requestSubmit());
    if (!open) await submit();
    await page.evaluate(() => {
      Object.assign(visualViewport, { height: 280, offsetTop: 35 });
      visualViewport.dispatchEvent(new Event('resize'));
    });
    await settle();
    if (open) {
      // The field is already focused. A validation failure fires no new focusin.
      await submit();
      await settle();
    }
    const bounds = await pane.boundingBox();
    const box = await field.boundingBox();
    const message = await page.locator('#name-error').boundingBox();
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute('aria-describedby', 'name-error');
    expect(bounds.y).toBeGreaterThanOrEqual(35);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(315);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.y, style).toBeGreaterThanOrEqual(bounds.y);
    expect(box.y + box.height, style).toBeLessThanOrEqual(bounds.y + bounds.height);
    if (lines < 30) {
      expect(message.y, style).toBeGreaterThanOrEqual(box.y + box.height);
      expect(message.y + message.height, style).toBeLessThanOrEqual(bounds.y + bounds.height);
    } else {
      expect(message.height).toBeGreaterThan(bounds.height);
    }
    // Reading another line must survive both viewport panning and the delayed
    // WebKit geometry check. The form remains editable after a manual scroll.
    await pane.evaluate((el) => {
      el.scrollTop = 0;
      visualViewport.offsetTop = 40;
      visualViewport.dispatchEvent(new Event('scroll'));
    });
    await settle();
    if (style === 'ink') await page.waitForTimeout(450);
    expect(await pane.evaluate((el) => el.scrollTop)).toBe(0);
    expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0]);
    await submit();
    await settle();
    expect(await pane.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    await field.fill('New title');
    await expect(page.locator('#name-error')).toBeHidden();
  }
});

test('Enter focuses the next invalid field before a native document scroll settles', async ({
  page,
}) => {
  // Use the real starter handler in a normal-flow form with two text fields.
  await page.goto('/dist/js/visual-viewport.js');
  await page.setContent(`<!doctype html><html lang="en"><head>
    <style>
      body { margin:0; min-height:1000px }
      input { display:block; box-sizing:border-box; font-size:16px; height:44px; margin:0 }
      form { padding-top:60px }
      #album { margin-top:182.578125px }
      #issue { padding-top:5px; line-height:19.3px }
    </style></head><body>
    <form>
      <input id="collection" aria-label="Collection">
      <div data-juno-reveal="document">
        <input id="album" aria-label="Album name" data-error="issue" required>
        <div id="issue" hidden>Enter an album name.</div>
      </div>
      <button id="save" type="submit">Save</button>
      <button id="revert" type="button">Revert</button>
      <p role="status"></p>
    </form><dialog></dialog></body></html>`);
  await page.addScriptTag({ url: settings + 'form.js' });
  await page.evaluate(async () => {
    const viewport = Object.assign(new EventTarget(), { height: 280, offsetTop: 35, scale: 1 });
    Object.defineProperty(window, 'visualViewport', { value: viewport, configurable: true });
    const { bindViewport } = await import('/dist/js/visual-viewport.js');
    window.release = bindViewport(document.documentElement, { revealFocus: true });
    const form = document.querySelector('form');
    const field = document.getElementById('album');
    bindSettingsForm(form, {
      read: () => ({ collection: form.elements.collection.value, album: field.value }),
      preview() {},
    });
    window.signals = [];
    form.addEventListener('juno-reveal', (event) => window.signals.push(event.target.id));
    form.addEventListener(
      'submit',
      () => {
        window.immediate = document.activeElement.id;
        // Replay the 3px focus scroll reported in WebKit between measurement
        // and reveal. The input and its error should then move up another 37px.
        requestAnimationFrame(() => window.scrollBy({ top: 3, behavior: 'instant' }));
      },
      { once: true },
    );
  });
  const collection = page.getByLabel('Collection');
  await collection.fill('Field notes');
  await collection.press('Enter');
  await page.evaluate(async () => {
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
  });
  expect(await page.evaluate(() => window.immediate)).toBe('album');
  await expect(page.getByLabel('Album name')).toBeFocused();
  await expect(page.getByLabel('Album name')).toHaveAttribute('aria-describedby', 'issue');
  const message = await page.locator('#issue').boundingBox();
  expect(message.y + message.height).toBeLessThanOrEqual(315);
  expect(message.y + message.height).toBeCloseTo(314.875, 1);
  expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 40]);
  await page.evaluate(async () => {
    scrollTo(0, 0);
    visualViewport.dispatchEvent(new Event('scroll'));
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
  });
  expect(await page.evaluate(() => scrollY)).toBe(0);
  // An edit or a new focus before the next frame retires the previous request.
  await page.evaluate(async () => {
    const field = document.getElementById('album');
    field.form.requestSubmit();
    field.value = 'New name';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(requestAnimationFrame);
    field.value = '';
    field.form.requestSubmit();
    document.getElementById('collection').focus();
    await new Promise(requestAnimationFrame);
    window.release();
  });
  expect(await page.evaluate(() => window.signals)).toEqual(['album']);
});

test('an in-flight save is unique and a newer edit stays dirty', async ({ page }) => {
  await page.route('**/settings/app.js', async (route) => {
    // Substitute a slow app adapter, leaving the interaction example intact.
    await route.fulfill({
      contentType: 'text/javascript',
      body: `const field = document.querySelector('#name');
      window.requests = [];
      bindSettingsForm(document.querySelector('#settings'), {
        read: () => ({ album: field.value }),
        restore: (values) => { field.value = values.album },
        preview() {},
        save: (values) => new Promise(resolve => {
          window.requests.push(values.album);
          window.finish = resolve;
        })
      });`,
    });
  });
  await page.goto(settings);
  const name = page.locator('#name');
  await name.fill('First');
  await name.press('Enter');
  const save = page.getByRole('button', { name: 'Save' });
  await expect(save).toHaveAttribute('aria-busy', 'true');
  await expect(page.getByRole('status')).toHaveText('Saving…');
  await name.fill('Second');
  await name.press('Enter');
  await page.evaluate(() => {
    document.getElementById('settings').requestSubmit();
    window.finish();
  });
  expect(await page.evaluate(() => window.requests)).toEqual(['First']);
  await expect(save).toHaveAttribute('aria-busy', 'false');
  await expect(save).toBeEnabled();
  await expect(name).toHaveValue('Second');
  await expect(page.getByRole('status')).toHaveText('Unsaved changes');
  await page.locator('#revert').click();
  await page.getByRole('button', { name: 'Discard', exact: true }).click();
  await expect(name).toHaveValue('First');
});
