// A CHANGESET NAMING A PACKAGE THAT IS NOT IN THE WORKSPACE TAKES THE RELEASE
// JOB DOWN, AND NOTHING ELSE IN THIS REPO CAN SEE IT (20260914-145).
//
// `.changeset/pagination-dead-fallback.md` landed with `'junoui': patch`. The
// package is `@junoput01/junoui`. CI:
//
//     run 34882676431 on 22cec3a:  build pass, visual pass, release FAILURE
//     error Found changeset pagination-dead-fallback for package junoui
//           which is not in the workspace
//
// WHY IT IS WORSE THAN A RED JOB. The release action's first act is to check out
// `changeset-release/main`, reset it to the new tip and run `changeset version`.
// That exits 1, so the Version PR is never written and its tip STAYS WHERE IT
// WAS. The release ticket's currency check is "has the tip moved" — and a tip
// frozen by a crash reads exactly like a tip that is simply current. The most
// visible symptom of the pipeline being broken is nothing changing.
//
// WHY NO EXISTING CHECK REACHES IT. `npm run lint`, `npm test` and the 10-stage
// `npm run gate:consumer` all passed with the wrong name. The name is resolved
// against the workspace only by `changeset version`, which runs in CI; and
// `pack.test.mjs` asserts `.changeset/` never ships, so gating the TARBALL
// cannot see a changeset by construction. This belongs in `npm test`, where it
// fails on the PR that introduces the file, rather than in the gate, which runs
// once before a release and would catch it a day late.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';

const PKG = JSON.parse(readFileSync('package.json', 'utf8')).name;
const BUMPS = new Set(['patch', 'minor', 'major']);

/** Every changeset file — `README.md` is changesets' own explainer, not one. */
const files = (directory = '.changeset') =>
  readdirSync(directory)
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .map((f) => join(directory, f));

/**
 * The `'<package>': <bump>` lines of one changeset's front matter.
 *
 * Front matter is the block between the first two `---` lines.
 *
 * A changeset describing a package typo can quote a declaration in the
 * body. Only declarations inside the first block count.
 */
function parseFrontMatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return [];
  return [...m[1].matchAll(/^\s*'([^']+)'\s*:\s*(\S+)\s*$/gm)].map((d) => ({
    pkg: d[1],
    bump: d[2],
  }));
}

/** The same, for one file on disk, tagged with where each declaration came from. */
function declarations(file) {
  return parseFrontMatter(readFileSync(file, 'utf8')).map((d) => ({ ...d, file }));
}

test('discover zero, one and many changesets throughout a release cycle', (t) => {
  // Versioning consumes every pending file. Exercise discovery and parsing
  // with a known inventory even when the real queue has just been emptied.
  const dir = mkdtempSync(join(tmpdir(), 'junoui-changesets-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'README.md'), 'About changesets');
  writeFileSync(join(dir, 'config.json'), '{}');
  assert.deepEqual(files(dir), []);

  const expected = [];
  for (let i = 0; i < 23; i++) {
    const file = join(dir, 'change-' + String(i).padStart(2, '0') + '.md');
    const bump = ['patch', 'minor', 'major'][i % 3];
    const source = [
      '---',
      "'" + PKG + "': " + bump,
      '---',
      '',
      'Example in the body',
      "'junoui': patch",
    ];
    writeFileSync(file, source.join(i % 2 ? '\r\n' : '\n'));
    expected.push({ file, pkg: PKG, bump });
    if (i === 0) assert.deepEqual(files(dir).flatMap(declarations), expected);
  }
  assert.deepEqual(files(dir).sort().flatMap(declarations), expected);
});

test('the live queue accounts for every Markdown file and validates its declarations', () => {
  const all = files();
  const markdown = readdirSync('.changeset')
    .filter((name) => extname(name) === '.md')
    .map((name) => join('.changeset', name));
  assert.deepEqual([...all, join('.changeset', 'README.md')].sort(), markdown.sort());
  assert.ok(all.flatMap(declarations).length >= all.length);

  // And the control: the predicate must REJECT the name that caused this, or
  // "every changeset names the package" is satisfied by a check that accepts
  // anything. `junoui` is the unscoped form and is what a reader copies out of
  // the docs' prose.
  assert.notEqual(PKG, 'junoui', 'package.json now IS `junoui` — this guard is moot');
  assert.ok(PKG.endsWith('/junoui'), `unexpected package name ${PKG}`);
});

test('the front-matter parser rejects a wrong name and survives a file with none', () => {
  // ADOPTED FROM PR #130, which built this guard in parallel with PR #131 and
  // had the better control. Mine asserted that package.json is not `junoui`;
  // this asserts the PARSER — that it extracts the wrong name rather than
  // skipping it, and that a file with no front matter parses to zero lines
  // instead of throwing. That is the difference between "the predicate would
  // reject a bad name" and "the predicate SEES a bad name", and only the
  // second rules out a regex that quietly matches nothing.
  const wrong = parseFrontMatter("---\n'junoui': patch\n---\n\nbody\n");
  assert.deepEqual(wrong, [{ pkg: 'junoui', bump: 'patch' }]);
  assert.notEqual(wrong[0].pkg, PKG, 'the control fixture must name the WRONG package');

  // The other half of #130's control, and I dropped it on the first pass —
  // caught by mutating `if (!m) return []` to return a fabricated GOOD line,
  // which survived. Nothing else can see that: every real changeset has front
  // matter, so a parser inventing a passing declaration for a file without one
  // is invisible against real data, and only a synthetic input exposes it.
  assert.deepEqual(
    parseFrontMatter('no front matter here at all'),
    [],
    'a file with no front matter must parse to zero declarations, not throw and ' +
      'not invent one',
  );
});

test('no changeset is left with an unparseable front matter', () => {
  // Also from PR #130, and a different failure from the empty-body one below:
  // a changeset whose front matter holds no `'<name>': <bump>` line is SKIPPED
  // by `changeset version` rather than rejected, so the change it describes
  // silently never versions anything.
  const unparseable = files().filter((f) => declarations(f).length === 0);
  assert.deepEqual(
    unparseable,
    [],
    'a changeset has no parseable package/bump line — changeset version skips ' +
      'it silently rather than failing',
  );
});

test('every changeset names the package exactly as package.json spells it', () => {
  const wrong = files()
    .flatMap(declarations)
    .filter((d) => d.pkg !== PKG)
    .map((d) => `${d.file}: '${d.pkg}' — package.json says '${PKG}'`);
  assert.deepEqual(
    wrong,
    [],
    'a changeset names a package that is not in the workspace. `changeset ' +
      'version` exits 1 on this, which fails the release job AND freezes the ' +
      'Version PR at its previous tip — where it looks current rather than stuck.',
  );
});

test('every changeset declares a bump changesets understands', () => {
  const wrong = files()
    .flatMap(declarations)
    .filter((d) => !BUMPS.has(d.bump))
    .map((d) => `${d.file}: '${d.bump}'`);
  assert.deepEqual(wrong, [], `a changeset declares a bump that is not one of ${[...BUMPS]}`);
});

test('no changeset is left with an empty body', () => {
  // Not a release blocker — a reader one. An empty changeset still versions the
  // package and then contributes a blank bullet to CHANGELOG.md, which ships:
  // `CHANGELOG.md` is in package.json's `files`.
  const empty = files().filter((f) => {
    const text = readFileSync(f, 'utf8');
    return text.slice(text.indexOf('---', 3) + 3).trim().length === 0;
  });
  assert.deepEqual(empty, [], 'a changeset has front matter and no description');
});
