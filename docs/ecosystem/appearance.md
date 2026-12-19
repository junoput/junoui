# Appearance

[Overview](./README.md) · [Foundation](./foundation.md) · [Interaction](./interaction.md) · [Roadmap](./roadmap.md)

**Change the look in place.** Keep the same headings, labels, form values, state attributes and actions. The most important information should be recognisable at a glance in monochrome.

```mermaid
flowchart LR
  Source["themes/tokens"] --> Roles["Semantic CSS variables"]
  Roles --> Controls["Themed controls"]
  Roles --> Local["Optional screen theme"]
  Controls --> View["Same HTML and state"]
  Local --> View
  Native["Browser defaults"] --> View
```

## Choose the smallest surface

| Need                              | Load                                 | Set                                             |
| --------------------------------- | ------------------------------------ | ----------------------------------------------- |
| Custom brand on an existing shell | `/scaffold` as needed                | Your CSS on the existing elements               |
| Full themed app                   | `/scaffold` and `/themes`            | Style, palette and mode on `html`               |
| One themed section                | `/scoped`                            | The three attributes on a `.juno-theme` wrapper |
| Screen from the starter           | Keep `scaffold.css` and `layout.css` | Replace or disable the `data-theme` stylesheets |

These are subpaths of `@junoput01/junoui`. Fonts and icons are optional. Check [version and scope support](../README.md). A portalled dialog must receive the same attributes or live inside the themed region.

### Semantic roles

| Intent                     | Use                                       | Preserve without colour                  |
| -------------------------- | ----------------------------------------- | ---------------------------------------- |
| Primary value and caption  | `--juno-data`, `--juno-label`             | Heading order, weight, words and units   |
| Selected action or focus   | `--juno-active`                           | Outline, check mark or control position  |
| Successful operation       | `--juno-nominal`                          | Confirmation text                        |
| Input that needs attention | `--juno-warning`                          | Specific message and invalid field state |
| Surface and grouping       | `--juno-s0`, `--juno-s1`, `--juno-border` | Spacing and meaningful groups            |

Use colour for meaning sparingly. Give icon buttons a name. A spinner complements a status message. Reduced motion must leave the result and focus location clear.

## Change a theme

Set `data-juno-style`, `data-juno-palette` and `data-juno-mode` together on the existing root. For Orbit use `orbit`, `flight` and `dark`. For Ink use `ink`, `mono` and `light`. The starter's `theme.js` demonstrates this with a native select.

Keep screen geometry in `layout.css`. In `theme.css` choose type, contrast, surfaces, shape and motion. Themed controls may change their internal spacing. Preserve the target floor, allow labels to wrap and recheck small screens when fonts change.

**Check** · Compare Ink, Mist, Graphite, Orbit and Scaffold only. Inspect focus, selection, pending and failure in each. Check light and dark contrast, reduced motion and enlarged text. A custom theme passes the same interaction tests.
