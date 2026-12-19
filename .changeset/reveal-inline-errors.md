---
'@junoput01/junoui': minor
---

Keep an invalid field and its message visible together above the keyboard when they fit. Wrap them in `data-juno-reveal` and dispatch a bubbling `juno-reveal` event on the focused field after rendering an error. The screen helper and `bindViewport` with `revealFocus: true` share the behaviour. A normal-flow form can explicitly opt into page scrolling with `data-juno-reveal="document"`. A plain `bindViewport()` still only measures.
