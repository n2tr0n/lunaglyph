# Workspace Zoom Implementation Plan

> **For agentic workers:** Use `test-driven-development` and the repository's scoped implementation/review workflow. Steps track execution; leave all changes unstaged.

**Goal:** Restore Moebius-style mouse zoom to the live Big5 workspace and verify displayed artwork and F-key glyph scaling.

**Architecture:** Add mouse input at Big5 workspace activation, dispatch into its existing zoom commands, and keep Electron whole-window zoom. A production-window test drives trusted input and compares composited pixels to the existing canvas pixels.

**Tech stack:** JavaScript, Electron, Xvfb, the existing UPNG dependency.

**Spec:** User-approved short chat design, 2026-11-19: Ctrl+wheel zooms in/out with a short repeat throttle; middle-click in the artwork viewport resets to 100%; toolbar zooms with artwork; existing shortcuts and range remain; fix the transient percentage. No change to rendering or editing outside this scope. Artwork and F-key glyphs must display at exact 1× at 100% on a 1× display; verify the glyph strip also at 200% (exact 2×). Fractional zoom is not an integer-scaling guarantee.

## Global constraints

- No staging, commits, pushes, or branch switches. Preserve existing work.
- Keep the existing 50%–300% range, 10-point steps, View menu and keyboard bindings, overview refresh, and existing command lifecycle.
- Leave Draw performance closed. No changes to font rasterization, editing tools, picker layout, or PNG export.

## Review focus

- Ctrl+wheel bursts must not leak a native scroll/zoom or add extra steps.
- Plain wheel must still scroll the viewport; horizontal-only Ctrl+wheel must not step the zoom.
- Editable fields and open app dialogs must not be hijacked by the new gestures.
- Middle-click outside the artwork viewport must not reset zoom; inside it, the editing cursor, document and history must not change.
- Mouse zoom must not finish or cancel a held edit; the existing menu/keyboard route is unchanged.
- Correct display dimensions alone cannot prove pixel fidelity: nonuniform source bitmap samples must match the composited pixels.

### Task 1: Mouse gestures, percentage, and display regression

**Files:** Modify `app/document/ui/workspace-controls.js` and `app/big5/controller.js`; create `test/electron/workspace-zoom-process-tests.js` for gestures and `test/electron/workspace-zoom-pixels-process-tests.js` for compositor verification.

- [x] **Write regression tests.** Exercise clamps, throttle, wheel defaults, guards, and percentage in focused controls coverage. In the real Big5 window open `503.ans`; use trusted CDP wheel and middle-button events to check exact readouts, both directions, outside versus inside reset, the existing Actual Size keyboard route and unchanged artwork/cursor/history. The compositor check verifies that the F-key toolbar scales with the workspace.
- [x] **Verify RED.** The missing gesture binding and a stale-current-factor assertion were reproduced before implementing their fixes; see `/tmp/opencode/workspace-zoom-red.log` and `/tmp/opencode/workspace-zoom-live-factor-red.log`.
- [x] **Implement.** Keep zoom step math in integer percentages in `createWorkspaceControls`, converting to a factor at assignment. Add `bindWorkspaceZoom({document, viewport, canHandle, onCommand}) → dispose` beside it; bind on Big5 activation and remove on unload. Admit Ctrl+wheel over the artwork viewport (except editable targets, blocked dialogs or active edits), cancel valid vertical Ctrl+wheel even when throttled, and dispatch `zoomIn`/`zoomOut` at most once per 50 ms. Leave plain and horizontal-only events alone. For middle mousedown in the viewport, suppress the browser default and dispatch `actualSize` when admitted. Reuse `handleCommand` for command routing; do not change tool input.
- [x] **Verify display and scope.** At 1× Xvfb display scale use a compositor screenshot, not backing-store dimensions alone. At 100% compare an unobscured nonuniform authentic artwork crop channel for channel to its source canvas and verify aligned physical dimensions. Do the same for nonblank top F-key glyph canvases at 100% and 200%, comparing the latter to literal 2×2 pixel replication. Compare stable snapshots around gestures. Test shipped glyph display separately from the original local profile; record config, logs and any desktop/HiDPI gaps. Run `git diff --check`.

Focused configured:
`timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/workspace-zoom-process-tests.js`

Focused pixels, configured:
`timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/workspace-zoom-pixels-process-tests.js`

Focused pixels, shipped profile:
`timeout --kill-after=5s 120s bash scripts/headless-run.sh env MOEB5_ZOOM_CONFIG=app/big5/data/default-config.json node_modules/.bin/electron test/electron/workspace-zoom-pixels-process-tests.js`

Final configured regression matrix: `npm run test:big5-all`. Run Electron invocations sequentially. Use the configured profile and pinned runtime documented in `docs/development/headless-testing.md`; keep logs under `/tmp/opencode`.

## Execution evidence

- Independent review identified that mouse zoom could dispatch during an active edit. The trusted held-selection check failed before the mouse-only guard (`workspace-zoom-active-red.log`) and passed with it. The same configured run covered ordinary wheel scrolling, the focused bank input, and the open chooser.
- Configured Xvfb compositor evidence (`workspace-zoom-pixels-local.log`): exact RGBA for a 776×436 interior crop of authentic `503.ans` at 100%; 10 displayed F-key glyphs exactly match their backing pixels at 100% and literal 2×2 replication at 200%. Chromium snapped the artwork's half-pixel CSS centering offset to the device grid, as verified by the exact pixel comparison, not assumed from the DOM geometry. This is 1× Linux display evidence, not desktop HiDPI or cross-platform validation.
- Shipped profile: 10 displayed F-key glyphs exactly match at both integer scales (`workspace-zoom-pixels-shipped.log`). Focused percentage and event checks pass (`workspace-zoom-gesture-final.log`).
- Configured core: 1,406 passes, zero failures or skips in `workspace-zoom-aggregate.log`. The later admission guard touches only Big5 renderer input; the configured Electron and workflow reruns on that guarded state both exited 0 (`workspace-zoom-electron-final.log`, `workspace-zoom-workflows-final.log`). Independent scoped re-review found no blocking issue; its two nonblocking test improvements were applied and the configured pixel run passed again.
