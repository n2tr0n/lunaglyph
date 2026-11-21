# Apply Colours Retirement — Slice 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development task-by-task. Steps use checkbox (`- [ ]`) syntax. Repository delegation, independent review, preservation and no-Git-write rules override generic workflow defaults.

**Goal:** Remove the redundant hidden Apply colours UI and its exclusive state/handlers without changing retained colour-editing or file/history behavior.

**Architecture:** Delete only the independent selected-unit Apply controls and refresh logic in `panel.js`, then trim their exclusive CSS selectors. Keep the core `colors` operation, shared Colorize engines, sidebar palette and Draw/shape Split/Right controls. Port affected artist workflows to visible Draw Colorize rather than adding aliases, replacement UI or test-only production setters.

**Tech Stack:** Existing CommonJS JavaScript, Node test runner, Electron 28 and isolated authenticated Xvfb through `scripts/headless-run.sh`; no new dependencies.

**Spec:** The approved short chat design, reproduced below. Product context: [project specification](../../architecture/project-spec.md), [slice-1 execution/acceptance](2026-11-14-standalone-colorize-retirement-execution.md), and [accepted bright-BG/Replace contracts](2026-11-14-replace-bright-bg-execution.md). Design approval authorizes planning; execution of this plan still needs user approval.

## Approved short design

- Remove hidden Apply colours, its independent left/right selectors and Split checkbox, exclusive handlers, selection-refresh state and CSS.
- Preserve Draw/shape Colorize, sidebar colours, Draw's Split/Right controls, Eyedropper, history and the core `colors` operation.
- Migrate affected workflow tests to retained artist controls, keeping save/reopen, PNG and keyboard-focus coverage.
- Leave obsolete shape controls and unrelated cleanup alone.

**Approaches:** Hiding Apply would leave the obsolete workflow intact and redundant; it is already hidden. Removing the core colour operation as well would broaden scope and discard useful independent contracts. The user approved full UI/exclusive-state retirement while retaining shared/core operations.

## Global constraints

- Work in `/home/me/repo/moeB5ius`; recheck status/branch/log before execution. Planning base: `p5.1.a`, HEAD `88cfac3` (user's slice-1 commit). Preserve the four existing unstaged slice-1 acceptance-document edits in `docs/{architecture/project-spec.md,development/ui-style.md,final-polish.md}` and its execution ledger.
- Do not stage, commit, push, merge, change branch/worktree, install dependencies or alter original resources. Preserve any further user-staged work. Leave agent edits unstaged.
- Production scope: `app/big5/panel.js` and `app/css/big5.css` only. No model/renderer/session/history/storage/schema/core-operation changes.
- Remove `big5-colors`, `big5-apply`, `big5-split`/label, `big5-left`/selectors/labels and `big5-right`/selectors/labels; these are NOT `big5-drawing-split`, `big5-drawing-right-*` or shape equivalents.
- Keep sidebar FG/BG, shared `paintFg`/`paintBg`, `drawingSplit`, `drawingRight`, sampling/hover logic and accepted bright-BG/Blink behavior. Keep all Colorize stroke/shape commands and core `colors` validation/tests.
- No new colour-editing interaction or compatibility alias. Draw Split off remains physical-cell painting; Split on remains existing-character left/sidebar + right/Right painting. Shape Colorize stays whole-owner as accepted.
- Keep modal/blocked/selection guards, keyboard ownership, one gesture Undo/Redo, no-op Redo, exact bytes/ownership/Blink and source/resource preservation.
- No obsolete shape-mode/style cleanup, legacy CP437 deletion, general UI redesign, new mappings/fonts or BBS/export/platform/release claims.
- Slice 1 is user-accepted for scoped Linux use. Slice 2 gets its own automated evidence and subsequent desktop check; never relabel user reports as automated proof.

## Review focus

1. Similar old/new Split and Right IDs: deletion must not remove or disconnect retained Draw/shape settings (Tasks 1–2).
2. Selected-unit refresh removal must not break selection/preview/blocked updates, bank disabling, Eyedropper readout or typing-colour independence (Task 2).
3. Visible Colorize uses the shared sidebar palette: migrated tests must explicitly restore typing settings/tool context before later text/Delete/Backspace steps, without adding artwork history (Task 2).
4. Removing Apply's old form must not eliminate genuine form-focus shortcut protection or artwork refocus coverage (Task 2).
5. Native painting, no-op history and true Close/reopen/continued editing must remain tested; direct core `colors` commands are not a replacement for artist-workflow coverage (Tasks 1–3).

## File map and ownership

**Production:** `app/big5/panel.js` owns obsolete construction/handler/selection refresh; `app/css/big5.css` owns exclusive hide/right selectors. Preserve existing signatures of `createPanel` and all returned methods.

**Tests:** create `test/electron/apply-colours-retirement-process-tests.js`; migrate `test/electron/{colorize-retirement-process-tests,workflow-tests,editing-tests,session-tests,selection-tests,toolbox-tests,fill-tests,eyedropper-tests,select-text-bar-process-tests,line-bar-process-tests,rectangle-bar-process-tests,ellipse-bar-process-tests,eyedropper-bar-process-tests}.js`. Reuse `tool-controls.js`, `draw-controls.js`, chooser utilities and `half-block-driver.js`; do not add a production setter. Inventory additional exact old-ID references before editing; an additional test dependency does not authorize additional product scope.

**Docs:** create a separate slice-2 execution ledger under `docs/superpowers/plans/`; update the specific retirement status/current guidance in `docs/{architecture/project-spec.md,development/ui-style.md,final-polish.md}` and `README.md`. Do not rewrite historical evidence or overwrite uncommitted acceptance notes.

Sol owns coupled UI/test/history-context integration and final verification, followed by one independent Sol review. Resolve current model IDs/effort variants before dispatch; prohibit reviewer helpers. Only an isolated settled mechanical task may go to Luna under AGENTS.md; trivial status bookkeeping stays inline. Do not split tightly shared test migration across concurrent implementers.

## Task 1: Pin removal and retained artist behavior before deletion

**Files:** new `test/electron/apply-colours-retirement-process-tests.js`; existing `test/electron/colorize-retirement-process-tests.js`.

**Interfaces:** New fixture follows existing direct-Electron process pattern, consumes explicit `MOEB5_LOCAL_CONFIG`, asserts effective profile/font/face/geometry/runtime identities, uses `createDriver(win)` from `half-block-driver.js`, and emits exactly one `APPLY_COLOURS_RETIREMENT_COMPLETE` after all assertions. Fixture-local helpers may compose visible clicks, but must not call old handlers, change hidden DOM or substitute core `colors` for painting.

- [ ] Recheck Git and inventory old IDs across `app`, `test`, package scripts and current docs. Classify each as retired UI, retained operation, or historical reference. Record driver/config mapping and source/test/resource identities in the ledger before edits.
- [ ] Add production removal assertions that every retired control/container/label is absent, not merely hidden, after startup and successful reopen. Assert retained Draw/shape Split/Right and sidebar controls still exist. Run `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/apply-colours-retirement-process-tests.js`; witness missing-retirement RED before product deletion.
- [ ] Add exact-state native painting cases using an existing Big5 pair at cells82/83 with bytes `[0xa2,0x62]`, initial FG7/BG0 and independent Blink true/false. Draw Split on, both channels, sidebar6/3 and Right6/3 must recolour both cells while retaining bytes/ownership/Blink; then sidebar9/4 and Right14/2 must produce independent halves. One Undo/Redo restores the exact gesture. Repeating the earlier whole-colour state after Undo must be a no-op preserving Redo. Split off must change only the touched physical half. Use literal expected states, not a planner-derived oracle.
- [ ] Migrate the old Apply-preservation block in `colorize-retirement-process-tests.js` to retained Draw Colorize. Keep shared-mask, popup, four-family delayed-channel/refocus, activation-reset and PNG coverage; assert Apply absence instead of preserving its retired handler. Keep existing fixture name/marker to avoid needless test-command churn.

## Task 2: Remove exclusive UI/state and migrate dependent workflows

**Files:** the two production files and affected tests above.

**Interfaces:** No production interface changes. Tests select `draw-colorize` via existing `selectTool`; change Split/sidebar/Right via `changeDrawingControl`; change masks via `setColorizeChannels`; dispatch painting through each suite's existing trusted native pointer route. Await effective mode/settings before ordinary setup, retaining nonwaiting calls only where a test deliberately holds a render gate.

- [ ] In `panel.js`, delete the old controls/swatches/attrs/selected functions and Apply handler (currently around82–97). Remove their visibility branch, `selectedOwner`/`selectedState`, selected-unit colour refresh and the exclusive preview/rectangle disabling loop. Remove `unitAt` import only after confirming no remaining use. Keep `unavailable` and its bank disabling, notifications, palette, active-tool updates and Draw/shape state. Do not refactor unrelated panel structure.
- [ ] In `big5.css`, remove old `#big5-colors`/`#big5-apply` entries from Fill/Eyedropper hide lists and remove `#big5-right[hidden]`. Preserve every other selector and all accepted geometry. No clipping, forced height or broad layout change.
- [ ] In `workflow-tests.js` (`run` and `editAndSave`), replace the two hidden Apply sequences with visible Draw Colorize: Split on, both masks enabled, sidebar9/4 and Right14/2, one trusted down/up on the existing pair. Preserve exact half-state, two-edit history, raw-source, save and native reopen/PNG assertions. Return to Select/Text before lower-bank navigation, typing or other pointer-selection steps. Core-only `colors` cases in `reopen`/`exactReopen` remain valid independent coverage.
- [ ] In `editing-tests.js` panel checks, retain core selected-unit edit/movement checks, but replace old sampled-selector assertions with actual document attributes plus unchanged sidebar settings/history. Do not assert that changing the shared sidebar is independent of typing; it intentionally supplies both Draw and typing. In authentic editing, perform the literal9/4–14/2 recolour with Draw Colorize and native pointer input, then restore Select/Text and sidebar6/3 before Delete/Backspace/text. Assert the restoration itself changes no artwork/history. Keep literal delete/tail cells, full-context Undo/Redo, source diagnostics, checkpoint state and save/reopen/PNG assertions.
- [ ] In `session-tests.js`, replace hidden-selector setup with visible retained settings that do not edit artwork. For shortcut protection focus a real enabled Select/Text bank page input (`[data-bank-page-input]`, choose All characters through existing chooser utilities if needed), not an injected test form or disabled/hidden control. Assert focus, Ctrl+Z while editing the form does not undo artwork, and subsequent genuine artwork focus restores shortcut ownership. Preserve bootstrap isolation, failed Open, zoom mapping and error tests.
- [ ] Convert old “hidden/disabled” assertions to absence in selection/toolbox/Fill/bar fixtures, keeping separate retained-tool/selection guards and layout expectations. Eyedropper tests should snapshot retained Draw masks/Split/Right and palette settings rather than old Apply selectors; preserve both-half sampling and unchanged history/context assertions. Eyedropper bar geometry must assert absent old controls without calling `getComputedStyle(null)`; retain all readout/typography/width/theme/zoom assertions.
- [ ] Run focused `test:big5-ui`, `test:big5-editing`, `test:big5-local`, `test:big5-authentic-workflow`, selection and toolbox checks under their actual declared resource routes. Run new and migrated retirement fixtures under explicit local and shipped configs. Fix diagnosed migration errors without deleting substantive assertions, changing profile availability, relaxing timeouts or changing accepted product behavior.

## Task 3: Independent review, final matrix and desktop gate

**Files:** scoped documentation/status updates and the slice-2 execution ledger; no additional product scope.

- [ ] Independently review the complete delta against execution BASE (currently `88cfac3`, recheck before work), including untracked tests, existing acceptance notes and current spec. Focus on the five failure classes above. Record findings/limitations; correct meaningful defects with failing-test evidence and rerun affected checks. Do not infer renewed review of later corrections.
- [ ] Update current guidance to use Draw/shape Colorize rather than Apply. Record automated completion separately from pending user acceptance. Preserve the slice-1 acceptance record and the fact that core `colors` remains. Close the combined retirement backlog only to the extent actually implemented/verified; do not imply obsolete shape cleanup or broader P5/platform readiness.
- [ ] Run public `env -u MOEB5_LOCAL_CONFIG npm run test:big5`, then `npm run test:big5-all` (existing240s per-stage headless bounds). Confirm exit/counts/skips and all aggregate completion evidence; core/aggregate success alone does not cover omitted native drivers.
- [ ] Run the native matrix below sequentially and audit explicit completion markers/log hashes plus final source/test/config/mapping/font/authentic-original identities. Every applicable command must exit0 with required completion evidence. Reuse earlier successful commands only after documented dependency/identity checks; do not relabel reuse as fresh tests.
- [ ] Run syntax checks on every changed/new JS file, changed-document local links/whitespace and `git diff --check`. Reconcile exact old-ID search: remaining matches must be absence tests or historical records, never hidden compatibility controls. No product edit is complete on source grep alone.
- [ ] Request a normal-launch Linux desktop check: compact Draw/shape bars; FG-only/BG-only/both-off; Split-off physical-half and Split-on two-half recolouring; Eyedropper return; sidebar colours used correctly by subsequent typing; Undo/Redo; editable save/reopen/continued editing and PNG. Preserve accepted Replace/bright-BG behavior. Apply is already hidden, so disappearance alone is not an adequate artist acceptance check.
- [ ] Stop at scoped slice-2 acceptance; no next feature, Git action or publication is authorized by completion.

## Verification commands and resource configuration

All Electron runs use authenticated isolated Xvfb, software rendering and existing face0/10×20 geometry. Prefix a native command with `timeout --kill-after=5s 120s bash scripts/headless-run.sh`; do not use the desktop display or install missing prerequisites. Local configuration is `.local-corpus/moebius-experiment/profile-v1/config.json`; shipped is `app/big5/data/default-config.json`. The wrapper supplies local config, so overrides must be **inside** the wrapper invocation. New fixtures must read that explicit configuration and assert effective identity.

Focused examples (exit0 and full completion required):

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/apply-colours-retirement-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-ui
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-editing
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-local
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-authentic-workflow
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/editing-harness.js --toolbox
```

Final supplements to the aggregate:

- Run both retirement fixtures, `draw-colorize`, `bright-bg`, `draw-replace`, `shape-split` process fixtures under both local and shipped profiles, using direct Electron. For Draw Colorize set `DRAW_COLORIZE_CONFIG` as well as `MOEB5_LOCAL_CONFIG`.
- Run Colorize interaction/authentic (`colorize-harness.js --interaction/--authentic --config PATH`), Eyedropper (`node test/electron/eyedropper-process-tests.js --config PATH`), full Fill (`node test/electron/fill-process-tests.js --config PATH`), and Split interaction/authentic/controls (`node test/electron/split-drawing-process-tests.js --interaction/--authentic/--draw-controls --config PATH`) under both profiles.
- Run existing fixed-shipped direct-Electron `draw-bar`, `line-bar`, `rectangle-bar`, `ellipse-bar`, `select-text-bar`, `eyedropper-bar` and `upper-bars-closeout` process fixtures. Do not pretend fixed-shipped drivers ran local resources.
- Run shipped bank matrix: `npm run test:big5-banks -- --config app/big5/data/default-config.json` (it supplies its own sequential per-stage headless bounds).
- Run artist new/ordinary/split using `node_modules/.bin/electron test/electron/artist-workflow-harness.js --new/--ordinary/--split --config PATH` under both profiles, each with the normal120s headless prefix. The fixed twelve-example comparison sheet is shipped-only: local lacks `a27e`, `a141`, `a4a4`; do not repeat the known invalid local invocation, add mappings, substitute entries or claim local comparison success.

Explicit shipped example:

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh env MOEB5_LOCAL_CONFIG=/home/me/repo/moeB5ius/app/big5/data/default-config.json DRAW_COLORIZE_CONFIG=/home/me/repo/moeB5ius/app/big5/data/default-config.json node_modules/.bin/electron test/electron/apply-colours-retirement-process-tests.js
```

Reuse the prefix/inner-config pattern with the named direct-Electron fixtures. Drivers such as UI/authentic workflows may use fixed configurations internally: record the actual effective identity, not a claimed profile from an ignored environment variable. Keep full logs locally and concise exact argv/exits/counts/config/hash/failure evidence in the ledger. Missing prerequisites, timeouts and invalid fixture/profile combinations are not passes.

## Planning self-review

- Approved removal maps to Task2's exact exclusive panel/CSS blocks; retained artist editing maps to Tasks1–2's literal native proofs.
- Selected refresh, typing restoration and form focus have explicit replacement coverage; core operation/history contracts remain independently tested.
- No production interface, new module, alias, storage change or broader cleanup introduced.
- Test names/commands resolve to existing drivers except the explicitly new retirement fixture. Driver/config distinctions and known comparison prerequisites are preserved.
- Planning only: no product changes or product test result is claimed by this document. Existing acceptance notes remain untouched.
