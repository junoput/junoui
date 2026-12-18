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
