# Standalone Colorize Retirement — Slice 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Repository delegation, review and no-Git-write rules override generic workflow defaults.

**Goal:** Retire standalone Big5 Colorize while preserving Draw/shape Colorize, Apply colours and all accepted painting/history workflows.

**Architecture:** Remove the standalone tool identity and exclusive UI/input branches. Replace its hidden checkbox-backed shared channel state with panel-owned booleans, keeping existing control-change barriers and shared painting/session machinery. Migrate substantive tests to real Draw controls rather than retaining a compatibility alias.

**Tech Stack:** Existing JavaScript/CommonJS, Node test runner, Electron 28, authenticated isolated Xvfb through `scripts/headless-run.sh`; no dependencies added.

**Spec:** The short chat design reproduced below, selected when the user requested “plan tht” after the two-slice recommendation. This document is a proposed execution plan, not permission to implement. Existing product contracts: [project specification](../../architecture/project-spec.md#p2-delivery-slices) (preceding Colorize/retirement section), [Draw Colorize record](2026-11-05-draw-colorize-execution.md), and [accepted Replace/bright-BG record](2026-11-14-replace-bright-bg-execution.md).

## Short design and approval boundary

The original combined retirement was split at the user's concern about change size:

1. **This slice:** Remove standalone Colorize entry/routes, replace shared hidden FG/BG state, and migrate important coverage to Draw Colorize. Keep Apply colours intact. Verify and obtain scoped desktop feedback before a second retirement.
2. **Later, separately approved:** Remove Apply colours and its independent selectors/state/handlers. No executable slice-2 tasks are authorized here.

**Approaches:** Hiding the standalone button leaves an obsolete reachable tool/state and hidden dependencies; full combined retirement adds avoidable test/UI scope. The selected staged approach fully retires one tool while leaving Apply colours independently functional. No replacement UI, targeting semantics, storage format or rendering changes are proposed.

### Global constraints

- Preserve all existing work; do not stage, commit, push, change branch or create a worktree without required authorization. Recheck Git status/branch/log before execution; starting planning state was clean `p5.1.a`, HEAD `430a757`.
- Keep Apply colours, `big5-colors`, `big5-apply`, `big5-split`, `big5-left-*`, `big5-right-*`, their handlers and selected-unit refresh unchanged in meaning. These are not Draw's Split/Right controls.
- Keep shared `colorize-command.js`, `colorize-edit.js`, `session-freehand.js`, `session-line.js`, `colour-selection.js`, Colorize command families, the core `colors` operation and session/history contracts. A name containing “Colorize” is not evidence of dead code.
- Preserve Draw's Split-off physical-cell targeting, Split-on existing-character targeting, shape Colorize semantics, encoded bytes/ownership, untargeted attributes and one-gesture Undo/Redo. Neither channel enabled means no edit/history/Redo loss.
- Preserve raw bright-BG selection and accepted dark-BG/Blink resolution, Replace, Fill, Half Block, Eyedropper sampling/return, text/banks, clipboard, editable reopen and PNG.
- Shared channel defaults remain FG=true/BG=false; retain choices across tools, reset only on successful document activation, and drain captured strokes before applying changes. Failed/canceled Open retains choices.
- Do not remove obsolete shape-mode/style controls, legacy CP437 HTML/tools, or unrelated CSS. No renderer/model/schema/font/profile/resource changes, installs, BBS/export/platform/release claims.
- Plan approval and implementation authorization remain distinct. Desktop acceptance is not automated evidence, and Xvfb is not desktop/cross-platform validation.

### Review focus

1. Delayed painting plus channel/tool/chooser changes must finish the old captured stroke exactly once without stale refocus or tail edits (Task 2).
2. Failed/canceled versus successful Open must retain versus reset shared channel choices; Eyedropper must return to a retained tool (Task 2).
3. Removing hidden checkboxes must not create separate per-bar masks, lose shared defaults, or permit controls through a popup/modal (Tasks 1–2).
4. Tests must not silently enable Split through sampling, replace physical-half expectations with whole-character edits, or pass through hidden controls (Task 2).
5. Apply colours and its form-focus behavior must remain usable, including split edits, no-op history, save/reopen and PNG (Tasks 2–3).

## File map and execution ownership

Production edits are bounded to `app/big5/{panel,toolbox-view,tool-state,input}.js`. `panel.js` owns channel booleans, all four bars, and the obsolete channels container; toolbox/state/input own the standalone entry, admitted identity and exclusive branches. No new production module is needed. Remove `finishControlChange` only if removing the obsolete checkbox handlers leaves it without callers.

Tests: `test/big5/tool-state.test.js`; `test/electron/{tool-controls,draw-controls,colorize-tests,toolbox-tests,freehand-input-tests,split-drawing-tests,eyedropper-tests,fill-tests,artist-workflow-tests,artist-workflow-lifecycle,compact-status-tests,personal-bank-interaction-tests,select-text-bar-process-tests,upper-bars-closeout-process-tests,line-bar-process-tests}.js`, plus any remaining exact standalone-identity/obsolete-channel references found by the inventory. Existing shape bar fixtures also reference the old channels container and require absence assertions. Keep `colorize-harness.js` and npm Colorize commands: they will exercise the retained Draw Colorize path, including genuine Close/reopen coverage.

Create `test/electron/colorize-retirement-process-tests.js` for trusted production removal/retained-Apply checks. Documentation: this plan's execution status in a separate dated ledger, the specific retirement entries in `docs/{final-polish.md,architecture/project-spec.md}`, and current Colorize guidance in `docs/development/ui-style.md` if affected. Do not mark Apply colours retirement complete or rewrite historical acceptance evidence.

Sol owns the coupled panel/input/test migration and final integration. An independent Sol reviews the meaningful delta. Only a settled mechanical documentation batch may be delegated to Luna/low; resolve current model IDs/variants before any dispatch, record effort, and prohibit helpers. Do not split coupled edits between concurrent agents merely to parallelize work.

## Task 1: Establish visible-control test contracts

**Files:** `test/electron/tool-controls.js`, `test/electron/draw-controls.js`, new retirement process fixture; `test/big5/tool-state.test.js`.

**Interfaces:** Preserve `selectTool(value, {root, toolboxRoot, requestOnly, idle}) -> Promise<void>`. Add explicit `draw-colorize` selection using Draw then the visible `#big5-draw-colorize` toggle; reject standalone `colorize` instead of aliasing it. Add `setColorizeChannels(fg, bg, {family = 'draw', root = document, idle, wait = true} = {}) -> Promise<void>` to `draw-controls.js`; use visible `#big5-${family}-paint-fg/bg` buttons and `aria-pressed`, support isolated roots and non-waiting gated tests, and do not click already-matching values.

- [ ] Inventory exact standalone identity and old channel-container/checkbox references in `app/big5` and `test`; classify removal, retained shared code, and test migration. Record affected drivers in the execution ledger before editing. Recheck no dedicated menu shortcut or persisted tool identity needs migration.
- [ ] Add `standalone Colorize is rejected without mutating remembered Draw state` to the Node test, with `assert.throws(() => state.selectTool('colorize'), TypeError)` and unchanged snapshot. Retain all supported Draw/shape identity tests.
- [ ] Add production retirement assertions: no `#big5-tool-colorize` or `#big5-colorize-channels/fg/bg`; all retained toolbar buttons exist, Draw/shape Colorize channels remain visible/usable, and `#big5-colors`/`#big5-apply` still exist. Observe missing-retirement RED before product changes:
  `node --test test/big5/tool-state.test.js`
  and `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/colorize-retirement-process-tests.js`.
- [ ] Implement the test helper contracts. For gated cross-family requests, use a bare family click for immediate intent, not a compound helper that waits for the held render. Assert the final effective tool; do not introduce a global state setter or old-name alias.

## Task 2: Retire standalone routes and port preserved coverage

**Files:** Four production files and the affected tests in the file map.

**Interfaces:** Existing `createPanel`, `createToolState`, `bindInput` and `getColorizeChoice` signatures remain unchanged. `panel.js` owns `let paintFg = true, paintBg = false`; all four bar update/capture callbacks read these same booleans. Each channel toggle still uses `changeDrawing` with its existing transition-generation and exact-tool ownership predicate; reset to defaults in the existing successful activation branch.

- [ ] Replace all checkbox reads/writes with the shared booleans and delete only the standalone channels DOM/handlers. Preserve Apply colours' independent checkbox/select state. Do not replace lifecycle guards with direct synchronous mutation.
- [ ] Remove standalone sidebar construction/pressed updates, its admitted tool value, and only the `tool === 'colorize'` alternatives in input admission/dispatch. Preserve Draw Colorize's command family, pointer/mouse fallback and stroke finishing. Remove obsolete standalone panel visibility branches, not shape controls or shared session routes.
- [ ] Port `colorize-tests.js` interaction/authentic/isolated tests to `draw-colorize` plus Task 1's visible channel helper. Explicitly establish Split off before physical-half tests. Retain held-pixel checks, both-off Redo, primary-button guards, native stroke-command rejection, frozen choices, rapid drain, simulated fallback/deduplication, render-failure retained-prefix display/PNG/Undo, Save/Undo/canceled-Open drains, successful/failed activation, and both authentic files' genuine Close/reopen checks. Verify retained defaults through visible buttons or `getColorizeChoice`, not removed DOM.
- [ ] Migrate all other standalone test selections to explicit retained routes. Use Fill or another existing bare sidebar tool for generic latest-intent/document-admission tests; keep the original race ordering and assertions. Eyedropper return tests should assert `draw-colorize`; any test requiring physical-cell painting must turn Split off after sampling. Remove the old noncompact standalone geometry case, retaining geometry assertions for every supported tool.
- [ ] Add cross-bar shared-mask retention, default-reset, popup guarding and delayed channel-change assertions. A held-render mask change must finish one `endColorize`, preserve captured old settings and exact Undo, apply only to later strokes, and not refocus after stale ownership.
- [ ] In the retirement fixture, exercise the retained Apply colours handler through its existing controls, even if hidden by the accepted current layout: whole/split changes, exact bytes/Blink retention, undo/redo and no-op Redo preservation. Assert unchanged visibility rules separately; do not expose a previously hidden control or substitute `ui.command({type:'colors'})` as proof of the button's handler. Retain existing form-focus tests using Apply selectors.
- [ ] Run focused Node tests: `node --test test/big5/tool-state.test.js test/big5/colorize-command.test.js test/big5/colorize-edit.test.js test/big5/session-colorize.test.js test/big5/bright-bg-consumers.test.js`.
- [ ] Run focused Electron checks sequentially using the commands below. Fix failures by diagnosis; do not delete difficult races/authentic assertions or relax resource/time limits. Require exit 0 plus each driver's completion evidence. Re-run affected checks after corrections.

## Task 3: Independent review, final verification and desktop checkpoint

**Files:** A scoped execution ledger under `docs/superpowers/plans/`; the current guidance/status files in the file map. No further product scope.

- [ ] Obtain independent read-only Sol review of scope, old-route removal, shared mask ownership, preserved Apply/history behavior and test migration. Resolve current model/variant explicitly. Recheck meaningful corrections, and rerun checks affected by them.
- [ ] Update documentation to say standalone Colorize retired, Draw/shape Colorize retained, and Apply colours retirement pending. Historical documents remain historical; add a supersession pointer only where needed. Keep approval, automation and user acceptance distinct.
- [ ] Run public `env -u MOEB5_LOCAL_CONFIG npm run test:big5`, then fresh `npm run test:big5-all` with its existing internal per-stage headless bounds. Do not treat the aggregate as covering omitted Colorize/native suites.
- [ ] Run the focused native matrix below on final source, and each migrated test driver's containing suite identified in Task 1. Include genuine authentic workflows and shipped bank coverage if the shared tool helpers affect those stages. Record exact argv/config/resource hashes, exit/completion markers, test counts/skips, failures and log paths. No reuse without source/test/config/resource identity justification.
- [ ] Check JavaScript syntax for changed/new files and `git diff --check`; reconcile a final reference search so standalone identities are present only in rejection/absence tests, historical records or explicitly unrelated legacy code. Generic Colorize commands/modes and Apply controls must remain.
- [ ] Ask the user to launch normally and check: standalone entry absent; Draw Colorize stays compact; FG/BG masks persist across Draw and shapes; Split-off one-half and Split-on two-half painting; Eyedropper returns correctly; one Undo/Redo per gesture; bright-BG/Blink rules unchanged; save/reopen and PNG. Report Apply controls separately if they remain hidden by existing layout rather than claiming visible manual acceptance.
- [ ] Stop at the slice-1 checkpoint. Do not implement Apply colours removal or obsolete shape cleanup. User desktop acceptance and explicit slice-2 design/plan approval are required before that next removal.

### Exact focused invocations and resource policy

Run all native commands sequentially, never against the user's desktop. `scripts/headless-run.sh` supplies local config `.local-corpus/moebius-experiment/profile-v1/config.json`; preserve pinned software rendering, font face 0 and 10×20 cells. Before execution verify actual files/resources still match the current accepted configuration; missing prerequisites are a blocker, not permission to install or relax assertions.

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/colorize-retirement-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/editing-harness.js --toolbox
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-colorize
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-colorize-authentic
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-freehand-input
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/eyedropper-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/split-drawing-process-tests.js --interaction
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/shape-split-process-tests.js
```

Also run each existing fixed-shipped `draw-bar`, `line-bar`, `rectangle-bar`, `ellipse-bar`, `select-text-bar`, `upper-bars-closeout` process fixture via the same direct-Electron prefix, and each additionally affected driver found in the inventory. Keep exact completion-marker checks where provided; extend new fixture to emit exactly one `COLORIZE_RETIREMENT_COMPLETE` marker after all assertions.

For each of local and shipped profiles, run retirement, Draw Colorize, bright-BG and Replace native fixtures. Use the inner override so the wrapper cannot replace the intended config, for example:

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh env MOEB5_LOCAL_CONFIG=/home/me/repo/moeB5ius/app/big5/data/default-config.json DRAW_COLORIZE_CONFIG=/home/me/repo/moeB5ius/app/big5/data/default-config.json node_modules/.bin/electron test/electron/draw-colorize-process-tests.js
```

Use the same prefix with `colorize-retirement-process-tests.js`, `bright-bg-process-tests.js` and `draw-replace-process-tests.js`, replacing both config values with the explicit local path for local runs. Existing Colorize harness supports `--config PATH`; run its interaction and authentic modes under both configs as well. The new retirement fixture must consume `MOEB5_LOCAL_CONFIG` and assert effective identity. Do not change fixed-shipped fixtures to pretend they ran against local resources.

## Planning self-review

- Scope: only standalone UI/state/routes; Apply and shape cleanup explicitly deferred.
- Shared interfaces unchanged; one shared boolean mask, no compatibility alias or new production setter.
- Failure ordering, activation/sampling, hidden-control migration and retained Apply each have owned tests above.
- Final inventory closes the dependency-driven driver list; it does not authorize unrelated product cleanup.
- This file is planning only. No product tests were run or product behavior claimed during its preparation.
