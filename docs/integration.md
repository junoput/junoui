# Integrating junoui into an app

Choose the parts your app needs. Native controls, accessible names, keyboard order and focus restoration belong in your markup and app logic. Keep them when you change visual styles. The example below uses an existing photo app whose design and dialog portals stay in place.

## An existing app on iPhone

```js
import '@junoput01/junoui/scaffold';
import { bindViewport } from '@junoput01/junoui/visual-viewport';

const release = bindViewport(document.documentElement, {
  revealFocus: true,
  keyboardAttribute: 'data-juno-keyboard',
});
// Call release() when the shell unmounts.
```

The scaffold supplies layout and touch targets. It leaves your colours and typography alone. The optional binding measures the visible rectangle for a fixed shell and sibling dialog portals. Use the [fixed-root CSS](./mobile.md#existing-shells-and-dialog-portals) once per independent layer. Omit the two options for measurement alone.

- **Structure** — use a scrolling document for the library, a separate full-screen viewer for photos and native buttons over the image. See [mobile layouts](./mobile.md).
- **Appearance** — keep your app’s styles, add the photo-specific [scoped gallery](./mobile.md#3-put-a-photo-behind-its-controls) for compatible markup, or use the [web themes](../README.md) in a new app.
- **Behaviour** — handle gestures on the image and focus in the app. The [starter](../dist/junoui-starter.zip) includes working examples. Test the [installed icon and browser tab](./research/iphone.md) separately.

The rest of this guide covers the original component stylesheet.

## 1. Import order (app shell)

`@junoput01/junoui/css` sets a small reset + document defaults on `:root`/`body`. Load it **first**,
your app styles **after**, so your shell wins where it must:

```js
import '@junoput01/junoui/css'; // tokens + base + components — FIRST
import '@junoput01/junoui/fonts.css'; // optional self-hosted B612 (see §2)
import './app.css'; // your shell + app-specific styles — AFTER
```

What junoui's base layer touches: `box-sizing`, margin/padding reset, `body`
font/color/background, link color, focus-visible ring, and `prefers-reduced-motion` /
`forced-colors` handling. It does **not** position or lay out your shell — that's yours.
If a body default fights your shell, override it in your app CSS (loaded after).

## 2. Fonts (opt-in, CSP-safe)

junoui never fetches fonts. Either bring your own B612, or opt into the self-hosted set:

```js
import '@junoput01/junoui/fonts.css'; // local @font-face → woff2 in the package, no network
```

Safe under a strict CSP (`font-src 'self'`). Skip it and the UI falls back to system
sans/mono until you provide the family.

## 3. Theming — two attributes

```html
<html data-juno-palette="standard" data-juno-mode="dark" data-juno-density="comfortable"></html>
```

- `data-juno-palette`: `standard` · `colorblind` · `soft`
- `data-juno-mode`: `dark` · `light`
- `data-juno-density`: `comfortable` · `compact`
- `data-juno-text`: `base` · `large` · `xl` (type scale)

Flip these at runtime and the whole UI re-themes. Persist them if you want (localStorage);
the value is yours to manage.

## 4. Token bridge (aliasing app variables)

If your app already has design aliases, redefine them in terms of `--juno-*` so one system
drives everything:

```css
:root {
  --bg: var(--juno-s0);
  --ink: var(--juno-data);
  --ink-dim: var(--juno-data-dim); /* timestamps, metadata */
  --line: var(--juno-border);
  --line-strong: var(--juno-border-strong); /* dividers */
  --accent: var(--juno-active); /* see §5 — accent is semantic */
}
```

Prefer a shipped token over `color-mix()`. junoui exposes the full neutral ramp
(`data` · `data-dim` · `label` · `muted`) and two border tones (`border` ·
`border-strong`), so most dense-UI needs don't require mixing.

## 5. Accent is semantic — not a brand hue

junoui has **no decorative brand-accent knob**, on purpose. Color encodes _status_, never
decoration: every hue is a role (`nominal` · `active` · `target` · `caution` · `warning`).
The "accent" is the `active` role, and it changes with the palette.

If you want a different accent, **switch palette** (`soft` reads calmer) or add your own
brand color as an app-local variable used only for non-semantic chrome (a logo, a splash).
Do not remap junoui's roles to a brand hue — that erases the shared meaning across apps.

## 6. Extending — where new things go

| Need                                                     | Where                                                                                                                    |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| New **status meaning**, reusable across apps             | Propose a new role in junoui core (semver: additive = minor). Rare.                                                      |
| A full **alternate theme** (same role names, new values) | A new **palette** (like `standard`/`colorblind`/`soft`) — the sanctioned expansion slot.                                 |
| App-specific **decorative** color                        | App-local, **namespaced** (`--myapp-*`), layered on top; alias to `--juno-*` where you can. Never redefine junoui roles. |
| A **component** junoui lacks (e.g. chat bubble)          | Build it locally against the token contract until junoui (or a `junoui-<domain>` layer) ships it.                        |

Rule of thumb: extend **additively and namespaced**. If every app injects its own palette
into junoui, the single-design guarantee dies.

## 7. Guarding your class names

A `juno-*` class name in your source is a string that has to match something in
junoui's stylesheet, and nothing checks it. When it does not match, nothing
fails: the file compiles, the tests pass, and the element renders as unstyled UA
defaults. One consumer shipped eleven such names in a dialog; on a phone the
result was a confirm button off the bottom of the screen with no way to reach it.

junoui ships the check:

```js
import { assertJunoClasses } from 'junoui/testing';

it('every juno class this app names exists', () => {
  assertJunoClasses(['src/**/*.tsx'], {
    // names YOUR stylesheet defines in the juno- namespace. Each one is a
    // claim you are making — check it against your own sheet.
    allowed: ['juno-icons-subset'],
  });
});
```

It reads `junoui/classes.json`, the manifest this build generates from its own
selectors, so it cannot drift from what you installed. It throws — no framework
needed — and it throws rather than passing when the globs match no files.

**DOM events.** `junoClassesIn` and `assertJunoClasses` skip literal event names in
`new Event(…)`, `new CustomEvent(…)`, `addEventListener(…)` and `removeEventListener(…)`.
For example, `new Event('juno-reveal')` passes. A `className="juno-reveal"` in the
same file still gets checked. The scanner also checks strings in callbacks,
event details and separately declared constants.

**What it answers:** "junoui ships nothing by this name." **What it does not:**
whether the class still does what your component assumes. A class that exists
but was repurposed upstream passes.

The manifest is readable directly (`junoui/classes.json`) for anything else you
want to assert: `all`, `public` (the documented subset), `roles`, `components`
grouped BEM-wise, plus the other namespaces junoui ships and a consumer writes
as bare strings — `tokens`, `keyframes`, `icons`.

```js
import manifest from 'junoui/classes.json' with { type: 'json' };
manifest.components.seg; // { block, elements: ['juno-seg__opt'], modifiers: [...] }
```

## 8. Stateful behavior stays in your app

junoui ships no behavioural JS. Focus traps, scroll locking, gesture handling, list
virtualization, runtime popover positioning, data — all yours (or a future sibling
`junoui-<framework>` package). junoui gives you the stable, semantic DOM (real elements,
BEM classes, ARIA hooks) to wire behavior + analytics onto; see
[accessibility.md](./accessibility.md) for the per-component ARIA contract.

The only JS in the package is the two icon-sprite helpers, `icons/inline` and
`icons/install` — see [icon-subsetting.md](./icon-subsetting.md). The full
does-not-do list for phones and Home-Screen web apps is in
[ios-pwa.md](./ios-pwa.md).
