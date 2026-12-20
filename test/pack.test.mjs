// Package-contents test. Asserts the npm tarball ships what consumers need
// and leaks nothing that belongs to the repo only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const MUST_SHIP = [
  'dist/css/juno.css',
  'dist/css/juno-scaffold.css',
  'dist/themes/css/juno-scoped.css',
  'dist/themes/icons/LICENSE.txt',
  'dist/themes/fonts/Inter-LICENSE',
  'dist/js/viewport.js',
  'dist/js/rail-edge.js',
  'dist/js/rail-edge.d.ts',
  'dist/js/visual-viewport.js',
  'dist/js/visual-viewport.d.ts',
  'dist/junoui-starter.zip',
  'dist/css/juno-tokens.css',
  'dist/css/juno-fonts.css',
  'dist/js/tokens.js',
  'dist/js/tokens.d.ts',
  'dist/json/tokens.json',
  'dist/scss/_juno-tokens.scss',
  'dist/android/colors.xml',
  'dist/ios/JunoTokens.swift',
  'dist/flutter/juno_tokens.dart',
  'dist/icons/juno-icons.svg',
  // all four faces, by name — `.some()` over a loose glob was satisfied by
  // any ONE surviving, so a packaging glob that dropped 3 of 4 (breaking
  // bold and mono for every consumer) still passed (20260914-096).
  'dist/fonts/b612-400.woff2',
  'dist/fonts/b612-700.woff2',
  'dist/fonts/b612-mono-400.woff2',
  'dist/fonts/b612-mono-700.woff2',
  'src/css/base.css',
  // docs ship so the paths README + the CSS comments point at (e.g.
  // docs/layout.md#app-shell) resolve inside node_modules for consumers.
  'docs/layout.md',
  'docs/accessibility.md',
  'docs/components/README.md',
  'docs/components/icon-loader.md',
  'docs/tokens-reference.md',
  'README.md',
  'package.json',
];

const MUST_NOT_SHIP = [/^test\//, /^showcase\//, /^design\//, /^scripts\//, /^\.changeset\//];

test('npm tarball ships the right files', () => {
  // --ignore-scripts: skip `prepare` (dist is already built by `npm test`,
  // and its stdout would corrupt the --json output)
  const out = execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
    encoding: 'utf8',
  });
  const files = JSON.parse(out)[0].files.map((f) => f.path);
  for (const f of MUST_SHIP) {
    assert.ok(files.includes(f), `tarball missing ${f}`);
  }
  const leaked = files.filter((f) => MUST_NOT_SHIP.some((re) => re.test(f)));
  assert.deepEqual(leaked, [], `repo-only files leaked into tarball: ${leaked.join(', ')}`);
});
