# Draw Half Block Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `executing-plans` for native execution, or `subagent-driven-development` if the user selects it. Track the checkboxes below. Repository Git restrictions override generic staging/commit steps.

**Goal:** Deliver the approved Draw-only 10×10 Half Block workflow without damaging protected Big5 artwork, Blink, history or editable/PNG delivery.

**Architecture:** Add a pure bounded pair/intent planner, a dedicated safe-prefix stroke coordinator, and focused input/preview adapters. Integrate them into the existing session/controller ordering without changing settled Freehand, Blink, shapes, rendering or storage contracts. Normal release drains admitted input; interruption invalidates unpublished work synchronously.

**Tech Stack:** Existing CommonJS JavaScript, Node tests, Electron28/Canvas, production resource bundle and tracked Xvfb wrapper. No new dependencies/assets.

**Spec:** [Approved Draw-only Half Block design](2026-11-11-half-block-design.md). Required supporting evidence: [conversation decisions](2026-11-11-half-block-design-progress.md), [initial/refined probe report](2026-11-11-half-block-design-probe.md), [Draw Blink outcome](2026-11-10-draw-blink-execution.md), [Shape Blink outcome](2026-11-10-shape-blink-execution.md). The throwaway solver is evidence, not production code to copy unreviewed.

**Status:** User approved this plan and the proposed inline Sol implementation,
independent Sol/medium review and existing checkout on 2026-11-11 (`proceed`).
Execution is tracked in [the ledger](2026-11-11-half-block-execution.md).
No staging, commits or publication authorized.

## Global Constraints

- “The selected first slice is **Draw only**,” with one10×10 physical half-cell tip. Left uses captured sidebar FG; right uses captured sidebar BG.
- “FG0–15 and BG0–7 are unchanged.” Bright substitution is requested index minus8 only where unavailable bright BG is required; newly painted quarters are uniform. Gray8 may approximate to black0.
- “both visible and hidden pixels must equal the stroke-start document” outside accepted stroke targets. Retain every physical Blink flag and protected bytes/ownership.
- Existing blocks retain their pairs; new space pairs use zero-based0–1,2–3,etc. No text consumption, re-pairing, row wrapping or inward edge adjustment.
- “Keep command batches bounded at the existing maximum128 targets.” Maximum derived half-grid80×600=48,000 targets; document cap remains24,000 physical cells.
- Use unchanged `converter-shapes-v1`,10×20 cells, baseline17, production palette, exact active mapping/font/face/software runtime. Do not change renderer masks, clipping or font resources.
- Reuse project v2, clipboard v3, shaped whole-unit clipping and static visible-phase artwork-only PNG. No persistent intent or new format/preferences.
- Exclude shape Half Block, larger brushes, colour Replace, ANSI output, CP437, iCE, optional IME and unrelated cleanup.
- Never stage, commit, amend, push, create branches/worktrees or publish without specific authorization. Preserve existing work and ignored resources; all task changes remain unstaged.
- Electron checks use isolated authenticated Xvfb through `scripts/headless-run.sh`, pinned software rendering,120s focused bounds/240s aggregate per-stage bounds. No desktop automation, installs, relaxed assertions or automatic timeout increases.
- Keep the two known separate Fill failures, historical unreproduced native Right assertion, local B5-0022 byte58 mapping exclusion and lack of a separately approved B5-0022 frozen pixel baseline explicit. Not all tests are historically green.
- Sol owns resolver, strict command/session, lifecycle/history and integration. Resolve model IDs/variants before any dispatch; use Sol/medium for coupled work and independent review. Settled mechanical work may use latest resolved Luna under AGENTS.md; no helper dispatch by a Luna implementer.

## Review Focus

1. Quick press/release before first render and a final unpainted release position must paint exactly once; normal completion cannot become interruption through expected capture loss (Tasks2–4).
2. Invisible gray approximation must preserve exact bytes/Redo/checkpoint while retaining transient same-stroke intent; later gestures must not infer that intent (Tasks1–2/4).
3. Odd-origin owners, helper-space unused colours and Blink BG must not be damaged by fixed pairing or foreground/background inversion (Tasks1/4).
4. Native Save/Undo/close or tool/colour away-and-back during rendering must stop held admission before queue delivery and never revive unpublished work (Tasks2–4).
5. Hover must not supersede artwork renderer revisions, restart Blink, leak overlays into I/O, or preview a retry that the deduplicated active stroke will refuse (Tasks1/3–4).

## File Structure and Ownership

Create these production units:

- `app/big5/half-block-edit.js`: active-profile repertoire, pure opaque immutable work state, pairing/representation/intent/no-op planning and nonmutating hover projection.
- `app/big5/half-block-command.js`: strict bounded half-coordinate commands and preview request capture; not part of the existing Freehand command union.
- `app/big5/session-half-block.js`: synchronous admission/revocation, guarded render publication and one stroke transaction.
- `app/big5/half-block-path.js`: deterministic10×10-grid interpolation/deduplication at the derived48,000-target bound.
- `app/big5/half-block-input.js`: captured pointer lifecycle and command pump, composed by existing `input.js`, not a duplicate general input router.
- `app/big5/half-block-view.js`: bounded actual-result preview/markers/accessibility, independent of artwork revisions.

Modify existing integration points only:

- `app/big5/session.js`: arbitration, effective snapshot, local hover projection and lifecycle ordering.
- `app/big5/{controller,input,panel,tool-state,draw-bar-view}.js`: local command capture/retirement, Draw-only control, pointer composition, ownership and view lifecycle.
- `app/big5/preview.js`: install Half Block published prefix renders in the existing artwork view.
- `app/css/big5.css`: pointer-events-none overlay/markers and compact accessible status styles; no bar redesign.
- `app/big5/notification-catalog.js`: scoped approximation/skip/render-failure entries without weakening history diagnostics.
- Existing affected tests and `docs/development/{artist-workflow,ui-style}.md`; create the execution ledger at `docs/superpowers/plans/2026-11-11-half-block-execution.md` during execution.

Do not modify `geometry.js`, `renderer.js`, `model.js`, storage/clipboard schemas,
`blink-clock.js`, existing Freehand/shape planners or legacy CP437 tools. A genuine
dependency requiring such a change is an escalation point, not permission to expand scope.

## Shared Data Contracts

- `HalfPoint = {x, hy}`: safe integers, x0–79, hy0–599; contextual bounds x<columns,
  hy<rows×2. No negative/no-fit pseudo-targets and no physical-row `y` ambiguity.
- `HalfToken = {strokeId, documentEpoch, profileHash}`: positive safe stroke ID,
  nonnegative safe epoch and64-lowercase-hex hash. IDs increase per document;
  duplicate terminal delivery is idempotent, reused begin/late extension is rejected.
- `HalfOutcome = {target, owner, status, changed, approximateMask, reason, cells}`.
  `target` is HalfPoint; `owner` is absolute cell index or null; `status` is
  `exact|approximate|noop|refused`; `changed` is Boolean; `approximateMask` is four
  TL/TR/BL/BR bits0–15; `reason` is null or
  `PROTECTED_CONTENT|PAIR_EDGE|NOT_REPRESENTABLE|BLOCK_UNAVAILABLE`;
  `cells` is null or the two canonical result cells. Owner cells carry original
  exact bytes; helpers may remain two independent spaces for no-op output.
- `HalfBlockWork` is a frozen opaque handle created only by `half-block-edit.js`.
  Internals retain immutable source snapshot, captured colour/profile, accepted
  per-pair quarter intents, visited targets/refusal decisions and latest snapshot.
  Do not expose mutable Maps/Sets, cache arrays or raw masks to caller/UI commands.
  Previously refused targets do not retry within the same stroke; hover reports
  that retained refusal. Previously accepted targets preview the current result,
  including improved exactness after later accepted targets.
- Planner feedback is not history diagnostics. History commits receive exactly
  `{snapshot,transaction:{before,after},diagnostics:[]}` only for a changed stroke.

---

## Task1: Pure representation/intent planner

**Files:** Create `app/big5/half-block-edit.js` and `test/big5/half-block-edit.test.js`.

**Interfaces:**

- `halfBlockAvailability(profile) -> {available:boolean, reason:null|'BLOCK_UNAVAILABLE'}`.
- `createHalfBlockWork(before:EditorSnapshot,color:number,profile) -> HalfBlockWork`.
- `planHalfBlockBatch(work, targets:HalfPoint[]) -> {work,snapshot,changed,outcomes:HalfOutcome[]}`;1–128 dense targets; input work stays unchanged.
- `previewHalfBlock(work,target:HalfPoint) -> HalfOutcome`; no visited/intents/state mutation.

- [ ] Create execution ledger and local `/tmp/opencode/half-block/` evidence root.
  Recheck status/branch/log against the approved spec, capture source/test/config/
  font/corpus identities, and record workspace/execution authorization. Run public
  core and the two separate historical Fill fixtures as baseline; missing resources
  are prerequisites, not product failures. Preserve exact failure assertions/logs.
- [ ] Write the failing core tests, importing these new functions plus existing
  `createBlank`, `createEditorSnapshot` and test `profile()/rendering()` helpers.
  Pin the central intent behavior with these assertions:

  ```js
  const base = createEditorSnapshot(createBlank({columns:2, rows:1, profile:p,
      rendering:rendering()}), {}, p);
  const first = planHalfBlockBatch(createHalfBlockWork(base,14,p), [{x:0,hy:0}]);
  assert.equal(first.snapshot.state.cells[0].bg,6);
  const whole = planHalfBlockBatch(first.work, [{x:0,hy:1}]);
  assert.deepEqual(whole.snapshot.state.cells[0].bytes,[0xa2,0x69]);
  assert.equal(whole.snapshot.state.cells[0].fg,14);
  const gray = planHalfBlockBatch(createHalfBlockWork(base,8,p), [{x:0,hy:0}]);
  assert.equal(gray.changed,false);
  assert.deepEqual(gray.snapshot,base);
  assert.equal(gray.outcomes[0].status,'approximate');
  const grayWhole = planHalfBlockBatch(gray.work,[{x:0,hy:1}]);
  assert.equal(grayWhole.snapshot.state.cells[0].fg,8);
  ```

- [ ] Add table/property-style assertions for every quarter subset, normal/bright
  colour and Blink flag combination on all eight legal original BGs. Use shipped
  profile data and public synthetic subsets for always-running core tests; test
  actual local profile separately in mandatory configured checks. Assert every
  untargeted visible/hidden pixel, uniform targeted quarters, localized BG-only
  substitution, source aliases, unused-attribute preference and deterministic ties.
  Independently pin rectangle dimensions rather than deriving every oracle from
  the resolver. Check gray three-quarter output has no narrow fragments.
- [ ] Add mixed-colour refusal/preservation, first-visit refused/repeated/preview
  behavior, protected invisible text/triangles, fixed blank pairs versus odd-origin
  owners, odd-width edge, one-cell document, partner Blink/colours and no re-pairing.
  Assert context normalization only when actual pair creation changes ownership;
  no-op/refused requests keep full context unchanged. Test missing half/full block
  availability and rejection of invalid work/colour/target inputs without mutation.
- [ ] Run `node --test test/big5/half-block-edit.test.js`; record missing planner
  API/feature RED, not a setup exception mislabeled as product failure.
- [ ] Implement the four interfaces with exact source/candidate eligibility and
  ranking from spec sections3–6. Cache trusted repertoire privately by profile
  object; retain original alias candidates. Compare accepted output to current
  published pair for invisible no-op; keep accepted transient intent nonetheless.
  Validate canonical snapshots and bounded input; never use canvas for discovery.
- [ ] Run `node --test test/big5/half-block-edit.test.js test/big5/geometry.test.js
  test/big5/fill-preserve.test.js test/big5/blink-fill.test.js`; require zero failures
  and record counts, skips, resource/config identity and genuine RED→GREEN scope.

## Task2: Strict commands and safe-prefix session coordinator

**Files:** Create `app/big5/{half-block-command,session-half-block}.js`,
`test/big5/{half-block-command,half-block-session}.test.js`; modify `app/big5/session.js`.

**Interfaces:**

- Export `halfBlockCommands` and `captureHalfBlockCommand(command)`:
  - Begin exactly `{type:'beginHalfBlock',...HalfToken,color,origin:HalfPoint}`.
  - Extend exactly `{type:'extendHalfBlock',...HalfToken,targets:HalfPoint[]}`.
  - End exactly `{type:'endHalfBlock',...HalfToken}`.
  - Interrupt exactly `{type:'interruptHalfBlock',...HalfToken}`.
- Export `captureHalfBlockPreview(request)` for exactly
  `{x,hy,color,documentEpoch,profileHash}`. Same scalar/point rules as begin.
- `createHalfBlockCoordinator({getHistory,getProfile,getRenderer,getEpoch,
  getResources,guard,inputAllowed,publish,feedback})` exposes `admit(command)`,
  `execute(command)`, `stopAdmission({retireReleased:false}={})`, `finish()`,
  `reset()`, `hasStroke()`, `effectiveSnapshot()`, `snapshot()`, `preview(request)`.
  `admit/stopAdmission` act synchronously. `snapshot()` is null or
  `{strokeId,changed,render,feedback}`; only safely published render/work is visible.
- `createSession` gains `halfBlockInputAllowed: token=>boolean` (default true for
  pure session tests), `.previewHalfBlock(request)` (nonmutating local method) and
  `snapshot().halfBlock`. Existing `.dispatch` routes the four strict commands.

- [ ] Write strict capture tests: missing/excess/malformed fields, non-data fields,
  accessors/proxies without trap invocation, sparse/named array fields, caller
  mutation,1/128/129 target counts, x79/hy599 and contextual bounds. Reject glyph,
  FG/BG/mask/button/function fields in data commands; colour is a captured scalar.
- [ ] Write session tests with controllable renderer promises, not only idle calls:
  publish on successful render, preserve full safe prefix/history on failure,
  cumulative intent, no-op Redo/checkpoint, full-context Undo/Redo, stale token and
  document/resource identity, and mutual exclusion with Freehand/shapes/selection.
  Assert a begin admitted against a history snapshot cannot silently start on a
  different snapshot after preceding queued edits change it.
- [ ] Pin normal end versus interruption: begin+end before resolving first render
  must paint once; interruption before that resolution paints nothing; interruption
  after one published prefix plus a pending extension keeps only the prefix.
  Duplicate end/interrupt is idempotent; extension after either end is rejected.
  An interrupt arriving during a normally released drain revokes its remaining
  unpublished work. Confirm `inputAllowed` after every async boundary.
- [ ] Add lifecycle tests for Save/Undo/export ordering after normal end, held
  interruptions, Open/Revert/resource replacement, failed saves, canceled close,
  and delayed first/last batch. Assert source metadata unchanged and no transient
  intents in v2 save state. Core history assertions use exact snapshots, not reruns.
- [ ] Run `node --test test/big5/half-block-command.test.js
  test/big5/half-block-session.test.js`; record unsupported command/interface RED.
- [ ] Implement synchronous capture/admission and an internal `open|closing|
  interrupted` ownership state with generation-based revocation. Capture source
  history/resources at admission; begin execution rejects changed ownership.
  Normal end closes admission but permits previously admitted queued work;
  interruption invalidates pending work immediately, then `finish()` commits only
  the last published snapshot once. Plan/intent changes become effective only
  after a successful current render; invisible accepted intent needs no render.
- [ ] Integrate separate coordinator into session snapshot/dirty/Undo state,
  dispatch/edit/lifecycle queues, `prepareOpen`, sampling/Fill/shape guards and
  activation/reset. Only one drawing family owns an effective snapshot. Stop held
  work at non-Half-Block receipt; normally released work may drain before ordered
  non-destructive commands, while replacement may retire it. Do not add Half Block
  to `session-freehand.js` or change existing families' semantics.
- [ ] Admit strict matching `interruptHalfBlock` revocation before ordinary
  usability/input-blocker rejection; it must stop owned work when a chooser,
  modal or departure has just made begin/extend unavailable. A stale token cannot
  interrupt another/new document's stroke. Add blocker-entry tests proving both
  unpublished-work retirement and eventual safe-prefix finalization (no stuck
  busy state), including an interruption before begin execution.
- [ ] Translate bounded end-of-stroke summaries to session feedback, not history
  diagnostics; no per-target notification flood. Session preview uses active work
  when owned, otherwise creates a temporary planner from the current snapshot.
- [ ] Run `node --test test/big5/half-block-command.test.js
  test/big5/half-block-session.test.js test/big5/session-freehand.test.js
  test/big5/session-blink.test.js test/big5/shape-blink.test.js
  test/big5/session-fill.test.js test/big5/session-selection.test.js
  test/big5/edit-history.test.js`; require zero new failures.

## Task3: Draw controls, half-grid input and bounded actual-result preview

**Files:** Create `app/big5/{half-block-path,half-block-input,half-block-view}.js`;
modify `app/big5/{input,controller,panel,tool-state,draw-bar-view,preview,notification-catalog}.js`
and `app/css/big5.css`. Create `test/big5/{half-block-path,half-block-input,
half-block-preview}.test.js`, `test/electron/half-block-driver.js` and
`test/electron/half-block-process-tests.js`. Update affected existing bar expectations.

**Interfaces:**

- `createHalfBlockPath({columns,rows,origin:HalfPoint})` exposes `push(point)`,
  `take(limit)`, `pendingCount()`, `finish()`, `discard()`; captured48,000-slot cap,
  take1–128, deterministic existing integer-line convention on doubled rows.
- `createHalfBlockInput({element,snapshot,command,getChoice,captureOwner,isBlocked,
  onPreview,onClearPreview,focusArtwork})` exposes `pointerDown`, `pointerMove`,
  `mouseMove`, `pointerUp`, `cancelPointer`, `keyDown`, `contextmenu`, `leave`,
  `refresh`, `finishForCommand({retireReleased:false}={})`, `owns(token)`, `busy`,
  `idle`, `dispose`. Event handlers return whether Half Block consumed the event.
- `panel.captureHalfBlockChoice()` returns null or `{fg,bg,profileHash,allowed}`;
  `allowed()` captures control/tool generation and epoch. Function callbacks stay
  local, never in data commands. Add tool value `draw-half-block` without changing
  the existing remembered character `drawMode`.
- `createDrawBarView` adds `onHalfBlock` and update fields `halfBlock:boolean`,
  `halfBlockAvailable:boolean`; enable only Draw, never shape families. Clicking
  active Half Block returns to the retained character Draw mode.
- `createHalfBlockView({layer,statusRoot,profile,rendering,renderer,columns})` exposes
  `show({outcome:HalfOutcome,isCurrent:()=>boolean,color})`, `clear()`, `idle()`, `dispose()`.
  Execution-ledger interface correction: captured columns position absolute owners;
  requested colour supports readable approximation feedback. Both remain view-only.
  It renders at most one20×20 pair via `renderGlyph` (two one-cell calls for
  independent spaces), not `renderer.render`, and guards after every await.

- [ ] Write pure path/input tests with literal point arrays: top/bottom same cell,
  diagonal/reverse/turn, maximum80×600 domain,1/128 batching, duplicate visits,
  geometry scaling and pointer identities/chords/modifiers. Native target centres
  are rect.left+(x+0.5)×rect.width/columns and
  rect.top+(hy+0.5)×rect.height/(rows×2), not hardcoded desktop pixels.
- [ ] Write preview tests that delay `renderGlyph`, switch target/tool/colour/source
  revision/resources away and back, and assert stale pair/markers cannot publish.
  Assert zero artwork render-revision calls, no document/history/clock changes,
  no pointer interception, readable status and exact/no-op/refusal/approximation
  rendering. Refused already-visited targets must not preview a new retry.
- [ ] Add trusted production test driver with explicit CDP mouse kind/button masks
  and optional no-idle/no-frame input for races. Process harness uses real startup,
  private agent-owned userData and a115s watchdog under the external120s bound.
  Test Draw button enabled/pressed, shape Half Block/Replace disabled, glyph and
  Split/Right/channel inactive values preserved, sidebar FG/BG active, correct
  previous-tool Eyedropper return and compact/wrapped bar layout.
- [ ] Run new Node tests and
  `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/half-block-process-tests.js`;
  record genuine absent Half Block control/routing RED.
- [ ] Implement the three modules and composition points. `input.js` delegates
  Half Block events before ordinary Draw/selection routing, composes busy/idle/
  disposal/finish behavior, and preserves all existing routes. Normal pointerup
  captures final valid position, freezes the path, drains only captured points,
  then sends end. Interruption discards the path and dispatches interrupt
  synchronously before any awaited pump settles. Expected post-release capture
  loss does not interrupt normal completion. Held mousemove fallback is guarded
  by captured matching mouse/button; suppress right contextmenu only in this mode.
  Expose `bindInput().ownsHalfBlock(token)` by delegating to the helper's `owns`;
  existing busy/idle/finish methods include this family without renaming public
  callers. A normal released helper remains owned until its bounded drain ends.
- [ ] Capture strict Half Block commands before controller waits; reject them at
  native IPC ingress like existing local stroke families. Do not route these
  commands through a generic `finishFreehand().then(dispatch)` recursion. Extend
  controller/input local finish plumbing with optional `retireReleased` while
  preserving no-argument callers. Native replacement receipt retires immediately;
  normal released Save/Undo waits for bounded completion. Wire session ownership
  callback to `input.ownsHalfBlock(token)` plus live controller blockers/resources.
  A strictly captured interrupt command is allowed through local modal/departure
  gates solely to revoke its matching stroke; do not allow begin/extend through
  those gates or expose any Half Block command over native IPC. Test this before
  claiming chooser/close interruption works.
- [ ] Install `status.halfBlock.render` through existing `preview.js` artwork
  publication, separate from the bounded hover overlay. Notify/update controls
  without restarting Blink. Compose hover through `.previewHalfBlock`; after
  publication refresh current preview from cumulative work, never cached old art.
  Clear on blocker/tool/source changes and dispose synchronously.
- [ ] Add `HALF_BLOCK_APPROXIMATED`, `HALF_BLOCK_SKIPPED`, `HALF_BLOCK_FAILED` and
  `HALF_BLOCK_UNAVAILABLE` catalogue entries with safe readable causes/recovery;
  aggregate counts per stroke and mark approximated quarters amber/refusal red
  with text, including invisible gray feedback. Keep messages out of history data.
- [ ] Update only obsolete **Draw** Half Block-disabled assertions in existing
  Draw/Blink fixtures; preserve shape/Replace disabled and all other assertions.
  Run new Node/process tests plus existing `draw-bar-process-tests.js`,
  `draw-blink-process-tests.js`, `shape-blink-process-tests.js` and
  `eyedropper-bar-process-tests.js` under their existing runner/configuration rules.

## Task4: Production races, native pixels and authentic editable workflow

**Files:** Create `test/electron/{half-block-race-checks,half-block-raster-checks,
half-block-authentic-workflow-harness}.js`; extend the new process harness to
require both check modules unconditionally. No optional `existsSync` loader guards.

**Interfaces:** `half-block-race-checks.run(driver,outputDir)` and
`half-block-raster-checks.run(driver)` are required by the process harness. Reuse
real renderer-yield gating patterns from `blink-race-checks.js` with trusted input
that does not always await idle. Authentic harness uses manifest-confined reads,
source hashes, real production windows and agent-owned output files.

- [ ] Add native independent pixel oracles for lower/vertical/three-quarter/diagonal
  patterns, both physical halves,14→6 and11→3, gray uniform/no-op, mixed-colour/Blink
  preservation, source aliases, odd-origin pairs and missing local-only candidates.
  Compare hover and published output, both displayed phase collections, and static
  decoded PNG. Do not build every expected image by calling the new planner.
- [ ] Add raw quick click before first raster settles; delayed final release target;
  expected capture loss; cross-batch128/129 points; maximum derived path. Verify
  one exact Undo/Redo, no silent extra tip and no history/dirty tick mutations.
- [ ] Gate begin/extension rendering and interrupt through Escape, colour/tool
  away-and-back, chooser/settings, blur, leaving artwork, geometry/zoom change,
  capture loss, Save/Save As, Undo, PNG, selection, close cancellation/success,
  Open/Revert, resource recovery and disposal. Assert exact last published prefix
  versus discarded pending work, no late extension/release effect and preserved
  source/resource identity. Gate a normally released stroke followed by Save/Undo
  to assert admitted work completes before those ordered non-destructive commands.
- [ ] Cover actual nonblinking/Blink half constraints: painting may refuse a BG
  conversion; no cell Blink flag ever changes. Verify existing view cadence does
  not restart, previews stay visible-phase and PNG is exact visible artwork when
  export begins hidden. Gating is test-only and uses the real renderer, not a fake
  raster implementation or production diagnostic hook.
- [ ] Run new process/race/pixel checks in original-local and explicit shipped
  configurations before fixing any findings. Record existing-pass coverage as
  added validation, not fabricated RED. Correct scoped regressions test-first and
  rerun affected core/native checks; escalate any required excluded-file change.
- [ ] Implement authentic workflow checks for existing ordinary/split originals
  using established manifest paths, confinement/read caps and source hashes.
  Add authored Half Block work in controlled editable areas without overwriting
  authentic originals; include text/barrier/odd-edge examples in authored sheets.
  Assert exact full-context Undo/Redo, internal shaped Copy/Paste/overlapping Move,
  v2 save, true Close/reopen, fresh history, continued Half Block drawing and clean
  artwork-only PNG in both initial display phases. Intent is absent after reopen;
  unchanged imported byte identities and source metadata survive. Preserve
  original-local exclusions; shipped B5-0022 support is not a new frozen oracle.
- [ ] Run the new process/authentic harnesses separately under
  `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron <harness>`;
  repeat each with `env MOEB5_LOCAL_CONFIG=app/big5/data/default-config.json`
  **after** the wrapper. Require exit0 with case/exclusion counts and resource
  identities. Preserve full logs; no timeout/assertion/resource relaxation.

## Task5: Independent review, final evidence and artist gate

**Files:** Update `docs/development/{artist-workflow,ui-style}.md` and the execution
ledger. Change production/tests only for verified in-scope review findings.

- [ ] Resolve latest available Sol ID/variants and request independent Sol/medium
  review of the whole meaningful delta against spec/plan, especially pure both-phase
  constraints, strict capture, invisible intent, normal-release drain, synchronous
  revocation, cursor normalization, preview revision independence and I/O ordering.
  Reviewer must not dispatch helpers or write Git. If variant selection is
  unavailable, record requested effort and unknown effective effort. Coordinator
  owns sequential Electron verification; do not accidentally duplicate full runs.
- [ ] Correct findings with focused regression tests, run affected checks and record
  whether independent correction re-review occurred. No product completion claim
  before the final tested state and exact identities are reconciled.
- [ ] Run this sequential final matrix with argv/exit/count/duration/log hashes and
  before/after source/test/script/config/font/corpus identities under
  `/tmp/opencode/half-block/`. Retain120s focused/240s per-stage bounds:
  - `env -u MOEB5_LOCAL_CONFIG npm run test:big5`
  - `npm run test:big5-all` (no shorter outer timeout).
  - New `half-block-process-tests.js` and `half-block-authentic-workflow-harness.js`,
    direct Electron through the wrapper in both configurations from Task4.
  - Direct Electron through the wrapper, each separately:
    `test/electron/{draw-bar-process-tests,draw-colorize-process-tests,draw-blink-process-tests,shape-blink-process-tests,blink-renderer-harness,blink-lifecycle-process-tests,blink-authentic-workflow-harness,line-bar-process-tests,rectangle-bar-process-tests,ellipse-bar-process-tests,shape-split-process-tests,eyedropper-bar-process-tests,eyedropper-startup-process-tests,fill-wrap-process-tests}.js`.
  - Node through the wrapper, each separately:
    `test/electron/{lines-process-tests,rectangles-process-tests,ellipses-process-tests,eyedropper-process-tests}.js`.
    These are Node drivers, not direct-Electron harnesses. Repeat Eyedropper driver
    with explicit shipped override after the wrapper.
  - Separately run known baseline failures: Node
    `test/electron/fill-process-tests.js` and direct-Electron
    `test/electron/split-drawing-harness.js` through the same focused wrapper.
    Compare exact failure signatures with Task1 baseline; diagnose new differences,
    do not fix unrelated legacy tests or omit them from the reported outcome.
  - `git diff --check`, new-document links/whitespace and read-only status/index
    inspection. Never stage/commit as a verification step.
- [ ] Publish concise ledger results distinguishing public/configured/authentic,
  automated versus desktop evidence, baseline failures, invocation/prerequisite
  errors, exclusions, review findings and remaining limits. Document the artist
  interactions and exact supported repertoire/approximation policy in existing
  workflow/UI docs. Leave all source/test/docs unstaged for user review.
- [ ] Request this scoped normal-launch Linux artist checklist, separately from
  automation: (1) quarter/horizontal/vertical/three-quarter drag gestures and both
  buttons; (2) preview/refusal/bright/gray examples and same-stroke improvement;
  (3) text/partner/Blink preservation; (4) quick clicks, safe-prefix interruption
  and one exact Undo/Redo; (5) save/true reopen/continued edit, clipboard and PNG;
  (6) accepted Draw/Shape Blink, Colorize/Split/Eyedropper/Fill regressions. Record
  the user's report without inventing per-case attestations or platform/BBS proof.

## Self-Review and Execution Handoff

- Spec sections1/3–6 map to Task1 and its Task4 pixel examples; sections6–7/history
  map to Task2 and delayed production checks in Task4; section8 to Task3; sections9–10
  I/O/evidence to Tasks4–5. Each review-focus class has explicit tests above.
- HalfPoint uses `hy` consistently; encoded cells still use physical rows. No
  generic Freehand command is overloaded. Preview/feedback objects never enter
  document schemas, source metadata or history diagnostics. Planner work is
  immutable/opaque and only published after current successful rendering.
- Normal end closes input admission before a bounded path drain; interrupted
  generations cannot publish, including after tool/resource away-and-back. Save
  after normal release drains first; replacement is allowed to retire it. Existing
  stroke/shape semantics stay unchanged. Hover does not use artwork `.render()`.
- Execution ledger substitutes for commit-by-task tooling under the user's Git
  rules. No stage/commit instructions are part of this plan.

**Execution gates completed:** user approved this implementation plan and
**native inline Sol implementation, then independent Sol/medium review**, in the
existing checkout (`proceed`,2026-11-11).
The resolver, publication/history, admission and I/O boundaries are coupled; do
not fragment them across independent small implementers. No execution choice or
workspace authorization is inferred from prior Blink sessions.
