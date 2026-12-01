# P5.7 — Workflow and polish

**Scope:** The user selected these workflow and polish items for P5.7.
This is the milestone checklist; individual changes still need agreed behavior
and verification. The order below does not set implementation priority.

1. [x] **Welcome screen:** **New** was accepted in the
   [P5.2 mockup](2026-11-24-p5-2-welcome-mockup.md), and
   [**Open…**](#welcome--open) was accepted in P5.7.
   [**Settings**](#welcome--settings) was accepted on desktop.
2. [x] **Reset settings:** Restore the shared [Settings panel](#reset-settings) to defaults.
3. [x] **Menus and keyboard shortcuts:** Reviewed menus and bindings
   under the [P5.1 workflow](2026-10-19-p5-1-ui-refinement-workflow.md).
   Ctrl+Y Redo is already accepted; keep Ctrl+Z Undo. See the
   [desktop-accepted shortcut slice](#editor-menu-shortcuts) and
   [Keyboard Shortcuts help](#keyboard-shortcuts-help).
   [Closed by the user on 2026-11-28](#menu-and-shortcut-closeout).
4. [x] **Keyboard drawing:** The user accepted all
   [artwork-focused drawing shortcuts](#keyboard-drawing).
5. [x] **Original Moebius comparison:** Reviewed the workflows, including
   canvas resize, and selected four [separate P5.7 feature items](#moebius-workflow-follow-ups).
6. [x] **Choose Character tabs — closed without implementation:** Keep the
   Collection dropdown.
7. [x] **Glyph ordering:** The user closed the [Choose Character review](#choose-character-glyph-ordering)
   and kept the current order in **All characters** and the other categories.
8. [x] **Historical colour accuracy:** The user closed the
    [colour review](#historical-colour-accuracy) and accepted the current palette
    as the working BBS assumption.
9. [x] **Obsolete shape controls:** The user accepted the
    [cleanup](#obsolete-shape-controls) on desktop.
10. [x] **Favorites manager polish:** The [bounded design](#favorites-manager-polish)
    covers steady dialog bounds, matching empty-slot backgrounds, and
    disabling **Type** while browsing Favorites or a named favorite.
11. [x] **[Canvas resize](#canvas-resize):** Change the dimensions of existing artwork. Desktop accepted.
12. [x] **[Selection transforms and placement](#selection-transforms-and-placement):**
    Flip horizontally and vertically, repeat Stamp, center horizontally, and
    place in Over, Underneath, or Transparent mode. Desktop accepted.
13. [x] **[Drawing grids](#layout-guides-and-drawing-grids):** accepted by the user.
14. [x] **[Reference image](#reference-image):** Wheel and keyboard opacity controls. Accepted and closed by the user.

Record each item's disposition in the [P5 backlog](../../final-polish.md)
as it is verified and accepted or explicitly deferred. Full PTT compatibility
validation is separate, and P7 remains collaboration in the
[project roadmap](../../architecture/project-spec.md#6-production-delivery-milestones).

## Moebius workflow follow-ups

The comparison used [Blocktronics Moebius 1.0.29 at `1f624d6`](https://github.com/blocktronics/moebius/tree/1f624d62654d614177635ab18a288253c3b917eb).
All 234 file paths and contents match the initial MoeB5ius snapshot `d54103a`;
the published `1.0.29` tag points to different source. The user reviewed the
findings and selected the following feature items in this order. Each is
handled separately, starting with resize. Starting canvas height, crop, and
repeat stamping were not selected. The menu and shortcut review remains closed;
bindings for these features belong to their own items.

### Canvas resize

Match Moebius’s [Set Canvas Size dialog](https://github.com/blocktronics/moebius/blob/1f624d6/app/modals/resize.js#L17-L43)
and [resize behavior](https://github.com/blocktronics/moebius/blob/1f624d6/app/libtextmode/textmode.js#L219-L234):
prefill the current columns and rows, keep the top-left anchored, add blank
cells at the right or bottom when growing, and trim those edges when shrinking.
Keep the existing MoeB5ius limits of 80 columns, 300 rows, and 24,000 cells.
If the new right edge cuts through a two-cell Big5 character, trim the whole
character and leave its in-bounds cell blank. One Undo restores the prior
dimensions and exact artwork, including both halves and their attributes;
Redo reapplies the resize.

See the [canvas resize implementation and verification record](2026-11-28-p5-7-canvas-resize.md).
The user reported that desktop tests passed and accepted the feature on 2026-11-28.

### Selection transforms and placement

Follow [Moebius’s floating-block workflow](https://github.com/blocktronics/moebius/blob/1f624d6/app/document/tools/cursor.js#L291-L341)
for horizontal and vertical flips, and provide **Over**, **Underneath**, and **Transparent**
placement controls and keys. The approved scope also includes repeat **Stamp**
and **Center Horizontally**. See the [Selection design and implementation
record](2026-11-29-p5-7-selection-transforms-and-placement.md) for Big5 behavior,
the approved glyph exceptions and verification. Rotate was tried and dropped;
it is no longer part of P5.7. The user accepted the remaining selection tools
on desktop on 2026-11-30, closing the final P5.7 checklist item.

### Layout guides and drawing grids

The user approved **View → Drawing Grids** with the five
[Moebius grid sizes](https://github.com/blocktronics/moebius/blob/1f624d6/app/menu.js#L262-L267):
**4×2, 6×3, 8×4, 12×6, 16×8** terminal cells. The separate layout-guide presets
were dropped. No new keyboard shortcuts.

Each editor window starts with the grid off. Choose a size to replace the active
grid, or choose the checked size again to turn it off. Dashed lines mark internal
cell boundaries from the top-left, including on canvases with partial tiles.
The grid follows zoom and scroll, refits on resize and Undo/Redo, and stays
selected when artwork is replaced in the same window. It can be shown with a
reference image. It is pointer-transparent, does not snap input, and is excluded
from artwork, history, the navigator, editable saves, and PNG export.

The grid sits above the displayed artwork and reference, and below the cursor,
selection contour, and floating-block overlay. Live shapes paint into the
artwork display, so the grid remains visible over them while aligning a shape,
as it does after the shape is committed.

Linux/Xvfb verification uses the production Drawing Grids process test:

```bash
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/drawing-grid-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/drawing-grid-process-tests.js --authentic
```

The test first reproduced the missing View submenu. Independent review found
that a preset click already in transit could apply after Set Canvas Size opened.
The test reproduced that race; the renderer now rejects the change while the
dialog is active and reports the applied preset back to the native menu.
The focused checks passed on the shipped `app/big5/data/private-slots-default-config.json`
and on the wrapper's local profile-v1 with authentic `503.ans`, including
visible grid pixels, input at a grid line, resize and Undo/Redo, non-multiple
canvas sizes, per-window isolation, and unchanged navigator, save, and export
output. The authentic reference-image process check also passed. Logs:
`/tmp/opencode/p57-grid-{shipped,authentic,reference-authentic}.log`.

The first complete-matrix attempt after the menu test-loader fix passed 1,444
core tests with zero failures or skips,
plus the Electron runtime, rendering and UI checks. It stopped in the native
editing harness on the B5-0030 Enter/cursor assertion. The later Electron
Selection, Stamp and Freehand stages and both workflow stages passed
separately. All 31 startup cases passed. Logs:
`/tmp/opencode/p57-grid-{final-big5-all,electron-remainder,workflows,startup}.log`.
The uninstrumented authentic editing check passed on base `51f4760` and
failed at different native input assertions on the working tree. Two sequential
diagnostic runs per version with input-event tracing in scratch copies passed
on both the base and the working-tree code; the cause was not isolated. Logs:
`/tmp/opencode/p57-grid-editing-{baseline,current,authentic}.log` and
`/tmp/opencode/p57-grid-key-{base,candidate,base-repeat,candidate-repeat}.log`.
The final serial `npm run test:big5-all` passed all 1,444 core tests with
zero failures or skips, plus the full Electron and authentic-workflow
stages (`/tmp/opencode/p57-grid-serial-big5-all.log`).
The user accepted Drawing Grids on 2026-11-29. No individual desktop test
scenarios were reported.

### Reference image

Follow [Moebius’s reference-image workflow](https://github.com/blocktronics/moebius/blob/1f624d6/app/document/ui/ui.js#L22-L42):
open an image and show or hide it. Add **Alt+mouse wheel** and
corresponding keyboard controls to adjust opacity.

Use **Ctrl+Shift+O** (**Cmd+Shift+O** on macOS) or **View → Open Reference
Image…** to open a PNG or JPEG at 40% opacity. **Ctrl+Alt+O** (**Ctrl+Option+O**
on macOS) opens artwork in the current window. **Ctrl+Tab** or
**Show Reference Image** hides or shows the reference
while retaining the last opacity. **Alt+wheel** over the artwork and
**Alt+[** / **Alt+]** adjust opacity in five-point steps
from 0% to 100%. A successfully opened replacement starts at 40%; canceling
or choosing an unreadable file keeps the previous reference.

The image fits the artwork width, retains its aspect ratio, and scrolls and
zooms with the canvas. It stays in the current window when another artwork is
opened there. It is excluded from artwork history, editable saves, the
navigator preview, and PNG export.

The focused Linux/Xvfb production test first failed on the missing View
command. It passed with the shipped `app/big5/data/default-config.json` and
with the headless wrapper's local profile and authentic `503.ans`:

```bash
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/reference-image-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/reference-image-process-tests.js --authentic
```

The authentic workspace zoom pixel check also passed. `npm run test:big5-all`
passed 1,444 core tests with no failures or skips, plus the configured
Electron and authentic workflow stages
(`/tmp/opencode/p57-reference-final-big5-all.log`).

Review reproduced overlapping artwork and reference pickers. The focused
test now verifies that artwork Open is unavailable during reference picking,
queued export waits for the picker, and closing discards a late image choice.

The focused tests cover the swapped shortcuts: Ctrl+Shift+O opens the
reference picker once, Ctrl+Alt+O opens the artwork picker, and View no longer
offers a separate Clear action.

The user explicitly accepted and closed the final reference-image workflow.
This acceptance is separate from the automated Linux/Xvfb results above.

## Obsolete shape controls

Removed the hidden Big5 **Shape mode**, **Rectangle style**, and **Ellipse style**
dropdowns and their event wiring. Shape modes still use the visible toolbars;
right-clicking Rectangle or Ellipse still switches between Outline and Filled.
The resource-blocking check now verifies that the live Line button is disabled.

The Rectangle process test failed on the original panel because the retired
controls were present, then passed after removal. On Linux/Xvfb,
`npm run test:big5-all` passed (1,434 core tests, no failures or skips, plus
the configured Electron and authentic-workflow stages). Seven additional runs
passed: the Line, Rectangle and Ellipse bar tests, the authentic Rectangle and
Ellipse harnesses, Colorize interaction, and the new-artwork artist workflow.
Each focused run used `timeout --kill-after=5s 120s bash scripts/headless-run.sh
node_modules/.bin/electron` with its harness and arguments. The bar tests and
new-artwork workflow used `app/big5/data/default-config.json`; the other focused
runs used the wrapper's `.local-corpus/moebius-experiment/profile-v1/config.json`.
Full logs are in `/tmp/opencode/p57-shape-cleanup.LuHuTz/`.

The user accepted the cleanup on 2026-11-28 after receiving the desktop smoke
check: switch Line, Rectangle and Ellipse into and out of Colorize; right-click
Rectangle and Ellipse to draw a small Outline and Filled example of each. This
records user acceptance of the scoped cleanup separately from Xvfb verification.

## Choose Character glyph ordering

The user closed this review in P5.7 on 2026-11-28, resolving the earlier
“later P5” label in the [P5 backlog](../../final-polish.md). The current order
stays in place.

- **All characters → All types** lists printable ASCII first, then ascending
  encoded Big5 pairs, retaining exact-byte aliases and disabled entries. The
  current default lists 151 intentionally blank pairs under **Private-use slots**.
- **Drawing glyphs** and **Arrows & pointers** group related shapes and directions.
  Other built-in types follow encoded order. **Full-width Latin & digits** starts
  with `ｇ ａ ｂ ｄ …` before the main letter and digit runs. Reordering a built-in
  list would also move its F1–F12 positions and could change the contents of
  remembered bank pages.
- **Favorites** follows addition order; named collections follow assigned slots.

The catalog review covered the current default and older Ruby mappings. The 22
focused catalog and bank-navigation tests passed; no desktop visual check was run.

## Menu and shortcut closeout

The user closed the P5.7 menu and shortcut pass on 2026-11-28 after accepting
the editor shortcut changes and the Help reference. Deselect, Clear Selection,
and Paste label changes were discussed but not selected. Keyboard drawing,
the original Moebius workflow comparison, and the bottom-right Insert
indicator alignment remain separate.

## Editor menu shortcuts

The user approved these three changes after reviewing the current and original
Moebius menus and keyboard routes. The implementation reuses the existing
editor menu actions and enablement:

- **File → Export PNG…:** Ctrl+Shift+E on Windows/Linux, Cmd+Shift+E on macOS.
- **Edit → Settings…:** Ctrl+, on Windows/Linux, Cmd+, on macOS. The Welcome
  Settings button is unchanged; Ctrl+, is reserved rather than used for bank
  paging. Electron displays the comma key as **Comma** in the Windows/Linux
  native menu.
- **Edit → Toggle Insert Mode:** after desktop feedback, the user approved
  showing **Insert** in the native shortcut column on Windows/Linux with
  `registerAccelerator: false`. macOS retains **Toggle Insert Mode (Insert)** as
  a label hint. The existing artwork-focused key and checkbox behavior still apply.

History and Selection C/M bindings remain as accepted. The misaligned
bottom-right Insert indicator is a separate [backlog item](../../final-polish.md).
This slice does not select further actions from the Moebius comparison.

Independent review identified that macOS Welcome could inherit the focused
editor's application-wide menu. Welcome now restores the base application menu
on focus, so the two new shortcuts remain editor-only. The simulated macOS
focus regression failed before that fix; the final menu-policy run passed 10/10.
An isolated Linux/Xvfb check sent X11 key events to production startup with both
the local profile-v1 and shipped configuration. Settings opened, Insert updated
its checkbox, export was unavailable during Settings, and the export shortcut
wrote one PNG using an instrumented save picker. Native Windows/macOS testing
remains pending.

Final `npm run test:big5-all` passed: 1,428/1,428 configured Node tests and
the Linux Electron and authentic workflows. An earlier run stopped during
B5-0021 authentic typing after Insert had toggled; the focused starting-commit
run and final aggregate both passed that step, so the cause was not established.
Run logs: `/tmp/opencode/p57-menu/`.

After the Insert hint moved to the shortcut column, all 10 menu-policy tests
and the Linux/Xvfb Selection menu regression passed. A native X11 probe
confirmed that pressing Insert twice still toggles both the artwork mode and
the checkbox in both directions. Follow-up logs: `/tmp/opencode/p57-insert/`.
The user accepted the scoped desktop follow-up on 2026-11-28: “perfect.
approved”. This closes the three-change shortcut slice.

## Keyboard Shortcuts help

The user approved adapting Moebius's Cheatsheet as **Help → Keyboard Shortcuts**.
Keep its separate terminal-styled window and Escape-to-close behavior; use
selectable, scrollable text rather than an animated ANSI asset. Show current
platform bindings in Files, Editing, Selection & placement, Character bank, and
View. Explain context-dependent keys, especially Escape, and reuse the help
window when opened again. Existing bindings and artwork editing stay unchanged.

The focused Linux/Xvfb authentic-workflow run verified rendered shortcut labels
with the other platform's Redo row hidden, rapid opening and focus reuse, Escape
without an artwork change, and reopening after close. Six menu and renderer
unit checks passed, and independent review confirmed the platform visibility and
Shift+Arrow context corrections. The user accepted the sheet on desktop on
2026-11-28: “looks great, accepted”.

Final `npm run test:big5-all` passed with 1,434/1,434 configured Node tests
and all Linux Electron and authentic workflows. An intermediate run hit the
existing time limit during Stamp coverage; the final run passed without a
timeout change. Logs: `/tmp/opencode/p57-shortcuts/`.

The LunaGlyph 月紋 cheatsheet opens as four Big5 art pages in a movable,
non-resizable Help window. Every page is 80 × 28 cells, displayed at its native
800 × 560 size. Use Left/Right or click Previous/Next drawn into the artwork.
The artwork is editable through File → Open:
[Drawing & character banks](../../../assets/shortcuts/drawing.mb5),
[Editing & selection](../../../assets/shortcuts/editing.mb5),
[Files, view & reference](../../../assets/shortcuts/workspace.mb5), and
[Dialogs & macOS](../../../assets/shortcuts/dialogs.mb5).
Editing requires the saved runtime and bundled profile. Help previews the
bundled artwork read-only using the exact profile, font and palette; when its
resources are unavailable, the full text list remains usable. Font packaging
and cross-platform release validation stay in P6.

For cheatsheet tuning passes, run the focused Help-window or editable-art
checks affected by each change. Run the full Big5 regression matrix once the
layout, page content, and window controls are close to final.

The user approved the revised art and asked to close the Keyboard Shortcuts
feature. Final Linux/Xvfb verification: `npm run test:big5-all` passed all
1,444 core tests with zero failures or skips, plus the Electron and authentic
workflows. The Help check covered native-size display, pagination, window
reuse, and edit/save/reopen of all four `.mb5` pages. The separate authentic
`503.ans` reference-image process check also passed. Logs:
`/tmp/opencode/lunaglyph-shortcuts-closeout.log` and
`/tmp/opencode/lunaglyph-shortcuts-reference-closeout.log`.

## Keyboard drawing

Approved separately from the completed menu pass. With artwork focus, Ctrl on
Linux/Windows or Cmd on macOS provides:

- **1–7:** Select/Text, Draw, Fill, Eyedropper, Line, Rectangle, Ellipse.
- **[ / ]:** Step the shared Draw brush width within 1–9.
- **Page Up / Page Down:** Step the visible Select/Text bank with its existing
  wrap. A tap steps once; holding starts repeating after 300 ms and steps
  every 100 ms. Releasing either key or leaving artwork focus stops the hold.
- **Shift+Up / Down:** Step the sidebar foreground. **Shift+Left / Right:** Step
  the sidebar background. Both use the existing colour picker's 16-colour wrap.

The existing controls remain authoritative. Fields and dialogs keep keyboard
ownership; active gestures and floating placement block the new actions. A
settled selection still permits bank paging and sidebar colour changes. Plain
artwork typing, Selection C/M, F1–F12, Insert, Escape, Ctrl+Z Undo, Ctrl+Y Redo
and the existing macOS history bindings remain in place. Choose Character grid
paging and right-side split colours retain their own controls. Help lists the
new shortcuts with the platform modifier.

The Linux/Xvfb authentic-workflow harness checks artwork typing, field and
picker focus, settled and floating selections, width limits, navigation wrap,
colour cycling, and Undo/Redo. Independent review found that releasing a
modifier in Notifications could leave drawing shortcuts blocked; the focused
regression reproduced it before the key release was observed in capture.
The brush-width and bank persistence harnesses also passed. An X11 input probe
against production startup verified delivery of the four shortcut groups.
Logs: `/tmp/opencode/p57-drawing-{trusted-final,width,bank,native-final}.log`.
The aggregate `npm run test:big5-all` run passed 1,434/1,434 core tests with
zero skips, then reached the existing 240-second Electron limit in the
authentic Selection stage. The same Selection interaction and authentic
checks passed in isolation without changing the time limit or assertions.
The remaining Stamp, Freehand, input, and workflow stages passed in separate
bounded Xvfb runs. Logs:
`/tmp/opencode/p57-drawing-{verified,selection-matrix,tools-matrix,workflows-matrix}.log`.
The user first accepted hold-to-repeat bank paging after the follow-up change,
then explicitly accepted all keyboard drawing items. Linux/Xvfb verified both
paging directions and stopping on either key release or artwork focus loss;
log: `/tmp/opencode/p57-bank-hold-green.log`. Native Windows/macOS checks
remain pending.

## Historical colour accuracy

The user closed this P5.7 item and accepted the existing 16-colour palette as
the working BBS assumption. The RGB values match the local converter,
the [AAC Windows XP Console preset](../../architecture/aac-data-research.md#palettes-and-font-configuration),
the [ansi.azure handoff](../../architecture/aac-azure-handoff-references.md),
and the pinned `ptt/ptt-term` default source. AAC VGA and original Moebius EGA
use different shades.

On Linux/Xvfb, a production check verified all 16 foreground and eight supported
artwork background shades, swatches, an independently coloured split glyph with
Blink on one half, exact `.mb5` save/reopen, and visible-phase PNG pixels. Four
authentic edit/save/reopen workflows passed. All 28 previously approved renders
matched their frozen MoeB5ius snapshots; the supplied converter PNGs still
differ, mostly around glyph edges. `B5-0022` now imports Blink and has no
separately approved frozen pixel baseline.

The review changed no colour behaviour. The palette assumption does not establish
historical client fidelity or settle Blink and bright-background behaviour;
independent BBS compatibility validation remains separate.

## Welcome → Open

Approved 2026-11-27 and implemented on `p5.7`. The existing **Open…** button
uses the native picker for `.ans` sources and `.mb5` editable projects, with
multi-select and focus reuse for artwork already open. The first active
selection dismisses Welcome; further selections continue opening. Cancel or
an all-failed selection restores the chooser actions. An editor waiting for
setup keeps its file request until recovery or close.

Read-only Sol review found two gaps: quitting between launches could drop
remaining selections, and a renderer exit could leave both actions disabled.
Both reproduced in the startup harness and have regression coverage. The
existing routing harness also protects request ownership during logical close.

Final configured Linux/Xvfb checks passed on base `304839a` plus this change:

- Startup process suite: 28/28 (`/tmp/opencode/p57-welcome-open-final-startup.log`).
- Routing harness: exit 0 (`/tmp/opencode/p57-welcome-open-final-routing.log`).
- `npm run test:big5-all`: 1,424/1,424 core tests, zero skips, plus Electron
  and authentic workflows (`/tmp/opencode/p57-welcome-open-final-aggregate.log`).

Native GTK smoke checks under isolated Xvfb exercised Escape, ANSI selection,
and project selection with the actual picker. GTK emitted warnings during these
runs; all three interactions completed.

The user accepted the scoped Welcome → Open workflow on 2026-11-27
(“accepted”). This closes the acceptance item; no individual desktop scenarios
were reported. The user dropped **Recent files** from the Welcome scope.

## Welcome → Settings

Approved 2026-11-27. The splash **Settings** button opens the existing Settings
panel and border-color picker before a document is created. It uses the same
application-wide preferences as **Edit → Settings…**. The picker uses a
native-size cell from the bundled Welcome art, so the splash does not need to
load editor font resources. Close or Escape returns to Welcome; New and Open
wait while Settings is active. **Reset settings** remains a separate task.

Review covered native menu admission, OS file-open requests received while
Settings is open, and edits during panel close. Linux/Xvfb startup tests
exercise those paths using simulated menu and OS events; they are not macOS
desktop evidence.

Final configured Linux/Xvfb verification passed on `6aef27f` plus this change:
31/31 startup cases (`/tmp/opencode/p57-welcome-settings-final-startup.log`)
and `npm run test:big5-all` with 1,424/1,424 core tests, zero skips, plus
Electron and authentic workflows (`/tmp/opencode/p57-welcome-settings-final-aggregate.log`).

The user accepted the splash Settings workflow on 2026-11-27 (“looks good on
the desktop”). This is separate from the automated results.

The standalone editor Settings harness stopped at its toolbar-height assertion
(`58 !== 48`, `test/electron/settings-tests.js:140`) on both this work and the
unchanged `6aef27f` baseline, with identical configured resource identities.

## Reset settings

Approved scope: **Reset to defaults** in the shared Welcome and editor Settings
panel turns glyph preview borders off and restores light blue (`#b0e8ff`).
The action is disabled when both settings already match their defaults.
Confirmation defaults to **Cancel**; Escape cancels without leaving Settings.
The confirmation says **Restore default settings?** and replaces the visible
contents of the panel without resizing it. The action covers preferences
offered in the shared Settings panel, including future additions as they are
integrated into Reset.
Saving uses the existing glyph-border preference path and updates open Big5
editors and Welcome after persistence. A failed save keeps the last committed
values and reports the error in Settings.

A wider reset was considered. The preference file also holds legacy options,
profile selection, and character-bank data, while the shared panel exposes
only glyph border settings. The approved reset preserves those other settings
and data, including personal banks and favorites, navigation, Big5 resources,
artwork, undo history, and backups.

The configured Linux/Xvfb Settings regression passed for a confirmed reset,
Escape cancellation, failed persistence, preserved preference records and open
artwork, and a stale confirmation after another editor saved new settings.
The broadcast regression reproduced disabled confirmation controls before the
fix. Logs: `/tmp/opencode/p5-7-reset-concurrent-red.log` and
`/tmp/opencode/p57-reset-final-focused.log`.

Final configured Linux/Xvfb verification passed on `dcd5d5a` plus this change:
31/31 production startup cases, including resetting from Welcome and opening
an editor with the persisted defaults (`/tmp/opencode/p57-reset-final-startup.log`);
`npm run test:big5-all` passed 1,424/1,424 core tests with zero skips, plus
Electron and authentic workflows (`/tmp/opencode/p57-reset-final-matrix.log`).
After the layout polish, the focused reset checks and all three Welcome
Settings startup cases passed again (`/tmp/opencode/p57-reset-polish-focused.log`,
`/tmp/opencode/p57-reset-polish-welcome.log`). The user accepted the final
appearance (“looks perfect”); this records visual acceptance.

## Favorites manager polish

The user confirmed **Type** and approved the bounded design. Implemented on
`p5.7` and accepted by the user across all scoped desktop checks.

- **Choose Character:** Show all characters in **Favorites** and named favorites
  under the existing paging and glyph-availability rules. Disable **Type** at
  **All types**, its current label. Mute the disabled text and arrow in both
  themes. Keep **Collection** usable for switching sources and re-enable
  **Type** in the built-in collection.
- **Manager layout:** Use a stable, viewport-bounded dialog size and scroll as
  needed. Keep Delete confirmation inside the dialog. Reserving space for
  the confirmation alone would not prevent a size change after deleting the
  last named favorite. Following desktop feedback, cap the manager at 450 px
  and restore the confirmation buttons after leaving the Copy/Cut form.
- **Empty slots:** Match the dialog background in light and dark themes.
  Keep selection and keyboard focus visible. Desktop feedback identified a
  separate gray band in the unused bottom row of **Choose Character**. The
  grid now shows the chooser background in unused space and keeps lines
  between populated cells.

Focused Linux/Xvfb checks passed for switching from ASCII to mixed Favorites,
named favorites, and empty-slot colors in both themes. The visible manager
kept equal outer bounds through Delete open, cancel and confirm (including
last-favorite deletion), list switching, and opening or canceling the Copy/Cut
form. Review reproduced keyboard focus loss on Delete confirmation; focus now
stays in the manager. Focused logs: `/tmp/opencode/p57-favorites-final-view.log`
and `/tmp/opencode/p57-favorites-review-green-manager.log`.

The production Electron selector tested the unused-row color in both themes
with both bundled configurations. The production manager interaction test
used trusted clicks to cancel Copy and Cut, cancel Delete, then confirm Delete.
It also verified the compact dialog and a scroll-reachable footer at 440×280
(`/tmp/opencode/p5-7-personal-bank-interaction.log`).

Configured Linux/Xvfb `npm run test:big5-all` passed 1,424/1,424 core
tests with zero skips, plus Electron and authentic workflows
(`/tmp/opencode/p57-favorites-compact-aggregate.log`). After the disabled
Type styling adjustment, the focused production chooser check passed again
(`/tmp/opencode/p57-disabled-type-selector.log`). The user's subsequent
desktop acceptance is separate from these automated results.
