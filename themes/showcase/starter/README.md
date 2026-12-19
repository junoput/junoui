# junoui starter

**[Architecture and roadmap](./guide.html)** · [Album settings](./settings/index.html)

Unzip this folder and open `index.html` in a browser. The demo runs locally.
Try entering a file name, then changing **Style**. Choose **Scaffold only**
to see native controls. Your inputs, artwork and download still work.

## Try a settings screen

Open [Album settings](./settings/index.html). Pick a cover, change the name and switch styles. **Scaffold only** keeps the native controls and your draft. Save writes this example to local browser storage when available. Revert restores the last successful save. The sample uses [these bundled photos](./photos/CREDITS.md).

Keep `settings/index.html` and `layout.css` for the screen structure. Replace `theme.css` for the appearance. Adapt `form.js` to your interaction conventions and `app.js` to your data. The album is independent of the Photos example.

## Start with a phone layout

- **`mobile/index.html`** runs a flight log. Scroll the main pane, check tasks and type a note. The bars stay in place. `viewport.js` is an optional keyboard helper for a screen marked `data-juno-viewport`.
- **[`photos/library.html`](./photos/library.html)** is a scrolling gallery for browser tabs. Change the photo size, open a picture and use Back to return. With scripts off, the links open the original photos.
- **[`photos/system.html`](./photos/system.html)** is the recommended starting point for **high, sharp controls**. Install it as Juno Clear from Safari. The system can reserve a strip for the clock. No extra 24px margin is applied, and the photo controls and details dialog leave the image sharp. Start with [the scrolling library in this mode](./photos/library.html?status=system) to keep the same choice when opening a photo.
- **[`photos/index.html`](./photos/index.html)** opens the same viewer with a full-bleed image. Swipe or use the arrows. Pinch or double-tap a photo to enlarge it, drag to pan and double-tap to return. Tap once to hide or show the controls. Photo details includes gesture preferences and a zoom button. Use `+`, `-`, `0`, the arrow keys and Escape with a keyboard.
- **`blank.html`** gives you a document that scrolls normally. Use this for long pages.

Turn the phone sideways. The `.juno-frame--side-rail` modifier moves the Flight log tabs to the leading edge and splits photo browsing and actions across the two sides. The same controls return to the bottom in portrait. Keep `layout.css` when changing the theme. The browser supplies the safe areas.

In Photos, open **Photo details** and enable **Bottom actions in landscape** to keep a horizontal action row above the home indicator. Turn it off to restore the side buttons. Use `photos/index.html?actions=bottom` to try the layout in a browser. In an installed app, the optional [rail helper](./rail.js) uses the two landscape angles observed on the iPhone 17 Pro simulator. A half turn can change the camera side without resizing the window. In Safari tabs and when the readings disagree, the helper leaves the layout at its default. Verify your own devices. Omit `data-juno-auto-rail` to rely on text direction or set `data-juno-rail-edge="left"` or `"right"` yourself.

For a custom navigation rail, import `{ resolveRailEdge, subscribeRailEdge }` from [`./rail-edge.js`](./rail-edge.js) on a served page. `resolveRailEdge()` returns `'left'`, `'right'` or `null` for the normal layout. `const stop = subscribeRailEdge(onEdge)` calls your function immediately and on changes. Remove `data-juno-rail-edge` when the reading is `null` and call `stop()` on unmount. The examples already bind this for you. From disk the starter uses the safe default.

Set `data-juno-auto-rail="placement"` to let the starter follow reported tab angles too. A direct half turn in Safari may leave the old angle in place. The standard styles keep both full safe areas for a tab hint. For a custom shell, `resolveRailPlacement()` and `subscribeRailPlacement(onChange)` supply `{ edge, source }`. Apply both `data-juno-rail-edge` and `data-juno-rail-source` to the frame and remove both on a null reading. The source is `'installed'` or `'tab'` when a side is available. Never tighten the margins for a tab hint.

Leave `--juno-rail-inset` unset to respect the full safe area. On a verified landscape profile a host can set a distance for the centred rail, such as `20px`. Confirm that the whole rail clears the hardware and rounded corners, and test edge swipes on the phone. Keep the normal insets for corner actions and the home indicator.

Keep the directory structure intact. The examples use relative links and can run from disk. To install one on an iPhone, serve the unzipped directory, open the individual example in Safari, then choose Share → Add to Home Screen with **Open as Web App** enabled. Open the new icon. If you change the status-bar meta tag, test a fresh installation.

Add a **fresh icon** after changing status-bar modes. Reloading the old icon can keep its original setting. Flight log and Juno Clear leave the status bar to iOS. Juno Photos requests a translucent status bar for full-bleed images. iOS may soften the image around the clock even when the controls are hidden. Use **Fit whole photo** for an unobscured view. Keep `viewport-fit=cover` and let the frame apply the insets exactly once. Don’t add fixed notch offsets. Change the app names and icons in each HTML file and manifest together. Safari decides how the area around the camera looks. The system strip can keep the launch colour for the entire session. Choose a suitable colour in the initial HTML and both manifest colour fields. Both examples match the page colour and `theme-color` to the top of each bundled photo. Personal files, Fit and the viewer’s internal grid use a neutral colour.

When replacing the opening photo, match `--photo-edge` and the `theme-color` meta tag in both photo HTML files to `theme_color` and `background_color` in both photo manifests. This gives Safari a colour before the first image loads. The example starts with the blue of the Matterhorn sky.

For offline startup, serve the directory over HTTPS or localhost. Each service worker operates within its own directory and uses the file list in its `sw.js` with `offline.js`. Update that list if you rename or add assets. Wait for the first online load to finish and test again offline. Notes, tasks, gesture preferences and sample favorites are local to the browser. Use sample data. Photos you pick with + appear only during the current session. The example never uploads them. Sample credits are in `photos/CREDITS.md`.

### Let photos scroll under browser controls

Open [the scrolling library](./photos/library.html) directly in Safari. The `.juno-frame--feed` layout uses normal document scrolling, a relative frame and narrow sticky controls. Keep overflow visible on every wrapper and reserve the initial photo rows with CSS. Safari can draw the photos behind both bars when the page scrolls from its first paint. The browser controls the result.

The gallery opens a separate viewer for swiping, panning and zooming. Use `data-juno-tab-viewer` on the viewer to keep it in flow at `100dvh` with clipped overflow in browser tabs. This avoids a dark strip seen in Safari when returning to the gallery. Home Screen launches keep the fixed screen frame.

### Already have a fixed shell?

Use the optional `visual-viewport.js` module in a served page. Import `{ bindViewport }` and call `const release = bindViewport()` once at mount. The document root shares `--juno-viewport-height` and `--juno-viewport-offset` with the app and sibling dialog portals. Use the first as a fixed shell’s height with a `100dvh` fallback, and the second as its top with a `0px` fallback. Call `release()` on unmount. Use one viewport helper per shell.

By default `bindViewport()` only measures. To reveal an obscured field in a scrollable form when it gains focus or the keyboard changes height, opt in at mount.

```js
const release = bindViewport(document.documentElement, {
  revealFocus: true,
  keyboardAttribute: 'data-juno-keyboard',
});
```

Both options work independently. Give the form pane `overflow-y: auto` and room to shrink. The default scroll target is a pane inside the bound root. If a field is clipped by a fraction of a pixel, the scroll correction rounds up in the direction of travel. The measured viewport remains precise. A manual scroll or an offset change alone leaves the field where you put it. The optional attribute marks the root when an editable field has focus and the visible window shrinks at normal scale. Treat this as a layout hint, since browsers do not identify every keyboard.

If the height is zero or negative, or either measurement is nonfinite, `bindViewport` keeps the last valid CSS values. It removes keyboard attributes it added and cancels any pending scroll. A valid reading can reveal the focused field again, even at the same height.

### Keep an error with its field

In the iPhone preview, use the automatic screen helper or enable `revealFocus: true` on an existing shell. Wrap **one field and its inline message** in a box with `data-juno-reveal`. The helper includes the whole box if it fits. When it is too tall, the field takes priority. Keep the association in HTML so assistive technology can read the error.

```html
<label for="album">Album name</label>
<div data-juno-reveal>
  <input id="album" required aria-invalid="true" aria-describedby="album-error" />
  <p id="album-error">Enter an album name.</p>
</div>
```

After a failed submission, render the error and **focus the field immediately**. Send the reveal request on the next animation frame. This lets WebKit finish a small scroll caused by moving focus from another field. It also covers Enter when the invalid field already has focus. In a framework, start this sequence once the error is in the DOM.

```js
const field = document.getElementById('album');
field.focus();
requestAnimationFrame(() => {
  if (document.activeElement === field && field.getAttribute('aria-invalid') === 'true') {
    field.dispatchEvent(new Event('juno-reveal', { bubbles: true }));
  }
});
```

A manual scroll takes priority over a queued adjustment. A viewport pan alone never starts another one. Keep this event out of scroll handlers and ordinary keystrokes.

**Scrolling page.** For a normal-flow `<form>`, change the wrapper to `data-juno-reveal="document"` and bind `document.documentElement` with `revealFocus: true`. This is the only mode that can scroll the document. Use the plain attribute for an inner pane. Fixed, sticky and absolutely positioned ancestors, dialogs, popovers and nested scroll regions block document scrolling. Mark a custom portal host with `data-juno-portal` if the DOM otherwise looks like a normal page.

If the last field sits at the end of the page, allow room to scroll it above the keyboard. This example uses `keyboardAttribute: 'data-juno-keyboard'` and a normal-flow `.settings-page` around the form. Omit it if the app already reserves the space.

```css
html[data-juno-keyboard] .settings-page::after {
  content: '';
  display: block;
  block-size: max(0px, 100dvh - var(--juno-viewport-height) - var(--juno-viewport-offset));
}
```

### Photo tile actions

For a small button in a photo tile, use `data-juno-hit-corner="top-end"` or `"bottom-start"`. All four combinations of top or bottom with logical start or end work in either text direction. On touchscreens the scaffold uses the button’s `::before` to extend its target to 44 × 44 CSS pixels inside the tile. Set `--juno-hit-inset: 3px` if the button’s padding edge sits 3px from both edges. Keep the button’s overflow visible, clip the tile, and leave room for adjacent targets.

### Floating controls in an existing shell

Load the scaffold and put `data-juno-status-inset` on the toolbar. The attribute only defines `--juno-frame-top`. The example assumes a positioned viewer. Keep the photo and the controls as siblings so zoom affects only the photo.

```html
<header class="photo-tools" data-juno-status-inset data-juno-instant-layout>
  <button type="button">Done</button>
</header>
```

```css
.photo-tools {
  position: absolute;
  inset-inline: 0;
  top: calc(var(--juno-frame-top) + 8px);
  padding-left: calc(var(--juno-safe-left, env(safe-area-inset-left, 0px)) + 1rem);
  padding-right: calc(var(--juno-safe-right, env(safe-area-inset-right, 0px)) + 1rem);
  pointer-events: none;
}
.photo-tools button {
  pointer-events: auto;
  min-width: 44px;
  min-height: 44px;
  border: 0;
  border-radius: 99px;
  padding-inline: 1rem;
  color: white;
  background: rgb(14 16 20 / 76%);
}
```

Leave the toolbar and its pseudo-elements transparent so the gaps show the photo and pass gestures through. Put contrast behind each button or label. To share the value with a dialog portal, move `data-juno-status-inset` to `html`. A screen frame already defines this value.

`--juno-frame-top` includes the safe area. Apply it once and let the shell handle the keyboard offset. An installed portrait window with `black-translucent` adds up to `1.5rem` by default. A system-bar launch adds nothing by default.

An old Home Screen icon can keep a positive top inset after you remove the translucent meta tag. To keep a small gap below that clock, mark the element that defines the inset and set the amount there. For a shared root and its portals, use the following rule with `<html data-juno-status-inset>`.

```css
html[data-juno-status-inset] {
  --juno-status-clearance: 12px;
}
```

On the older 17 Pro profile, 62px plus 12px gives a 74px inset. A fresh system-bar icon reports zero and keeps zero. The extra space is bounded by the reported top inset and applies only to portrait Home Screen windows. It moves controls without changing the system effect.

For controls that must follow a moving safe area, add `data-juno-instant-layout` to the element whose padding, position, height or clipping changes. Under reduced motion, Juno's base styles disable transitions on that element and its two pseudo-elements. Mark the shell and toolbar separately if both change. Leave the attribute off elements that wait for `transitionend`. Buttons and dialogs inside the marked element keep their own transitions. With normal motion the attribute has no effect.

If a whole screen has no `transitionend` handlers, use `data-juno-instant-layout="subtree"` on that screen. This includes every descendant and their pseudo-elements. The phone examples use it on `html` so returning to a scrolled grid never measures a tile halfway through resizing. Keep the narrower, valueless attribute on individual layout elements when controls need transition events.

## Make it your own

1. Start with `blank.html` for a new app, or edit the working example in `index.html`.
   Keep the frame, header and main region. A split puts the second region below
   the first when the available width shrinks.
2. Put your composition in `layout.css`. The file `scaffold.css` holds reusable
   layout primitives. Neither file needs a theme.
3. Put your features in `app.js`. The sample reads the native form values and
   uses `artwork.js` to build a local download. Replace that example for your own task.
4. To change the appearance, use the root style, palette and mode attributes or
   replace the links marked `data-theme`. Keep the form field names and IDs stable.
   A replacement stylesheet can target the same HTML classes or native elements.

The optional picker in `theme.js` sets appearance attributes and toggles the
two theme links. You can remove the picker, its label and its script without
changing the example's export behavior. In the scaffold-only download, the
theme links in `blank.html` are disabled. Remove `disabled` to enable them,
or point those links at your own styles.

The bundled fonts are optional. License files are in the theme folder.

## Copy a component

Paste the HTML from a component guide into the workspace or tools region.
Both pages load `theme/icons/inline-classic.js`, so sprite icons work directly
from disk. Remove its script tag if you use only standalone SVGs or text.
Connect actions like saving to your own app.

```html
<button class="juno-btn" type="button">
  <svg class="juno-icon" aria-hidden="true"><use href="#juno-i-plus" /></svg>
  New project
</button>
```

## Add one section to an existing site

Load `theme/css/juno-scoped.css` on its own. In browsers with CSS `@scope`,
the controls and reset stay inside a wrapper with the class `juno-theme`.
Keep any surrounding site layout outside that wrapper.

```html
<link rel="stylesheet" href="theme/css/juno-scoped.css" />
<section class="juno-theme" data-juno-style="ink" data-juno-palette="mono" data-juno-mode="light">
  <button class="juno-btn" type="button">Save changes</button>
</section>
```
