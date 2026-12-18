import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('one export form state across all four styles and real file types', async ({ page }) => {
  await page.goto('/themes/showcase/styles.html');
  const looks = page.locator('.look');
  await expect(looks).toHaveCount(4);
  await looks.nth(0).getByText('1×').click();
  await expect(page.locator('output')).toHaveText(Array(4).fill('800 × 360'));
  await looks.nth(2).getByText('Show sun').click();
  await expect(page.locator('.artwork circle')).toHaveCount(0);
  const pathBefore = await page.locator('.artwork path').first().getAttribute('d');
  await looks.nth(1).getByRole('button', { name: 'Generate new landscape' }).click();
  for (const [index, type] of ['PNG', 'JPG', 'SVG', 'PNG'].entries()) {
    const look = looks.nth(index);
    await expect(look.locator('.artwork path').first()).not.toHaveAttribute('d', pathBefore);
    await look.getByText(type, { exact: true }).click();
    await expect(page.locator('input[name="format"]:checked')).toHaveCount(4);
    const pending = page.waitForEvent('download');
    await look.getByRole('button', { name: 'Download', exact: true }).click();
    const download = await pending;
    const bytes = await readFile(await download.path());
    if (type === 'PNG') {
      expect(bytes.toString('ascii', 1, 4)).toBe('PNG');
      expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([800, 360]);
    } else if (type === 'JPG') {
      expect(bytes.readUInt16BE(0)).toBe(0xffd8);
    } else {
      expect(bytes.toString()).toMatch(/^<svg .*width="800" height="360"/);
      expect(bytes.toString()).not.toContain('<circle');
    }
  }
});
