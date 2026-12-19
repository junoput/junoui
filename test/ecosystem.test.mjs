import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const starter = 'themes/showcase/starter';
const docs = 'docs/ecosystem';
const read = (file) => readFileSync(file, 'utf8');
const screen = (file) => read(join(starter, 'settings', file)).replace(/\/\*[\s\S]*?\*\//g, '');

test('settings keeps the frame usable without a theme and the form independent of storage', () => {
  const layout = screen('layout.css');
  assert.doesNotMatch(layout, /@import|url\(|data-juno-(?:mode|palette|style)\b/);
  assert.doesNotMatch(
    layout,
    /(?:^|[;{])\s*(?:background|color|border|font|box-shadow|animation|transition)(?:-[a-z]+)*\s*:/m,
  );
  assert.doesNotMatch(
    screen('theme.css'),
    /\.juno-frame|--juno-safe-|--juno-viewport-|grid-template/,
  );
  assert.doesNotMatch(screen('form.js'), /\b(?:localStorage|sessionStorage|fetch|indexedDB)\b/);
  for (const file of ['app.js', 'form.js']) {
    assert.doesNotMatch(screen(file), /junoStyle|junoPalette|junoMode|data-theme|data-juno-style/);
  }
});

test('local ecosystem links and the six phase estimates match the guide in the ZIP', () => {
  for (const name of readdirSync(docs).filter((name) => name.endsWith('.md'))) {
    for (const [, ref] of read(join(docs, name)).matchAll(/\]\((\.\.?\/[^)#]+)(?:#[^)]*)?\)/g)) {
      assert.ok(existsSync(join(docs, ref)), name + ' links to ' + ref);
    }
  }
  const estimates = (source) => source.match(/\b\d+–\d+ days\b/g);
  const roadmap = estimates(read(join(docs, 'roadmap.md')));
  const guide = estimates(read(join(starter, 'guide.html')));
  assert.equal(roadmap.length, 6);
  assert.deepEqual(guide, roadmap);
});
