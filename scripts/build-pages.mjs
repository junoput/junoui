// Assemble the same GitHub Pages tree in CI and the package tests. Preserve
// the relative paths so a deployment at /junoui/ also works at another prefix.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export function buildPages(target) {
  mkdirSync(target, { recursive: true });
  for (const source of [
    'showcase',
    'dist',
    'tools/splitter.mjs',
    'docs/components/dock-responsive.md',
    'themes/showcase',
    'themes/dist',
  ]) {
    cpSync(source, join(target, source), {
      recursive: true,
      filter: (path) => !path.endsWith('.DS_Store'),
    });
  }
  writeFileSync(
    join(target, 'index.html'),
    `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>junoui</title>
<meta http-equiv="refresh" content="0; url=./themes/showcase/index.html">
<link rel="canonical" href="./themes/showcase/index.html">
<p>Open the <a href="./themes/showcase/index.html">junoui component library</a>.</p>
</html>
`,
  );
  writeFileSync(join(target, '.nojekyll'), '');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) buildPages('_site');
