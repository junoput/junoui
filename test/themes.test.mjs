// Keep theme assertions separate from the default package’s token contract.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { posix as path } from 'node:path';
import { ZipReader, Uint8ArrayReader, TextWriter } from '@zip.js/zip.js';
import { getTokens, TOKENS, CORE } from '@junoput01/junoui/themes/tokens';
import { contrastRatio } from '../scripts/color.mjs';
import { deviceFile } from '../themes/scripts/phone.mjs';
const PALETTES = ['mono', 'standard', 'colorblind', 'soft', 'flight'];
const MODES = ['dark', 'light'];
const ROLES = [
  'nominal',
  'active',
  'target',
  'caution',
  'warning',
  'data',
  'data-dim',
  'label',
  'muted',
  'border',
  'border-strong',
  's0',
  's1',
  's2',
  's3',
];

test('JS token model has full palette × mode × role coverage', () => {
  for (const p of PALETTES) {
    for (const m of MODES) {
      for (const role of ROLES) {
        assert.ok(TOKENS[p][m][role], `TOKENS.${p}.${m}.${role} missing`);
      }
    }
  }
  assert.equal(getTokens('colorblind', 'light').warning, '#BA4300');
  assert.equal(CORE.space['16'], '16px');
  assert.equal(CORE.bp['2xl'], '1536px');
});

test('the default palette is monochrome and remains legible on all surfaces', () => {
  for (const mode of MODES) {
    assert.deepEqual(getTokens(undefined, mode), TOKENS.mono[mode]);
    for (const value of Object.values(TOKENS.mono[mode])) {
      assert.match(value, /^#([a-f\d]{2})\1\1$/i);
    }
  }
});

test('normal text, status labels and essential outlines meet contrast thresholds', () => {
  for (const palette of PALETTES) {
    for (const mode of MODES) {
      const colors = TOKENS[palette][mode];
      for (const surface of ['s0', 's1', 's2', 's3']) {
        for (const role of [
          'data',
          'label',
          'muted',
          'active',
          'target',
          'nominal',
          'warning',
          'caution',
          'border-strong',
        ]) {
          const minimum = role === 'border-strong' ? 3 : 4.5;
          const ratio = contrastRatio(colors[role], colors[surface]);
          assert.ok(
            ratio >= minimum,
            [palette, mode, role, 'on', surface, ratio, '<', minimum].join(' '),
          );
        }
      }
    }
  }
});

test('the standalone scaffold only owns layout', () => {
  const source = readFileSync('themes/src/css/scaffold.css', 'utf8');
  assert.equal(source, readFileSync('dist/css/juno-scaffold.css', 'utf8'));
  const properties = [...source.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]);
  assert.deepEqual(
    new Set(properties),
    new Set([
      '--juno-frame-width',
      '--juno-frame-rail-width',
      '--juno-rail-inset',
      '--juno-hit-inset',
      '--juno-frame-gap',
      '--juno-tools-width',
      '--juno-safe-top',
      '--juno-safe-right',
      '--juno-safe-bottom',
      '--juno-safe-left',
      '--juno-viewport-height',
      '--juno-viewport-offset',
      '--juno-frame-bottom',
      '--juno-frame-top',
      '--juno-status-clearance',
    ]),
  );
  assert.doesNotMatch(
    source,
    /\b(?:background|color|border|shadow|font|animation|transition)(?:-[a-z]+)*\s*:|@import|url\(/,
  );
  assert.doesNotMatch(readFileSync('dist/themes/css/juno.css', 'utf8'), /\.juno-frame\b/);
  assert.doesNotMatch(readFileSync('dist/css/juno.css', 'utf8'), /\.juno-frame\b/);
});

const apps = [
  ['device/fit/index.html', true],
  ['starter/mobile/index.html', false],
  ['starter/photos/index.html', true],
  ['starter/photos/system.html', false],
];

test('the temporary phone preview is limited to the explicit demo files under one link', () => {
  const prefix = '/junoui-test/';
  const file = (url) => deviceFile(url, prefix);
  const path = 'showcase/starter/photos/';
  assert.equal(file(prefix + path), path + 'index.html');
  assert.equal(file(prefix + path + 'system.html?checked=true'), path + 'system.html');
  for (const name of ['library.html', 'library.js', 'library-layout.css', 'library-theme.css'])
    assert.equal(file(prefix + path + name), path + name);
  for (const invalid of [
    '/' + path,
    '/another/' + path,
    '/junoui-test-extra/' + path,
    prefix + path + '../mobile/index.html',
    prefix + path + '%2E%2E/mobile/index.html',
    prefix + 'README.md',
    prefix + '.git/config',
    prefix + 'docs/research/iphone.json',
    prefix + 'package.json',
    prefix + 'dist/js/tokens.js',
    prefix + path + 'images/unknown.jpg',
  ]) {
    assert.equal(file(invalid), undefined, invalid);
  }
});

test('Clock test isolates the system status bar on a static page', () => {
  const prefix = '/junoui-test/';
  const dir = 'showcase/device/clock/';
  const file = deviceFile(prefix + dir, prefix);
  assert.equal(file, dir + 'index.html');
  assert.equal(deviceFile(prefix + dir + 'manifest.webmanifest', prefix), undefined);
  const html = readFileSync('themes/' + file, 'utf8');
  assert.match(html, /<h1>Clock test<\/h1>/);
  assert.match(html, /name="apple-mobile-web-app-capable" content="yes"/);
  assert.match(html, /name="viewport" content="[^"]*viewport-fit=cover/);
  assert.doesNotMatch(
    html,
    /apple-mobile-web-app-status-bar-style|<(?:script|link)\b|@import|url\(/i,
  );
});

for (const [entry, translucent] of apps) {
  test(entry + ' has an installable launch path, safe controls and the intended status bar', () => {
    const prefix = '/junoui-test/';
    const base = 'https://gallery.example' + prefix + 'showcase/' + entry;
    function asset(relative) {
      const url = new URL(relative, base);
      assert.equal(url.origin, 'https://gallery.example');
      const path = deviceFile(url.pathname + url.search, prefix);
      assert.ok(path, 'Missing preview asset ' + url.pathname);
      return 'themes/' + path;
    }
    const path = asset(base);
    const html = readFileSync(path, 'utf8');
    assert.match(html, /name="viewport" content="[^"]*width=device-width[^"]*viewport-fit=cover/);
    assert.doesNotMatch(html, /maximum-scale|user-scalable|minimum-scale/);
    assert.equal(html.includes('name="apple-mobile-web-app-status-bar-style"'), translucent);
    assert.equal(html.includes('content="black-translucent"'), translucent);
    for (const [, link] of html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^"]+)"/g)) {
      assert.ok(readFileSync(asset(link)).length > 0);
    }
    const manifest = JSON.parse(
      readFileSync(asset(html.match(/rel="manifest" href="([^"]+)"/)[1])),
    );
    assert.equal(manifest.display, 'standalone');
    assert.equal(manifest.scope, './');
    assert.equal(asset(manifest.start_url), path);
    assert.equal(manifest.orientation, 'any');
    assert.equal(asset(manifest.id), path);
    const icons = manifest.icons.concat({
      src: html.match(/rel="apple-touch-icon" href="([^"]+)"/)[1],
      sizes: '180x180',
    });
    for (const { src, sizes } of icons) {
      const bytes = readFileSync(asset(src));
      assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a');
      assert.equal(bytes.readUInt32BE(16) + 'x' + bytes.readUInt32BE(20), sizes);
    }
    if (!entry.startsWith('starter/')) return;
    assert.match(html, /<body class="[^"]*\bjuno-frame--side-rail\b/);
    const worker = readFileSync(asset('sw.js'), 'utf8');
    const cached = [...worker.matchAll(/['"](\.[^'"]+)['"]/g)].map(([, file]) => asset(file));
    assert.ok(cached.includes(path));
    for (const name of cached) {
      assert.ok(readFileSync(name).length > 0);
    }
  });
}

test('the starter contains local assets, permissions and the shipping viewport code', async () => {
  const archive = new ZipReader(new Uint8ArrayReader(readFileSync('dist/junoui-starter.zip')));
  try {
    const entries = await archive.getEntries();
    const files = new Map(entries.map((e) => [e.filename, e]));
    const read = async (name) => files.get(name).getData(new TextWriter());
    assert.equal(files.size, entries.length);
    for (const name of [
      'index.html',
      'blank.html',
      'guide.html',
      'guide.css',
      'settings/index.html',
      'settings/layout.css',
      'settings/theme.css',
      'settings/form.js',
      'settings/app.js',
      'photos/index.html',
      'photos/system.html',
      'photos/library.html',
      'mobile/index.html',
      'photos/CREDITS.md',
      'theme/Phosphor-LICENSE.txt',
      'theme/fonts/Inter-LICENSE',
      'theme/fonts/LICENSE',
    ]) {
      assert.ok(files.get(name)?.uncompressedSize > 0, name);
    }
    for (const name of [
      'viewport.js',
      'visual-viewport.js',
      'visual-viewport.d.ts',
      'rail-edge.js',
      'rail-edge.d.ts',
    ]) {
      assert.equal(await read(name), readFileSync('dist/js/' + name, 'utf8'));
    }
    assert.equal(await read('scaffold.css'), readFileSync('dist/css/juno-scaffold.css', 'utf8'));
    for (const name of [
      'photos/app.js',
      'photos/layout.css',
      'photos/rail.css',
      'photos/theme.css',
      'photos/library-layout.css',
      'photos/library-theme.css',
      'photos/library.js',
    ]) {
      assert.equal(await read(name), readFileSync('themes/showcase/starter/' + name, 'utf8'));
    }
    for (const name of [
      'photos/index.html',
      'photos/system.html',
      'photos/library.html',
      'mobile/index.html',
    ]) {
      assert.match(await read(name), /<html [^>]*data-juno-instant-layout="subtree"/, name);
    }
    assert.match(await read('rail.js'), /import\('\.\/rail-edge\.js'\)/);
    for (const app of ['mobile', 'photos']) {
      assert.ok((await read(app + '/sw.js')).includes("'../rail-edge.js'"));
    }
    for (const name of files.keys()) {
      assert.ok(!name.startsWith('/') && !name.split('/').includes('..'), name);
      const pattern = name.endsWith('.html')
        ? /<(?:script|img|link)\b[^>]*(?:src|href)="([^"]+)"/g
        : name.endsWith('/sw.js')
          ? /['"](\.[^'"]+)['"]/g
          : null;
      if (!pattern) continue;
      const html = await read(name);
      for (const [, ref] of html.matchAll(pattern)) {
        const file = path.join(path.dirname(name), ref);
        assert.ok(files.has(file), name + ' links to ' + file);
      }
    }
  } finally {
    await archive.close();
  }
});

test('showcase downloads, local links and theme font URLs resolve after building', () => {
  const dir = 'themes/showcase';
  for (const file of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.html'))) {
    const name = path.join(dir, file);
    for (const [, link] of readFileSync(name, 'utf8').matchAll(/\b(?:src|href)="([^"#?]*)/g)) {
      if (!link || /^(?:https?:|data:|blob:|mailto:)/.test(link)) continue;
      const target = path.join(path.dirname(name), link, link.endsWith('/') ? 'index.html' : '');
      assert.ok(existsSync(target), name + ' -> ' + link);
    }
  }
  const fonts = readFileSync('dist/themes/css/juno-fonts.css', 'utf8');
  const urls = [...fonts.matchAll(/url\(['"]([^'"]+)['"]\)/g)];
  assert.equal(urls.length, 6);
  for (const [, url] of urls) assert.ok(existsSync(path.join('dist/themes/css', url)), url);
});
