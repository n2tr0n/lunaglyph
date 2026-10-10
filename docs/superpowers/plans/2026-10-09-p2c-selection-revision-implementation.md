# P2c Selection Acceptance Revision Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development, sequentially with scoped independent review and a whole-change review. Steps use checkboxes. Repository rules override skill Git steps: no staging, commits, merge, push, reset or worktree creation without specific authorization.

**Goal:** Deliver live row-shaped selection, black source clearing and clipped placement, with Move clearing all selected source content and dropping what cannot fit.

**Architecture:** Extend the existing pure selection and shared Block contracts, then adapt block planning and versioned clipboard transport. The serialized session remains the only artwork/history authority; existing preview presentation receives revised candidate rendering, not a UI redesign.

**Tech Stack:** Existing CommonJS JavaScript, Node tests, Electron 28, fixed-grid canvas and authenticated isolated Xvfb; no dependency or resource changes.

**Spec:** [Approved corrected revision design](2026-10-09-p2c-selection-revision-design.md).

**Status:** Written design and separate implementation plan approved; user authorized
execution with `execute` in Build. Sequential implementers and independent review
are retained. Existing unstaged P2c work on `p2c` at b28ea04 must be preserved.

Task4 integration and fresh product matrix are now recorded in the
[revision handoff](2026-10-09-p2c-selection-revision-handoff.md). Scoped reviews and
whole-change review are complete. The whole review's Important floating-half finding
has a consolidated fix with native RED/GREEN and a fresh full matrix; independent
scoped final-fix re-review now accepts it, SPEC/QUALITY PASS. Human acceptance remains
pending; historical FAIL findings and corrective evidence are retained.
Missing-outline nonreproduction remains explicit. The supplemental original-hash/exact
generated-manifest gate is accepted; the unchanged whole-tree helper still exits1.

## Global Constraints

- Requested rectangle plus row-specific whole-character extensions; no cascading widening.
- Selection/source clearing: each affected cell becomes `{owner: its absolute index, bytes:[32], fg:7, bg:0}`. Ordinary P2b text edits are unchanged.
- Shaped holes never overwrite by themselves; selected spaces do overwrite.
- Copy/Paste place complete fitting units only; no half-glyph, wrap, shift or new rows.
- Move captures original content, clears the entire selected source, then places what fits. Clipped content is dropped, including when nothing fits; Undo recovers it. No retained-source protection or iterative exclusion rule.
- Keep the current preview presentation; live drag feedback is the separate requested visual fix. Adapt shape/clipping rendering only.
- Preserve bytes/aliases/split attributes, complete-context history, source resources, save/reopen and committed-artwork-only PNG as regression constraints, not new features/manual scope.
- Keep bounded clipboard limits: 80 columns, 300 rows, 24,000 envelope cells, 2 MiB decoded JSON/plain text and 4 MiB HTML. Clipping does not bypass payload validation.
- No IME/P2d, BBS/ANSI export, assets/mappings/dependencies, unrelated tools or `.mb5` schema changes.
- All Electron checks sequentially through `scripts/headless-run.sh`, never the desktop display. Existing 120s watchdog and outer 240s timeout stay unchanged; stop on functioning-display timeout or modal stall.
- All changes remain unstaged; preserve original evidence and private corpus. User acceptance remains separate from automation/review.

## Review Focus

| Failure mode | Owning regression |
| --- | --- |
| An all-off-grid Move is mistaken for a harmless paste no-op | Task 2: source becomes black; Undo restores dropped content; Task 4: actual explicit placement route |
| Overlap clears newly placed content or uses already-cleared bytes | Task 2: capture-first, clear-then-place literal oracle in both directions |
| Left row extension changes the placement anchor for unrelated rows | Task 1: reference offset; Tasks 2/4: multirow shape positioned by requested top-left |
| Every queued pointer sample delays visual feedback until mouse release | Task 4: actual intermediate paint with pointer held, coalescing and stale epoch checks |
| Version-1 metadata or plain text accidentally gains shaped-hole semantics | Task 3: strict v1 dense conversion, v2 shape round trip and external padding assertions |

## Files and shared contracts

Modify existing modules; no new product subsystem is needed:

- `app/big5/selection.js`: requested geometry, footprint creation/validation and legacy normalization.
- `app/big5/edit-cursor.js`, `edit-history.js` if necessary: strict complete-context validation/canonical copies, not a new history stack.
- `app/big5/block.js`: shared bounded shape validation/copy; `block-edit.js`: extraction, clipping, black clearing and candidate planning.
- `app/big5/clipboard-envelope.js`, `clipboard-codec.js`, `clipboard.js`: version handling, text fallback and strict semantic transport.
- `app/big5/session-selection.js`, `session.js`: shape/context integration and clipped preview/placement gates.
- `app/big5/input.js`, `controller.js`, `preview.js`, `app/css/big5.css`: live row-specific selection and existing preview integration. Main/menu contracts only if actual validated status requires a change.
- Existing pure selection/block/clipboard/session tests and Electron selection interaction/authentic/fault harnesses; focused new test files only where needed to separate responsibilities.
- Revision design, acceptance handoff and living-spec P2c status updated after verified execution.

### Canonical types

`Rect={x,y,columns,rows}` and `Point={x,y}` remain integer terminal-cell coordinates.

`Footprint={x,y,columns,rows,mask}`: in-grid bounding envelope; `mask` is an exact
row-major boolean array of `columns*rows`. At least one occupied cell; each touched
two-cell unit is fully occupied. It may have holes or wholly empty intervening rows.

`RectangleContext={anchor,focus,bounds,footprint}`: bounds are the requested physical
rectangle, not the widened envelope. New drag contexts have per-row minimal closure;
cleared and post-placement contexts retain their explicitly validated footprint.
Post-placement bounds enclose the actual placed footprint; endpoints may be physical
cells rather than owners. Cursor/half target remains owner-valid independently.

`Block={columns,rows,profileId,profileHash,reference,cells}`:
`reference={x,y}` is the requested top-left offset within the block envelope;
`cells` has exactly `columns*rows` entries, each an encoded cell or `null` hole.
Owner indices are block-relative. Continuation cells are non-null cell records with
`bytes:null`; they are not holes. Reference is in-envelope. Preserve both halves'
attributes and exact owner bytes. Legacy blocks without reference normalize to
`{x:0,y:0}` and must be dense at the legacy transport boundary.

At destination `(x,y)` the envelope origin is `(x-reference.x,y-reference.y)`.
This is the same positioning rule for copy, paste and move.

## Execution setup and evidence

- [ ] Recheck status/branch/HEAD/log; distinguish original unstaged P2c work from this revision. Do not create or clean up a worktree or touch the index.
- [ ] Resolve a separate plan-specific ignored SDD workspace; record briefs, model IDs, progress, review rulings and exclusive-create logs there. Do not reuse the original ledger as revision progress.
- [ ] Inventory/hash original corpus/config/font/accepted artifacts before changes. Reuse existing runtime/headless tools, original and expanded local configurations; no acquisition or rebaseline.
- [ ] Record an initial public baseline and each genuine behavioral RED before its production change. Missing-API/import failures are setup evidence only. Derive expected values independently from literal fixtures.
- [ ] Use latest verified Luna for tightly scoped core/codec tasks; Sol for complex session/UI integration and all independent reviews. No worker dispatches its own agents. Preserve the original sequential method unless the user chooses otherwise.
- [ ] Each task ends with focused GREEN, relevant regression checks and scoped review. A complete native matrix runs after integration, not once per pure helper. Preserve failures, diagnose rather than retry blindly.

Native prefix **H** is `timeout --kill-after=5s 240s bash scripts/headless-run.sh`.
Evidence records exact argv, configurations, start/end timestamps, exit/signal and
full-log hash; outer orchestration uses no competing timeout. Native runs are sequential.

### Task 1: Row-shaped selection and canonical Block data

**Files:** selection.js, edit-cursor.js; block.js; selection.test.js,
edit-cursor.test.js, edit-history.test.js and block-edit.test.js validation cases.

**Interfaces:** Add `createRectangle(state,anchor,focus,profile)->RectangleContext`;
`normalizeRectangle(state,input,profile)->RectangleContext|null` accepts canonical
context or the existing `{anchor,focus,bounds}` whole-character-safe dense legacy
context; `validateFootprint(state,footprint,profile)->void`.
`copyBlock(input,profile=null,code="INVALID_BLOCK")->detached canonical Block` gains
holes/reference with strict descriptors and bounded validation. Existing dense input
without reference remains accepted and normalizes reference to zero. Keep old pure
rectangle helpers only while their callers migrate; they must not become a second
live geometry authority. No live session activation in this task.

- [ ] Add literal geometry tests using `editingFixture()` in `test/big5/edit-helpers.js`: endpoints `{x:1,y:0}` to `{x:1,y:1}` yield requested bounds `{x:1,y:0,columns:1,rows:2}`, footprint `{x:0,y:0,columns:3,rows:2,mask:[false,true,true,true,true,false]}`. Reverse drag agrees; changing endpoints shrinks from raw coordinates.
- [ ] Add tests for non-cascading staggered rows, last-column units, Select All, and strict mask lengths/booleans/prototypes/accessors. No accessor executes and no mutable caller is frozen.
- [ ] Add context/history tests for exact shape restoration, cleared footprint retention, optional legacy rectangle null, owner-valid cursor/half/preferred column and no-op/rejected edit detachment.
- [ ] Add Block tests distinguishing null holes from continuation records; reject orphan/half-selected units, invalid reference, sparse arrays, deep/unbounded objects and unsupported bytes; pin distinct aliases and independent per-cell colours.
- [ ] Record focused behavioral RED, then implement only the geometry/context/validation contracts.
- [ ] GREEN: `node --test test/big5/selection.test.js test/big5/edit-cursor.test.js test/big5/edit-history.test.js test/big5/block-edit.test.js`; run `env -u MOEB5_LOCAL_CONFIG npm run test:big5`. Existing live behavior remains unchanged until Task 4.
- [ ] Scoped independent review: shared shape authority, descriptor checks before clone and reference/relative-owner consistency.

### Task 2: Black clearing and clipped atomic block planning

**Files:** block-edit.js; block-edit.test.js, edit-history.test.js.

**Interfaces:** `extractBlock(state,selection,profile)->Block` consumes canonical
RectangleContext, with legacy Rect accepted only as a dense whole-unit footprint.
`planBlockEdit(snapshot,command,profile)->{snapshot,transaction,diagnostics}` retains
its strict history-result keys. Commands retain `clearRectangle`, `placeBlock`
`{block,x,y}`, and `moveRectangle` `{source,block,x,y}`; source accepts the canonical
selection or legacy dense Rect and must match the captured block.
`getBlockEditMetadata(result)->{spill,placed,omittedUnits,clipped}` extends its
read-only metadata: placed is Footprint or null; omittedUnits counts whole owner
units, not cells; spill is a coordinate list. No metadata enters `.mb5` or history
result keys. New result contexts are canonical Task 1 contexts.

- [ ] Write literal RED assertions that every selected cleared cell has bytes `[32]`, self owner, fg7/bg0 despite old half colours; holes remain untouched. Source clear uses the same rule for the entire Move footprint.
- [ ] Pin a 3-cell source `[ASCII A, two-cell glyph]` placed at the last column: only A fits. Copy leaves source unchanged; Move clears all three source cells to black and places A. Undo restores all original bytes/colours, including the omitted glyph; Redo repeats the clipped result.
- [ ] Test negative left/top and right/bottom clipping, incomplete two-cell omission, a selected space versus hole, and fully off-grid cases. Fully off-grid Copy/Paste has no transaction; fully off-grid Move clears source and has a transaction unless already identical black cells.
- [ ] Test overlapping moves both directions with literal source/destination values: capture before clearing, clear all selected source, clean destination whole-unit overlaps, then paste fitting original units. No retained-source protection; destination spill uses prior colours from the post-source-clear candidate and is shown in metadata.
- [ ] Test reference `{x:1,y:0}` preserves requested placement alignment and multirow relative owner stride; residual destination glyph cleanup may affect a hole only when its other half was actually overwritten.
- [ ] Pin post-placement selection to actual occupied placed cells, not omitted units. If Move places nothing, rectangle is null and prior cursor is resolved to an in-grid unit owner. Complete before/after context, transaction suppression and redo preservation remain strict.
- [ ] Record behavioral RED, implement pure planning and metadata, then GREEN: `node --test test/big5/block-edit.test.js test/big5/edit-history.test.js`; run public suite. Independent scoped review checks clipped Move source loss is intentional and recoverable through history.

### Task 3: Versioned shaped clipboard round trips

**Files:** clipboard-envelope.js, clipboard-codec.js, clipboard.js; clipboard-codec.test.js,
clipboard.test.js and focused shape validators.

**Interfaces:** `encodeClipboard(block,profile)->{text,html}` emits envelope
`{format:"moeb5ius-clipboard",version:2,block}`. `parseEnvelope(html,profile=null)`
accepts strict v1 dense blocks without reference and normalizes them through Task 1
`copyBlock`; accepts strict v2 blocks with explicit reference and nullable holes.
Returned v1 semantic payload stays version1 with canonical block so readback compares
like with like. `decodeClipboard(input,profile,typingColors)` keeps its existing
return contract. Adapter stays one write with exact text and valid semantic metadata
readback. Unknown/recognized invalid metadata never falls back to text.

- [ ] Add literal v2 shape round trip: null holes, selected spaces, reference offset, aliases and separate half attributes remain exact and detached. Plain text fills holes with alignment spaces; it does not grant external text non-overwriting holes.
- [ ] Add v1 compatibility tests: exact legacy keys/dense ownership; reject null holes or hidden v2 fields in v1 instead of inferring a shape. Unsupported versions, malformed markers and incompatible profiles fail visibly.
- [ ] Pin external `A十\r\nB` as a dense 3x2 block with reference zero; row2 has B plus two Typing-colour spaces. Trailing empty rows, warned emoji/unsupported scalars, controls and early size rejection remain unchanged.
- [ ] Add strict readback tests for v1/v2 semantic validity, Chromium HTML prefixes, duplicate markers, mismatched text, malformed shape/reference, failed read/write and accessor denial before side effects. Do not rewrite the nonexecuting marker recognizer unnecessarily.
- [ ] Record behavioral RED, implement version/shape integration and GREEN: `node --test test/big5/clipboard-codec.test.js test/big5/clipboard.test.js test/big5/text-input.test.js`; run public suite and scoped independent review.

### Task 4: Live workspace integration, existing preview and authentic acceptance

**Files:** session-selection.js, session.js, input.js, controller.js, preview.js,
big5.css; affected pure session tests; selection-tests.js, selection-authentic-tests.js,
selection-harness.js and existing test-only fault instrumentation as required.
Final documentation: revision design/plan, acceptance handoff and living spec.

**Interfaces:** Existing session command names and strict caller capture remain.
selectRectangle/selectAll publish Task 1 RectangleContext; requireRectangle returns
the context, not just widened bounds. Move source uses that context; preview position
is requested top-left, not envelope origin. Planning always uses Task 2 result.
Preview `valid` means explicit placement can proceed: any fitting Copy/Paste content,
or a Move with a source to clear even if all destination content is omitted. Preserve
existing validity structure, adapting code/feedback to clipping instead of whole-block
OUT_OF_BOUNDS rejection. Candidate render always reflects the planner result.

Render a valid dense temporary artifact for block glyphs using blank cells at holes,
but mask holes out of the floating display so they do not cover destination artwork.
Position floating artwork at `position-reference`. Export uses committed state only;
transient artifacts/masks are not document cells. Existing preview borders/spill
presentation remain; no moved-versus-retained indicators.

- [ ] First reproduce the live-drag failure through actual production input/controller and a held pointer. Record raw event→command→publication→intermediate paint observations before proposing its fix. Do not replace a missing desktop reproduction with a synthetic pointerup-only test.
- [ ] Add behavioral RED for visible requested outline and row extensions before release, multiple intermediate points/shrink/reverse, pointer capture/cancel and scroll/zoom. Use frame observation while pointer is held, not only final session snapshots.
- [ ] Implement live feedback via lightweight selection overlays and latest-endpoint coalescing if diagnosis requires it. Keep epoch/focus guards, await success before follow-up actions, and prevent stale drag/preview publication after activation. Do not weaken native exactly-once or stale-action regressions.
- [ ] Adapt session extraction/planning, render-before-commit, preview holes/reference/clipping and status integration. Cut still renders then verifies clipboard before artwork commit. Render/clipboard failure preserves snapshot, history targets, dirty checkpoint and preview.
- [ ] Pin production routes for all-off-grid Copy no placement and Move explicit placement clearing source; cancellation still leaves source unchanged. Save/PNG during preview render committed artwork; failed/canceled lifecycle retains preview; successful activation clears it.
- [ ] Update only tests explicitly asserting superseded cascading/colour-retaining/out-of-grid-rejection semantics. Retain meaningful P2b, malformed-payload, exactly-once, stale-epoch, failure/history and lifecycle assertions; report each intentional changed expectation.
- [ ] Native behavioral RED/GREEN: `H node_modules/.bin/electron test/electron/selection-harness.js --interaction`. Native cross-window v2 clipboard, real Undo/Redo and genuine intermediate drag paint are required, not direct-session-only proof.
- [ ] Extend authentic 503.ans/B5-0021 and 376.ans/B5-0012 workflows with partial-edge shaped selection, black clearing and clipped overlapping Move. Use independent hand-checked original cells for expected values, never planner-derived expected state. Verify dropped content recovers on Undo. Retain B5-0030 warnings, genuine Close/reopen, continued edit, exact artwork PNG and original P2b tall/chunk coverage.
- [ ] Run focused session/input regressions, public suite and scoped independent Task 4 review, then a fresh whole-change review. Resolve confirmed findings narrowly with regression RED/GREEN and scoped re-review; no review success stands in for user acceptance.

#### Fresh full matrix after integrated corrections

Run each through exclusive-create evidence labels, native suites sequentially:

```bash
env -u MOEB5_LOCAL_CONFIG npm run test:big5
node --test test/headless-run.test.js
timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-all
timeout --kill-after=5s 240s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/selection-harness.js --authentic
timeout --kill-after=5s 240s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/edit-core-harness.js
timeout --kill-after=5s 240s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/config-harness.js
timeout --kill-after=5s 240s bash scripts/headless-run.sh node test/electron/startup-process-tests.js
timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-corpus -- --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json
timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run compare:big5
git diff --check
```

- [ ] Verify original resource/accepted artifact hashes against the revision's initial inventory, all 31 corpus outcomes/28 renders/three exclusions, zero failures and all named native/authentic markers. Only public suite's existing labelled optional-local skip is permitted. No fresh claims based on the original implementation's counts.
- [ ] Update handoff/living spec with exact fresh evidence, changed semantics, pending explicit human acceptance and known evidence debt. The original automation/handoff remains historical, not retrospectively reinterpreted.
- [ ] Present four manual checks from the approved revision: held-pointer row-shaped selection; black Delete/Cut/Move; clipped shaped Copy/Paste; and **clipped overlapping Move that clears all selected source and drops omitted content, with Undo restoring it and Redo dropping it again**. Preview presentation stays familiar. Save/reopen/PNG/ordinary textbox behavior are regression coverage, not new mandatory manual checks.
- [ ] Leave all product/docs/test changes unstaged and evidence/resources intact. No agent Git integration or cleanup actions. Wait for user-reported acceptance; do not mark P2c/full P2 accepted automatically.

## Plan self-review and execution handoff

Coverage: design sections 1/3 map to Task 1 and live Task 4; section2 to Task2;
sections4/5 to Task2 and Task4; section6 to Task3 plus existing regression gates;
architecture/verification/acceptance to Task4. Canonical source/context/reference
and strict history result keys match across tasks; v1 dense input and v2 explicit
shape boundaries are distinguished. All five Review Focus risks have named tests.
Source clearing, fully off-grid Move and overlap follow the corrected design, not
the removed retention/protection proposal. No extra preview feature or IME scope.

Recommended preserved execution method: sequential scoped implementers, Luna for
specified pure-core/codec work, Sol for live integration and independent review.
The tighter four-task decomposition avoids rerunning the full native matrix at each
helper boundary while keeping separately reviewable core/transport/integration gates.

Next action: user reviews this separate plan and confirms it captures the corrected
scope. Approval is required before implementation, despite Build mode being enabled.
