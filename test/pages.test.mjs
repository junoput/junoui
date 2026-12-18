import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { buildPages } from '../scripts/build-pages.mjs';

test('both showcases can load their assets and browser imports on Pages under a subpath', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'junoui-pages-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  buildPages(dir);
  const base = new URL('https://example.test/junoui/');
  const links = /\b(?:src|href)="([^"]+)"/g;
  const imports = /^\s*import\s+(?:[^;'"]+\s+from\s+)?['"](\.[^'"]+)['"]/gm;
  const missing = [];
  let checked = 0;
  for (const file of readdirSync(dir, { recursive: true })) {
    const refs = file.endsWith('.html') ? links : /\.m?js$/.test(file) ? imports : null;
    if (!refs) continue;
    const url = new URL(file.split(sep).join('/'), base);
    for (const [, ref] of readFileSync(join(dir, file), 'utf8').matchAll(refs)) {
      if (ref.startsWith('#')) continue;
      const resolved = new URL(ref, url);
      if (resolved.origin !== base.origin) continue;
      const path = resolved.pathname;
      checked++;
      if (
        !path.startsWith(base.pathname) ||
        !existsSync(
          join(dir, path.slice(base.pathname.length), path.endsWith('/') ? 'index.html' : ''),
        )
      )
        missing.push(file + ' -> ' + ref);
    }
  }
  assert.ok(checked > 100, 'expected pages from both showcases');
  assert.deepEqual(missing, []);
  assert.ok(existsSync(join(dir, 'themes/showcase/index.html')));
  assert.ok(existsSync(join(dir, 'showcase/index.html')));
});
