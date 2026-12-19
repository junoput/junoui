import { test, expect } from '@playwright/test';
import { createRequire } from 'node:module';
import { PAGES } from './pages.mjs';

const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const examples = [
  ...PAGES,
  'landscape',
  'starter/index',
  'starter/blank',
  'starter/settings/index',
  'starter/guide',
  'device/fit/index',
  'starter/mobile/index',
  'starter/photos/library',
  'starter/photos/index',
  'starter/photos/system',
];

// Use both real pointer profiles. The phone check also stresses text sizing
// and reduced motion separately from the standard-size visual baselines.
for (const { width, mobile } of [
  { width: 1280, mobile: false },
  { width: 320, mobile: true },
]) {
  test.describe(`${width}px accessibility`, () => {
    test.use({
      viewport: { width, height: 900 },
      hasTouch: mobile,
      contextOptions: { reducedMotion: 'reduce' },
      colorScheme: mobile ? 'dark' : 'light',
    });
    for (const example of examples) {
      test(example, async ({ page }) => {
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('response', (r) => {
          if (r.status() >= 400) errors.push(r.url());
        });
        if (mobile) await page.addInitScript(() => localStorage.setItem('juno:themes:text', 'xl'));
        await page.goto(`/themes/showcase/${example}.html`);
        await page.evaluate(() => document.fonts.ready);
        for (const frame of page.frames()) {
          const layout = await frame.evaluate(() => {
            const root = document.documentElement;
            const seen = new Set();
            const duplicates = [];
            for (const { id } of document.querySelectorAll('[id]')) {
              if (seen.has(id)) duplicates.push(id);
              seen.add(id);
            }
            const missing = [...document.querySelectorAll('use[href^="#"]')]
              .map((use) => use.getAttribute('href').slice(1))
              .filter((id) => !seen.has(id));
            for (const attribute of [
              'aria-labelledby',
              'aria-describedby',
              'aria-controls',
              'for',
              'popovertarget',
              'data-open',
            ]) {
              for (const el of document.querySelectorAll('[' + attribute + ']')) {
                for (const id of el.getAttribute(attribute).trim().split(/\s+/)) {
                  if (id && !seen.has(id)) missing.push(attribute + '=' + id);
                }
              }
            }
            const hidden = [...document.querySelectorAll('[hidden]')]
              .filter((el) => el.getClientRects().length)
              .map((el) => el.className);
            return { overflow: root.scrollWidth - root.clientWidth, duplicates, missing, hidden };
          });
          expect(layout).toEqual({ overflow: 0, duplicates: [], missing: [], hidden: [] });
        }
        await page.addScriptTag({ path: axe });
        const violations = await page.evaluate(async () => {
          const report = await window.axe.run({
            resultTypes: ['violations'],
            runOnly: {
              type: 'tag',
              values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
            },
          });
          return report.violations.map(({ id, nodes }) => ({
            id,
            details: nodes.map(({ target, failureSummary }) => [target, failureSummary]),
          }));
        });
        expect(violations).toEqual([]);
        expect(errors).toEqual([]);
      });
    }
  });
}
