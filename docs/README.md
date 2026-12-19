# Build with junoui

**[Ecosystem guide](./ecosystem/README.md)** · [Architecture and roadmap](./ecosystem/roadmap.md) · [Interaction checklist](./ecosystem/interaction.md)

## Start with the demo

In [Print studio](https://junoput.github.io/junoui/themes/showcase/starter.html), pick a theme and choose **Download starter**. Unzip the folder and open `index.html` in a browser. The examples work from disk.

| To change… | Start here                                            |
| ---------- | ----------------------------------------------------- |
| Content    | Add HTML to `blank.html` or edit `index.html`.        |
| Layout     | Keep `scaffold.css` and adjust `layout.css`.          |
| Appearance | Change the theme on `<html>` using the presets below. |
| Behavior   | Replace the export action in `app.js`.                |

Copy HTML from the [component library](https://junoput.github.io/junoui/themes/showcase/) into your page. The starter includes the icons and fonts. For a phone app, start with `mobile/index.html` or `photos/index.html` and follow the [Home Screen guide](./mobile.md).

## Add junoui to an existing app

```sh
npm install @junoput01/junoui
```

**Original components (0.10 and later).** Load the stylesheet in your bundler, then use the [component reference](https://junoput.github.io/junoui/showcase/) for markup. See the [integration guide](./integration.md) for fonts, density and palette settings.

```js
import '@junoput01/junoui/css';
```

```html
<button class="juno-btn" type="button">Save changes</button>
```

**Themed components (0.11 and later).** Check your installed version with `npm ls @junoput01/junoui`. If you have 0.10, the [starter ZIP](https://junoput.github.io/junoui/dist/junoui-starter.zip) includes all four themes. With 0.11 or later, use these imports in place of the original stylesheet.

```js
import '@junoput01/junoui/scaffold';
import '@junoput01/junoui/themes';
import '@junoput01/junoui/themes/fonts.css'; // optional
import '@junoput01/junoui/themes/icons/inline'; // optional
```

The scaffold arranges the page. The theme styles the controls. Your app owns the data and actions. The HTML sets the tab order. To change themes, update three attributes on the existing `<html>` element.

| Theme    | `data-juno-style` | `data-juno-palette` | `data-juno-mode` |
| -------- | ----------------- | ------------------- | ---------------- |
| Ink      | `ink`             | `mono`              | `light`          |
| Mist     | `mist`            | `standard`          | `light`          |
| Graphite | `graphite`        | `mono`              | `dark`           |
| Orbit    | `orbit`           | `flight`            | `dark`           |

For just one section, use `@junoput01/junoui/scoped` in place of the themes stylesheet and set the attributes on a `.juno-theme` wrapper. This requires CSS `@scope` support. Use one inline icon sprite per document. For the preset values, import `@junoput01/junoui/themes/tokens` or `@junoput01/junoui/themes/tokens.json`.

```html
<section
  class="juno-theme"
  data-juno-style="orbit"
  data-juno-palette="flight"
  data-juno-mode="dark"
>
  <button class="juno-btn" type="button">Save changes</button>
</section>
```

## Find a guide

- **Web** · [Getting started](./getting-started.md) · [Components](./components/README.md) · [Layout](./layout.md) · [First paint](./boot-shell.md) · [Browser support](./browser-support.md)
- **Design** · [Guidelines](./design-guidelines.md) · [Accessibility](./accessibility.md) · [Tokens](./tokens-reference.md)
- **Mobile** · [Existing apps and dialogs](./mobile.md#existing-shells-and-dialog-portals) · [iPhone measurements](./research/iphone.md) · [iOS and PWAs](./ios-pwa.md) · [iOS conformance](./ios-conformance.md)
- **Platforms** · [Web](./web.md) · [iOS and Android](./native.md) · [Flutter](./flutter.md)

## Work on the library

Run `npm ci`, then `npm run showcase` to serve the library locally. Open [themed components](http://localhost:8137/themes/showcase/) or the [original components](http://localhost:8137/showcase/). Use `npm run phone` on a trusted network for mobile testing.

Edit shared values in `tokens/`, then run `npm run build` and `npm run gen-docs`. Run `npm test` for the integrity checks and `npm run test:visual` for visual comparisons after installing Chromium with `npx playwright install chromium`.

[Contributing](https://github.com/junoput/junoui/blob/main/CONTRIBUTING.md) · [Release checks](https://github.com/junoput/junoui/blob/main/RELEASING.md) · [Roadmap](./roadmap.md)
