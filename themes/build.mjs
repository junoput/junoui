// Build a standalone site under themes/ and package just the runtime assets.
// The default token, component, native and icon entry points stay independent.
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
await import('./style-dictionary.config.mjs');
await import('./scripts/build-icons.mjs');
await import('./scripts/bundle-css.mjs');
await import('./scripts/build-starter.mjs');

// Give an existing app the photo layout without restyling its header,
// buttons or page. The standalone status bar belongs to the host document.
const photoCss = ['layout', 'theme']
  .map((name) => readFileSync('showcase/starter/photos/' + name + '.css', 'utf8'))
  .join('\n')
  .replace(/\/\* On the system-bar install,[\s\S]*$/, '')
  .replace('html, body, #viewer', 'body, #viewer')
  .replaceAll('[data-juno-style="orbit"] body', ':scope[data-juno-style="orbit"]')
  .replaceAll('[data-juno-style="orbit"] header', ':scope[data-juno-style="orbit"] header')
  .replace(/\bbody\b/g, ':scope');
if (/\bhtml\b/.test(photoCss)) throw new Error('Document selectors in the gallery scope');
writeFileSync('dist/css/juno-gallery.css', '@scope (.juno-gallery) {\n' + photoCss + '\n}\n');

function ship(from, to = from) {
  cpSync('dist/' + from, '../dist/' + to, { recursive: true });
}
for (const name of [
  'css',
  'icons',
  'fonts',
  'json/tokens.json',
  'js/tokens.js',
  'js/tokens.d.ts',
]) {
  ship(name, 'themes/' + name);
}
for (const name of [
  'js/viewport.js',
  'js/visual-viewport.js',
  'js/visual-viewport.d.ts',
  'css/juno-scaffold.css',
  'junoui-starter.zip',
]) {
  ship(name);
}
