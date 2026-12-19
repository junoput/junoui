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

**Choose the system bar for high, sharp controls.** Leaving the override out at installation gives the clock its own surface. A fixed background provides a colour that iOS can extend up to the top edge. The viewer derives it from the bundled sample's upper crop and keeps it neutral for the library and local files. The system can still show a solid strip. See the [independent WebKit investigation and tests](https://github.com/rexdotsh/ios-pwa-top-blur).

The simulator revealed a launch timing problem. Sampling the image after decode left the first portrait launch with a dark band (`#101114`). After rotation the band matched the sky (`#6a7eb1`), although one rotated capture lacked clock glyphs. Supplying the sky colour with the initial HTML before the photo loads produced the same blue on a fresh portrait launch, with the clock visible. The transition to the image was at pixel 186 in the 3× screenshot, exactly 62 CSS pixels. The button stayed high throughout. The 11 Pro user verified the sharp controls and solid strip before the launch colour change. The colour change was checked on the simulator.

**Choose the translucent option for an image behind the clock.** The revised viewer drops the full-width dark gradient and gives the text and each button a small contrast background. In portrait with a translucent status bar the scaffold adds up to 1.5rem of clearance. At the default font size this moves the top of the controls from y = 52 to 76 on the measured 11 Pro geometry. The user confirmed that the controls looked sharp after this change. A final Inspector check measured the top-left button at (16, 76), 44 × 44, and the title at y = 76. It confirmed that the header gradient, button blur and text shadow were absent. Only the clock area still looked soft. The clearance is an adjustable design choice. **Fill** keeps the image edge to edge. **Fit whole photo** moves the entire composition inside the unobscured region. Tap the photo once to hide the bars.

To compare clearance without changing any other styling, open Fit in portrait from its Home Screen icon. In **Safe area**, adjust **Extra space below the clock**. At zero, the title sits close to the inset. Compare the icon and text at the default and record the smallest clear setting alongside the device and OS. This test changes placement only. The compositor effect cannot be measured from page CSS. The exported `extraTop` reports the spacing applied to the header.

## Scrolling, keyboard and orientation

- **Scrolling.** In the corrected 11 Pro window the main pane moved 869px and returned. Page offsets and measured header and footer drift stayed at zero. A direct attempt to scroll the page by 80px in each direction left both offsets at zero.
- **Keyboard.** A plain tall page could pan 382px with a visual offset of 303px. In Fit the helper kept the page at zero. The installed input occupied y = 391–435 with 443px visible. The frame returned to 812 after dismissal. In Safari the visible height went from 670 to 367 and back. The same value of `100dvh` persisted while typing, so CSS viewport height alone would have missed the change. [Visual Viewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport) distinguishes visible geometry from layout geometry.
- **Rotation.** The 11 Pro actually rotated. Neither Safari nor the installed app exposed `screen.orientation.lock` or `unlock` during the test. Fit can request a lock where supported, otherwise it demonstrates a reversible orientation prompt. Keep portrait and landscape usable wherever the task allows. See [WCAG 1.3.4](https://www.w3.org/WAI/WCAG22/Understanding/orientation.html).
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

## Reproduce and extend

Use [the phone procedure](../mobile.md#5-test-the-actual-icon) and the Fit export. For the initial session we also used Web Inspector over USB to inspect geometry and XCUITest to install and rotate the simulator app. The viewer was tested with its bundled samples. A separate test icon named **Juno Lens** isolated the new status-bar setting from the earlier **Juno Photos** install. No app-store release or public hosting is involved.

`iphone.json` keeps a small set of readings. `fit.units` is ordered small, dynamic, large and traditional height. `fit.safe` is top, right, bottom, left. `barGaps` is header then footer. `heightTrial` records the before, root-height and removal checks. `headers` compares both installed headers. Its button rect is x, y, width, height in the page. `photos` records the system-bar comparison, `viewer` the phone gesture exercise and `pinch` the simulator exercise. `infoButton` is top, width, height. Review additions for personal data and omit URLs, device identifiers, input, photos and location. Never use this file as a production device lookup table.

Run `npm test` for build and packaging checks. Run `npm run test:visual` for interactions, synthetic safe areas, gesture handling, focus order, offline tests and screenshots. Browser automation can catch layout regressions. Repeat the installed tests on a real device after WebKit changes.
