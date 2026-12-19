# Ecosystem roadmap

**Goal** · Ship a settings screen, a viewer, a gallery, a form and a dashboard that share navigation, feedback and accessibility conventions while supporting different visual identities.

[Architecture](./README.md) · [Foundation](./foundation.md) · [Interaction](./interaction.md) · [Appearance](./appearance.md)

## Delivery order

```mermaid
flowchart LR
  A["1 · Contracts"] --> B["2 · Settings"]
  B --> C["3 · Photos"]
  B --> D["4 · Flight log and forms"]
  C --> E["5 · Consumer pilot"]
  D --> E
  E --> F["6 · Release"]
```

The estimates assume one engineer familiar with the repo. The two middle tracks are independent and can run in parallel with a second engineer. Allow **12–19 engineering days** in total, plus device access and review time. Re-estimate the remaining work after the pilot.

| Step                     | Effort   | Work                                                                                                               | Exit check                                                                                    |
| ------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| 1 · Define the split     | 1–2 days | Record ownership, imports, state transitions and exceptions.                                                       | A contributor can place a change without adding a package.                                    |
| 2 · Settings             | 2–3 days | Build one reference from markup to storage. Package it with a working style switch.                                | Save, retry and cancel work with all themes and with the theme off.                           |
| 3 · Photos               | 3–4 days | Review the existing library and viewer together. Align action placement and focus return.                          | Open a tile, rotate, zoom, return to the same tile and scroll position. Controls stay usable. |
| 4 · Flight log and forms | 2–4 days | Apply the same checks to the dashboard, note editor and Print studio.                                              | Change style mid-task. Keep the note, checked items, file name and keyboard order.            |
| 5 · Consumer pilot       | 2–3 days | Try the packed files on one existing settings screen and a viewer with a custom theme.                             | The app keeps its branding, portals, working shortcuts and independent state.                 |
| 6 · Release              | 2–3 days | Run device and package checks. Review the migration notes and publish the verified demo with the approved release. | Fresh install and upgrade both pass. Previous version is available for rollback.              |

### Current scope

Steps 1 and 2 have a working reference. The gallery, viewer, dashboard and form still need a full review against the shared conventions.

**First consumer check · 19 December 2026.** An existing photo app kept its own theme and installed the private `0.11.0-internal.11` tarball. Its team reported 10 passing checks across WebKit and Chromium. They covered inline errors in a scrolling document and a fixed pane, Enter on a focused field, manual scrolling, invalid viewport recovery, switching credentials and the 11 Pro Search geometry. See [keyboard integration](../mobile.md#keep-an-error-with-its-field) and [device evidence](../research/iphone.md#safari-search-on-the-11-pro).

The team later reported 44 of 44 mobile checks passing on each build, 0.10 and the internal.11 preview. In the [17 Pro simulator test](../research/iphone.md#sign-in-and-rotation-on-the-17-pro-simulator), both sign-in errors stayed visible and the rail followed both turns. The missing status icons also occurred on a [plain page without JunoUI](../research/iphone.md#plain-page-control-for-missing-status-icons). Compare both installs on a physical iPhone before closing this part of step 5. The broader app review and public release remain open.

## Implementation checklist

1. **Inventory.** Start with the [screen table](./foundation.md#choose-a-starting-screen). Identify which element scrolls, who owns each inset and which element receives focus on return.
2. **Build in layers.** Write the HTML and `layout.css`. Test the native controls. Add the app-owned interactions and storage adapter. Add `theme.css` last. Reuse the existing token roles.
3. **Prove reuse.** Compare the two implementations before extracting code. A shared geometry rule belongs in `themes/src/css/scaffold.css`. A visual component belongs in `themes/src/css/components/`. A workflow stays in the examples or consuming app.
4. **Pilot.** Use a disposable checkout with the current package pinned. Record its layout and keyboard order first. Add the new package with the existing theme. Test a sibling dialog, save failure and orientation change. Remove duplicated code only after parity.
5. **Release.** Review the package diff and changeset with the app owner. Keep the previous dependency lock and starter ZIP for rollback. Revert the adoption commit if a control becomes unreachable or a task loses state.

## Evidence to collect

| Gate              | How to verify                                                                                                                                                                                |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source and bundle | `npm run lint`, `npm test`, `npm run test:rust`, `npm pack --dry-run`                                                                                                                        |
| Browser           | Exercise the shared scenarios in WebKit and Chromium. Include 320 × 568, compact landscape, desktop, RTL, reduced motion and large text.                                                     |
| Accessibility     | Use a keyboard and a screen reader. Check names, selection, error announcements and return focus. Verify touch targets on the smallest layout.                                               |
| iPhone            | Check Safari and a fresh Home Screen launch on a notched device and an Island device. Rotate both ways, open the keyboard, dismiss it and resume the app. Record the OS and measured insets. |
| Consumer          | Compare entry points, run the packaged build and follow the [consumer gate](https://github.com/junoput/junoui/blob/main/RELEASING.md).                                                       |

Browser emulation covers deterministic geometry. A physical device check is still needed for system chrome, the real keyboard and assistive technology.

## When to reconsider the repo boundary

Keep independent imports while the layers share maintainers and compatibility tests. If multiple teams need a different release cadence, try a package in this workspace first. Consider a separate repo only with independent ownership, a version policy and a consumer compatibility suite.
