# Foundation

[Overview](./README.md) · [Interaction](./interaction.md) · [Appearance](./appearance.md) · [Roadmap](./roadmap.md)

**A screen must remain usable with its theme disabled.** Native elements supply names and keyboard behaviour. The scaffold arranges the regions. The app decides which content and actions belong in those regions.

## Choose a starting screen

Paths below are relative to the starter ZIP. For source files, start at `themes/showcase/starter/`.

| Task               | Copy                                        | Scroll owner       | Keep stable                             |
| ------------------ | ------------------------------------------- | ------------------ | --------------------------------------- |
| Edit settings      | `settings/index.html`                       | Main pane          | Draft, keyboard order, save status      |
| Browse a gallery   | `photos/library.html` in the iPhone preview | Document in Safari | Selected tile and scroll position       |
| Inspect media      | `photos/index.html` or `photos/system.html` | Media track        | Viewer controls stay outside photo zoom |
| Read a dashboard   | `mobile/index.html`                         | Main pane          | Sections, notes and navigation          |
| Fill in a form     | `index.html`                                | Document           | Values and preview                      |
| Start from scratch | `blank.html`                                | Document           | Heading hierarchy and reading order     |

The library entry is specific to the scrolling gallery preview. The regular Photos example also includes a grid.

## One screen, two orientations

```text
Portrait                         Compact landscape
┌───────────────────────┐        ┌───────────┬──────────────────────────────┐
│ Title           Style │        │           │ Title                  Style │
├───────────────────────┤        │  Status   ├──────────────────────────────┤
│                       │        │           │                              │
│ Main pane       ↕     │   ↻    │  Revert   │ Main pane                ↕   │
│ Preview and fields    │        │  Save     │ Preview and fields           │
│                       │        │           │                              │
├───────────────────────┤        └───────────┴──────────────────────────────┘
│ Status   Revert  Save │
└───────────────────────┘
```

The footer moves into a rail. The fields and buttons keep their identity and source order. The rail can scroll independently on very short screens. A larger screen can show the preview and fields side by side.

### New screen

Use `.juno-frame` for a scrolling document. For a fixed app, opt in on the body. In this example the header and footer stay outside the scrolling pane.

```html
<body class="juno-frame juno-frame--screen juno-frame--side-rail">
  <header class="juno-frame__header"><h1>Settings</h1></header>
  <main class="juno-frame__main">
    <form id="edit">
      <label>Album name <input name="title" required /></label>
    </form>
  </main>
  <footer class="juno-frame__footer">
    <button type="submit" form="edit">Save</button>
  </footer>
</body>
```

- Put task-specific alignment, wrapping and responsive rules in `layout.css`. Use logical edges for text and physical edges for hardware clearances.
- Give each inset one owner. In a full-bleed viewer the overlays own the insets and the image can reach the edges.
- Keep a visible label or accessible name for every control. Use native focus order and avoid positive `tabindex`. Provide a 44 × 44 CSS pixel target for touch, including in the unstyled example.
- Use the automatic `/viewport` script with `data-juno-viewport` on a screen frame when keyboard fitting is needed.

### Existing app

Keep the existing shell, router and brand. Import `@junoput01/junoui/scaffold` only where its classes or hooks are useful. An app with independent fixed panels can use `/visual-viewport` and `bindViewport` on their common root. Release it on unmount. Choose one viewport helper per shell. See [mobile integration](../mobile.md).

**Browser viewers in the scrolling gallery preview.** Where your build includes `[data-juno-tab-viewer]`, a host rule such as `.app { position: fixed; }` can override it. The selectors have equal specificity in the same cascade layer. Load the scaffold after the fixed rule or lower the host selector to `:where(.app)`. Check the computed position on the viewer. Expect `relative` in a supporting browser tab. In an installed window the app keeps control of positioning.

**Check** · Rotate with an edited field, show the keyboard, switch to RTL and increase text size. The main pane still scrolls, no sideways page movement appears and all actions remain reachable.
