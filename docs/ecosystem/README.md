# One family of apps

A person who knows how to change an album cover should recognise how to edit a flight log. Keep the controls, feedback and keyboard behaviour familiar. Let each product choose its own look.

**[Implementation roadmap](./roadmap.md)** · [Foundation](./foundation.md) · [Interaction](./interaction.md) · [Appearance](./appearance.md)

## Try the boundary

Open `guide.html` in the starter ZIP to explore all four layers beside a working editor. The roadmap at the bottom shows which reviews can run in parallel.

Open `settings/index.html` in the [starter](../README.md). Rename the album, switch from Ink to Orbit, then choose **Scaffold only**. Your draft, selected cover and save action should still work. **Revert** lets you check how focus returns after a dialog.

## Who owns what?

| Decision                        | Shared in junoui                                    | Supplied by the app                              |
| ------------------------------- | --------------------------------------------------- | ------------------------------------------------ |
| [Structure](./foundation.md)    | Frames, scroll areas, safe insets, target sizes     | Content, region order and layout for this task   |
| [Interaction](./interaction.md) | Keyboard and feedback conventions, examples, checks | Event handling, navigation, validation and state |
| [Appearance](./appearance.md)   | Tokens, styles, focus indicators, motion            | Brand, assets and optional local styling         |
| Product                         | An example to copy                                  | Data, permissions, storage, network and recovery |

### Dependencies

Arrows point from a consumer to what it uses. Dashed lines are optional. The library can describe an interaction without running the app.

```mermaid
flowchart LR
  Screen["Screen · index.html"] --> Structure["Frame + layout.css"]
  Screen --> Product["Application · app.js"]
  Product --> Form["Interaction · form.js"]
  Product --> Data["Storage or API"]
  Screen -.-> Skin["Appearance · theme.css"]
  Skin --> Tokens["Design tokens"]
  Screen -.-> Viewport["One viewport helper"]
```

## Where the code lives

```text
themes/
  src/css/scaffold.css           Shared frame and geometry
  src/css/components/           Themed controls and state selectors
  tokens/                       Theme values
  showcase/starter/
    theme.js                    Optional style picker
    settings/
      index.html                Regions, native controls and labels
      layout.css                Screen layout, even with the theme off
      theme.css                 Optional visual treatment
      form.js                   Editable form and confirmation behaviour
      app.js                    Album preview and persistence
src/js/                         Optional viewport helpers
test/visual/themes/             Browser checks against real screens
```

Keep **one repo and one package**. `@junoput01/junoui/scaffold` can stand alone. Add `/themes` for a whole document, `/scoped` for a section, or keep an existing theme. The original `/css` users can stay on their current imports. See the [setup guide](../README.md) for version requirements.

For a new pattern, start in a starter screen. Share a rule when a second screen needs the same behaviour and there is a test for it. Keep product decisions in the app. This follows the [project charter](https://github.com/junoput/junoui/blob/main/docs/CHARTER.md).
