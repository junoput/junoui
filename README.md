# junoui — a modern, accessible UI foundation

[Try the component library](https://junoput.github.io/junoui/themes/showcase/) · [Compare styles](https://junoput.github.io/junoui/themes/showcase/styles.html) · [Rotate a phone](https://junoput.github.io/junoui/themes/showcase/landscape.html) · [Download the starter](https://junoput.github.io/junoui/dist/junoui-starter.zip)

The starter works from disk. Enter a file name, switch between Ink, Mist, Graphite and Orbit, then pick **Scaffold only**. The same form keeps your input and keyboard focus. On a phone, try the Flight log and Photos examples in both orientations. The [mobile guide](./docs/mobile.md) covers safe areas, Home Screen installation, keyboard access and the [device results](./docs/research/iphone.md).

## Choose a starting point

The new web themes are opt-in. Existing apps can keep using `@junoput01/junoui/css` and the [original component reference](https://junoput.github.io/junoui/showcase/). For a new themed page, install `@junoput01/junoui` and load these entries.

```js
import '@junoput01/junoui/scaffold';
import '@junoput01/junoui/themes';
import '@junoput01/junoui/themes/fonts.css'; // optional
import '@junoput01/junoui/themes/icons/inline'; // optional
```

| Style    | `data-juno-style` | `data-juno-palette` | `data-juno-mode` |
| -------- | ----------------- | ------------------- | ---------------- |
| Ink      | `ink`             | `mono`              | `light`          |
| Mist     | `mist`            | `standard`          | `light`          |
| Graphite | `graphite`        | `mono`              | `dark`           |
| Orbit    | `orbit`           | `flight`            | `dark`           |

Set all three attributes on `html`. Change them in place to preserve state. The scaffold only handles layout. For a single section, load `/scoped` in place of `/themes` and put the attributes on a `.juno-theme` wrapper. This requires CSS `@scope` support. Choose one inline icon sprite per document. The preset tokens are available from `/themes/tokens` and `/themes/tokens.json`.

For an existing fixed app shell, [bind the visual viewport](./docs/mobile.md#existing-shells-and-dialog-portals) without changing the HTML. For a new app, the [starter](https://junoput.github.io/junoui/themes/showcase/starter.html) includes the complete layout, styles, accessible controls and gestures.

Use the optional [`/rail-edge` module](./docs/mobile.md#use-the-same-physical-edge-in-a-custom-shell) to move navigation as a phone rotates, even if you keep your own design.

## Goals

- **Look modern.** A futuristic, cohesive aesthetic — dark-first, high-contrast OKLCH
  color, mono numerics, deliberate density and motion — that reads as considered, not
  decorated.
- **Be accessible by reference, not by vibes.** Built to the international web
  accessibility standards — **WCAG 2.2** (AA throughout, AAA where it counts) and
  **WAI-ARIA** — and we cite the exact success criteria we meet, per component. See
  [Accessibility](./docs/accessibility.md).
- **Stay readable.** High text contrast, fixed-width digits that don't jitter,
  color-blind-safe palettes, a low-fatigue `soft` palette, and visible focus at all
  times. Readability is the default, not an option you switch on.
- **Keep improving.** Usability and accessibility are a moving target; junoui treats
  them as ongoing work — tightening contrast, coverage and standards references release
  over release, never regressing them.

**Semantic-first:** color encodes status, never decoration —
every hue has one role (NOMINAL · ACTIVE · TARGET · CAUTION · WARNING).

## Install the original components

```sh
npm install @junoput01/junoui
```

```js
import '@junoput01/junoui/css'; // styles + 30+ components
import { TOKENS, getTokens } from '@junoput01/junoui'; // values in JS/TS
// icons: the SVG sprite resolves at '@junoput01/junoui/icons'
```

```html
<html data-juno-palette="standard" data-juno-mode="dark">
  <span class="juno-badge juno--warning">WARNING</span>
  <svg class="juno-icon juno--active" aria-hidden="true">
    <use href="node_modules/@junoput01/junoui/dist/icons/juno-icons.svg#juno-i-bell" />
  </svg>
</html>
```

3 palettes (`standard` · `colorblind` · `soft`) × 2 modes (`dark` · `light`),
switched by two HTML attributes.

## Platforms

One source → every target. Web keeps authored `oklch()`; native/Flutter get
build-time sRGB hex (identical rendering).

| Web              | Native                     | Cross-platform                  |
| ---------------- | -------------------------- | ------------------------------- |
| CSS, SCSS, JS/TS | Android (xml), iOS (Swift) | Flutter (Dart), JSON (W3C DTCG) |

## Browser support

**Supported floor: Safari / iOS 17.5, Chrome / Edge 117, Firefox 129.**
Below **17.0 / 114 / 125** (the `browserslist` in `package.json`) the Popover
API is absent and the overlay surfaces — menu, popover, tooltip, and the
pillbar's overflow slot — stop working; junoui ships an `@supports` guard so
they are absent rather than invisibly blocking taps. Between the two floors
everything functions and entry animations are missing. Full fidelity, including
anchored placement for those surfaces, wants Safari 26.

CSS failures are silent — an unsupported at-rule is dropped, never reported —
so the degrade-vs-break audit, the version table and the guard rule live in
**[browser-support.md](./docs/browser-support.md)**. Read it before adding a
feature newer than the floor.

## Documentation

|                                                                                  |                                                                   |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [Getting started](./docs/getting-started.md)                                     | Install, model, what ships                                        |
| [Integration](./docs/integration.md)                                             | Consuming in an app: import order, fonts, token bridge            |
| [Web](./docs/web.md) · [Native](./docs/native.md) · [Flutter](./docs/flutter.md) | Per-platform usage                                                |
| [Design guidelines](./docs/design-guidelines.md)                                 | Color semantics, a11y — for any tool                              |
| [Layout](./docs/layout.md)                                                       | Responsive primitives + container queries (how blocks adapt)      |
| [Boot shell](./docs/boot-shell.md)                                               | Fast first paint: pre-bundle shell, lazy screens, warming         |
| [Accessibility](./docs/accessibility.md)                                         | WCAG 2.2 + WAI-ARIA references, focus, motion, targets, RTL       |
| [iOS & PWA](./docs/ios-pwa.md)                                                   | The bounded claim: what's free, what you supply, what it won't do |
| [iOS conformance](./docs/ios-conformance.md)                                     | Sourced iOS metrics — safe areas, tap targets, viewport units     |
| [Browser support](./docs/browser-support.md)                                     | The supported floor, what degrades below it, what breaks          |
| [Token reference](./docs/tokens-reference.md)                                    | Every token + value + platform name (generated)                   |
| [Components](./docs/components/README.md)                                        | 30+ — forms, overlays, table, alerts, tabs, icons, nav, more      |
| [Release gate](./RELEASING.md)                                                   | The consumer build every release candidate must pass              |
| [Contributing](./CONTRIBUTING.md)                                                | Add tokens/components, lint, test, release                        |
| [Roadmap](./docs/roadmap.md)                                                     | Missing capabilities, prioritised                                 |

## Repository

**`*` marks what the npm package publishes.** `package.json`'s `files` is the
authority; this column is a reminder, not a second copy of it.

```
  tokens/        DTCG token source — the single source of truth
* src/css/       authored CSS layer (base, utilities, components)
* src/icons/     vendored SVG icon sources (Phosphor bold, MIT) → sprite
* src/fonts/     self-hosted B612 woff2 faces — opt in with `junoui/fonts.css`
* tools/         optional stateless enhancers, each with its own exports entry
* dist/          built outputs (generated; gitignored in the repo, published)
* docs/          guides + generated token reference
  themes/        optional web presets, phone examples and starter sources
  test/          Node and Playwright tests
  scripts/       build helpers (css bundle, doc gen, color conversion)
  showcase/      interactive demo (repo-only — not in the npm package)
  design/        original Claude Design canvas source (reference)
```

## Develop

```sh
npm install          # installs deps and builds dist/ (prepare)
npm run build        # tokens (Style Dictionary) + CSS bundle + icon sprite
npm run gen-docs     # regenerate docs/tokens-reference.md
npm run showcase     # serve /themes/showcase/ and /showcase/ at :8137
npm run phone        # serve only the phone examples on a trusted LAN
npm test             # build + node:test integrity suite
npm run test:visual  # Playwright screenshot diff (needs `npx playwright install chromium`)
```

Edit values in `tokens/`, rebuild, and every platform updates together.
The demos live in `themes/showcase/` and `showcase/`. The npm package includes the starter ZIP and compiled assets.

## Releasing

Versioning, changelog and npm publish are fully automated with
[Changesets](https://github.com/changesets/changesets). Add a changeset with your
change (`npm run changeset`) and open your PR. On merge to `main`, the Changesets
GitHub Action opens (or updates) a **"chore: version packages"** PR that applies the
pending changesets and bumps the version; merging _that_ PR — once no changesets
remain — publishes `@junoput01/junoui` to npm automatically. No manual `npm run
version` step. Bump by the token contract: remove/rename a token or class → major,
additive → minor, fix → patch. See [CONTRIBUTING](./CONTRIBUTING.md#releasing).

One step is **not** automated, on purpose. Before merging the version PR, run

```sh
npm run gate:consumer
```

which packs the candidate, installs that tarball into a throwaway checkout of a real
consumer, and runs the consumer's typecheck, tests and production build against it. A
red gate blocks the release. It is a local step because the consumer lives on the dev
box, not in this repo's CI — [RELEASING.md](./RELEASING.md) explains
what it asserts and what it would take to move it into CI.

## License

MIT
