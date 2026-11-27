# P5.3 Selection Tool Switch Implementation Plan

> **For agentic workers:** Use `superpowers:executing-plans` or `superpowers:subagent-driven-development` and track the checks below. Follow the repository's no-staging/no-commit rule.

**Goal:** Let artists leave Select/Text without first dismissing a rectangular selection by hand.

**Architecture:** Put the behavior in the existing panel tool transition. Reuse the session's non-editing `deselect` command; neither clear artwork nor call a preview placement or cancellation command.

**Tech Stack:** JavaScript, Electron, existing headless selection harness.

**Spec:** The approved short chat design: switching to a different tool dismisses an ordinary rectangular selection without changing artwork, dirty status, or Undo/Redo. A same-tool click retains the selection. Keep floating Move/Copy and the current tool active until explicit placement or cancellation.

## Constraints and review focus

- Keep styling, shortcut bindings, and Paste preview behavior unchanged. For a Move/Copy preview in Eyedropper, Escape cancels the preview before it can leave the tool.
- Preserve existing modal, departure, document-epoch, and drawing-drain guards. A rejected transition must not select the new tool.
- Check the previously disabled Draw route, a previously enabled non-Draw route, same-tool click, and both floating previews with artwork/history unchanged.

### Task 1: Panel transition and regression coverage

- [x] In `test/electron/selection-tests.js`, replace the old Draw-disabled assertion with a production-sidebar regression. Exercise same-tool click and Draw/Fill switches from a rectangle; assert selection mode, outline mode, active tool, and artwork/history. Exercise attempts to change tools with floating Move and Copy; assert the preview and current tool remain unchanged, and explicit cancellation restores the rectangle.
- [x] Run `timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-selection`. Expect the interaction case to fail at the old Draw gate.
- [x] In `app/big5/panel.js`, update toolbox admission and `requestTool(next, shapeStyle)` together. For a real switch, drain existing drawing work, recheck current ownership and admission, then await `deselectForToolSwitch(ownsSelection)` if in rectangle mode. This renderer-local session method runs ordinary deselect only if the caller still owns the selection when the queued operation executes. Do not activate a tool if deselection failed, the transition was invalidated, or a Move/Copy preview is active. Keep the existing Draw restriction for Paste.
- [x] Verify the final state with the trusted `503.ans` probe and `npm run test:big5-all`, which includes the focused selection suite. Desktop user acceptance is separate.

## Execution record

- Base: `ed34d25`, existing P5.3 branch. No changes staged or committed.
- Baseline reproduction: trusted drag and sidebar clicks with authentic `503.ans`. Draw was blocked; Fill switched without dismissing the rectangle. Floating Move/Copy remained active after switching to Fill. Log: `/tmp/opencode/p53-selection-probe.log`.
- RED: focused suite exited 1 on “The draw sidebar button switches tools with a box selected.” Log: `/tmp/opencode/p53-selection-red.log`.
- GREEN: focused suite exited 0, including the sidebar regression and the authentic selection workflows. Log: `/tmp/opencode/p53-selection-green.log`. Both focused runs used the tracked Xvfb wrapper and `.local-corpus/moebius-experiment/profile-v1/config.json`.
- Independent Sol review found two edge cases. A superseded switch could clear a box while the tool stayed unchanged (`/tmp/opencode/p53-review-red.log`); selection ownership is now checked inside the session edit queue. Escape in Eyedropper could leave the tool while Move/Copy was still floating (`/tmp/opencode/p53-eyedropper-red.log`); Escape now resolves that preview first.
- The first aggregate passed the configured core (1,421 tests) but stopped on the old toolbox expectation that Draw was disabled with a box selected (`/tmp/opencode/p53-aggregate.log`). Updated those assertions to cover all six different tool buttons and to require floating Copy to stay active.
- Final trusted input probe exited 0: Draw and Fill dismissed the rectangle, same-tool click retained it, and floating Move/Copy survived the attempted switch with artwork/history unchanged. Command: `timeout --kill-after=5s 120s bash scripts/headless-run.sh ./node_modules/.bin/electron /tmp/opencode/p53-selection-probe.cjs --expect-fixed`. Log: `/tmp/opencode/p53-selection-probe-fixed.log`.
- Final `npm run test:big5-all` exited 0: 1,421/1,421 configured core tests, configured Electron checks (including the review regressions and authentic selection workflows), and configured workflow checks. Log: `/tmp/opencode/p53-aggregate-final.log`.

## Desktop acceptance

The user reported that the selector and tool switching “works perfectly” and moved on to the next P5.3 item. This closes the tool-switching slice; the automated results above document the individual Move/Copy cases.

1. Draw a selection box in Select/Text. Click Select/Text again: the box stays. Click Draw: Draw activates and the box goes away without changing artwork. Repeat with Fill.
2. Select a box, press `M`, and move the floating preview. Click Draw or Fill: Select/Text stays active and the preview stays floating. Cancel with Escape; repeat with `C`. Check that neither attempt places the block or clears its source. Place explicitly if desired to confirm that the regular placement route remains available.
