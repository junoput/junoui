# iPhone screen and gesture tests

**18–19 December 2026** · [Run the test](../mobile.md#5-test-the-actual-icon) · [Selected measurements](./iphone.json)

Keep these checks with the scaffold. A change to the screen frame, keyboard helper or media viewer should be reviewed alongside the same device cases.

## Result

In the installed 11 Pro test, sizing the document restored **44 CSS pixels** at the bottom. The whole 375 × 812 screen became available, including the last row of pixels. A subsequent zoom in the installed Photos sample enlarged the image while the Info button stayed 44 × 44 at the same position.

![Two screenshots from the installed 17 Pro simulator. The original leaves a band below the photo. The revised photo reaches the bottom and keeps the title clear of the island.](./home-screen.jpg)

These are captures of the same sample on the **iPhone 17 Pro simulator**. The second includes the revised overlay. The phone with the physical notch supplied numeric readings and visual feedback. The sample image is [Sam Ferrara’s Matterhorn photograph](https://commons.wikimedia.org/wiki/File:Matterhorn_sunset_2016_%28Unsplash%29.jpg).

## Test matrix

The connected **iPhone 11 Pro** ran iOS 27.2.1 with Safari 27.2. The **iPhone 17 Pro simulator** used iOS 26.3 in Xcode 26.3. Both reported a pixel ratio of 3. All measurements below are CSS pixels at 100% page scale. Insets run clockwise from top, through right and bottom to left. Rows show settled examples.

| Device           | State                               | Visible width × height | `100dvh` | `100lvh` | Safe insets      |
| ---------------- | ----------------------------------- | ---------------------- | -------: | -------: | ---------------- |
| 11 Pro           | Safari, upright                     | 375 × 670              |      670 |      710 | 0 / 0 / 0 / 0    |
| 11 Pro           | Safari, keyboard up                 | 375 × 367              |      670 |      710 | 0 / 0 / 0 / 0    |
| 11 Pro           | Home Screen, system status bar      | 375 × 768              |      768 |      812 | 0 / 0 / 34 / 0   |
| 11 Pro           | Home Screen, translucent, original  | 375 × 768              |      768 |      812 | 44 / 0 / 34 / 0  |
| 11 Pro           | Home Screen, translucent, corrected | 375 × 812              |      812 |      812 | 44 / 0 / 34 / 0  |
| 11 Pro           | Corrected, keyboard up              | 375 × 443              |      812 |      812 | 44 / 0 / 34 / 0  |
| 11 Pro           | Home Screen, landscape              | 812 × 375              |      375 |      375 | 0 / 44 / 20 / 44 |
| 17 Pro simulator | Safari, upright                     | 402 × 714              |      714 |      754 | 0 / 0 / 0 / 0    |
| 17 Pro simulator | Safari, landscape                   | 874 × 296              |      296 |      402 | 0 / 62 / 20 / 62 |
| 17 Pro simulator | Home Screen, translucent, original  | 402 × 812              |      812 |      874 | 62 / 0 / 34 / 0  |
| 17 Pro simulator | Home Screen, landscape              | 874 × 402              |      402 |      402 | 0 / 62 / 20 / 62 |

The installed Photos viewer on the simulator reached **402 × 874** with the correction, including after a landscape-to-portrait rotation. A fresh portrait launch sometimes already filled the screen. A reload or a change of orientation could expose the short window. Reproduce both paths. Measurements from a browser tab, simulator and installed app answer different questions.

## Replaying a rotation

The [phone preview](https://junoput.github.io/junoui/themes/showcase/landscape.html) applies measured portrait and landscape insets to the running examples. The cutout drawings are approximate. The [landscape examples](../landscape-preview.jpg) show the 11 Pro profile. Switch profiles to compare how much of the image and route stays visible.

`test/visual/landscape.spec.mjs` replays the 812 × 375 and 874 × 402 Home Screen rectangles, plus the shorter 874 × 296 Safari window, from [the saved readings](./iphone.json). It also uses synthetic asymmetric insets, a short keyboard and a smaller phone. The tests check hit areas, edge clearance, reading direction, swipe axes and whether the active photo, checklist and draft survive a turn. The saved 11 Pro data predates the side controls. Independently verify reach and system gestures on the physical phone.

## The missing area

The original translucent layout cleared the top notch, but the window ended one status bar above the bottom edge. A scroll test could still report perfectly aligned bars. [WebKit issue 313800](https://bugs.webkit.org/show_bug.cgi?id=313800) describes similar geometry. Always test the visible edge as well as bar drift.

1. The 11 Pro reported a 768px visual viewport, a 44px top inset and a large viewport height of 812px. An extra fixed `100lvh` element reached past the window, but a hit test at y = 768 failed.
2. Setting the **root element** to the large viewport height changed the visual and dynamic height to 812. The bottom field ended at y = 770, eight pixels above the 34px lower inset. The last pixel at y = 811 hit the app.
3. Removing the rule restored the 768px window. Reapplying the bounded rule in the scaffold produced 812px again. The root's `clientHeight` could still read 768. The visual viewport, control bounds and hit tests were the useful checks.
4. A second icon installed with a system status bar behaved differently. Its zero top inset and 768px visual height were consistent with a reserved strip **above** the content. A taller document alone did not recover that space.

The shipping rule is scoped to the standalone, portrait, translucent screen frame. It sets `html` to `min(100lvh, 100dvh + env(safe-area-inset-top, 0px))`. The app uses `100dvh`. If a shortfall remains, the frame counts at most the top inset toward bottom clearance. The fallback keeps controls in the available window. It cannot expand a window the OS refuses to expose.

## The top edge is a separate constraint

The user confirmed that the full-bleed install filled the screen and the actions stayed in place, then reported a shadow extending below the notch. WebKit's [iOS 27.2.1 report](https://bugs.webkit.org/show_bug.cgi?id=301994#c20) includes an example where the effect extended roughly 20 pixels past the safe inset. [WebKit's status bar guidance](https://bugs.webkit.org/show_bug.cgi?id=317153#c2) deprecates `black-translucent`. Its behavior is an empirical option for media apps, with no guarantee that pixels behind the clock will stay sharp.

### The same buttons in two Home Screen installs

![iPhone 17 Pro simulator, installed apps. The system bar reserves a strip above the high controls. The edge-to-edge photo extends behind the clock with the controls a little farther down.](./status-bar.jpg)

These are crops from separate Home Screen launches on the **17 Pro simulator**. The clock area on the left is a uniform colour chosen for the opening photo. On the right, the photo itself reaches the top. The table below records the **physical 11 Pro** test.

| Choice                                                                                    | Window    | Clock area outside the page | Button top in page | Button top on screen | Visual check on the 11 Pro                    |
| ----------------------------------------------------------------------------------------- | --------- | --------------------------: | -----------------: | -------------------: | --------------------------------------------- |
| [System bar](https://junoput.github.io/junoui/themes/showcase/starter/photos/system.html) | 375 × 768 |                          44 |                  8 |                   52 | High controls sharp, solid strip behind clock |
| [Edge to edge](https://junoput.github.io/junoui/themes/showcase/starter/photos/)          | 375 × 812 |                           0 |                 76 |                   76 | Controls sharp, photo soft near clock         |

Both installs had 44 × 44 targets, a working hit test and no header gradient, title shadow or button backdrop filter. The system-bar check took place with the library open and scrolled. The button and title still began at y = 8 in the page. The screen coordinates above add the reserved status area to the measured in-page positions.

[Compare status bars on the same photo](https://junoput.github.io/junoui/themes/showcase/landscape.html?orientation=portrait&status=system). Switch between **System bar** and **Edge to edge**, then rotate. The 11 Pro preview replays the two measured window sizes. The 17 Pro profile reserves the measured 62px system strip. The preview shows spacing and the opening colour. It cannot reproduce the iOS compositor effect.

**Choose the system bar for high, sharp controls.** Leaving the override out at installation gives the clock its own surface. The document and viewer supply a matching colour that iOS can extend up to the top edge. The viewer derives it from the bundled sample's upper crop and keeps it neutral for the library and local files. The system can still show a solid strip. See the [independent WebKit investigation and tests](https://github.com/rexdotsh/ios-pwa-top-blur).

The simulator revealed a launch timing problem. Sampling the image after decode left the first portrait launch with a dark band (`#101114`). After rotation the band matched the sky (`#6a7eb1`), although one rotated capture lacked clock glyphs. Supplying the sky colour with the initial HTML before the photo loads produced the same blue on a fresh portrait launch, with the clock visible. The transition to the image was at pixel 186 in the 3× screenshot, exactly 62 CSS pixels. The button stayed high throughout. The 11 Pro user verified the sharp controls and solid strip before the launch colour change. The colour change was checked on the simulator.

A separate photo app confirmed this on the iPhone 17 Pro simulator with iOS 26.3. A fresh system-bar icon opened a 402 × 812 CSS pixel window on the 402 × 874 screen. The reported insets were 0 at the top and 34 at the bottom. Its controls were sharp 4px into the page, or 66px from the top of the screen. Juno Clear uses 8px inside the page, so its equivalent button starts at 70px. The earlier icon still reported a 62px top inset after the HTML changed.

To replay the older icon, put `data-juno-status-inset` on the host and set `--juno-status-clearance: 12px`. In the separate photo client the older icon placed controls at y = 78 (62px safe area, 12px clearance, 4px inside the toolbar). The browser test replays the same math with the translucent meta tag absent. A new icon with a zero top inset adds no clearance. This optional allowance changes layout only.

The system strip kept its launch colour when the app changed both the page background and `theme-color` during that session. Pick a launch colour that works with the opening screen. Changing the page colour can still help Safari, but it cannot guarantee a matching system strip as the photo changes. Keep the raw top inset on existing installs and retest with a new icon. See `systemInstall` in [the measurements](./iphone.json).

**Choose the translucent option for an image behind the clock.** The revised viewer drops the full-width dark gradient and gives the text and each button a small contrast background. In portrait with a translucent status bar the scaffold adds up to 1.5rem of clearance. At the default font size this moves the top of the controls from y = 52 to 76 on the measured 11 Pro geometry. The user confirmed that the controls looked sharp after this change. A final Inspector check measured the top-left button at (16, 76), 44 × 44, and the title at y = 76. It confirmed that the header gradient, button blur and text shadow were absent. Only the clock area still looked soft. The clearance is an adjustable design choice. **Fill** keeps the image edge to edge. **Fit whole photo** moves the entire composition inside the unobscured region. Tap the photo once to hide the bars.

To compare clearance without changing any other styling, open Fit in portrait from its Home Screen icon. In **Safe area**, adjust **Extra space below the clock**. At zero, the title sits close to the inset. Compare the icon and text at the default and record the smallest clear setting alongside the device and OS. This test changes placement only. The compositor effect cannot be measured from page CSS. The exported `extraTop` reports the spacing applied to the header.

### Home Screen rotation and bottom clearance

In an installed photo client on the 17 Pro simulator, iOS 26.3 kept reporting a screen of 402 × 874 after rotation. The **window** was 874 × 402 and the bottom inset was 20px. Comparing only the two heights incorrectly removed that space. Both side insets were 62px, so their values alone cannot identify the camera side.

To measure the camera side, use **Orientation → Rotation readings** in Fit. Mark **Left** or **Right** in each landscape orientation, then use **Save measurements**. Look for `camera-left` and `camera-right` rows. Compare `screenType`, `screenAngle` and the older `windowAngle`. Missing values are recorded as `null`. The side is a manual observation. Fit does not use the camera or any motion sensors.

The [optional example](./letterbox.js) is for a full-width phone app where you have already verified that a short **portrait** window leaves the home indicator below the page. Load it after the original base stylesheet. It checks the layout viewport at launch and on resize, resume and rotation. The missing height must match a positive `--juno-safe-top` to within 1px. Full-height portrait, landscape, tabs, unknown insets and partial-width windows all clear the flag. A keyboard can shrink the visual viewport without changing the layout height. Avoid using the visual height for this decision.

Keep a system status bar distinct from a missing bottom strip. A 375 × 768 window on the 11 Pro could also mean 44px reserved **above** the app. Screen dimensions cannot distinguish these cases by themselves. In the separate 17 Pro test a fresh 402 × 812 system-bar window had a zero top inset and a real 34px bottom inset. The example preserves those 34px. Leave the flag off when the home indicator is still inside the app window. The photo starter uses the scaffold’s own inset calculations and does not load this example.

### Landscape camera placement

The two images below replay the measured geometry in JunoUI’s browser preview.
The photo and bottom actions stay put. The navigation rail changes sides.

![Preview with the camera on the left and thumbnails on the right.](./island-left.jpg)
![Preview of the same photo with the camera on the right and thumbnails on the left.](./island-right.jpg)

The same installed 17 Pro simulator app was turned directly between both
landscape orientations. The layout stayed 874 × 402. The browser continued
reporting 62px on each horizontal edge and 20px at the bottom.

| Observed Dynamic Island | `screen.orientation.angle` | `screen.orientation.type` | `window.orientation` | Navigation rail |
| ----------------------- | -------------------------: | ------------------------- | -------------------: | --------------- |
| Left                    |                        90° | `landscape-primary`       |                  90° | Right           |
| Right                   |                       270° | `landscape-secondary`     |                 −90° | Left            |

These readings are from a separate photo client on iOS 26.3. The angles
describe rotation relative to the [natural screen orientation](https://www.w3.org/TR/screen-orientation/).
They do not report camera hardware. The example assumes a portrait-native
phone with a camera at the portrait top. Validate this assumption on each
target, particularly on tablets. An unrecognised angle leaves the CSS default.

**Safari tab check.** In two runs on the same 17 Pro simulator, a direct
landscape half turn in an 874 × 296 tab left both `screen.orientation.angle`
and `window.orientation` at 90°. No `orientationchange`, `screen.orientation`
change, window resize or visual viewport resize fired. See `safariCamera` in
the readings. The installed window changed from 90° to 270°.
In a tab the starter defaults to logical placement and the full hardware
insets. Opting into `data-juno-auto-rail="placement"` uses a tab reading for
placement only. A direct flip can leave it stale. The starter marks tab
readings with `data-juno-rail-source="tab"` so both full insets still apply
even if the frame requests a smaller rail margin. If the two angle readings disagree, the helper clears the physical
edge until they agree. The interactive preview supplies its own edge to
replay both directions.

The [optional rail module](../mobile.md#use-the-same-physical-edge-in-a-custom-shell) applies the same fallback in an existing app. `subscribeRailEdge` reads both APIs again when returning to the page and handles a delayed orientation media query. Clearing a stale result is important when a tab resumes or the readings disagree.

Watch for the orientation change itself. A half turn can leave the viewport
size and both safe insets unchanged. Move the navigation rail without swapping
the left and right inset values. Bottom actions still use the bottom inset.
The [preview](../mobile.md#reuse-the-controls-in-landscape) replays the two
positions. `landscapeCamera` in the [readings](./iphone.json) records the
observations, and the tests check both text directions and the legacy angle.

### Comparing rail spacing

The 17 Pro browser preview uses a simulated camera cutout and the recorded 874 × 402 layout. It supplies both 62px side insets and the 20px bottom inset in all three layouts. Only the centred controls move toward the unused edge.

| Distance from the outside of the window | Safe inset | 20px setting | 16px setting |
| --------------------------------------- | ---------: | -----------: | -----------: |
| Flight log button                       |       70px |         20px |         16px |
| Thumbnail strip                         |       80px |         20px |         16px |
| Photo corner buttons                    |       82px |         82px |         82px |
| Bottom action row from the bottom edge  |       28px |         28px |         28px |

With 20px the Flight log content gains 50px in width. The Photos rail starts 75px from the top and ends 95px above the bottom. The default still applies to compact windows under 375px tall, to the keyboard layout and when no physical edge is supplied. Rotation and hit tests cover the positions and 44px targets in the browser. Check system edge gestures and rounded display corners on hardware before opting in. An angle or window size alone cannot establish the available edge space.

### Photos under Safari’s bars

On 18 December 2026 a separate photo client was tested on an iPhone 17 Pro simulator, iOS 26.3, in dark Safari. A capture at rest showed parts of the photo grid behind the clock and Dynamic Island and behind the bottom address bar. The visible window still measured 714 CSS pixels high on an 874px screen. Top and bottom safe insets were both zero. Seeing media behind browser controls does not add usable space for buttons.

| Initial layout                                                                                                                            | Observation                                                                                |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Fixed shell with a scrolling pane                                                                                                         | Separate browser bands remained visible.                                                   |
| Remove the blur, change the shell to absolute positioning or extend its height                                                            | Each change alone left the bands in place.                                                 |
| Scroll the document from first paint, with a relative shell, visible overflow through the grid and narrow sticky controls inset about 8px | The grid continued behind both bars. Changing to this layout after startup was unreliable. |

This is one successful combination. The experiment did not establish which individual properties Safari requires. Browser settings, toolbar position and OS version may change the result. A Home Screen icon has a separate compositor and needs its own check.

**Check the return trip.** In the same client, Safari could keep a dark strip above the grid after returning from a fixed viewer. A separate tab layout cleared it in that test. The viewer used `position: relative`, `block-size: 100dvh` and `overflow: clip`, and the body matched the viewer background. The [starter adds `data-juno-tab-viewer`](../mobile.md#let-safari-scroll-a-photo-library) to apply those rules to the viewer in browser tabs only. The Home Screen viewer stays fixed.

**Consumer report · iPhone 11 Pro.** A separate photo client using the private internal.10 build reported a 375 × 670 CSS viewport on a 375 × 812 screen with Safari controls expanded (iOS 27.2.1 as reported). All four insets were zero. At scroll position 450, 24 of 24 visible thumbnails loaded. The viewer was relatively positioned and 670px tall. Back and both library switches worked. A scripted 2.35s scroll through 66 sample photos recorded 141 frames, a median interval of 17ms and a 95th percentile of 18ms, with no fully blank frame. These timings cover one portrait run.

**Reproduce in the starter.** Open `photos/library.html` as a fresh top-level navigation, with the browser bars expanded. Look for a boundary between two photographs continuing behind the bottom bar. Scroll, return to the start, rotate and open a photo. Return to the same row with Safari’s Back button. Open another photo and use the viewer’s Back button. Check the top edge after each trip. Compare a fresh load of `photos/index.html`, where the viewer supplies a matching tint. A colour match alone does not prove media is being drawn behind a bar.

**Automated coverage.** `test/visual/themes/feed.spec.mjs` delays every script and photo, checks the initial document height, then checks scrolling, rotation, safe insets, history and deep links. In the starter’s 402 × 714 browser replay, eight photos reserved 1,462 CSS pixels of document height. The normal-size controls began 8px from each end of the visible page. Browser automation checks page geometry. The Safari capture above came from the separate client.

### Distinguish the page from the system overlay

A dark strip in a Safari tab and a soft edge above a Home Screen app can have different causes. Start with the same bright, bundled photo and capture three states.

1. **Safari photo viewer**. Check the colour around the camera on a fresh load and after changing photos. The page supplies a colour immediately, then updates the document, the viewer background and `theme-color` from the upper crop of each bundled image. [Safari’s tinting behaviour](https://bugs.webkit.org/show_bug.cgi?id=319479) can vary. A page has no control over pixels outside its viewport.
2. **Juno Photos**. Tap the image to hide the controls. If the clock area still looks soft, compare the translucent install with Juno Clear. Check that the image remains visible between buttons and that a swipe starting over the title reaches the photo.
3. **Juno Clear**. Look for the transition from the reserved status area to the photo. There should be no second strip inside the viewer. A reserved area can stay visible even with a matching colour.

The sample sets the background on the document and the viewer. The old 16px fixed strip is gone. The header and footer have no full-width fill or filter. Only the buttons, labels and their groups carry contrast. An app with its own toolbar can [reuse just the inset](../mobile.md#floating-controls-in-an-existing-shell).

`test/visual/themes/status-inset.spec.mjs` exercises the CSS and gesture targets. It also checks both install manifests over HTTP. The browser tests verify the colour the page supplies. Assess the actual clock area separately in Safari and in each installed app.

## Scrolling, keyboard and orientation

- **Scrolling.** In the corrected 11 Pro window the main pane moved 869px and returned. Page offsets and measured header and footer drift stayed at zero. A direct attempt to scroll the page by 80px in each direction left both offsets at zero.
- **Keyboard.** A plain tall page could pan 382px with a visual offset of 303px. In Fit the helper kept the page at zero. The installed input occupied y = 391–435 with 443px visible. The frame returned to 812 after dismissal. In Safari the visible height went from 670 to 367 and back. The same value of `100dvh` persisted while typing, so CSS viewport height alone would have missed the change. [Visual Viewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport) distinguishes visible geometry from layout geometry.
- **Rotation.** The 11 Pro actually rotated. Neither Safari nor the installed app exposed `screen.orientation.lock` or `unlock` during the test. Fit can request a lock where supported, otherwise it demonstrates a reversible orientation prompt. Keep portrait and landscape usable wherever the task allows. See [WCAG 1.3.4](https://www.w3.org/WAI/WCAG22/Understanding/orientation.html).
- **Fractional overlap.** In a 320 × 568 test with a 280px visual viewport at y = 35, a 44px field starting at 271.28125 ended at 315.28125. Chromium and WebKit both rounded the old scroll request to zero. Opt-in focus reveal rounds a positive correction up and a negative correction down. An exactly visible edge produces no scroll. The stored viewport height and offset retain their original precision.
- **Gestures.** On the real phone the Info button stayed at y = 713 with a 44 × 44 target through normal, enlarged and restored samples. The image viewport stayed 375 × 812, page zoom 1 and page offsets zero. In the landscape simulator the rendered image box grew from 874px to 2569px wide and back. The toolbar's lower edge stayed at y = 374. Repeating a tap on a control must never scale the UI.
- **Limits.** The measurements are settled samples. A system share sheet, dismissal animation or cold launch can report intermediate values. One early Safari blur event reported a 303px gap before the keyboard finished retracting. The helper now waits for the viewport to expand. Keyboard versions, other iPhones, iPad multitasking, other browsers, system display zoom and screen readers need independent checks. The simulator alone cannot certify Dynamic Island hardware.

### Safari Search on the 11 Pro

On December 19, a photo app using the internal.10 preview reported the following on a physical iPhone 11 Pro. In portrait, focusing Search left `innerHeight` at 670px and reduced `visualViewport.height` to 367px. The offset was 0 and the scale was 1. `bindViewport` set the keyboard marker. The 44px field stayed at y = 16. The viewport and dock returned after dismissal.

The user also visually confirmed both landscape directions in Safari. This session supplied no landscape measurements or physical Home Screen check.

### Sign-in and rotation on the 17 Pro simulator

On 19 December, the photo app team ran XCUITest with `0.11.0-internal.11` on a fresh iPhone 17 Pro simulator running iOS 26.3. Safari measured 402 × 714. A new Home Screen icon with the system status bar opened at 402 × 812. The controls started 4px below the top of the page with no app blur.

**Both errors stayed visible.** The form used [immediate focus and a reveal request on the next animation frame](../mobile.md#keep-an-error-with-its-field). Tapping **Sign in** opened the iOS keyboard. Pressing **Return** on that keyboard moved focus to Client ID. Dismissal restored the full 812px of page height.

| Action  | Focus     | Visible height | Visual viewport offset | Error position (y) |
| ------- | --------- | -------------: | ---------------------: | -----------------: |
| Sign in | Issuer    |            436 |                      5 |            249–269 |
| Return  | Client ID |            436 |                     94 |            333–353 |

**Rotation.** In both 874 × 402 landscape orientations the rail stayed 20px from the charging-port edge. On the final return to portrait the clock and signal icons disappeared. They were still missing after 30 seconds. The system continued to reserve 62px outside the web view and the controls stayed in place.

### Plain page control for missing status icons

**The same icons disappeared on a plain page.** On 19 December, the team repeated the turns on the iOS 26.3 iPhone 17 Pro simulator with a fresh **Clock test** icon. This white page uses `viewport-fit=cover` and `apple-mobile-web-app-capable=yes`. It has no JavaScript, manifest, JunoUI or photo app code. The cause remains open. Keep the existing app spacing and blur settings.

| Check                                                          | Clock, Wi-Fi and battery |
| -------------------------------------------------------------- | ------------------------ |
| Fresh process, page text visible                               | Visible                  |
| Back in portrait after left and right turns, 6s and 32s checks | Missing                  |
| Home, then tap the same icon                                   | Still missing            |
| Start a fresh process                                          | Visible again            |

XCUITest located the 402 × 812 web view at y = 62. Compared with launch, the 3× screenshots at both checks and after reopening differed by 5,902 pixels, all above the page. **Every pixel inside the web view matched.** See `plainStatusControl` and `installedSignIn` in [the measurements](./iphone.json).

**Open hardware check.** Run both tests on the same physical iPhone and record the model and iOS version.

1. From a checkout, [start the phone preview](../mobile.md#5-test-the-actual-icon). Open **Clock test** in Safari. Add a fresh Home Screen icon with **Open as Web App** enabled. Launch it and wait for the heading.
2. Check the status icons. Turn left, then right, then upright. Check again after 6 and 32 seconds. Record icon visibility separately from the page bounds.
3. Compare going Home and tapping the icon with closing the app in the app switcher and launching it again. Repeat with the photo app after the sign-in steps and keyboard dismissal.

### Inline errors above the keyboard

The browser tests use a synthetic 320 × 568 layout with a visible window from y = 35 to 315. In the fixed-shell example the ungrouped input ended at 315 and its error ended at 359. In Album settings the header and actions narrowed the usable pane to y = 96–254. The original short message ended near 282. Checking that an input has focus or that its error exists in the DOM misses both failures.

**Enter from the previous field.** A photo client reported a 3px WebKit document scroll after focus moved to the next invalid field, even with `preventScroll: true`. The scroll interrupted the pending adjustment. Replaying that movement in WebKit and Chromium left the message bottom at 351.88px. Keeping `focus()` synchronous and sending `juno-reveal` on the next animation frame moved the message up 37px to 314.88px. Keep the scroll guard active so later manual scrolling wins.

Replay the cases in `mobile-input.spec.mjs` and `ecosystem.spec.mjs`. Measure the input and error against the intersection of their pane and the visible window. Include the last field, an already focused field, a message too tall to fit and a manual scroll. For a [document form](../mobile.md#keep-an-error-with-its-field), check that temporary scroll room disappears on dismissal. These are WebKit and Chromium simulations. Repeat on a phone before drawing conclusions about the native keyboard.

### Invalid keyboard measurements after rotation

[WebKit report 336381](https://bugs.webkit.org/show_bug.cgi?id=336381#c1) includes a visual viewport height of −33554432 after a Home Screen app returned to portrait. We replayed that reading in Chromium and WebKit with a simulated viewport. This case is separate from the 11 Pro measurements above.

1. Focus the second input with a 280px visible window at y = 35. Dispatch a resize with the negative height and blur the input. The keyboard marker must clear. The standalone binding keeps its last valid CSS rectangle.
2. Make the offset `NaN` between measuring the viewport and scrolling the field. The previous helper scrolled the test pane by 153px. The pane must stay still.
3. Restore 280px at y = 35. A focused field can scroll back into view. A blurred field leaves the marker off.

The automatic screen helper releases its keyboard overrides to the CSS layout while readings are invalid. Neither helper can infer a hidden keyboard boundary from plausible but incorrect browser measurements.

### Check the first frame with reduced motion

A toolbar can use the right safe inset and still appear one frame late. In a separate photo client, changing the top inset from 44px to 62px left the toolbar at 60px of padding in three of seven Chromium trials. The component added 16px, so its new padding should have been 78px. The CSS variable was already 62px when the old box was measured.

The base stylesheet shortens transitions to 0.01ms to preserve `transitionend` callbacks. When an element has the default transition property of `all`, this can also start transitions on height, clipping, padding and photo tile sizes. In the scrolling library replay, opening Alpine valley in Large view and returning landed 150px away in Chromium and 302px away in WebKit. Those are browser test results. They do not measure drift on the physical phone.

- For a shell or toolbar, put `data-juno-instant-layout` on each element whose position or size must be correct immediately. Its child buttons keep their own transition events.
- For the photo starter, `data-juno-instant-layout="subtree"` on `html` covers the page background and every tile. Use that setting only if descendants can run without transition events. Normal motion stays unchanged.
- In Playwright, use `test.use({ contextOptions: { reducedMotion: 'reduce' } })` or `page.emulateMedia({ reducedMotion: 'reduce' })`. Confirm that `matchMedia('(prefers-reduced-motion: reduce)').matches` is true. Measure in the same read as the inset change. Waiting for the final layout can hide the jump.

The regression test changes the inset seven times, checks the immediate padding, height, clip and pseudo-element position, and listens for a button’s `transitionend`. The scroll test verifies the selected photo and return position. Run both with `npm run test:mobile -- --grep 'instant layout|photo size, theme and place'`.

## Reproduce and extend

Use [the phone procedure](../mobile.md#5-test-the-actual-icon) and the Fit export. For the initial session we also used Web Inspector over USB to inspect geometry and XCUITest to install and rotate the simulator app. The viewer was tested with its bundled samples. A separate test icon named **Juno Lens** isolated the new status-bar setting from the earlier **Juno Photos** install. No app-store release or public hosting is involved.

### Launch an installed simulator icon

Use the UDID of the intended test simulator and the top-level URL, served over HTTP on localhost or HTTPS. We used XCUITest to interact with Safari and SpringBoard. Xcode 26.3’s `simctl` has commands to open a URL, install an app bundle and launch by bundle identifier. It does not list a Web Clip installer.

1. Use `xcrun simctl openurl "$UDID" "$URL"` to open Safari. If you are testing the library behind the browser bars, stop here.
2. For the standalone test, choose [Share → Add to Home Screen](https://support.apple.com/guide/iphone/iphea86e5236/ios), enable **Open as Web App**, then tap **Add**. Use a fresh icon when changing the status-bar meta tag.
3. Go Home and tap that icon. In a UI test, press `XCUIDevice.shared.press(.home)`, find the icon by its installation title in `XCUIApplication(bundleIdentifier: "com.apple.springboard").icons`, and tap it. The icon may be on the next page.
4. Verify `navigator.standalone === true` or `matchMedia('(display-mode: standalone)').matches` in the launched page. Fit displays **Home Screen**. Opening the URL again can put Safari back in front.
5. Capture the test screen with `xcrun simctl io "$UDID" screenshot home.png`. Record the OS version, display mode, visual viewport, insets and control positions. Compare an upright launch with a return from landscape.

### Saved data and checks

`iphone.json` keeps a small set of readings. `fit.units` is ordered small, dynamic, large and traditional height. `fit.safe` is top, right, bottom, left. `barGaps` is header then footer. `heightTrial` records the before, root-height and removal checks. `headers` compares both installed headers. Its button rect is x, y, width, height in the page. `photos` records the system-bar comparison, `viewer` the phone gesture exercise and `pinch` the simulator exercise. `infoButton` is top, width, height. Review additions for personal data and omit URLs, device identifiers, input, photos and location. Never use this file as a production device lookup table.

Run `npm test` for build and packaging checks. To replay phone layouts and interactions locally, install the two Playwright browsers once, then run the mobile checks.

```sh
npx playwright install chromium webkit
npm run test:mobile
```

This command builds the current checkout and starts a dedicated local server. It runs one browser at a time. Use `npm run test:mobile -- --project=webkit` to run WebKit alone, or set `JUNO_TEST_PORT` if port 8261 is occupied. The suite covers both rotations, the photo library and viewer, field visibility, tap targets and accessibility. Checks requiring Chromium’s device emulation or touch injection are skipped in WebKit. Playwright cannot reproduce the iOS compositor, camera cutout or Safari’s toolbar behaviour. Repeat the installed tests on a phone after WebKit changes. Run `npm run test:visual` separately for screenshot comparisons.
