import { test, expect } from '@playwright/test';

test('gallery styles stay inside an existing viewer and leave the host controls alone', async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.setContent(`<!doctype html><html lang="en"><head><style>
   body{margin:0;background:rgb(240,240,240)}
   </style></head><body>
   <header>Host</header>
   <section class="juno-gallery">
     <header><h1>Inside</h1></header>
     <main><div id="viewer"><button>Photo</button></div></main>
   </section></body></html>`);
  await page.addStyleTag({ url: baseURL + '/dist/themes/css/juno-gallery.css' });
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(240, 240, 240)');
  await expect(page.locator('body > header')).toHaveCSS('display', 'block');
  await expect(page.locator('section header')).toHaveCSS('display', 'grid');
  await expect(page.locator('section')).toHaveCSS('background-color', 'rgb(16, 17, 20)');
  await expect(page.getByRole('button')).toHaveCSS('overflow', 'hidden');
});

test('an embedded gallery moves its rail on a half turn and leaves actions at the bottom', async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 874, height: 402 });
  await page.setContent(`<!doctype html><html lang="en"><body style="margin:0">
    <header><h1>Host</h1></header>
    <section class="juno-gallery juno-frame juno-frame--screen juno-frame--bleed juno-frame--side-rail"
      style="--juno-safe-left:62px;--juno-safe-right:62px;--juno-safe-bottom:20px;--juno-rail-inset:20px">
      <header class="juno-frame__header">
        <button class="tool" id="library">Grid</button>
        <h1>Peak</h1>
        <button class="tool" id="add">Add</button>
      </header>
      <main class="juno-frame__main"><div id="viewer"></div></main>
      <footer class="juno-frame__footer">
        <nav id="strip"><button>1</button><button>2</button></nav>
        <div class="controls" data-juno-bottom-actions>
          <button class="tool">Save</button><button class="tool">Next</button>
        </div>
      </footer>
    </section></body></html>`);
  await page.addStyleTag({ url: baseURL + '/dist/css/juno-scaffold.css' });
  await page.addStyleTag({ url: baseURL + '/dist/themes/css/juno-gallery.css' });
  const gallery = page.locator('.juno-gallery');
  for (const dir of ['ltr', 'rtl']) {
    for (const edge of ['right', 'left']) {
      await gallery.evaluate(
        (node, [dir, edge]) => {
          node.dir = dir;
          node.dataset.junoRailEdge = edge;
        },
        [dir, edge],
      );
      for (const [selector, inset] of [
        ['#strip', 20],
        ['#library', 82],
        ['#add', 82],
      ]) {
        const box = await gallery.locator(selector).boundingBox();
        expect(edge === 'left' ? box.x : 874 - box.x - box.width, selector).toBeCloseTo(inset, 0);
      }
      const actions = await gallery.locator('.controls').boundingBox();
      expect(actions.x + actions.width / 2).toBeCloseTo(437, 0);
      expect(402 - actions.y - actions.height).toBeCloseTo(28, 0);
      await expect(gallery.locator('.controls')).toHaveCSS('flex-direction', 'row');
      await expect(page.locator('body > header')).toHaveCSS('display', 'block');
      await expect(page.locator('body > header h1')).toHaveCSS('grid-column-start', 'auto');
    }
  }
  await gallery
    .locator('.controls')
    .evaluate((node) => node.removeAttribute('data-juno-bottom-actions'));
  await expect(gallery.locator('.controls')).toHaveCSS('flex-direction', 'column');
});
