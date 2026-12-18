---
'@junoput01/junoui': minor
---

**Keep photos edge to edge while rotating the controls.** The scoped gallery places contrast on the buttons and labels. It removes the full-width footer gradient, extra top padding and backdrop blur. The system-bar starter keeps controls close to the clock without adding the translucent-mode allowance. This changes the appearance of existing gallery imports. Check any custom controls that relied on the gradient for contrast.

The optional scaffold now supports a document-scrolling library, a browser viewer that returns to the same scroll position, a physical landscape rail and a bottom action row. The starter keeps both safe insets in Safari tabs, where a half turn can leave the angle unchanged. The installed viewer can move the rail when iOS reports the new side.

Existing apps can adopt the changes independently.

- Import `/rail-edge` for physical side selection and orientation updates. The optional Safari placement hint keeps both hardware insets.
- Use `data-juno-status-inset` on a toolbar or a shared root. Older icons with a positive top inset can use `--juno-status-clearance` even after you remove the translucent meta tag.
- Add `data-juno-instant-layout` to individual elements that need immediate inset changes under reduced motion. Choose `data-juno-instant-layout="subtree"` for a region that can work without `transitionend` events.

Opt-in focus reveal clears fractional keyboard overlap. The optional letterbox example retains bottom clearance in a system-bar install. The themed spinner uses two CSS layers so the WebKit accessibility scan completes. All existing package entry points remain available.
