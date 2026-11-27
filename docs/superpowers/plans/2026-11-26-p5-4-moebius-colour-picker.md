# P5.4 Moebius Colour Picker Implementation Plan

> **For agentic workers:** Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan. Follow the repository's delegation and Git rules.

**Goal:** At the top level of any Big5 tool, Escape opens the same style of colour picker as in Moebius.

**Architecture:** One centred, renderer-owned dialog uses the active document palette and updates the same shared foreground/background colours as the sidebar. The artwork input handler keeps ownership of Escape routing; the panel owns the dialog and includes it in the existing chooser lifecycle.

**Tech stack:** Electron renderer, DOM and CSS, existing Big5 panel/input/session and Electron interaction harness.

**Approved design:** P5.4 chat approval. Reference: [upstream picker](https://github.com/blocktronics/moebius/blob/master/app/modals/select_attribute.js) and the inherited handlers under `app/document/tools/`.

## Scope

- Reproduce the cross layout: 16 foreground choices vertically, 16 background choices horizontally, with the current pair at the intersection. Use the active Big5 palette and its existing colour meanings.
- Up/Down changes foreground, Left/Right changes background, and each axis wraps at 0 and 15. A swatch click changes its channel and closes. Escape, Enter and keypad Enter close the picker and keep previously applied changes. Return focus to artwork; keep the selected tool.
- Existing selections, floating previews, in-progress shapes and other transient interactions get first claim on Escape. Escape from a dialog or unrelated form must not open the picker. While the picker is open, the same keypress must never reach artwork input.
- No changes to Fill's bucket behavior, Alt sampling, menu accelerators or other shortcuts. Leave changes unstaged; do not commit.

### Task 1: Integrate the Moebius colour picker

- [x] **Add a failing interaction regression.** Extend `test/electron/selection-revision-tests.js` using the production window and keyboard/mouse paths in `test/electron/selection-harness.js`. Check idle Select, Draw, Line, Rectangle, Ellipse, Fill and Eyedropper, with the active tool unchanged after close. Start with FG/BG `0/15`: Up gives `15/15`, Right gives `15/0`, Down gives `0/0`, Left gives `0/15`. Assert sidebar and session colours update before close; Escape and Enter keep the changed pair; clicking a swatch changes only its channel and closes. Assert cross geometry, initial colours, artwork focus after close and unchanged artwork/history.
- [x] **Cover Escape precedence.** In the same regression, check that a rectangle, a floating preview and a held shape each consume the first Escape, and that a subsequent press opens the picker once idle. Check that Escape in an existing chooser or unrelated form does not open the picker, and holding Escape does not reopen it on key repeat.
- [x] **Observe RED.** Run `timeout --kill-after=5s 120s bash scripts/headless-run.sh ./node_modules/.bin/electron test/electron/selection-harness.js --interaction`. Recovered `/tmp/opencode/moeb5-p54-picker-red.log` records the expected `Escape opens the attribute picker in idle Select` failure.
- [x] **Add the renderer picker.** In `app/big5/attribute-picker-view.js`, expose `createAttributePicker({root, palette, onChange, onOpenChange, focusArtwork})` returning `open(colors)`, `isOpen()` and `dispose()`. Render labelled swatches and the current pair in a centred modal; keep its geometry and presentation in `app/css/big5.css`. Own its arrow, swatch and close events. In `app/big5/panel.js`, seed from `typingPalette.getColors()`, update the sidebar immediately, queue the complete pair through `queueTypingColors`, and include the picker in panel chooser state and teardown.
- [x] **Route Escape once.** Wire `openAttributePicker` from `app/big5/controller.js` to `app/big5/input.js`. Keep existing form, composition, lifecycle and focus guards. Handle active gestures and selection/preview cancellation before the idle open path; retain Eyedropper on idle open and keep any active sample cancellation separate. Consume a handled Escape without opening on repeats. Use the existing chooser state to block artwork and competing dialogs.
- [x] **Verify and review.** Rerun the focused command, then `timeout --kill-after=5s 120s bash scripts/headless-run.sh ./node_modules/.bin/electron test/electron/fill-harness.js` and `npm run test:big5-all` (which invokes the headless wrapper for each suite). Keep the configured resource identity in the execution record, review the integration independently, and report Linux desktop acceptance separately from automated verification. The aggregate hit its outer limit; its remaining constituent suites passed separately.

## Execution record

- Resumed the unstaged picker work on `P5.4-—-Fill-and-Colour-Workflow` at
  `ecb51c5`. The first focused run on the recovered tree exited 0
  (`/tmp/opencode/p54-picker-selection.log`), including fresh-window Escape,
  trusted held Enter/keypad Enter, and reconciliation after a rejected colour
  update.
- Independent Sol/medium review found three gaps: repeats from non-closing
  keys could reach artwork, native File actions could open a competing dialog,
  and Escape missed the focused canvas. The isolated `--picker-review` run
  failed those three assertions before correction (exit 1), then passed all
  six checks (exit 0). Logs:
  `/tmp/opencode/p54-picker-review-red.log` and
  `/tmp/opencode/p54-picker-review-green.log`. File actions are gated only
  while this picker is open; the existing accelerator bindings are unchanged.
  The review did not establish direct coverage of an in-flight Eyedropper
  sample or replacement with different rendering resources.
- Final source passed the focused `--interaction` and `--selection-menu` runs,
  authentic Fill, and `git diff --check`. The final `npm run test:big5-all`
  passed configured core (1,421/1,421), runtime, rendering, UI, editing, and
  Selection interaction. The Electron section's outer 240-second limit
  stopped it (exit 124) during authentic Selection at B5-0030. Logs:
  `/tmp/opencode/p54-picker-final-{interaction,selection-menu,fill,all}.log`.
- The remaining suites all exited 0 on the same source, sequentially.
  Authentic Selection (`selection-harness.js --authentic`) passed with the
  existing 120-second bound for B5-0021, B5-0012 and B5-0030. The wrapped npm
  scripts `test:big5-stamp`, `test:big5-stamp-input`, `test:big5-freehand`,
  `test:big5-freehand-input` and `test:big5-workflows` passed with the existing
  limits. Logs:
  `/tmp/opencode/p54-picker-final-{selection-authentic,stamp,stamp-input,freehand,freehand-input,workflows}.log`.
- Linux headless Electron 28.0.0 / Chrome 120.0.6099.56, software rendering.
  `MOEB5_LOCAL_CONFIG=.local-corpus/moebius-experiment/profile-v1/config.json`
  identifies profile SHA-256 `d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`
  and font SHA-256 `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`,
  face 0. The shipped configuration uses profile SHA-256
  `c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`
  and the same font identity.
- The user confirmed that the picker looks fine after the comparison with
  adjacent upstream Moebius (`1f624d6`): 16 colours per channel, 15 separate
  swatches per axis, and the selected pair at the intersection. MoeB5ius uses
  its active artwork palette, so the hues differ from Moebius's default EGA.
- **Linux desktop acceptance, 2026-11-26:** the user explicitly accepted the
  Escape picker and reported “everything works.” The requested checks covered
  opening from Fill and another idle tool, changing colours and closing the
  picker with the same tool and updated sidebar colours, and dismissing a
  selection before opening on a second Escape. This is scoped user acceptance,
  separate from the automated results above.
- **Alt-click sampling scope, 2026-11-26:** the user decided against replicating
  Moebius's Alt-click colour sampling in Fill or any other tool for now.
