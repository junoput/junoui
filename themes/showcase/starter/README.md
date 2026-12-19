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
- **[`photos/system.html`](./photos/system.html)** opens the photo viewer with a separate system status bar. Install it as Juno Clear to keep the buttons high and the image just below the clock.
- **[`photos/index.html`](./photos/index.html)** opens the same viewer with a full-bleed image. Swipe or use the arrows. Pinch or double-tap a photo to enlarge it, drag to pan and double-tap to return. Tap once to hide or show the controls. Photo details includes gesture preferences and a zoom button. Use `+`, `-`, `0`, the arrow keys and Escape with a keyboard.
- **`blank.html`** gives you a document that scrolls normally. Use this for long pages.

Turn the phone sideways. The `.juno-frame--side-rail` modifier moves the Flight log tabs to the leading edge and splits photo browsing and actions across the two sides. The same controls return to the bottom in portrait. Keep `layout.css` when changing the theme. The browser supplies the safe areas.

Keep the directory structure intact. The examples use relative links and can run from disk. To install one on an iPhone, serve the unzipped directory, open the individual example in Safari, then choose Share → Add to Home Screen with **Open as Web App** enabled. Open the new icon. If you change the status-bar meta tag, test a fresh installation.

Flight log and Juno Clear leave the status bar to iOS. Juno Photos requests a translucent status bar for full-bleed images. iOS may soften the image around the clock even when the controls are hidden. Use **Fit whole photo** for an unobscured view. Keep `viewport-fit=cover` and let the frame apply the insets exactly once. Don’t add fixed notch offsets. Change the app names and icons in each HTML file and manifest together. When replacing the opening photo, use a matching `theme_color` in `photos/system.webmanifest`, the theme-color meta tag and `--photo-edge` in `photos/system.html`. The supplied example starts with the blue of the Matterhorn sky.

For offline startup, serve the directory over HTTPS or localhost. Each service worker operates within its own directory and uses the file list in its `sw.js` with `offline.js`. Update that list if you rename or add assets. Wait for the first online load to finish and test again offline. Notes, tasks, gesture preferences and sample favorites are local to the browser. Use sample data. Photos you pick with + appear only during the current session. The example never uploads them. Sample credits are in `photos/CREDITS.md`.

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
