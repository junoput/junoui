# Mobile web apps

Choose the surface first. Keep the same HTML, focus order and event handlers when you change from Ink to Orbit.

| Start with                                                                                            | Use it for                                    | What moves                                              |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------- |
| [Scrolling Photos](https://junoput.github.io/junoui/themes/showcase/starter/photos/library.html)      | Galleries and photo feeds in Safari           | The document, behind narrow sticky controls             |
| [Flight log](https://junoput.github.io/junoui/themes/showcase/starter/mobile/)                        | Lists, dashboards, settings and forms         | One content pane between two bars                       |
| [Photos with system bar](https://junoput.github.io/junoui/themes/showcase/starter/photos/system.html) | High controls, clear text                     | Image starts below the clock                            |
| [Edge-to-edge Photos](https://junoput.github.io/junoui/themes/showcase/starter/photos/)               | Full-screen photos, maps and video            | Media behind independent controls                       |
| [Fit](https://junoput.github.io/junoui/themes/showcase/device/fit/)                                   | Checking a real browser or Home Screen window | A scroll test, a keyboard probe and a rotation exercise |
| `.juno-frame` alone                                                                                   | An article, checkout or long form             | The document, including normal browser zoom             |

The [starter ZIP](https://junoput.github.io/junoui/dist/junoui-starter.zip) includes Flight log, a scrolling library and both versions of the full-screen viewer. Fit lives in the junoui checkout so you can test a device before choosing a layout. See [iPhone testing](./research/iphone.md) for the measurements.

![The Flight log in Orbit and Ink flanking the Photos viewer](./mobile-preview.jpg)

## 1. Set up the document

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<link rel="manifest" href="./manifest.webmanifest" />
<link rel="apple-touch-icon" href="./apple-touch-icon.png" />
<link rel="stylesheet" href="./scaffold.css" />
```

Use `@junoput01/junoui/scaffold` in a bundler. The optional `@junoput01/junoui/themes` and `@junoput01/junoui/themes/fonts.css` add the design. The examples use relative paths so a downloaded starter can live in a subdirectory.

Use [WebKit’s safe-area variables](https://webkit.org/blog/7929/designing-websites-for-iphone-x/) to protect controls. Each is a physical edge. A notch on the left stays on the left when you change the reading direction. Zero is valid. The browser may already have reserved the space. Keep the visual surface and the interactive area separate.

## 2. Keep actions stationary

```html
<body class="juno-frame juno-frame--screen" data-juno-viewport>
  <header class="juno-frame__header">
    <h1>Flight log</h1>
  </header>
  <main class="juno-frame__main" tabindex="0" aria-label="Flight details">
    <!-- Long content scrolls here -->
  </main>
  <footer class="juno-frame__footer">
    <nav aria-label="Main">
      <a href="#flight" aria-current="page">Flight</a>
      <a href="#notes">Notes</a>
    </nav>
  </footer>
  <script src="./viewport.js"></script>
</body>
```

- Put the screen class directly on `body`. Keep both bars as siblings of `main`. The frame reserves the safe areas and lets the content shrink and scroll. Avoid adding more safe-area padding to a nested toolbar.
- Give flexible children `min-inline-size: 0`. Wrap long labels. Constrain wide tables and filmstrips to their own horizontal scroll region. Avoid viewport-wide children that ignore the parent's padding.
- Use `100dvh` to track the [current viewport](https://webkit.org/blog/12445/new-webkit-features-in-safari-15-4/). On the 11 Pro, `100vh` exceeded the visible Safari tab by 40 CSS pixels at rest.
- The optional [Visual Viewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport) helper runs only on a screen marked `data-juno-viewport`. In npm, import `@junoput01/junoui/viewport` once. It fits the frame while editing, follows keyboard dismissal and leaves the browser in charge during page zoom. Use a readable input size, at least 16 CSS pixels on touch in these examples.
- Give the scrolling pane a name and keyboard focus when users need to scroll it independently. Keep source order meaningful. Use native buttons, labels and links, avoid positive `tabindex`, and restore focus after dialogs. Verify visible focus in every theme. See [accessibility](./accessibility.md).

### Let Safari scroll a photo library

Start with `photos/library.html` for a gallery or feed. The page scrolls. The controls share a grid cell with the photos, so they float without reserving empty strips. They stay at the top and bottom in portrait. Add `juno-frame--side-rail` to place the actions at the trailing edge in landscape.

```html
<body class="juno-frame juno-frame--feed juno-frame--side-rail" data-juno-status-inset>
  <header class="juno-frame__header"><h1>Landscapes</h1></header>
  <nav class="juno-frame__footer" aria-label="Library controls">
    <a href="#first">Back to top</a>
  </nav>
  <main class="juno-frame__main">
    <a href="./index.html?photo=matterhorn" id="first">
      <img src="./images/matterhorn.jpg" alt="Matterhorn" />
    </a>
    <!-- Render the remaining rows here, with reserved image sizes. -->
  </main>
</body>
```

- **Before first paint**, serve enough content to scroll. Use intrinsic image dimensions or CSS aspect ratios so the page has height before decoding. Keep `overflow: visible` from the root through the gallery. Even `overflow-x: hidden` on a wrapper can make it the scrolling ancestor of sticky controls.
- **Keep actions compact** with `position: sticky` and `inline-size: fit-content`. The scaffold handles positioning and physical insets. Put contrast on the individual controls. The photo grid belongs in your own layout stylesheet.
- **Open a separate viewer** for pinch, pan and horizontal swiping. The example links only to its bundled images. A direct link to an unknown key opens the usual viewer. Back returns to the same library position, size and style when the browser restores the history entry.

**Browser viewers in the scrolling gallery preview.** Where your build includes `[data-juno-tab-viewer]`, a host rule such as `.app { position: fixed; }` can override it. The selectors have equal specificity in the same cascade layer. Load the scaffold after the fixed rule or lower the host selector to `:where(.app)`. Check the computed position on the viewer. Expect `relative` in a supporting browser tab. In an installed window the app keeps control of positioning.

In the iOS 26.3 test, Safari left a dark strip above the library after returning from a fixed viewer. Put `data-juno-tab-viewer` on the viewer that opens from the library. In browser tabs the scaffold keeps this element in normal flow, sets its height to `100dvh` and clips overflow. Its controls stay anchored to the viewer. In a Home Screen window the attribute has no effect.

```html
<body class="juno-frame juno-frame--screen juno-frame--bleed" data-juno-tab-viewer>
  <!-- Put the photo and its controls here. -->
</body>
```

An existing viewer can use the attribute without the frame classes. Load the scaffold after any conflicting host rules and keep the page margin at zero. Reserve this layout for a full-screen media viewer with no text fields. Keep keyboard-aware forms on their own screen.

In the [Safari experiment](./research/iphone.md#photos-under-safaris-bars), real photos continued behind both browser bars. The browser decides whether to draw that effect. Size controls using the visible viewport and safe areas. Leave the screen frame, root scroll lock and keyboard height binding off the scrolling page.

### Existing shells and dialog portals

For an app with its own layout, bind the visible rectangle to the nearest common ancestor of the app and its overlays. The default is `document.documentElement`, so a portal under `body` receives the same values as the app. Pass an element to restrict inheritance to that subtree.

```js
import { bindViewport } from '@junoput01/junoui/visual-viewport';

const release = bindViewport();
// Call release() on unmount.
```

```css
.app-shell,
.dialog-stage {
  position: fixed;
  inset-inline: 0;
  top: var(--juno-viewport-offset, 0px);
  height: 100vh;
  height: var(--juno-viewport-height, 100dvh);
}
```

Apply these rules to each **independent** fixed root. A dialog inside an already adjusted shell needs the offset only once. Leave scrolling, safe-area padding and focus management with the app. Use this helper **or** the automatic `/viewport` frame helper for a given shell.

The optional ES module has no CSS or frame dependency. It coalesces resize and scroll events, skips unchanged values, shares listeners between subscribers on the same root and releases its overrides during page zoom. The last cleanup restores previous inline values. Without a visual viewport or DOM the CSS fallbacks apply. The [starter ZIP](https://junoput.github.io/junoui/dist/junoui-starter.zip) includes `visual-viewport.js` and its type declarations. Use a module import from a served page. The viewport module is available from version 0.11.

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

**Class checks.** `juno-reveal` is an event name. Older `junoui/testing` builds can flag the literal in `new Event('juno-reveal')`. If that happens, limit any temporary exception to this exact name and check that it never appears as a CSS class. Remove the exception once the scanner recognises event calls.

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

If a whole screen has no `transitionend` handlers, use `data-juno-instant-layout="subtree"` on that screen. This includes every descendant and their pseudo-elements. The phone examples use it on `html` so returning to a scrolled grid never measures a tile halfway through resizing. Keep the narrower, valueless attribute on individual layout elements when controls need transition events. See [the reduced-motion measurements](./research/iphone.md#check-the-first-frame-with-reduced-motion).

## 3. Put a photo behind its controls

The [starter](https://junoput.github.io/junoui/themes/showcase/starter.html) includes the full HTML, CSS and gesture code. For an existing app with the same markup, import `@junoput01/junoui/scaffold` and `@junoput01/junoui/gallery`. Set `class="juno-gallery juno-frame juno-frame--screen juno-frame--bleed juno-frame--side-rail"` on the screen. The scoped gallery CSS uses the starter’s element names and IDs, including `#viewer`, `#grid` and `#strip`. Supply your own gestures or adapt `photos/app.js` from the ZIP. The host controls the status bar.

Add `.juno-frame--bleed` alongside `.juno-frame--screen`. The main region now reaches all four edges. The bars float inside that frame and own the safe-area padding. Their empty space passes touches to the media. Only their children intercept taps.

```html
<body class="juno-frame juno-frame--screen juno-frame--bleed">
  <header class="juno-frame__header">
    <a href="./library.html">Library</a>
  </header>
  <main class="juno-frame__main" aria-label="Photos">
    <div class="juno-pager" role="group" aria-label="Album" tabindex="0">
      <img src="./first.jpg" alt="Clouds below the summit" />
      <img src="./second.jpg" alt="A wave breaking on a beach" />
    </div>
  </main>
  <footer class="juno-frame__footer">
    <button type="button" aria-pressed="false">Favorite</button>
  </footer>
</body>
```

```css
.juno-pager img {
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
}
```

This snippet shows geometry. The starter's `photos/app.js` implements selection, button actions and gestures.

| Action                                                     | Result                                                                         |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Swipe at normal size, use the arrows or select a thumbnail | Change image                                                                   |
| Single tap on an image                                     | Show or hide the controls                                                      |
| Pinch or double-tap an image                               | Change the image scale around the touched point                                |
| Drag or press an arrow key while enlarged                  | Pan the selected image                                                         |
| Tap Reset zoom, press `0` or Escape                        | Restore the original scale                                                     |
| Select Fit whole photo                                     | See the uncropped image inside the clear area, or fill the screen again        |
| Open Photo details                                         | Zoom with a button, change the pinch preference, save a copy or compare styles |

The reusable pager uses native scroll snap. Only the Photos example takes over pinch gestures. It transforms the selected image inside its clipped slide. The controls are siblings, so they retain their position and hit area. The grid has a vertical scroller and the filmstrip a horizontal one. A control that is already selected stays selected through a style change.

The frame uses [`touch-action: manipulation`](https://webkit.org/blog/5610/more-responsive-tapping-on-ios/) for immediate taps. It preserves pinch zoom for normal text. Avoid disabling zoom in the viewport meta tag or intercepting all touch events on the document. Keep [single-pointer alternatives](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html) for gesture-only features.

### Choose the status bar before installation

[Switch status bars on the same photo](https://junoput.github.io/junoui/themes/showcase/landscape.html?orientation=portrait&status=system) to compare button placement. The preview preserves your photo and simulates the space reserved by the system bar.

[Compare the installed top edges](./research/status-bar.jpg) on the iPhone 17 Pro simulator. On the physical 11 Pro, the system bar kept the controls sharp **24 CSS pixels higher**. That came with a solid strip behind the clock. If the image needs to reach the very top, allow space for the system fade.

**For a sharp header close to the clock**, open [`photos/system.html`](https://junoput.github.io/junoui/themes/showcase/starter/photos/system.html) in Safari and install it as **Juno Clear**. It omits the status-bar override. The clock has its own strip, with the buttons starting 8 CSS pixels below it at the default text size. This is the recommended choice for sharp controls. The system entry keeps the real safe inset and adds no 24px clearance. Both viewers use small contrast backgrounds with no backdrop blur, including the details dialog. To use the system entry from the scrolling library, open `photos/library.html?status=system`. The library uses the system entry automatically when launched as a standalone app. Flight log also leaves the status bar to iOS.

In a [fresh 17 Pro simulator install](./research/iphone.md) the page started 62px below the screen top and reported a zero top inset. An older icon still reported 62px inside the page. Leave the real inset intact and avoid subtracting a fixed number. Choose an initial page and manifest colour that suits the opening screen. The system strip can retain that colour when the page changes.

**For an image behind the clock**, install [`photos/index.html`](https://junoput.github.io/junoui/themes/showcase/starter/photos/) as **Juno Photos**. The two launch pages share one source, layout and app code. `npm run build:themes` generates `system.html` from `index.html`. Use the separate launch URLs and manifests when comparing the icons. The Home Screen can retain an earlier choice after a page reload.

**For a photo viewer in a Safari tab**, [WebKit can sample the background](https://bugs.webkit.org/show_bug.cgi?id=319479) and may ignore the theme hint. The viewer matches the document, the viewer background and `theme-color` to the visible top of each bundled image. Its internal grid, Fit and local files use a neutral colour. For a continuous gallery behind the browser bars, start with the [scrolling library](#let-safari-scroll-a-photo-library).

When replacing the opening image, set `--photo-edge` and the `theme-color` meta tag in `photos/index.html` to the same colour as `theme_color` and `background_color` in both photo manifests. This supplies the first frame before the image loads.

Photos in edge-to-edge mode and Fit use this [Apple-specific status bar setting](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariHTMLRef/Articles/MetaTags.html).

```html
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
```

Use that setting only if extending media behind the clock is important. [WebKit considers this mode deprecated](https://bugs.webkit.org/show_bug.cgi?id=317153#c2), and the effect varies between iOS releases. The supported system status bar is the safer default for a form or dashboard. Test a fresh icon when you change modes.

A [report for iOS 27.2.1](https://bugs.webkit.org/show_bug.cgi?id=301994#c20) describes system blur extending below the safe inset. In a translucent portrait window the frame adds up to 1.5rem of clearance above controls. This is a tunable design margin. Override `--juno-status-clearance` on the frame if testing suggests a different value. The extra clearance drops to zero when the reported top inset is zero. Setting the margin to zero raises the controls into the system effect. A page cannot reliably turn off the blur over an image behind the clock. For inspection use **Fit whole photo** and tap once to hide controls.

On affected translucent portrait installs, the scaffold sizes the document to `min(100lvh, 100dvh + env(safe-area-inset-top, 0px))`. This let WebKit expose the missing area on both tested screens. The body still follows the dynamic height. The correction is confined to the standalone screen frame. Avoid hard-coded device offsets and leave ordinary Safari tabs alone. See [the before and after readings](./research/iphone.md).

## 4. Let the app respond to rotation

### Reuse the controls in landscape

[Rotate the live examples](https://junoput.github.io/junoui/themes/showcase/landscape.html) with the iPhone 11 Pro and 17 Pro profiles. Pick a different photo, check a task or start a note before rotating. The preview loads the real starters and simulates device insets. Use a real Home Screen install to judge system overlays and gestures.

![Landscape examples with simulated iPhone 11 Pro insets. Photos has a vertical filmstrip and right-hand controls. Flight log has a navigation column beside the route and trip details.](./landscape-preview.jpg)

Add `.juno-frame--side-rail` to the screen frame in section 2. Keep the existing header, main, footer and focus order. The layout switches in landscape at widths of at least 480 CSS pixels when the height is at most 560 pixels or the primary pointer is coarse. This includes short browser windows and touch tablets. A tall desktop keeps the usual layout. The modifier is optional and works across themes.

- **Flight log** uses the footer as a leading navigation column. A direct `nav` stacks vertically. The rail width defaults to `5.75rem` and accepts `--juno-frame-rail-width`. If vertical space runs out, the rail can scroll independently. Keep the main content in its own pane.
- **Photos** adds `.juno-frame--bleed`. The footer becomes a transparent overlay that separates two groups. The thumbnail rail scrolls vertically. Actions sit on the other side, leaving the middle open for a horizontal swipe. The photo still reaches every edge. Keep the first and last header buttons clear of the rail.
- **Both layouts** keep physical left and right insets on their own edges when content direction changes. Use logical properties for navigation and labels. The examples keep touch targets at least 44 × 44 CSS pixels. Use `@container juno-rail (height < 230px)` to adapt the contents of a short rail, such as arranging photo actions in two columns.

**Compare both photo layouts.** In the preview choose **Bottom actions** and use **Flip**. Navigation and the filmstrip move across the photo. The action row stays above the home indicator. Choose **Side actions** to restore the two vertical groups. In the viewer itself use **Photo details → Bottom actions in landscape**. The viewer remembers this setting locally when storage is available. The query `?actions=bottom` or `?actions=side` opens a particular view.

**Use physical edges when needed.** Set `data-juno-rail-edge="left"` or `"right"` on the frame to position the navigation column or the scrolling library’s tools. Without this attribute, document direction sets the default. In an installed window the starter’s optional `rail.js` watches orientation on a frame marked `data-juno-auto-rail`. Browser tabs and conflicting angles keep the normal layout. A direct half turn left Safari’s reported angle unchanged on the test simulator. It uses the [measured phone mapping](./research/iphone.md#landscape-camera-placement), so confirm the camera position on other devices or supply the edge yourself. Always keep both side insets.

### Use the same physical edge in a custom shell

Use the optional `/rail-edge` entry when your app owns its markup. The module has no CSS or DOM side effects on import. It assumes a portrait-native phone with a camera at the portrait top. Keep both physical insets. Verify that orientation on the devices you support before choosing a smaller edge margin.

```js
import { subscribeRailEdge } from '@junoput01/junoui/rail-edge';

const shell = document.querySelector('.app-shell');
const stop = subscribeRailEdge((edge) => {
  if (edge) shell.dataset.junoRailEdge = edge;
  else shell.removeAttribute('data-juno-rail-edge');
});
// Call stop() when the shell unmounts.
```

The callback runs immediately and again only when the result changes. It receives `'right'` at 90°, `'left'` at 270° or −90°, and `null` in portrait, browser tabs, conflicting or unknown orientations, and server rendering. Clear the attribute on `null` so the CSS default takes over. A half turn can keep the same width and height. The helper listens to orientation and media changes, resize and `pageshow`.

Use `resolveRailEdge()` for a single reading. Both functions accept an optional window as their last argument, for example `subscribeRailEdge(onEdge, frame.contentWindow)` for a same-origin frame. TypeScript consumers can import `type RailEdge`. The starter also ships `rail-edge.js` and its declarations for a served page. Use one subscriber to drive each rail.

**To follow reported angles in Safari too**, set `data-juno-auto-rail="placement"` on the starter frame. A custom shell can use the placement API instead. Pass both values through so the scaffold and gallery can distinguish a browser hint from an installed reading.

```js
import { subscribeRailPlacement } from '@junoput01/junoui/rail-edge';

const shell = document.querySelector('.app-shell');
const stop = subscribeRailPlacement(({ edge, source }) => {
  if (edge) {
    shell.dataset.junoRailSource = source;
    shell.dataset.junoRailEdge = edge;
  } else {
    delete shell.dataset.junoRailEdge;
    delete shell.dataset.junoRailSource;
  }
});
// Call stop() when the shell unmounts.
```

`resolveRailPlacement()` returns the same `RailPlacement` object for a single reading. The `source` is `'installed'`, `'tab'`, or `null` when the side is unknown. A source change triggers the subscriber even if the side stays the same. With `data-juno-rail-source="tab"`, the scaffold and photo rail ignore compact spacing. Custom CSS should likewise keep both full hardware insets. Safari can report the previous angle after a direct half turn. A turn through portrait or a fresh `pageshow` can update the hint.

### Keep actions near the home indicator

```html
<!-- Inside the full-bleed screen frame, in the same footer as the rail -->
<footer class="juno-frame__footer">
  <nav aria-label="Thumbnails"><!-- Photo buttons --></nav>
  <div role="group" aria-label="Photo actions" data-juno-bottom-actions>
    <!-- Use one short row of buttons with 44px targets. -->
  </div>
</footer>
```

In a full-bleed landscape frame, `data-juno-bottom-actions` anchors a group at the physical bottom. Keep the actions compact so they clear the rail on a small screen. The starter’s `photos/rail.css` positions the two corner buttons and the thumbnails together. The `/gallery` export includes these rules inside `.juno-gallery`. Choose the edge with `data-juno-rail-edge` on that element. The layout works with either skin.

**Spacing on a verified phone.** In the 17 Pro preview compare the normal safe inset with the 20px and 16px options. The optional `--juno-rail-inset` is the total distance from the outer edge to a centred navigation rail. The preview sets it only on the selected landscape profile. The scaffold applies it to the navigation column. The photo sample uses it for the thumbnail strip when the actions are at the bottom. Neither changes the safe-area variables.

Leave this property unset on unknown devices and rails that reach a corner. Check the hardware side and the usable vertical range before reducing a system inset. For a custom overlay, read the property on the short centred group alone, and leave your toolbar, dialog and bottom controls on the normal insets. See the [measured comparison](./research/iphone.md#comparing-rail-spacing).

### When one orientation is essential

Start with `"orientation": "any"`. When a workflow needs a particular shape, the [web app manifest](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/orientation) can request `"portrait"` or `"landscape"`. A supporting browser may also accept [`screen.orientation.lock()`](https://developer.mozilla.org/en-US/docs/Web/API/ScreenOrientation/lock) after a user action, sometimes only in full screen. Feature-detect both lock and unlock, handle rejection and release the lock when leaving the task.

The tested iPhone offered neither method in Safari or the installed app. CSS can display a prompt without changing the device orientation. Fit demonstrates the fallback with an **Either** control outside the guarded region.

```html
<section class="juno-orientation" data-juno-orientation="landscape">
  <p class="juno-orientation__prompt">Turn your phone to see the wide view.</p>
  <div class="juno-orientation__content">Wide view</div>
</section>
```

The guard responds to the viewport's aspect ratio. It keeps the task in the DOM. Set the attribute to `any` or remove it to show the content again. Provide a usable alternative for mounted devices. [WCAG orientation guidance](https://www.w3.org/WAI/WCAG22/Understanding/orientation.html) allows restricting a view only when the orientation is essential. A web app cannot promise a hard lock on every iPhone.

## 5. Test the actual icon

1. From a checkout run `npm ci` and `npm run phone` on a trusted LAN. If there are multiple interfaces, supply the Mac's private IPv4 address with `npm run phone -- 192.168.1.12`. **Screen check** opens Fit. Start with **Photos · scroll** for the scrolling library. **Photos · edge** opens Juno Photos, **Photos · system** opens Juno Clear and **Flight log** opens the fixed workspace. **Clock test** opens a plain page for [checking the status icons after rotation](./research/iphone.md#plain-page-control-for-missing-status-icons). The ordinary `npm run showcase` preview stays on localhost.
2. Open **Screen check** in Safari. Confirm **Browser**. Run the scroll test, try horizontal swipes, focus the input, dismiss the keyboard and rotate both ways. Check that page offsets, horizontal overflow and bar drift return to zero.
3. Use [Share → Add to Home Screen](https://support.apple.com/guide/iphone/turn-a-website-into-an-app-iphea86e5236/ios) with **Open as Web App** enabled. Launch the new icon and confirm **Home Screen**. Repeat the sequence. Try a fresh launch in landscape as well as rotating from portrait. Check the edges by eye and tap actual buttons. In **Orientation → Rotation readings**, choose the physical camera edge, rotate the phone through a half turn and record the other edge. The two rotations can have identical dimensions.
4. In portrait with a positive top inset, **Safe area → Extra space below the clock** moves the Fit header. Compare zero to the default, then find the smallest spacing at which the icon looks sharp. The export records `extraTop` in CSS pixels. The judgement about sharpness is visual. Choose **Use default spacing** when done.
5. Install the intended example too. Check thumbnail navigation, controls over a bright photo, zoom back to normal, type a note, switch themes and resume after backgrounding. Test with larger text, reduced motion, VoiceOver and the target keyboard. A simulator complements a real phone.
6. In Fit, **Save measurements** exports up to 50 recent readings. The export omits typed text, images and device identifiers. Record device model, OS, install mode and outcomes alongside it. Keep only small, reviewed samples in [research](./research/iphone.md).
7. Stop the preview with Ctrl+C. The preview links and their icons are temporary. The read-only server exposes only the listed example assets under a random path. Anyone with the link and network access can load the samples. It uses plain HTTP. Use sample data only.

### Offline and production

For an enduring icon, host the built app at a stable HTTPS address. Use your own manifest name, icons, scope and start URL. [Service workers](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers) need a secure context, with a localhost exception for development. A phone accessing your Mac by private HTTP address does not get that exception.

The starter examples each register a worker within their own folder. They cache an explicit list of bundled assets and try the network first. Update `sw.js` and its file list when shipping an update. Verify an online launch before testing offline. Use the example storage only for demo data. The viewer uses object URLs for local files and keeps only sample favorite keys and the pinch preference in local storage. The flight log keeps checklist state and notes in that browser.
