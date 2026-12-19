// ════════════════════════════════════════════════════════════════════════
//  junoui — CSS bundler
// ════════════════════════════════════════════════════════════════════════
//  Concatenates the authored CSS layer (src/css) on top of the generated
//  token variables into a single drop-in stylesheet:
//
//    dist/css/juno.css         tokens + base + utilities + components
//    dist/css/juno-tokens.css  variables only (built by Style Dictionary)
//
//  Run after the token build: `npm run build:themes` (or `npm run build`).
// ════════════════════════════════════════════════════════════════════════

import {
  readFileSync,
  writeFileSync,
  readdirSync,
  existsSync,
  mkdirSync,
  copyFileSync,
} from 'node:fs';
import { join } from 'node:path';

const TOKENS = 'dist/css/juno-tokens.css';
const SRC = 'src/css';
const OUT = 'dist/css/juno.css';

if (!existsSync(TOKENS)) {
  console.error(`✗ ${TOKENS} missing — run "npm run build:themes" first.`);
  process.exit(1);
}

// Structure is its own entry point. Keep it loaded when swapping visual themes.
copyFileSync(join(SRC, 'scaffold.css'), 'dist/css/juno-scaffold.css');
mkdirSync('dist/js', { recursive: true });
// Keep both viewport entries self-contained. In particular the classic
// script in an unzipped starter must work from file:// without a module fetch.
const reveal = readFileSync('../src/js/focus-reveal.js', 'utf8').replace(
  'export function createFocusReveal',
  'function createFocusReveal',
);
const dependency = "import { createFocusReveal } from './focus-reveal.js';";
for (const name of ['viewport.js', 'visual-viewport.js']) {
  const source = readFileSync(join('../src/js', name), 'utf8');
  if (!source.startsWith(dependency)) throw new Error('Unexpected viewport import in ' + name);
  const body = reveal + source.slice(dependency.length);
  writeFileSync(
    join('dist/js', name),
    name === 'viewport.js' ? '(() => {\n' + body + '})();\n' : body,
  );
}
for (const name of ['visual-viewport.d.ts', 'rail-edge.js', 'rail-edge.d.ts']) {
  copyFileSync(join('../src/js', name), join('dist/js', name));
}
const read = (p) => readFileSync(p, 'utf8').trim();
const parts = [];

parts.push(read(TOKENS));
parts.push(read(join(SRC, 'base.css')));
parts.push(read(join(SRC, 'layout.css')));
parts.push(read(join(SRC, 'density.css')));
parts.push(read(join(SRC, 'typescale.css')));
parts.push(read(join(SRC, 'styles.css')));

const compDir = join(SRC, 'components');
for (const f of readdirSync(compDir)
  .filter((f) => f.endsWith('.css'))
  .sort()) {
  parts.push(read(join(compDir, f)));
}

// Utilities LAST: role helpers (.juno--nominal …) set --juno-role at the same
// specificity as component defaults (.juno-gauge { --juno-role: … }), so they
// must come later in the source order or every role recolor silently loses
// the cascade to the component's own default.
parts.push(read(join(SRC, 'utilities.css')));

let body = parts.join('\n\n');

// CSS requires every @import to precede all style rules. Hoist them to the
// top of the bundle (deduped) — otherwise the browser silently drops them
// and the font families never load.
const imports = [];
body = body.replace(/^[ \t]*@import.*;[ \t]*$/gm, (line) => {
  const stmt = line.trim();
  if (!imports.includes(stmt)) imports.push(stmt);
  return '';
});
body = body.replace(/\n{3,}/g, '\n\n').trim();

const banner = `/**
 * junoui — complete stylesheet (tokens + base + utilities + components).
 * Generated bundle; edit sources in src/css/ and rebuild.
 */`;

const head = [banner, ...imports].join('\n');
writeFileSync(OUT, head + '\n\n' + body + '\n');
console.log(`✓ bundled ${parts.length} layers (${imports.length} @import hoisted) → ${OUT}`);

// Optional entry point for adding controls to an existing site. Keep all
// selectors, including the margin reset and motion defaults, inside a theme
// root. Registered custom properties must live outside the scope rule.
if (imports.length)
  throw new Error('Scoped CSS requires local styles. Keep font imports in fonts.css.');
const registrations = [];
const scoped = body
  .replace(/^@property --juno-[\w-]+\s*\{[^}]*\}/gm, (rule) => {
    registrations.push(rule);
    return '';
  })
  .replace(/^(\s*):root\b/gm, '$1:scope')
  .replace(/^(\s*)(?:html|body)(?=\s*\{)/gm, '$1:scope')
  // A style scope can start on the .juno-theme host itself.
  .replace(/^@scope \((\[data-juno-style=[^\]]+\])\)/gm, '@scope (:scope$1, $1)')
  // An unqualified selector in @scope only matches descendants. Appearance
  // settings can live directly on the scope root as well.
  .replace(
    /^([ \t]*)(\[data-juno-(?:palette|mode|style|density|text)[^\n{]+?)(?=\s*\{)/gm,
    '$1:scope$2, $2',
  );
writeFileSync(
  'dist/css/juno-scoped.css',
  [
    '/* Use this file on its own for a .juno-theme subtree. Generated from the same sources as juno.css. */',
    ...registrations,
    '@scope (.juno-theme) {',
    scoped,
    '}',
    '',
  ].join('\n'),
);

// Copy only the licensed files referenced by the stylesheet. B612 is
// shared with the main package. Inter belongs to the web presets.
const fonts = read(join(SRC, 'fonts.css'));
writeFileSync('dist/css/juno-fonts.css', fonts + '\n');
mkdirSync('dist/fonts', { recursive: true });
for (const [, file] of fonts.matchAll(/\.\.\/fonts\/([\w.-]+\.woff2)/g)) {
  const base = file.startsWith('b612-') ? '../src/fonts' : 'src/fonts';
  copyFileSync(join(base, file), join('dist/fonts', file));
}
copyFileSync('src/fonts/Inter-LICENSE', 'dist/fonts/Inter-LICENSE');
copyFileSync('../src/fonts/LICENSE', 'dist/fonts/LICENSE');
