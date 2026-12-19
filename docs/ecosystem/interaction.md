# Interaction

[Overview](./README.md) · [Foundation](./foundation.md) · [Appearance](./appearance.md) · [Roadmap](./roadmap.md)

**Preserve the task.** Keep the draft, selected item, focus and place in the list when the user changes appearance or rotates a phone. Make the next action predictable.

## Shared conventions

| Situation    | Expected behaviour                                                                                                   | Responsibility                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Navigate     | Back returns to the previous context. Closing a temporary view returns focus to its opener or a logical replacement. | App router and native controls        |
| Edit         | Follow reading order. Keep Tab and Shift+Tab available. Enter submits from a single-line field.                      | HTML and form handler                 |
| Confirm      | Name the consequence. Start on the safe choice. Escape cancels. Restore focus after closing.                         | Native dialog and app                 |
| Wait         | Expose a pending state with text. Guard repeat actions. Keep a stable action target.                                 | App sets state. Theme shows progress. |
| Fail         | Explain what failed and what to do. Preserve edits. Focus the invalid field or offer a retry.                        | App and live regions                  |
| Browse media | Pair swipes with named buttons. Zoom the photo independently of the controls. Preserve page zoom on other content.   | Viewer and scaffold                   |

## What happens to a draft?

```mermaid
flowchart LR
  Draft["Unsaved edits"] -->|Save| Check{"Valid?"}
  Check -->|No| Field["Focus invalid field"]
  Check -->|Yes| Save["Saving"]
  Save -->|Success| Done["Store submitted values"]
  Save -->|Failure| Retry["Keep draft for retry"]
  Draft -->|Revert| Confirm{"Discard?"}
  Confirm -->|Escape or cancel| Keep["Keep editing"]
  Confirm -->|Discard| Reset["Restore last save"]
```

While saving, accept further edits but ignore repeat submissions. On success, only the submitted values become the new baseline. Later edits remain unsaved. After a failure, retry the current draft. Switching theme is never a form event.

### Implementation boundary

`settings/form.js` is reference code in the starter. The application owns its lifecycle. It reads the fields, validates the form, connects the dialog and coordinates a single save. `settings/app.js` supplies the album preview, initial values and storage. Replace that adapter when adopting the screen. A framework app can implement the same transitions with its existing form library.

- Use `aria-invalid` with a nearby explanation connected through `aria-describedby`.
- Announce progress and success through `role="status"`. Explain failures in text. Keep the accessible action name during a busy state.
- Revert to the last successful save, never to a partially written draft. Cancel and Escape preserve edits.
- Page navigation, authorisation, persistence and validation policy belong to the product. Loading the stylesheet alone cannot implement them.

### Inline validation

Group the input and message with `data-juno-reveal`. Render the error and focus the invalid field synchronously. On the next animation frame, dispatch a bubbling `juno-reveal` event if the same field is still focused and invalid. This lets a browser finish its focus scroll and covers Enter on an already focused field. If the message is taller than the pane, keep the field visible and let the user scroll. See [keyboard layout and document scrolling](../mobile.md#keep-an-error-with-its-field).

### Revealing a connection secret

Start masked. The app owns the Show or Hide state for the selected connection. Clear that state on every selection change. With two sample connections, reveal A, select B and return to A. Both visits should start masked.

In React, give sibling controls distinct keys even if the probe and secret field share a canonical address. Use `probe:<connection-id>` and `secret:<connection-id>` with a stable identifier. Keep the secret out of the keys.

**Check** · Start with the keyboard. Edit a field, cancel Revert with Escape, trigger an invalid submission, then retry a failed save. With the theme disabled, the same task must remain possible.
