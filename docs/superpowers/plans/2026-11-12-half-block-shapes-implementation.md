# Half Block Shapes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for
> the recommended inline execution, or superpowers:subagent-driven-development if
> the user selects delegated execution. Steps use checkbox syntax for tracking.

**Goal:** Add safe, previewable Half Block Line and Outline/Filled Rectangle/Ellipse
with whole-pair solving, one release transaction and whole-candidate cancellation.

**Architecture:** Share Draw's pure pair solver without changing Draw admission
semantics. Add bounded half-grid shape geometry/aggregation and a `half-block`
mode to existing local shape commands/coordinator. Integrate actual-result view,
strict input ownership and release-aware lifecycle ordering only for this mode.

**Tech Stack:** Existing JavaScript/CommonJS, Node test runner, Electron28 software
rendering and authenticated Xvfb. No dependencies or resource changes.

**Spec:** [Approved written design](2026-11-12-half-block-shapes-design.md).

**Status:** User approved the separate plan and recommended inline Sol / independent
Sol-medium review / existing-checkout setup after its requested summary
(2026-11-12: “approved”). Execution authorized within this scope; no Git writes.

## Global Constraints

- No staging, commits, branch/worktree changes, pushes or publication authorized.
  Preserve existing work and evidence; user manages Git through VS Code.
- Maximum document size remains 80×300 physical cells / 80×600 half-cell positions
  (48,000 distinct in-grid targets). Command/target batches remain at most128.
- Retain 10×20 cells, `converter-shapes-v1`, existing masks/palette/resources and
  FG0–15/BG0–7 limits. No profile fallback or Unicode reencoding.
- Pair against gesture-start owners; union complete target sets before solving.
  Unrepresentable pair: no subset acceptance. Other pairs can succeed.
- Preserve untargeted pixels in both Blink phases, physical Blink flags and exact
  no-op bytes/attributes. Inherit Draw's uniform bright→dark/gray approximation.
- Candidate replacement always starts from gesture-start artwork. Release waits
  for final candidate and commits once; interruption cancels the whole candidate.
- No new Shift constraint; Ellipse remains centre-out. No flood Fill repair or
  other spec exclusions. Preserve both separate historical Fill failures.
- Reuse project v2, clipboard v3 and artwork-only static visible PNG. Transient
  intents, canvases, markers and feedback stay out of persisted/history data.
- Automated Electron uses `scripts/headless-run.sh`, focused120s external bounds,
  115s internal watchdogs and existing aggregate240s per-stage bounds. Never use
  the user's desktop, relax assertions/resources/timeouts or install dependencies.

## Review Focus

1. A pair's targets arrive in different batches/orders: identical complete-set
   decision, never partial admission (Task1 permutation/batch fixtures).
2. Shrinking/reversing while a render is delayed: no residue, stale preview or
   stale feedback/commit (Task2 delayed replacement, Task4 production races).
3. Save/Undo follows quick release versus held pointer: released shape completes
   first; held shape cancels; canceled dialogs never resume it (Tasks2–4).
4. Gray8→black0, hidden Blink and invisible text: exact preservation/no-op history,
   readable feedback and no phase-dependent discovery (Tasks1/3/4).
5. Colour/style/tool/resources change away and back while held/released: synchronous
   retirement cannot be undone by restoring controls (Tasks2–4 generation tests).

## File map and shared contracts

Create under `app/big5/`:

- `half-block-pair.js`: private shared repertoire/eligibility/pixel/solver functions
  extracted from `half-block-edit.js`; no canvas, session or UI dependency.
- `half-block-shape-path.js`: strict bounded `HalfPoint` shape target generation.
- `half-block-shape-edit.js`: opaque aggregate work, pair-atomic final solving.
- `half-block-shape-view.js`: bounded whole-shape target/feedback overlay, no artwork
  rasterization; idle singleton uses existing pair glyph view.

Modify `app/big5/{half-block-edit,line-command,session-line,session,input,controller,
panel,tool-state,draw-bar-view,preview,notification-catalog}.js` and `app/css/big5.css`.
Keep existing shape raster/path validation, renderer, storage/clipboard/PNG schemas,
font/mapping assets, native IPC and dependencies unchanged. If an excluded change
becomes necessary, explain the coupling and obtain scope approval first.

Create six `test/big5/half-block-shape-{path,edit,command,session,input,preview}.test.js`
and four `test/electron/half-block-shape-{process-tests,race-checks,raster-checks,
authentic-workflow-harness}.js`. Reuse `half-block-driver.js`; it already supports
trusted CDP half-grid coordinates and no-frame input. Modify existing fixtures
only where their disabled shape-Half-Block expectations become obsolete.

Types used throughout:

- `HalfPoint = {x,hy}`: own enumerable data fields; x0–79, hy0–599, then actual
  grid bounds validated. Ordinary points remain `{x,y}`, y0–299.
- `ShapeFamily = 'Line'|'Rectangle'|'Ellipse'`; `fill = 'outline'|'filled'`
  (Line omits fill in commands and treats geometry as outline).
- `ShapeOutcome = {target:HalfPoint,owner:number|null,status:'exact'|'approximate'|
  'noop'|'refused',changed:boolean,approximateMask:number,reason:string|null,
  cells:Array|null}`; compatible with existing pair-preview outcomes. Each target
  of a refused pair is refused; approximateMask covers only accepted pair targets.
- `ShapeSummary = {approximated:number,skipped:number}` counts distinct quarters.
- `ShapeResult = {snapshot,transaction:null|{before,after},diagnostics:[],outcomes,
  summary}`. Coordinator projects feedback to view/local notifications, not history.

## Task1: Bounded geometry and shared whole-pair representation planning

**Files:** New pair/path/edit modules and path/edit tests; modify
`app/big5/half-block-edit.js`. Create execution ledger
`docs/superpowers/plans/2026-11-12-half-block-shapes-execution.md` only after approval.

**Interfaces:**

- `half-block-pair.js`: `halfBlockRepertoire(profile)` returns immutable candidate
  entries; `locateHalfBlockPair(state,target,profile)` returns `{owner,reason?}`;
  `halfBlockPairPixels(cells,profile)` returns `{visible,hidden}`400-pixel arrays;
  `solveHalfBlockPair({sourceCells,owner,intents,color,profile})` returns null or
  `{cells,approximateMask}`. `intents` is a nonzero four-bit mask. Retain existing
  ranking and physical flags, immutable outputs and cache encapsulation.
- `createHalfBlockShapeTargets({columns,rows,family,origin,endpoint,fill})` returns
  frozen distinct in-grid HalfPoints; physical rows remain1–300. Ellipse raster
  scratch bounded by159×1199=190641 bytes at the maximum radii; output at most48000.
- `createHalfBlockShapeWork(before,color,profile) -> opaque frozen handle`;
  `collectHalfBlockShapeTargets(work,targets) -> new opaque frozen handle` accepts
  only strict dense1–128 batches, deduplicates/group-masks without solving;
  `finishHalfBlockShape(work) -> ShapeResult` solves complete masks once per pair.
- `planHalfBlockShape(before,{family,origin,endpoint,fill,color},profile)` composes
  geometry, bounded collection and final solving. It is pure and never publishes.

- [ ] Recheck Git status/branch/log; preserve all files/index. Record authorized
  execution setup and fresh source/test/script/config/mapping/font/corpus identities
  under `/tmp/opencode/half-block-shapes/`, without asset copies or Git writes.
- [ ] Run fresh public/core baseline and the two separate known Fill checks from
  the final matrix below. Save exact argv/exits/counts/durations/failure signatures.
  Missing prerequisites are not product failures; do not repair unrelated Fill.
- [ ] Write literal path tests: click `[{x:2,hy:3}]`; vertical Line2,3→2,5 gives
  `[{x:2,hy:3},{x:2,hy:4},{x:2,hy:5}]`; Rectangle2,2→4,4 has8 outline/9 filled
  targets; unit-radius Ellipse centred4,4 has cardinal points4,3/3,4/5,4/4,5,
  plus4,4 when filled. Add octant/tie/reverse, zero-radius, circle, edge-clipped
  symmetry and max80×600 cases. Reject `{x,y}`, off-grid or fractional half points.
- [ ] Write pair-atomic tests using local blank-snapshot/profile fixtures from
  `test/big5/helpers.js` and an independent literal rectangular-mask pixel oracle.
  Pin bright14 top-left on black to uniform6; top+bottom left together to exact14;
  gray8 top-left to unchanged bytes/context with approximation count1; all15 quarter
  masks,16 colours,8 source BGs and4 Blink flag patterns. Enumerate available active
  aliases only; preserve original aliases on equally accurate changes.
- [ ] Assert `finish(collect(collect(work,A),B))` equals finishing B then A and a
  deduplicated union, including all permutations within one pair and a pair split
  across batches128/129. Freeze/caller-mutation and accessor/Proxy/sparse/named-array
  rejection leave earlier handles unchanged. Use a mixed-colour fixture to prove
  whole-mask refusal retains the original pair even if a subset can succeed, and
  reuse the retained-refusal fixture in Draw tests to prove full-set evaluation can
  succeed independently of an intermediate sequential refusal. Retain Draw's test.
- [ ] Run `node --test test/big5/half-block-shape-path.test.js test/big5/half-block-shape-edit.test.js`;
  record genuine missing-API RED before implementation.
- [ ] Extract shared functions without changing Draw outcomes/API; implement the
  strict path and opaque aggregate planner. Solve from original pair pixels,
  preserve per-pair visual no-op bytes and normalize context only on actual change.
  Sort outcomes deterministically by hy/x; never serialize work or feedback.
- [ ] Rerun the two new tests and `node --test test/big5/half-block-*.test.js
  test/big5/line-path.test.js test/big5/rectangle-path.test.js test/big5/ellipse-path.test.js`.
  Require exit0; preserve distinct RED/GREEN logs and confirm untouched Draw tests.

## Task2: Strict shape commands, replaceable candidates and ordering

**Files:** `line-command.js`, `session-line.js`, `session.js`; new command/session
tests. Controller/input production ordering is completed and tested in Task3.

**Consumes:** Task1 `planHalfBlockShape` and `ShapeResult`.
**Produces:** existing begin/update/commit/cancel Line/Rectangle/Ellipse commands
gain `mode:'half-block'`; no new native IPC family.

- Begin common fields remain `{type,lineId,documentEpoch,profileHash}` with
  `{mode:'half-block',origin:HalfPoint,color}` and Rectangle/Ellipse `fill`.
  No bytes/attrs/FG/BG/channel/Right fields in this variant.
- Update retains common fields plus `endpoint`. Strict capture accepts exactly
  an ordinary point or HalfPoint based on own data descriptors, never getters.
  Coordinator enforces that its active mode matches the coordinate form; a valid
  HalfPoint update cannot update an ordinary shape, nor vice versa.
- `snapshot().line` retains existing render fields, adding for Half Block only
  `{mode:'half-block',version,color,outcomes,summary,released}`. Render/outcomes/
  summary/version are installed as one current candidate publication.
- `createLineCoordinator` adds `finishForCommand({retireReleased=false}={})`,
  returning a Promise: cancel held or retired candidates synchronously; otherwise
  await the released candidate's existing completion without re-admission/deadlock.
  Ordinary shape command behavior stays unchanged. No automatic commit on Save.

- [ ] Write strict capture tests for all three families/styles, both point forms,
  endpoints80/600 rejection, mixed fields, wrong mode, invalid colour/IDs and frozen
  capture before caller mutation. Assert rejected accessors/Proxies execute zero
  getters/traps at controller ingress in Task4; pure tests cover the capturer too.
- [ ] Write delayed fake-render session tests: first candidate/click, replace large
  with small/reverse, superseded completion, matching/late cancellation and release
  waiting for the final endpoint. Held candidate never changes canonical snapshot,
  history, dirty state or Redo; refusal/no-op also preserve full context on commit.
- [ ] Add held versus released Save/SaveAs/PNG/Undo/selection tests, both canceled
  and successful close, Open/Revert/resource retirement, rejection/failure after a
  prior valid preview and ownership away/back. Full candidate disappears on cancel;
  one exact full-context transaction on successful release, never partial prefix.
- [ ] Run `node --test test/big5/half-block-shape-command.test.js test/big5/half-block-shape-session.test.js`;
  preserve RED proving unsupported mode/ordering, not mere fixture load errors.
- [ ] Add strict capture variant and coordinator planning branch, mode-aware bounds
  and source snapshot capture. Compute/validate then render one complete candidate;
  check generation/version/resources after await; publish matching outcomes only.
  Commit only snapshot/transaction/empty diagnostics into history. Summary counts
  derive from the final candidate and emit once on completion, not each update.
- [ ] Implement release-aware session receipt ordering before current unconditional
  line cancellation. Admission guards must distinguish new input from validation
  of already-released owned work, so queued Save/PNG does not reject its predecessor
  by setting a lifecycle-busy flag. Matching cancel still revokes synchronously.
- [ ] Rerun new tests plus `node --test test/big5/session-line.test.js
  test/big5/rectangle-session.test.js test/big5/ellipse-session.test.js
  test/big5/half-block-session.test.js`; require exit0.

## Task3: Shape controls, captured input and actual-result presentation

**Files:** `tool-state.js`, `draw-bar-view.js`, `panel.js`, `input.js`, `controller.js`,
`preview.js`, `notification-catalog.js`, CSS; new shape view/input/preview tests;
new native process harness. Update existing native control expectations narrowly.

**Interfaces:**

- Tools add `line-half-block`, `rectangle-half-block`, `ellipse-half-block`.
  `panel.captureShapeHalfBlockChoice()` returns null or
  `{fg,bg,profileHash,allowed:()=>boolean}` with captured tool/style/control/epoch
  generations. Keep Draw's `captureHalfBlockChoice()` unchanged.
- `bindInput` adds callback `getShapeHalfBlockChoice`. Existing `line` state/pump
  carries HalfPoints/captured colour for this mode, preserving ordinary points and
  routes. `finishLineForCommand({retireReleased=false}={})` cancels held/retired
  Half Block input synchronously or waits for released completion; expose it locally.
- `createHalfBlockShapeView({layer,statusRoot,columns})` exposes
  `show({outcomes,summary,color,isCurrent})`, `clear`, `idle`, `dispose`. Use one
  bounded overlay canvas for markers plus readable status, not48000 DOM nodes.
- Idle single-tip previews use the existing pair glyph view from a fresh single
  HalfPoint result. During gestures that pair view is hidden; current shape render
  and marker projection are published together. No competing artwork `.render()`.
  Reuse input's `previewHalfBlock`/`clearHalfBlockPreview` callbacks for idle shape
  hover; controller accepts the captured shape tool generation in its currentness
  predicate. Never query Draw's cumulative work for a shape preview; derive the
  singleton with Task1's fresh shape aggregate. Keep Draw's preview path unchanged.

- [ ] Write input tests for zoomed upper/lower hit testing, left/right colour capture,
  matched button masks, modifiers/chords, primary pointer, pointer capture, explicit
  mousemove fallback and contextmenu suppression. Style/colour/tool away/back,
  chooser/settings, blur, leave and geometry/resource changes revoke generation
  before asynchronous control drains. Wrong releases never commit.
- [ ] Write preview tests for static visible shape canvases, no Blink-clock restart,
  source/resource/colour invalidation during delayed glyph hover, idle settlement,
  actual-output equality and no stale markers/counts after shrinking. Pin readable
  gray8→0 and complete-pair skip counts with literal targets, not only colour cues.
- [ ] Create direct-Electron process harness using real startup, private userData,
  mandatory race/raster modules (created in Task4),115s watchdog and trusted driver.
  Before Task4 modules exist, run its explicit `--controls-only` stage; the default
  full run must unconditionally require them, never `existsSync`-skip missing checks.
- [ ] Run new Node tests plus the native `--controls-only` command below for genuine
  disabled-control/mode-routing RED, then implement only the Half Block branches.
- [ ] Enable shape buttons with pressed state and resource explanation. Clicking
  active Half Block returns to that family's character mode. Preserve remembered
  inactive glyph/Split/Right/channel values, Outline/Filled styles, compact layout
  and existing Eyedropper previous-tool return. Keep Replace disabled.
- [ ] Integrate half-grid input with existing line ownership/pump, one pending latest
  endpoint and capture geometry. Capture strict commands before controller awaits.
  Route local cancel through blockers solely for revocation; never allow begin/
  update/commit through modal/departure blockers or shape commands over native IPC.
- [ ] Compose controller/native receipt/handleCommand/panel transition finishes with
  `finishLineForCommand`: held cancel before wait; released non-destructive command
  waits; tool/style/colour/modal/departure interruption retires even released input.
  Settings must cancel before opening, not refuse because its candidate is busy.
  Avoid routing a shape command through its own finish promise. Preserve ordinary
  shape behavior outside this new mode.
- [ ] Publish actual whole-candidate render via existing line slot; present its
  visible canvases statically while keeping the original Blink clock epoch alive.
  On cancel/commit return to the current phase without resetting cadence. Implement
  this in preview/controller presentation only; no renderer-mask/clock-rule changes.
- [ ] Integrate shape markers/status/hover, idle and disposal; append safe summary/
  failure/unavailable messages to the catalogue. Share existing styles where useful.
  No preview diagnostics enter canonical/history/I/O structures.
- [ ] Run `node --test test/big5/half-block-shape-input.test.js test/big5/half-block-shape-preview.test.js
  test/big5/tool-state.test.js` and
  `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/half-block-shape-process-tests.js --controls-only`.
  Require exit0. Run existing Draw/Line/Rectangle/Ellipse bar and Shape Blink checks
  after updating only obsolete shape Half Block-disabled expectations; preserve all
  unrelated assertions and record any newly exposed behavior failure.
- [ ] **Early human feedback checkpoint:** show normal-launch Line and a small
  outline/filled Rectangle/Ellipse example, including shrink/cancel and a skipped/
  approximated pair. Ask the artist whether the concrete interactions match the
  approved design before broad Task4 integration. Report automated versus human
  evidence separately; this feedback is not final acceptance. Stop at this checkpoint
  if feedback is unavailable or changes semantics; do not guess acceptance.

## Task4: Real delayed races, pixels and authentic editable workflow

**Files:** new native race/raster/authentic harnesses; complete process harness.
**Interfaces:** `half-block-shape-race-checks.run(driver,outputDir)` and
`half-block-shape-raster-checks.run(driver)` are unconditionally awaited in default
process execution. Reuse driver injection of real renderer yield gates; no new
production diagnostic hooks or substituted raster implementation.

- [ ] Add independent literal geometry/pixel expectations for all three families,
  outline/filled, circle, edge clipping, click/degenerate shapes, both buttons,
  bright14→6/11→3 and gray8→0, partial geometry, text barriers and odd owners.
  Compare actual preview and commit, visible/hidden pixels and decoded static PNG;
  never derive all expected results by calling the new planner.
- [ ] Exercise all four Blink flag combinations and active-profile-only aliases,
  missing core repertoire/resource explanation/recovery, hidden-phase launch,
  candidate disposal and unchanged clock cadence. A zero-alias profile is an explicit
  observation, not permission to fabricate aliases through profile substitution.
- [ ] Gate real renders for quick click/final pointerup, late older candidates,
  shrunk/reversed candidate, colour/style/tool away/back, modifiers/chords, chooser/
  Settings, focus/capture loss, leave, zoom/geometry, Save/SaveAs/PNG/Undo/selection,
  canceled/successful close, Open/Revert/recovery and disposal. Test held and released
  commands separately. Assert no new pixels/history after retirement and no stale
  markers/counts; test genuine zero-read rejected command ingress in production.
- [ ] Test bounded native batches/coalescing beyond128 targets and the last half-cell
  of80×300 artwork. Pure geometry covers all48000 targets; do not claim native full-
  grid timing performance from a sparse last-cell check. Test full-grid candidate
  planning/one render separately without adding timing targets or weakening caps.
- [ ] Run default process tests in local and shipped configurations before correcting
  verified in-scope failures. Added passing coverage is not manufactured RED.
- [ ] Build authentic harness from manifest-confined original reads/source hashes,
  using controlled authored strips and preserving existing originals. Exercise all
  tools/styles, exact Undo/Redo, shaped holes/clipping/overlapping Move, projectv2
  Save/true Close/reopen/fresh history, continued Draw and shape Half Block, PNG
  begun visible and hidden, exact byte/profile/source retention and no overlay data.
  Keep original-local B5-0022 mapping exclusion distinct from shipped support.
- [ ] Run each new process/authentic command through the focused wrapper in both
  profiles; require exit0 with named case/exclusion counts. Resource configs:
  `.local-corpus/moebius-experiment/profile-v1/config.json` (wrapper default) and
  `app/big5/data/default-config.json` via explicit override **after** the wrapper.
  Use unchanged UMing CN face0/font hash
  `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`,
  local mapping `d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`,
  shipped mapping `c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`,
  baseline17 and existing pinned runtime/palette. Recheck identities; never replace
  mismatched resources silently. Full logs stay under the task's local evidence root.

## Task5: Independent review, final matrix, documentation and artist gate

**Files:** workflow/UI docs, execution ledger, scoped review corrections only.

- [ ] Resolve current Sol model IDs/variants before independent whole-delta review;
  request explicit medium effort. If variants unavailable, record requested effort
  and unknown effective effort. Reviewer must not dispatch helpers or write Git;
  coordinator owns sequential native verification. Review shared-solver equivalence,
  pair atomicity, strict capture, release-aware ordering, cancellation/late renders,
  static preview/cadence, no-op context, canonical I/O and verification completeness.
- [ ] Reproduce/correct confirmed in-scope findings test-first; rerun affected checks
  and request independent correction review for meaningful trust/lifecycle changes.
  Record actual review scope and whether corrections were independently re-reviewed.
- [ ] Run the sequential matrix below on final identities. Store argv/exits/counts/
  durations, full log hashes and before/after source/test/script/config/font/corpus
  identities. Reuse evidence only under AGENTS identity-checked policy; otherwise
  rerun. Missing scratch directories/startup prerequisites are not product timeouts.
- [ ] Update `docs/development/artist-workflow.md` and `docs/development/ui-style.md`
  for accepted interaction/supported limits; update ledger/plan progress without
  claiming final artist acceptance prematurely. Check links/whitespace and Git
  status/index read-only; leave all changes unstaged.
- [ ] Request final normal-launch Linux artist checks: (1) all three tools/styles,
  reverse/shrink and centre-out circles; (2) both buttons and actual feedback for
  bright/gray/skipped targets; (3) text/partner/Blink preservation; (4) quick release,
  cancel/interruption versus one exact Undo/Redo; (5) editable Save/true reopen/
  continued Draw/shape drawing, clipboard/Move and artwork-only PNG; (6) accepted
  Draw/ordinary shape/Blink/Colorize/Split/Eyedropper/Fill regression interactions.
  Record user report separately from automation, screenshots or per-case proof.
  Keep Windows/macOS/BBS/rights/portability/publication gates separate.

### Exact final command matrix

Public: `env -u MOEB5_LOCAL_CONFIG npm run test:big5`.
Configured aggregate: `npm run test:big5-all` (no shorter outer timeout).

For **each** direct-Electron harness below, run separately as:

`timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/NAME.js`

- `half-block-shape-process-tests`, `half-block-shape-authentic-workflow-harness`
- `half-block-process-tests`, `half-block-authentic-workflow-harness`
- `draw-bar-process-tests`, `draw-colorize-process-tests`, `draw-blink-process-tests`
- `shape-blink-process-tests`, `shape-blink-authentic-workflow-harness`
- `blink-renderer-harness`, `blink-lifecycle-process-tests`, `blink-authentic-workflow-harness`
- `line-bar-process-tests`, `rectangle-bar-process-tests`, `ellipse-bar-process-tests`
- `line-preview-feedback-process-tests`, `rectangle-preview-feedback-process-tests`,
  `ellipse-preview-feedback-process-tests`
- `shape-split-process-tests`, `eyedropper-bar-process-tests`,
  `eyedropper-startup-process-tests`, `fill-wrap-process-tests`

The three preview-feedback process harnesses pin the shipped config themselves
and require `line-control-lifecycle-tests.run({family})` inside their renderer;
that helper is not a standalone Electron harness. Record this effective config
rather than labeling these runs original-local based on the wrapper environment.

Repeat the first four (new shape and existing Draw Half Block process/authentic)
with shipped config:

`timeout --kill-after=5s 120s bash scripts/headless-run.sh env MOEB5_LOCAL_CONFIG=app/big5/data/default-config.json node_modules/.bin/electron test/electron/NAME.js`

Node process drivers use Node, **not** Electron:

`timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/NAME.js`

- `lines-process-tests`, `rectangles-process-tests`, `ellipses-process-tests`,
  `eyedropper-process-tests` (repeat Eyedropper with explicit shipped override).

Known baseline failures, run/report separately, never omit:

- `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js`
- `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/split-drawing-harness.js`

Compare fresh baseline/final `fill-tests.js:26` FG/BG0 instead of3 and
`split-drawing-tests.js:79` BG0 instead of4, with full actual assertion signatures.
If different, diagnose instead of declaring a known failure. Retain historical
unreproduced native Right assertion as an unresolved observation, not a passing
guarantee or a new defect by assumption. Do not bless new frozen B5-0022 pixels.

Documentation: `git diff --check` plus explicit checks for untracked Markdown local
links/trailing whitespace; `git status --short --branch` and
`git diff --cached --name-only` are read-only. Never stage/commit to verify.

## Self-review and execution handoff

- Spec§§1–4: Task1 geometry/shared solver/atomic aggregation and Task3 controls;
  §5: Tasks2–3 ordering, Task4 production races; §6: Task3 actual-result view and
  Task4 pixels/cadence; §7: Tasks1–4 strict boundaries/caps/I/O; §8: Tasks4–5.
  Every Review Focus item has assigned tests.
- HalfPoints consistently use `hy`; ordinary command points remain `y` with mode
  compatibility enforced after capture. No enlarged ordinary-shape validator.
- Candidate render/outcomes are versioned together. Pair decision uses a complete
  target mask regardless of collection batch/order; Draw keeps sequential behavior.
- The shared line slot is render-only until commit; no preview diagnostics leak to
  history/storage. Released ordering requires both session and controller/input
  coverage, not just pure coordinator tests.
- Early artist feedback after Task3 is a real checkpoint, distinct from final
  acceptance. Execution ledger substitutes for per-task commits under Git rules.

**Approved execution:** native inline Sol implementation,
independent explicitly resolved Sol/medium integration review, existing checkout
(2026-11-12: “approved,” after plan summary and setup presentation).
The five tasks share solver/candidate/input/lifecycle contracts; keep those coupled
boundaries with Sol. Delegated execution is available if requested; resolve models
and use project task-brief rules before dispatch. No workspace, execution or plan
approval is inferred from earlier Draw/Blink sessions.
