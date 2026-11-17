# Draw Brush Width Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the approved read-only 1–9 Draw selector and safe larger footprints in two user-feedback checkpoints.

**Architecture:** Expand interpolated stroke centers into deduplicated targets before existing bounded command delivery. Share footprint geometry between terminal-cell and half-cell paths; preserve existing command schemas, planners, session transactions and cancellation behavior. Own the transient size in the window controller so panel recreation cannot reset it.

**Tech Stack:** Existing CommonJS JavaScript, Node tests, Electron 28 and existing CSS/assets. No dependencies or new IPC channels.

**Spec:** [Approved short design](2026-11-15-draw-brush-width-design.md).

## Global Constraints

- No direct number entry, new shortcuts, persistent preferences or project-format changes.
- One window-local size, default 1, range 1–9; shared across five Draw modes.
- N×N targets; glyph-width horizontal spacing only for character drawing.
- Odd sizes center; even sizes lean up/left. Clip without shifting or wrapping.
- Preserve existing tool semantics, pair integrity, feedback and one Undo per stroke.
- Preserve accepted sidebar work and unrelated files. Do not stage, commit or push.
- All Electron runs use `scripts/headless-run.sh`; never the user's display.
- Run Electron suites sequentially. Keep existing watchdogs, guards and assertions.
- Stop after checkpoint 1 for hands-on feedback before checkpoint 2 integration.

Checkpoint1 feedback is complete: character drawing and the corrected centered
toolbar are user-reported accepted. On2026-11-16 the user explicitly approved
checkpoint2 execution. Preserve the centered grouped layout.

## Review Focus

- Click-only larger brushes must paint the whole footprint, not just the begin-command origin.
- A center already covered by an earlier footprint must still expand when movement reaches it.
- Late render/control intents must not change captured size or revive retired strokes.
- Window-local size must survive Open/New and resource-driven panel recreation, but not leak into another window.
- Large footprints spanning batches must preserve pair safety, exact history and no-op Redo behavior.

## Execution ownership

This is coupled input/controller/history integration: Sol owns implementation
and final coordination; retain independent Sol review at each checkpoint.
Any separately delegated settled mechanical task must follow the repository's
Luna/model-resolution rules. Resolve exact model IDs/effort before dispatch.
The user reviewed the summary and said “proceed,” approving inline execution
with independent review at each checkpoint. Work in the requested checkout;
no worktree creation or staging/commit/push actions. Checkpoint2 still waits
for checkpoint1 hands-on feedback.

## File map

- New `app/big5/brush-footprint.js`: pure shared target geometry.
- `app/big5/stroke-path.js`, `app/big5/half-block-path.js`: expanded target queues,
  interpolation, stroke-wide deduplication and existing bounded delivery.
- `app/big5/controller.js`: window-local size and input/panel wiring.
- `app/big5/panel.js`: guarded selector intent and mode updates.
- `app/big5/draw-bar-view.js`, `app/css/big5.css`: Draw-only read-only selector.
- `app/big5/input.js`, `app/big5/half-block-input.js`: capture size at press.
- Core tests below; new `test/electron/brush-width-process-tests.js` for real
  production UI/input, and `test/electron/brush-width-authentic-workflow-harness.js`
  for authentic edited save/Close/reopen/continued editing/PNG.
- Do not change edit planners, solver policies or command schemas unless a
  concrete blocker is reviewed first. No new full-footprint hover renderer is
  included; preserve existing Half Block target-preview safety information.

### Task 1: Shared footprint geometry and character-path expansion

**Files:** Create `app/big5/brush-footprint.js`,
`test/big5/brush-footprint.test.js`; modify `app/big5/stroke-path.js`,
`test/big5/stroke-path.test.js`.

**Interfaces:**
- Export `expandBrushFootprint({x, y, columns, rows, unitWidth, size})` returning
  a frozen array of frozen `{x,y}` target records in row-major order.
- Integer dimensions: columns 1–80, rows 1–600; `unitWidth` 1 or 2; size 1–9.
  Center y must be in range, center x in `[-1,columns-1]` for width 2 or
  `[0,columns-1]` for width 1. Reject invalid configuration rather than coerce.
- Multiply horizontal offsets by `unitWidth`. Keep only in-range y and x slots;
  width-2 may retain x=-1 or last-column no-fit slots for the existing planner's
  skip/feedback, but never clamp/rephase them. No x below -1 or at/above columns.
- Extend `createStrokePath({...existing, brushSize = 1})` without changing its
  `push/take/pendingCount/finish` interface or existing size-1 behavior.

- [x] Write literal footprint tests: size 2 at `(4,3)`, unitWidth1 returns
  `[{x:3,y:2},{x:4,y:2},{x:3,y:3},{x:4,y:3}]`; unitWidth2 returns x2/4
  on y2/3. Size3/unitWidth2 at `(4,3)` returns x2/4/6 on y2/3/4.
  Cover sizes1–9 using independently enumerated expected axis intervals,
  all edges, one-column/one-row documents and invalid values.
- [x] Run `node --test test/big5/brush-footprint.test.js test/big5/stroke-path.test.js`;
  record genuine assertion/module-absence RED before implementation.
- [x] Implement geometry and path expansion. Queue the actual origin first,
  then the remainder of its footprint, so existing `path.take(1)` consumes
  only the begin-painted origin. Apply expansion to every new interpolated
  center even if that center target was already painted. Deduplicate output
  targets, not merely centers; preserve width-2 press phase and no-fit slots.
- [x] Add path tests for click-only full footprints, duplicate/bent/reversed
  movement, queued targets after finish, immutable batches of at most128,
  and exhaustive80×300 coverage with bounded unique target storage
  (at most `(columns+1)*rows`, including width-2 no-fit slots).
  Check size1 against all existing literal path expectations.
- [x] Run the focused command GREEN, then `npm run test:big5`; record results.

### Task 2: Selector and character drawing — checkpoint 1

**Files:** Modify `app/big5/{controller,panel,draw-bar-view,input}.js`,
`app/css/big5.css`; create `test/electron/brush-width-process-tests.js`.
Extend `test/electron/freehand-input-tests.js` if its fault/input driver is needed.

**Interfaces:**
- Controller-local integer `drawBrushSize = 1`, shared with panels via
  `getBrushSize: () => number` and `setBrushSize: size => void`.
  Setter validates1–9; it does not dispatch an artwork command.
- `createDrawBarView` accepts `onBrushSize: delta => void` for delta -1/+1;
  `update` accepts `brushSize = 1`. Create only for `family === 'draw'`:
  `#big5-draw-brush-size`, button IDs `big5-draw-brush-smaller/larger`,
  and read-only `#big5-draw-brush-number`. Give arrows accessible names and
  number a descriptive accessible label; do not create an input/spinbutton.
- `bindInput` accepts `getBrushSize = () => 1`; capture once at freehand press
  and pass as `brushSize` to Task1 path only for character mode in this checkpoint.

- [x] Add failing production tests for default1, arrow limits/no wrapping,
  no editable number, keyboard button activation, no artwork/history/dirty
  mutation from sizing, remembered size on mode switches/Open/New/panel
  replacement, independent new-window default, and blocked/modal controls.
- [x] Run the new process test RED using the headless command below.
- [x] Wire controller ownership and panel arrow intent through existing
  `changeDrawing` drain/generation/epoch guards, calculating the clamped delta
  on accepted intent. Return focus to artwork. Update limit-disabled state
  after panel's broad enable/disable pass; invalidate stale asynchronous intents.
- [x] Add Draw-only selector after current controls; reuse existing bank arrow
  assets and numeral font/theme styling without changing shared bank/sidebar
  rules. Align at the right of the available Draw bar, wrap safely when narrow.
  Until checkpoint2, visibly disable it in the other four Draw modes rather
  than presenting unsupported size behavior as implemented.
- [x] Capture character size and wire Task1 path without changing Stamp,
  shape generators, planners or command contracts. Test ASCII and Big5,
  uniform/Split drawing, literal click/drag footprints at sizes2/3/9,
  odd-origin reverse motion, all edges and whole-owner overwrite cleanup.
  Assert full-context Undo/Redo, no-op Redo preservation and size1 regressions.
- [x] Cover delayed begin/render with rapid release, settings/tool/document
  retirement and stale arrow intents. Changing controls may finish a stroke
  under existing rules; it must never resize its admitted/pending targets.
- [x] Test both themes at1200/800/533 effective toolbar widths and zoom1/1.5;
  assert right-side placement, matching bank typography/assets, no overlaps,
  accurate artwork offset after wrapping, and unchanged shape bars/sidebar.
- [x] Run focused GREEN, existing Draw/freehand regressions and core matrix.
  Independent Sol review covers changed code plus evidence; correct findings.
- [x] Ask the user to try size2/3/9, ASCII/Big5, a corner, a drag and Undo.
  Record feedback separately from automation. **Pause here before Task3.**

### Task 3: Extend existing cell and half-cell modes — checkpoint 2

**Files:** Modify `app/big5/{input,half-block-input,half-block-path,panel}.js`;
extend `test/big5/{half-block-path,half-block-input}.test.js`,
`test/electron/brush-width-process-tests.js`; add
`test/electron/brush-width-authentic-workflow-harness.js`.

**Interfaces:**
- Reuse `getBrushSize` for Draw Colorize/Replace/Blink with unitWidth1.
- Extend `createHalfBlockPath({...existing, brushSize = 1})`; adapt half-grid
  `{x,hy}` to Task1's `{x,y}` geometry using rows=`document.rows*2` and
  unitWidth1, converting back before commands. Keep current
  `push/take/pendingCount/finish/discard` contract and origin-first queue.
- Pass `getBrushSize = () => 1` to `createHalfBlockInput`; capture at press.
  Do not add size fields to serialized commands, choice attributes or projects.

- [x] After checkpoint1 feedback, write failing tests for physical-cell
  Colorize/Replace/Blink and half-cell Half Block footprints using size2/3/9.
  Selected ASCII versus Big5 must give identical targets for these modes.
  Verify Half Block both buttons, overlap/retrace, half-row edges, batch limit128,
  discard/finish distinctions and unchanged size1 exact command sequences.
- [x] Run focused core/new production checks RED, then implement path wiring
  and enable the shared selector in all five Draw modes.
- [x] Add native safety tests: Split Colorize whole-owner expansion beyond a
  footprint edge and preserved channel masks; Blink left apply/right remove;
  Replace exact matching/protected partner/bright conversion; Half Block
  protected text, pair-edge refusal and approximation accounting. Compare
  literal full-state expectations, not target generators as test oracles.
  Preserve exact history, no-op Redo, existing warnings and both Blink phases.
- [x] Extend delayed-release/retirement tests to large Half Block batches and
  Replace conversion across batches; prove no late tail after interruption,
  no extra transaction and no broadened helper-cell eligibility.
- [x] Add authentic503/376 workflows with verified original hashes, edits in
  all five modes, exact Undo/Redo, genuine save/Close/reopen, continued edit,
  and artwork-only PNG matching the documented renderer. Confirm size is not
  written to the project and reopened artwork retains exact bytes/attributes.
- [x] Run final relevant matrix below, independent Sol review/corrections, then
  request scoped desktop acceptance of all five modes. Leave changes unstaged.

## Verification commands and evidence

Keep complete logs under `/tmp/opencode/brush-width-*.log`; record exit status,
counts, source/test/config identities and resource hashes in an execution ledger.
Use public versus configured evidence labels; do not reuse changed-state results.
Use existing pinned software rendering. Wrapper-supplied authentic configuration:
`.local-corpus/moebius-experiment/profile-v1/config.json` through
`MOEB5_LOCAL_CONFIG`; process checks may explicitly use tracked default config
for public-resource coverage. Missing resources/display are blockers, not passes.

Run sequentially, never as concurrent Electron jobs:

```sh
node --test test/big5/brush-footprint.test.js test/big5/stroke-path.test.js test/big5/half-block-path.test.js test/big5/half-block-input.test.js
npm run test:big5
timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/brush-width-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/draw-bar-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-freehand-input
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-freehand
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/draw-colorize-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/draw-blink-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/draw-replace-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/half-block-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/half-block-shape-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/shape-replace-process-tests.js --family line
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/shape-replace-process-tests.js --family rectangle
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/shape-replace-process-tests.js --family ellipse
timeout --kill-after=5s 240s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/editing-harness.js --toolbox
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/brush-width-authentic-workflow-harness.js
git diff --check
```

Checkpoint1 runs the new process, Draw bar, Freehand/input, toolbox and public/
configured core checks; Task3 adds the remaining mode/shape/authentic checks.
Task3's expanded native mode matrix is sharded into the additional invocations
below, each with the unchanged120s outer/115s internal watchdog. The original
combined expanded suite exceeded the watchdog while progressing through its
many cases; no assertions or timeout/resource rules are relaxed:

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/brush-width-process-tests.js --mode-family colorize
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/brush-width-process-tests.js --mode-family replace
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/brush-width-process-tests.js --mode-family blink
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/brush-width-process-tests.js --mode-family half-block
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/brush-width-process-tests.js --mode-safety replace
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/brush-width-process-tests.js --mode-safety half-block
```

Do not raise timeouts or weaken assertions on failure; diagnose first.

## Planning self-review

- [x] Requirements mapped to tasks; direct entry explicitly removed.
- [x] Shared geometry and path interfaces agree across cell/half-cell callers.
- [x] Begin-origin ordering, covered centers, batching and stale intents covered.
- [x] Controller ownership accounts for panel recreation and window independence.
- [x] Two-checkpoint user-feedback boundary retained; no implementation claimed.
- [x] No Git mutation, dependency, legacy behavior or unrelated polish authorized.
