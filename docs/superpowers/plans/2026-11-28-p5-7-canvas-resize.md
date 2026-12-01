# P5.7 canvas resize implementation plan

**Spec:** [P5.7 canvas resize](2026-11-26-p5-7-workflow-and-polish.md#canvas-resize)
and the approved chat design and plan. Implement in the `p5.7` checkout and
leave changes unstaged.

**Approved workflow:** The editor's **Edit → Set Canvas Size…** command opens
a modal prefilled with Columns and Rows. Use Ctrl+Alt+C on Windows/Linux or
Cmd+Option+C on macOS; Enter applies, Escape cancels. Cancel and unchanged
dimensions leave history alone. Real resizes keep the top-left anchored,
reconcile the cursor and selected cell with the new dimensions, and clear
any settled rectangle. Undo and Redo restore their respective artwork and
editor context. Floating blocks, gestures, other modals, saves, and document
transitions block resize.

**Approach:** Resize validated Big5 units and reuse editor snapshot history.
The legacy independent-cell resizer cannot preserve Big5 ownership; activating
a new document would discard history and break in-place resize.

- [x] Add core regression tests and `resizeState(state, columns, rows, profile)`.
  Share grid limits and default blank construction with the model. Copy whole
  units from the top-left overlap, remap owners, preserve exact attributes and
  metadata, and return the current state for an equal size.
- [x] Add session regression tests and a serialized
  `{type: "resizeCanvas", columns, rows}` edit. Validate, clamp and snap editor
  context, clear the settled rectangle, render before committing one snapshot
  transaction. Verify exact Undo/Redo, render failure and no-op history.
- [x] Add menu policy and production Electron tests, then wire
  **Edit → Set Canvas Size…** and Ctrl+Alt+C / Cmd+Option+C. Use prefilled
  Columns/Rows, Enter/Resize and Escape/Cancel. Reject conflicting or stale
  actions, keep the current limits, and use the existing workspace display.
- [x] Check a cut split pair from `503.ans` against exact Undo/Redo and verify
  editable save/reopen and PNG placement under Xvfb. Run the existing aggregate
  and review the integrated change. Record automated and desktop acceptance
  separately. The 500 × 2,000 follow-up is outside this slice.

## Focused verification

- Core/session and menu/shortcut tests: 45 passed, no skips
  (`/tmp/opencode/p57-resize-focused-final.log`).
- `timeout --kill-after=5s 120s bash scripts/headless-run.sh
  node_modules/.bin/electron test/electron/authentic-workflow-harness.js --resize-only`
  passed using the wrapper's `profile-v1` configuration with the harness's
  auxiliary resource registration (`/tmp/opencode/p57-resize-electron-final.log`).
  The harness verified the intake hash for `ANS/503.ans`
  (`c81d64f4b269847e10609d3b8a4e9b0b377dd2a979eaf0ef9733d85026b9a3e0`),
  recoloured one half of a known pair, and checked exact Undo/Redo, PNG scanlines,
  and `.mb5` reopen. The core/session fixtures also cover different Blink
  attributes across a split pair.
- Independent Sol review found that holding Enter on Cancel could move the
  artwork cursor once focus returned, and an earlier queued edit could change
  the artwork before an admitted resize ran. The trusted-input and edit-queue
  regressions failed before the corrections and passed in the focused runs
  above. The dialog retains ownership of held Enter; session resize checks the
  captured document and artwork again inside the edit queue.
- The existing production Selection menu and shortcut regression also passed
  under Xvfb with the configured profile (`/tmp/opencode/p57-resize-selection-menu.log`).

## Final verification

`npm run test:big5-all` passed on Linux/Xvfb after the review fixes:
1,444 Node tests with zero failures or skips, plus all configured Electron and
authentic workflow stages (`/tmp/opencode/p57-resize-aggregate-final.log`).

On 2026-11-28 the user reported that desktop tests passed and accepted the
feature. This is user-reported acceptance, separate from the automated
Linux/Xvfb evidence above.
