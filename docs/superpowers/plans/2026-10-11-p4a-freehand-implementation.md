# P4a Overwriting Freehand Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `executing-plans` for coordinator-owned implementation, or `subagent-driven-development` for delegated implementation. Follow AGENTS.md's mixed Luna/Sol ownership and review rules rather than generic per-task agent or commit defaults. Steps use checkboxes for tracking.

**Goal:** Live overwriting character drawing with whole-character integrity, kept interrupted strokes, and one complete-context Undo per drag.

**Architecture:** Pure anchored geometry feeds bounded batches to a session-owned staged-stroke coordinator. A pure physical-target overwrite planner produces validated immutable editor snapshots. Rendering precedes publication, and finalization commits exactly one existing history transaction before subsequent edits or I/O.

**Tech Stack:** Existing JavaScript/CommonJS Big5 core, Electron 28, fixed-cell Canvas renderer, Node test runner, authenticated Xvfb. No new dependency or resource.

**Spec:** `docs/superpowers/plans/2026-10-11-p4a-freehand-design.md`, user approved after its summary. Both authoritative documents moved into the repository after execution authorization.

Status: User approved plan and mixed Luna/Sol execution; Build execution authorized on 2026-10-11 in the current P4a checkout. No Git writes authorized.

Execution checklist (2026-10-11; detailed evidence in the execution record):
- [x] Task 1: anchored geometry and literal/bounded tests.
- [x] Task 2: physical whole-unit overwrite and collateral-colour oracles.
- [x] Task 3: staged session/history, strict ingress and lifecycle barriers.
- [x] Task 4: production input/toolbar/live preview, race corrections and gated native coverage.
- [x] Task 5 automated work: authentic workflows, final matrix, independent review and correction review, execution record.
- [x] Scoped user-reported Linux Freehand functional acceptance (2026-10-11; see note below); not replaced by headless checks.

User acceptance note (2026-10-11): in response to the Linux testing request, the
user said “all works great, whats next?” and explicitly requested resolving Freehand
acceptance before committing. This records scoped functional acceptance, not separate
per-case attestation or screenshot/native proof. The detailed manual checklist below
remains the historical request sequence; do not mass-check its individual cases.
Automated matrix evidence is distinct. Windows/macOS, BBS fidelity, remaining P4a
colour painting/eyedropper and polish are not accepted or authorized by this note.

The original per-step checklist below is the approved planning sequence, not a
claim that every historical test invocation was error-free. Execution deviations,
coverage mutations, invocation repairs and residual limits are recorded separately.

## Global Constraints

- Recheck status, branch and log; planning baseline is clean `P4a` at `366f758`.
- No staging, commits, pushes, resource acquisition, baseline refreshes, or unrelated changes. Leave work unstaged.
- Preserve Select/Text, accepted spaces-only click-Stamp, bank typing, split controls, clipboard, storage and PNG semantics.
- Overwrite at physical coordinates, including continuation cells; do not snap to old owners, shift rows, wrap, or leave broken halves.
- Retain exact byte aliases; leftover cleared cells retain their individual previous fg/bg. New cells use captured Typing fg 0–15 / bg 0–7 uniformly.
- Freeze brush/colours per stroke. Two-cell brush grid is anchored at its physical starting column; width comes from encoded identity, not browser metrics.
- Keep strokes on release, first departure, blur, cancel, capture loss, Escape, and before other commands. Fresh press required after termination.
- Existing grid maximum stays 80 columns, 300 rows, 24,000 cells. Bound pending work by unique anchors; no unbounded event list.
- No history squashing, separate Undo stack, project-schema/resource change, CP437 activation, or unrelated P4 tools.
- Automated Electron checks are sequential under `scripts/headless-run.sh`; focused 120s / aggregate 240s bounds stay unchanged.
- Read the design, AGENTS.md and linked relevant handoffs. Do not repeat completed intake. Historical results are not fresh verification.

## Review Focus

1. A continuation-cell press must draw at the physical cell, clearing collateral halves without moving neighboring artwork (Task 2).
2. Save/Undo/Open arriving while input and rendering are queued must keep all admitted points and finalize exactly once (Tasks 3–4).
3. Focus/chooser/replacement guards must reject new drawing without dropping the admitted stroke's termination (Tasks 3–4).
4. Fast motion, pointer/mouse duplicates, odd-origin left edges and reverse diagonals must preserve path bends without self-overlap or edge clamping (Tasks 1, 4).
5. Render failure after visible drawing must retain the last rendered prefix, exact Undo, dirty state and artwork-only export (Tasks 3, 5).

## File and interface map

Create pure `app/big5/stroke-path.js` and `app/big5/stroke-edit.js`; create `app/big5/freehand-command.js` and `app/big5/session-freehand.js` for strict capture and coordination. Extend existing `input.js`, `controller.js`, `panel.js`, `preview.js`, `session.js` and the dirty-query interface in `history.js`/`edit-history.js` only where required. No wholesale file restructuring.

Shared values:

- `Point = {x: integer, y: integer}`; physical zero-based terminal coordinates.
- `Brush = {bytes: number[1|2], fg: integer, bg: integer}`; deeply captured data.
- `MAX_FREEHAND_BATCH = 128`; per-command transport/render batch, not a total-stroke truncation or timeout relaxation.
- Stroke tokens are positive safe-integer `strokeId` plus `documentEpoch` and exact `profileHash`. Input allocates monotonically increasing IDs; successful document activation invalidates prior tokens.
- Commands are exact own-data records: `beginFreehand` has token, Brush fields and `origin: Point`; `extendFreehand` has token and `targets: Point[1..128]`; `endFreehand` has token only. No caller-selected attributes on extension/end.
- Extension anchors must match the admitted origin's horizontal phase, with in-grid rows and x from -1 through columns-1. Only -1 or a footprint wider than the remaining row may be skipped; other malformed coordinates reject. Session deduplicates too.
- Session snapshot adds ephemeral `freehand: null | {strokeId, changed, render}`; `state`, cursor, selection and dirty status describe the last rendered effective snapshot. Canvas render artifacts never enter saved document state.
- `selectionMode` stays the existing unit/rectangle/preview vocabulary; new-stroke admission requires unit mode. Other edits first finish the active stroke.

## Ownership and execution method

Model IDs/variants resolved during planning: `openai/gpt-6-luna#medium` for settled pure geometry; `openai/gpt-6.1-sol#medium` for overwrite contracts, lifecycle/history, trust boundaries, input integration, and review. Re-resolve availability before execution dispatch; effective effort is unknown unless exposed. No helpers from implementers.

Recommended method: one narrow Luna geometry task, coordinator Sol owns Tasks 2–5, with an independent Sol review of meaningful integration and correction re-review. Do not create a fresh seat for every mechanical edit. Do not assume this is an enrolled efficiency trial or claim savings.

## Task 1 — Anchored, bounded stroke geometry

**Files:** Create `app/big5/stroke-path.js`; test `test/big5/stroke-path.test.js`.

**Interfaces:** `createStrokePath({columns, rows, width, origin})` returns `{push(point), take(limit), pendingCount(), finish()}`. `push` accepts only in-bounds physical samples while open, interpolates all segments and queues newly visited anchored targets. `take(1..128)` returns immutable targets in traversal order. `finish()` stops admission but leaves queued targets drainable. No document or renderer dependency.

- [ ] Write literal tests: width2/origin `{x:3,y:0}`, push `{x:7,y:0}` yields starts `[{x:3,y:0},{x:5,y:0},{x:7,y:0}]`; reverse to x1 adds only `{x:1,y:0}`. With odd origin, x0 maps to x-1 and is retained as a no-fit candidate, never clamped to x0.

  ```js
  const path = createStrokePath({columns: 80, rows: 23, width: 2, origin: {x: 3, y: 0}});
  path.push({x: 7, y: 0});
  assert.deepEqual(path.take(128), [{x: 3, y: 0}, {x: 5, y: 0}, {x: 7, y: 0}]);
  path.push({x: 1, y: 0});
  assert.deepEqual(path.take(128), [{x: 1, y: 0}]);
  ```

  Construction queues the origin once. After the second take, pushing x0 queues
  only `{x:-1,y:0}`; repeated points and a finished path queue nothing new.
- [ ] Add literal width1, vertical, diagonal/tie/reverse, retrace, intermediate-bend and maximum-grid tests. Duplicate observations add no targets; finish refuses new points but drains already queued work. `pendingCount()` never exceeds 24,000; taking a batch does not lose deduplication history.
- [ ] Run `node --test test/big5/stroke-path.test.js`; record genuine failing geometry/bound assertions. Resolve module-load scaffolding separately; load errors alone are not behavioral RED.
- [ ] Implement fixed-origin brush-grid mapping and the audited deterministic line traversal in a pure module. Use bounded anchor occupancy and ordered pending storage; no legacy imports or latest-endpoint replacement.
- [ ] Rerun focused geometry tests and `npm run test:big5`; retain RED/GREEN logs. Sol checks geometry/limits against literals before consuming the interface.

## Task 2 — Physical-target whole-unit overwrite planner

**Files:** Create `app/big5/stroke-edit.js`; test `test/big5/stroke-edit.test.js`. Inspect `row-edit.js`, `text-edit.js` and `operations.js`; alter shared helpers only if needed without changing their public behavior.

**Interfaces:** `planFreehandBatch(editorSnapshot, {brush, targets}, profile)` returns frozen `{snapshot, transaction, diagnostics: [], skipped}`. `transaction` is before/after or null. `skipped` is an immutable list of no-fit anchors bounded by input batch length; it stays outside history diagnostics. Maximum128 targets; coordinates/phase validation belongs at admission as well as planner bounds validation.

- [ ] Write an independently constructed split pair at cells2–3. Paint ASCII at3: assert cell2 is `[32]` with its original colours and cell3 is painted ASCII with Brush colours. Assert exact other cells/source/resources and complete prior context in the transaction.

  With literal old left `{fg:9,bg:4}` and right `{fg:14,bg:2}`, the primary oracle is:

  ```js
  const result = planFreehandBatch(before, {
      brush: {bytes: [65], fg: 6, bg: 3}, targets: [{x: 3, y: 0}]
  }, p);
  assert.deepEqual(result.snapshot.state.cells.slice(2, 4), [
      {owner: 2, bytes: [32], fg: 9, bg: 4},
      {owner: 3, bytes: [65], fg: 6, bg: 3}
  ]);
  assert.deepEqual(result.transaction.before, before);
  ```

  `before` is a valid independently authored editor snapshot with the described
  pair; `p` is the existing explicit test profile from `test/big5/helpers.js`.
- [ ] Write the two-neighbor case: old pairs at2–3 and4–5, new pair at3–4; expected leftover spaces at2 and5 retain each old half's colours. Include fixed cursor/selection on a removed boundary and literal accepted boundary-repair expectations.
- [ ] Add exact alias replacement, equal-byte/attribute no-op, immutable mutable-input capture, duplicate targets, fg/bg rejection and x-1/right-edge skipped footprints. A fitting occupied target must overwrite, not skip.
- [ ] Run `node --test test/big5/stroke-edit.test.js test/big5/edit-row.test.js test/big5/edit-text.test.js`; behavioral RED must demonstrate absent/wrong physical-target semantics, not a fixture/setup error.
- [ ] Implement full-unit intersection cleanup, placement, model validation and snapshot repair. Reuse accepted policy/helper logic without routing physical coordinates through typing's owner-only row interface. Do not repair all rows speculatively.
- [ ] Rerun focused tests and `npm run test:big5`; record no-op/Redo and existing typing/Insert regressions separately from new behavior.

## Task 3 — Session staging, one-commit history and finalization barriers

**Files:** Create `app/big5/freehand-command.js`, `app/big5/session-freehand.js`; modify `session.js`, `history.js`, `edit-history.js`; test `test/big5/session-freehand.test.js`, `test/big5/freehand-command.test.js`, affected existing history/session tests.

**Interfaces:**

- `captureFreehandCommand(command)` validates exact own enumerable data fields, nested records/arrays and types, captures deeply, and exports the three-command set and batch limit.
- `createFreehandCoordinator({getHistory, getProfile, getRenderer, getEpoch, publish, feedback})` returns `{admit(command), execute(captured), finish(), snapshot(), effectiveSnapshot(), reset()}`. Admission is synchronous and does not render/mutate artwork. Reserve begin identity before its queued rendering starts; capture extensions against that reserved identity. Termination closes admission immediately; execution/finalization is in the existing session edit queue.
- `finish()` drains already session-admitted work, keeps the last rendered prefix and commits at most once; it never dispatches recursively into its own edit queue. `reset()` only discards obsolete token bookkeeping after finalized activation/close.
- Extend `createHistory.isDirty(candidateState = currentState)` and `createEditHistory.isDirty(candidateSnapshot = currentSnapshot)` to compare effective artwork against the existing saved checkpoint without moving history or creating another checkpoint. Validate candidate state/snapshot; retain existing no-argument semantics.

- [ ] Add gated session tests: live published state changes while history has no intermediate entry; finish once, one Undo/Redo restores exact base/final context; equal stroke preserves Redo/clean checkpoint. Captured bytes/colours are immutable after a caller mutates queued records.

  Use an existing real-session fixture with a renderer gate, not a fake history.
  After a successful held batch painting ASCII at x3 with fg6/bg3, assert:

  ```js
  assert.deepEqual(session.snapshot().state.cells[3], {owner: 3, bytes: [65], fg: 6, bg: 3});
  assert.equal(session.snapshot().freehand.changed, true);
  assert.equal(session.snapshot().dirty, true);
  assert.equal(session.snapshot().canUndo, true);
  // After endFreehand followed by one Undo:
  assert.deepEqual(session.snapshot().state, originalState);
  assert.equal(session.snapshot().freehand, null);
  ```

  Capture `originalState` before admission. Check the renderer-gated notification
  log has no working-state publication before resolution; inspect history via
  its ordinary `canUndo()` in coordinator unit tests, not a production test hook.
- [ ] Add receipt guard, stale token/epoch/profile, sparse/named-array/accessor payload, duplicate end and late sample tests. Two active begins must not replace the first; receipt during rectangle/preview cannot gain permission from queued deselection.
- [ ] Gate first/second renders: only successful snapshots publish. Fail second batch, retain first batch with one Undo, reject/discard later pending points, keep visible error. Begin failure creates no dirty/history mutation.
- [ ] Gate renderer and I/O for Save/Save As, PNG, Undo/Redo, Open/Revert, cancelled confirmation and Close. Check finalized effective state is the one saved/exported/confirmed. Public `prepareOpen` cannot prepare a stale base; direct `activate` refuses a discard-prone active stroke.
- [ ] Run `node --test test/big5/freehand-command.test.js test/big5/session-freehand.test.js test/big5/edit-history.test.js test/big5/session.test.js`; preserve behavioral RED and repair invocation/fixture errors separately.
- [ ] Implement a staged base/working/render record and single existing history commit. Derive live dirty/canUndo/canRedo from working state plus existing history. Suppress Redo for a changed active stroke that would clear it on finish.
- [ ] Route non-freehand edits and lifecycle operations through finalization without deadlocking edit/lifecycle queues. Preserve receipt authorization; end control work is not dropped merely because focus or replacement admission is now blocked. Reject unavailable glyph/resources before painting.
- [ ] Rerun focused suite plus `npm run test:big5`. Independent Sol review concentrates on staging, saved checkpoints, queued lifecycle and ingress; fix Important findings with RED/GREEN before input integration.

## Task 4 — Live production Freehand input and toolbar integration

**Files:** Modify `input.js`, `controller.js`, `panel.js`, `preview.js`; create `test/electron/freehand-harness.js`, `test/electron/freehand-input-tests.js`, `test/electron/freehand-tests.js`; modify `package.json` for explicit native commands.

**Interfaces:** Add tool value `freehand`, using existing `getStampChoice`. Extend bound input with `finishFreehand(): Promise<void>`; `idle()` includes its bounded pump and terminal work. The pump uses Task1 geometry, one in-flight batch and at most24,000 unique pending anchors, rather than appending one promise per mouse event. Task3 session commands supply the working render.

Controller ordinary-command ingress stops input admission immediately, drains `finishFreehand()`, then executes the captured ordinary command. Freehand pump commands bypass that ordinary-command barrier to avoid recursive waits. After native lifecycle receipt raises `pendingDocumentChanges`, already admitted drain/end work remains authorized for the old epoch; new presses/moves do not.

Panel changes to tool/brush/colours and chooser opening use the same finish barrier before changing stroke-relevant state. Do not strand the stroke through textarea blur. Guard asynchronous brush/tool changes by epoch and panel lifetime. Default activation reset and bank typing stay unchanged.

Preview installs `snapshot.freehand.render` as live artwork without selection-preview semantics. When the stroke ends, promote its last successful render to the displayed base without flashing the pre-stroke render. Do not serialize render artifacts or cancel artwork rendering from glyph previews.

- [ ] Write trusted input tests for a held stroke that visibly paints before release, width2 spacing across sparse movement, physical continuation overwrite, no repeat while stationary, and one Undo after release.

  After trusted down at3 and held move to7 for a two-cell brush `[162,98]`, assert
  literal starts3/5/7 and continuations4/6/8 with fg6/bg3; assert the active stroke
  exists and artwork pixels changed **before** sending up. After release and Undo,
  compare the complete editor snapshot to the independently captured pre-stroke
  snapshot. Use `sendInputEvent` via a test-owned authenticated main-frame route,
  as in the accepted Stamp harness, not synthetic events as trusted-input proof.
- [ ] Add pointer/mouse duplicate, blur/capture loss/cancel/Escape, first outside movement without edge clamping, and held re-entry tests. Require fresh press after termination. Check toolbar skip/failure feedback actually intersects its visible viewport and artwork geometry/focus stays unchanged.
- [ ] Gate the bounded input pump, then issue native Save/Undo/Open or chooser/tool/colour changes. Assert admitted points are drained, new points blocked, brush fixed per stroke, exactly one finalization, and no deadlock. Input-queue coverage must be genuinely gated, not merely mutation after awaited IPC.
- [ ] Add regression checks for default Select/Text live mouse fallback, accepted click-Stamp, F-key/glyph typing, rectangle/floating preview/composition guards and resource activation; no duplicate synthetic/trusted mousedown path.
- [ ] Run RED/GREEN using the focused commands below; implement only the described bridge. Define `test:big5-freehand` as `electron test/electron/freehand-harness.js --interaction`, `test:big5-freehand-input` as the same harness with `--input`, and `test:big5-freehand-authentic` with `--authentic`. Include interaction/input sequentially in `test:big5-all`, as for Stamp; authentic checks are mandatory separate focused final-matrix invocations on both profiles. A functioning-display timeout requires diagnosis and escalation, not raising limits or removing checks.
- [ ] After focused native GREEN and independent scoped integration review, request early Linux feedback on overwriting split content, odd/even starting spacing, interruption and one-stroke Undo. Keep that narrow feedback separate from final slice acceptance; functional feedback does not authorize unrelated polish.

## Task 5 — Authentic combined workflows, final review and handoff

**Files:** Extend the new freehand native tests/harness for authentic workflows; update `package.json`/verification wiring if needed; record `docs/superpowers/plans/2026-10-11-p4a-freehand-execution.md`, existing P4a handoff and project-spec P4a status after actual evidence.

**Interfaces:** Production `ui.command`/session snapshots plus trusted native pointer/key input; existing project I/O and artwork renderer. Scratch files only, no new production test APIs or copied artwork.

- [ ] Before implementation of authentic test behavior, write independent full-state oracles for `503.ans` and `376.ans` (`B5-0021`, `B5-0012`): overwrite ordinary/split content and collateral halves, Undo/Redo, Save then genuine window Close/reopen, continue another stroke, Save/Close/reopen again. Preserve raw file/resource hashes and exact source metadata.
- [ ] Add live-stroke Save/export and render-failure prefix integration oracles. PNG must equal final effective artwork pixels and exclude controls, outlines and previews. Freeze original corpus expectations; synthetic fixtures supplement rather than replace authentic workflows.

  Preserve independent state expectations, then use the existing PNG comparison
  pattern to assert decoded artwork-only RGBA equals displayed artwork canvases;
  dimensions must be `columns * 10` by `rows * 20`. After true Close/reopen, assert
  `snapshot.state` equals the state actually read from the saved `.mb5`, including
  bytes, both-half colours, source, diagnostics and rendering metadata. Do not use
  the overwrite planner to generate those expected states.
- [ ] Run focused native workflows. New freehand assertions require genuine failure evidence; retained unchanged regression checks may already pass and are not new product RED.
- [ ] Run the complete corrected-state matrix below, with full local logs/JSON argv, exit/count/time/log hashes and source/test/config/resource identities. Do not edit source/tests while the matrix runs. Missing prerequisite/invocation errors and timeouts are not product GREEN.
- [ ] Independent Sol whole-change review and same-reviewer scoped correction review; fix Critical/Important findings, rerun affected and final checks. Explicitly rule on out-of-scope/nonblocking notes instead of silently dropping them.
- [ ] Record changed files, real RED/GREEN and any failed/repaired invocations, manual feedback versus automation, pending final Linux acceptance, and remaining P4a gaps. No Git writes or platform/BBS/P4 completion claims. Move the approved design/plan into repository paths when permitted, leaving no competing authoritative external copies.

## Exact verification invocations

Focused pure commands are named in tasks; new files must join the existing Node test glob. Existing file names must be checked before execution. No app tests are run merely to write this plan.

Original resource config: `.local-corpus/moebius-experiment/profile-v1/config.json`.
Expanded config: `app/big5/data/default-config.json`. Pinned software runtime remains
Linux Electron28.0.0/Chrome120.0.6099.56, UMing face0 and the accepted font hash
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`.

Use these commands sequentially, never concurrent Electron:

```bash
npm run test:big5
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/freehand-harness.js --input --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/freehand-harness.js --interaction --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/freehand-harness.js --authentic --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/freehand-harness.js --interaction --config .local-corpus/moebius-experiment/profile-v1/config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/freehand-harness.js --authentic --config .local-corpus/moebius-experiment/profile-v1/config.json
npm run test:big5-all
npm run test:big5-banks -- --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-corpus -- --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json
```

The existing bank runner isolates each of its six stages and enforces120s per stage.
Execution scheduling amendment, explicitly approved by the user: `test:big5-all`
runs `test:big5-tools` then `test:big5-workflows`, each through authenticated
`scripts/headless-run.sh` with an unchanged 240-second bound. Do not wrap the
combined driver in another 240-second total bound. Every original and added check
remains included, with sequential Electron processes; no deadline was increased.
The corpus command must retain its explicit reviewed manifest: all31 reviewed
outcomes, 28 exact supported renders, three unchanged exclusions. Public optional
local skips are labelled; configured checks must not silently skip authentic cases.

## Plan self-review and execution gate

Coverage map: design§2 interaction -> Task4; §3 geometry/overwrite -> Tasks1–2;
§4 architecture -> Tasks2–4; §5 transaction/queue/lifecycle -> Tasks3–4;
§6 failure/render -> Tasks3–5; §7 verification/feedback -> Tasks1–5; §8 exclusions
-> Global Constraints. Review Focus1–5 each has a named owning test step.

The user approved this plan, the mixed ownership above, and execution in the current
P4a checkout after leaving Plan mode. Execution results and review corrections are
recorded in `2026-10-11-p4a-freehand-execution.md`. This authorization does not
extend to other P4 tools, commits or unrelated changes. Escalate coupled contract
changes rather than weakening invariants or timeout rules.
