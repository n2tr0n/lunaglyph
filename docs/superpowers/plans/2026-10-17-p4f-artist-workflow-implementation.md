# P4f Artist Workflow Acceptance Implementation Plan

Closeout status (2026-10-17): scoped Linux P4f/P4 accepted; see the adjacent
`2026-10-17-p4-accepted-p5-handoff.md` and execution record for task outcomes,
verification and limitations. Checkboxes below retain the original task breakdown,
not a replacement for the final evidence ledger.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for inline Sol implementation, or superpowers:subagent-driven-development for approved delegated tasks. Steps use checkbox (`- [ ]`) syntax for tracking. Project Git/delegation rules override generic skill defaults.

**Goal:** Verify the combined Linux artist workflow, publish its supported limits,
and obtain integrated artist acceptance without adding tools or broadening profiles.

**Architecture:** Add a bounded production-startup Electron workflow harness with
independent expected-state assertions. Preserve dedicated regression suites and
accepted corpus baselines. Test-only scenario files separate UI driving, literal
oracles and true window/file lifecycle; no new product API or storage format.

**Tech Stack:** Existing CommonJS JavaScript, Node assert/test, pinned Electron 28,
UPNG decoder, authenticated Xvfb through the tracked headless wrapper.

**Spec:** Approved `2026-10-17-p4f-artist-workflow-design.md` beside this file.
**Audit:** Adjacent `2026-10-17-p4f-artist-workflow-proposal.md`, kickoff audit section.

## Global Constraints

- No additional corpus is requested. Preserve all 31 originals, references and exclusions.
- Ordinary and deliberate split-colour edits remain distinct. Personal-bank preferences remain outside artwork history and `.mb5` content.
- No new product API, storage schema, mapping profile, rendering mode or dependency is required by this design.
- Split drawing controls affect Stamp/Freehand only. Typing/shapes retain their existing colour source.
- Saved artwork half colours persist; transient brush/Split choices and Undo history are not promised to survive project reopening.
- Mapping/font availability is not exhaustive visual validation.
- Automated Electron runs are sequential on isolated authenticated Xvfb using `scripts/headless-run.sh`, pinned software rendering and established deadlines.
- Keep restricted artwork, screenshots, fonts and detailed private metadata local.
- No Git writes without specific user authorization. Leave changes unstaged.
- Plan mode permits edits only under `/home/me/.opencode/plan`. Execution requires Build mode; first move the three P4f documents into `docs/superpowers/plans/`, preserving approval status and relative references.
- Independent Sol review is required for meaningful integration/oracle changes. Sol owns lifecycle/clipboard integration; narrow settled documentation may be delegated to Luna only after resolving available model IDs/effort. No agents dispatched during this planning.

## Review Focus

1. Newly drawn two-cell content is selected from its continuation: preserve shaped holes and whole-unit clipping, never floating halves. Task 2.
2. Overlapping Move drops omitted source content: exact Undo must recover it and its original half colours, including newly drawn bytes. Task 2.
3. Tool changes and preference actions contaminate artwork history/colour source: pin independent operation states and preference-only invariance. Task 1.
4. Reopening under a different default silently upgrades a saved profile or restores stale transients: retain existing cross-profile regressions and check new lifecycle state/resources. Task 2 and final matrix.
5. Matching PNG and canvas hide a shared rendering error or an unwritten destination: use separate accepted corpus regression plus real native output-file delivery. Task 2 and final matrix.

## File responsibilities and interfaces

Create:
- `test/electron/artist-workflow-harness.js`: production startup, stage arguments,
  owned input/native-delivery IPC, isolated preferences, fixture preservation and
  true Close/reopen orchestration. 115-second watchdog per stage; outer 120-second
  timeout. No fault preload needed unless a subsequently approved regression needs it.
- `test/electron/artist-workflow-ui.js`: test-only production DOM/input helpers.
  `environment()` returns `{ui, $, ok, change, click, choose, tool, pointer, key, idle}`.
  `pointer(type,x,y,held=false)` sends trusted input via `artist_workflow_input`;
  `key(keyCode)` sends trusted down/up; `choose(hex)` selects the exact available
  entry via All/chooser (never Unicode re-encoding). No production model assertions here.
- `test/electron/artist-workflow-tests.js`: exports
  `createDrawing({file, calibration}) -> Promise<State>` and
  `reviseAuthentic({rawPath,file,id,calibration}) -> Promise<State>`.
  Small literal expected-state edits stay beside each scenario; no general copy of
  a production edit/geometry/clipboard planner.
- `test/electron/artist-workflow-lifecycle.js`: exports
  `resume({file,expected,verifyOnly=false}) -> Promise<State>` and
  `verifyPng({destination}) -> Promise<void>`. Reuse UI helpers; inspect actual files.
- `docs/development/artist-workflow.md`: artist guide, tested scope, comparison
  table and evidence links, with automated/manual/research status separated.
- `docs/superpowers/plans/2026-10-17-p4f-artist-workflow-execution.md`: execution,
  identity/log evidence, review and artist acceptance ledger.

Modify only as required:
- `docs/development/character-banks.md`: replace stale custom-bank-future status,
  link current guide and label old verification counts historical.
- `docs/architecture/project-spec.md`: reconcile stale P4 status prose and link
  results; do not prematurely close P4f/overall P4 or rewrite historical research.

No package script or product-source changes are planned. A confirmed product defect
gets a scoped regression and minimal approved correction; new semantics require
design approval before implementation.

## Resource and evidence contract

Run from repository root. Default config `app/big5/data/default-config.json`:
profile `c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`;
font `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, face 0,
10×20 cells; runtime `linux-electron-28.0.0-chrome-120.0.6099.56-software`.
Check full rendering metadata/palette against the configured bundle, not just the
geometry. Validate originals via `.local-corpus/intake-manifest.json` before/after.

Original config: `.local-corpus/moebius-experiment/profile-v1/config.json`.
Corpus config: `.local-corpus/moebius-experiment/profile-p1a-v1/config.json`.
Accepted manifest: `.local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json`.
Keep these profiles distinct from the full-UAO development default.

Keep all execution evidence in an exclusively created ignored directory:
`.superpowers/sdd/2026-10-17-p4f-artist-workflow-implementation/` (if it exists,
inspect first and choose a unique continuation directory rather than overwrite).
Record exact commands, exit/count/skips/durations, logs and hashes, before/after
source/test/script/package/config/font/resource identities and raw preservation.
Snapshot identity records include every new test and all resources consumed by
the final matrix, not merely tracked source files. Do not commit logs/assets.

## Task 1: New-document multi-tool drawing and rearrangement

Owner: Sol, coupled integration/oracles. Deliverable: independently asserted small
new drawing with Copy/Paste, overlapping Move and complete edit history.

- [ ] **1. Establish the execution checkpoint.** Recheck Git status/branch/log,
  read approved design/plan and project pilot constraints; move planning artifacts
  only once repository edits are permitted. Create the execution ledger and record
  resource prerequisites. Missing resources/display are blockers, not product RED.
- [ ] **2. Build the bounded harness and helpers.** Support exactly one of
  `--new`, `--ordinary`, `--split`, later `--comparison`; optional
  `--calibrate draw|move|save|png` selects an applicable isolated sensitivity run.
  Config is explicit `--config PATH`, defaulting to the tracked full profile, not
  wrapper-provided original profile. Own scratch `userData` under
  `/tmp/opencode/p4f-artist-*`; keep one clean keeper window alive. Use production
  `app/moebius.js` and `new_document_window`, await controller ready/idle. Input IPC
  must require an owned sender, its main frame and focused window, and validate
  the bounded test input kinds. Close with `win.close()` and await `closed`, not
  `destroy()` as a substitute for tested lifecycle. Cleanup only owned windows.
- [ ] **3. Write `createDrawing` with these literal operations and state assertions.**
  Begin with blank 80×23 state, fresh history and Typing FG7/BG0; all points below
  are zero-based cells. For every changed action author expected cells independently
  and assert complete `state` plus `{cursor,selection,rectangle}` context:
  - Select ASCII `23` (`#`) from fixed banks; Rectangle Character Outline from
    `(2,2)` to `(10,6)`. Literal ring: x2..10 on y2/y6 and x2/x10 on y3..5.
  - Typing BG3; Fill `(3,3)`. Only x3..9, y3..5 become BG3; ring remains a barrier.
    Preserve each space's FG. Assert clicking ring is unchanged and adds no Undo.
  - ASCII `41`, Typing FG6/BG0; Character Line `(14,2)` to `(16,4)` paints
    `(14,2),(15,3),(16,4)`. Character Ellipse Outline `(20,2)` to `(22,4)` paints
    `(21,2),(20,3),(22,3),(21,4)` only. Split drawing controls must not colour shapes.
  - Create test-owned personal bank `P4f`, assign F1 exact `a262` and F3 `41`,
    leave F2 empty. Select it and its brush through production controls. Favourite
    the brush. Assert preference actions leave the entire artwork/history checkpoint
    unchanged; empty F2 leaves artwork unchanged. Do not duplicate failure/restart tests.
  - Split Stamp `a262` at `(4,3)`, attrs L FG12/BG1 and R FG3/BG6; enabled Split
    Freehand `(4,4)` to `(8,4)` paints pairs at x4/6/8 with identical split attrs.
  - Colorize FG-only with Typing FG9 paints physical right half `(5,3)` only.
    Eyedropper that half returns to Colorize, selects exact `a262`, and samples
    Typing FG9/BG6 without changing artwork/history or stored Split choices.
  - Disable Split; Stamp the sampled pair at `(12,3)`: both halves FG9/BG6.
    Undo that successful Stamp, then attempt occupied Stamp at `(4,3)`; refusal
    leaves state/history/checkpoint unchanged and `canRedo=true`. Redo restores
    exactly the ordinary pair at `(12,3)` without adding a second transaction.
  - Switch Select; select `(2,2)`..`(22,6)`; Copy then Paste to `(30,8)`. Expected
    cells are an independently captured 21×5 source rectangle, owner indices
    translated by the literal offset. Floating preview must not commit state.
  - Select pasted `(30,8)`..`(50,12)`; Move to `(31,9)`, overlapping. Capture
    source before clearing it to FG7/BG0 spaces, then apply the captured cells
    with translated owners. The expected source-only area must be black spaces.
  Maintain before/after context for each successful edit. Walk all edits backward
  to the original blank artwork and forward to the final state, verifying each
  relevant context. Non-history cursor/selection changes between edits are checked
  separately; do not require Undo to restore unrelated UI/preferences or typing colours.
- [ ] **4. Calibrate the new oracle.** `--new --calibrate draw` omits the effective
  Split Freehand while retaining its literal expected state. It must exit nonzero
  at the named split-drawing assertion, not startup/timeout. Keep separate logs.
  Restore normal mode and verify the complete new scenario. This is test-sensitivity
  evidence, not claimed product RED/GREEN.

Focused commands (individually, not parallel):
```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/artist-workflow-harness.js --new --config app/big5/data/default-config.json --calibrate draw
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/artist-workflow-harness.js --new --config app/big5/data/default-config.json
```
First must fail at intended assertion; second must exit 0 with explicit per-stage
PASS messages and no skipped operations. Record actual duration, not an assumed budget.

## Task 2: Authentic rearrangement and complete delivery lifecycle

Owner: Sol, clipboard/history/lifecycle integration. Consumes Task 1 helpers and
`createDrawing`; extends the two scenario exports and lifecycle interface above.

- [ ] **1. Write authentic literal scenarios.** Resolve B5-0021/B5-0012 from the
  existing manifest, open raw bytes under explicit full-UAO configuration, and
  assert source bytes/hash and exact resources. Use the already hand-checked
  P2e fixture coordinates from `character-bank-authentic-tests.js:18-94`:

  | Case | selection x,y through 79,y+1 | first row ASCII index | retained pair index | omitted pair index |
  | --- | --- | --- | --- | --- |
  | B5-0021 | 71,1 | 151 | 230 (`a278`) | 153 (`a269`) |
  | B5-0012 | 10,0 | 10 | 89 (`a279`) | 91 (`a2ab`) |

  Assert those original cells/attributes from the existing literals before edits.
  With Freehand replace both retained/omitted pairs by exact `a262`, using the same
  split attrs as Task 1; replacements are aligned, with no displaced third unit.
  Colorize FG-only the retained pair's right cell to FG9. Add an ASCII-character
  Line in the left exterior at `(0,8)`..`(2,10)`; both fixtures have usable grid
  bounds, but independently clear any intersected full original owner before
  assigning each ASCII cell, retaining attributes on collateral cleared halves.
  Author expected changes from original owner/width metadata, not production helpers.

  Select the table rectangle and assert the exact P2e shaped footprint: envelope
  x-1, first-row leading hole, full second row. Copy/Paste to x79,y; only the first
  row ASCII fits at79 and the newly drawn retained pair fits at78/79 on row y+1.
  All other units are omitted whole. Undo Paste restores the selected state.
  Move the same selection to x79,y: clear every selected source cell including
  newly drawn omitted pair, then write the two fitting units. Assert exact source
  black clearing, hole/overlap behavior, bytes and both attributes. Undo/Redo the
  complete sequence with full expected states/context and unchanged source metadata.
- [ ] **2. Add `resume` to all three stages.** Save initial final state to a
  unique scratch `.mb5` and verify exact `{format,version,state}` payload with no
  preference keys. Native-close first window; create a fresh production window,
  open saved project, verify exact state/resources, `dirty=false`, `canUndo=false`,
  `canRedo=false`, no preview/rectangle, and default transient Split controls.
  Continue with Colorize BG-only at `(0,0)` using BG5 (choose BG2 instead if the
  literal baseline cell is already BG5); only that physical cell's BG changes.
  Assert Undo returns to clean saved state, Redo to dirty continued state. Save
  again, verify disk state, Close and third-window reopen `verifyOnly=true`.
  Expected continuation state is authored before the operation, not copied afterward.
- [ ] **3. Verify actual PNG file delivery.** In the final window, request the
  production native `exportPng` route via `ui.handleCommand`; stub only the
  destination dialog with a unique agent-owned path, using the established P3
  harness pattern. Restore stubs in `finally`. Read and decode the destination PNG;
  dimensions equal columns×10 by rows×20 and RGBA equals committed artwork canvases.
  Repeat to a second unique destination with a visibly painted selection, then
  floating preview and relevant picker/manager overlay where compatible; assert
  each overlay's nonzero/visible state before equality. Do not claim mutually
  exclusive UI states were simultaneously visible. All output files must exist;
  content comparison alone via `exportPng` return bytes is insufficient.
- [ ] **4. Add targeted sensitivity calibrations.** `--split --calibrate move`
  omits Move placement; `--new --calibrate save` omits only second save and checks
  disk state; `--new --calibrate png` writes an incorrect expected pixel for the
  comparison, not an original or product resource. Require failure at the named
  intended assertion, then rerun unchanged normal modes. Failed calibration and
  product failures remain separate categories in the ledger.
- [ ] **5. Run focused checks and independent integration review.** Use the commands
  below. If existing behavior fails, isolate the failing operation and approve a
  bounded correction; use genuine product regression RED/GREEN and re-review it.
  Do not weaken expected cells, skip authentic fixtures or enlarge deadlines.

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/artist-workflow-harness.js --ordinary --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/artist-workflow-harness.js --split --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/artist-workflow-harness.js --split --config app/big5/data/default-config.json --calibrate move
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/artist-workflow-harness.js --new --config app/big5/data/default-config.json --calibrate save
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/artist-workflow-harness.js --new --config app/big5/data/default-config.json --calibrate png
```
Normal stages exit 0; calibration stages exit nonzero at the intended assertions.
Rerun all three normal stages after final test corrections.

## Task 3: Practical comparison and artist-readable limits

Owner: Sol specifies comparison evidence/claims; settled guide/status edits can be
one narrow Luna task after model resolution. No copying external assets.

- [ ] **1. Implement `--comparison` using the same production window/helpers.**
  Generate an agent-owned local `.mb5`/PNG sheet, never overwrite corpus baselines.
  Use full-UAO entries and assert bytes/occupancy/status for these 12 examples:
  `a262` ▁, `a269` █, `a26a` ▏, `a279` ▕, `a2a8` ◢, `a2a9` ◣,
  `a2ab` ◤, `a2aa` ◥, `a27e` ╭, `a141` ，, `a4a4` 中, and a
  second `a262` with independent L FG12/BG1, R FG3/BG6. First eleven use
  FG7/BG0. Place at x=2+6×column, y=2+3×row, four examples per row.
  Capture state/rendering metadata and availability, label local sheet positions
  in a companion local JSON record, not as extra artwork glyphs. Pinned defaults
  must satisfy availability; a mismatch is a diagnostic blocker, not substitution.
- [ ] **2. Obtain early user comparison feedback.** Supply the generated sheet
  paths and the short position/character list. Ask the user to compare useful
  equivalents on the drawer, focusing on placement, block/triangle/frame joins and
  split FG/BG. They need not infer bytes or supply extra artwork. Record known
  site/font/zoom/date information, explicit unknowns and reported differences.
  Missing access/identity needs a jointly agreed replacement/deferral, not PASS.
  This can occur before final matrix to catch practical blockers early.
- [ ] **3. Write `docs/development/artist-workflow.md`.** Include basic operation
  sequence, accepted Stamp/Freehand/Fill/Colorize/sampling scope, Typing versus
  Split controls, personal preferences versus artwork, save/reopen fresh history,
  and PNG versus editable `.mb5`. Document exact runtime/resource/geometry/palette
  requirements and recovery, full-UAO availability counts distinct from selected
  visual validation and the separate 393-pair corpus baseline. List accepted
  exclusions B5-0005 (font), B5-0022 (SGR5), B5-0027 (row overflow), retained warning
  B5-0030, and the current import bounds verified from importer/profile contracts.
  Include comparison table with planned/observed/unavailable status and evidence
  attribution; do not publish private image contents/provenance.
- [ ] **4. Reconcile relevant documentation status.** Update character-bank guide's
  stale custom-bank-future claim; label old test counts historical and link guide.
  In project spec replace stale next-Freehand/final-P4e prose with current scoped
  status, preserving P4d's limited accepted slice and separate P5/P6/BBS gates.
  P4f remains pending until final review, automation and user acceptance.
- [ ] **5. Check documentation claims against real coverage and review.** Run
  `git diff --check`; check every added relative link resolves and no restricted
  asset/log became tracked. Independently review evidence labels and counts against
  final checks; documentation checks are not product RED/GREEN.

Comparison command:
```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/artist-workflow-harness.js --comparison --config app/big5/data/default-config.json
```
Exit 0 requires exact identities/availability, valid saved project/PNG and printed
scratch output paths; this alone does not establish drawer visual acceptance.

## Task 4: Final regression matrix, review and Linux closeout

- [ ] **1. Freeze final inputs and run sequential checks.** Store every command
  and full log in the execution evidence directory, and collect before/after IDs.
  Run all three new normal stages, comparison generation, and the exact matrix
  below. Product/test corrections invalidate affected evidence; rerun affected
  checks and the relevant final matrix on the final tested state. Do not count
  optional public skips as configured/authentic coverage.

### Exact retained matrix

Define notation in the ledger by expanding it to full commands, not shell aliases:
`H(args)` = `timeout --kill-after=5s 120s bash scripts/headless-run.sh args`;
`E(args)` = `H(node_modules/.bin/electron args)`.

1. `npm run test:big5`
2. `npm run test:big5-all` (owns its established 240-second headless phase bounds)
3. `E(test/electron/personal-bank-harness.js --view --config app/big5/data/default-config.json)`
4. `E(test/electron/personal-bank-harness.js --interaction --config app/big5/data/default-config.json)`
5. `E(test/electron/personal-bank-harness.js --interaction)`
6. `node test/electron/personal-bank-process-tests.js --config app/big5/data/default-config.json`
7. `node test/electron/personal-bank-process-tests.js --config .local-corpus/moebius-experiment/profile-v1/config.json`
8. `E(test/electron/personal-bank-harness.js --authentic)`
9. `npm run test:big5-banks -- --config app/big5/data/default-config.json`
10. `E(test/electron/split-drawing-harness.js --interaction --config app/big5/data/default-config.json)`
11. `E(test/electron/split-drawing-harness.js --interaction)`
12. `E(test/electron/split-drawing-harness.js --authentic)`
13. `H(npm run test:big5-freehand-authentic)`
14. `H(npm run test:big5-colorize)`
15. `H(npm run test:big5-colorize-authentic)`
16. `H(npm run test:big5-corpus -- --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json)`
17–26. For each `NAME` in `lines`, `rectangles`, `ellipses`, `eyedropper`, `fill`,
  run both `H(node test/electron/NAME-process-tests.js --config app/big5/data/default-config.json)`
  and `H(node test/electron/NAME-process-tests.js)` in that order.
27. `git diff --check`

This is the retained P4e final matrix, plus four new workflow/comparison commands
(31 successful normal commands expected). Counts are collected, not copied from
P4e's 894 tests. Restart and bank runners already own their headless invocations;
do not nest them unnecessarily. Review current runner contents before execution
to ensure commands/limits remain unchanged. A missing prerequisite is not a pass.

- [ ] **2. Independent whole-change Sol review.** Review spec coverage, literal
  scenario oracles, history/overlap/clipping/lifecycle, trusted-input ownership,
  file-delivery evidence and public support claims. Supply actual tested IDs/log
  hashes and known limits. Resolve findings and scoped correction review before
  declaring verification complete. Do not request another seat for trivial prose.
- [ ] **3. Request concise normal-launch Linux acceptance.** Ask the user to
  create/rearrange a motif with several tools, revise ordinary/split artwork,
  Undo/Redo, save/Close/reopen and continue, then check new PNG output. Include
  the comparison/guide review if not already completed. No repeated per-slice
  management/restart/fault-injection checklist and no claim automated Xvfb proves
  visible desktop behavior. Report confusing/failing steps as potential blockers.
- [ ] **4. Close out accurately.** Record explicit user feedback, actual matrix
  exits/counts/resource identities and review findings in the execution record.
  Reconcile P4f/overall-P4 gates; close scoped Linux P4 only if the approved
  essential workflow is accounted for. Otherwise state remaining blockers.
  Leave P5/P6/bulk-corpus/ANSI/BBS/optional IME separate. Prepare a concise handoff
  under `docs/superpowers/plans/` before a planned fresh session. No Git writes.

## Plan review and execution selection

Recommended ownership: Sol inline for Tasks 1–2 and validation/review coordination;
one narrow Luna documentation task in Task 3 if useful; independent Sol review.
This follows project policy and keeps coupled lifecycle/clipboard oracles with Sol.
Resolve concrete model IDs/variants at dispatch time, not from remembered names.

This plan has not been executed. No product verification was run during planning;
only repository/document reads and a read-only mapping-table lookup were performed.
The user approved the implementation summary/recommended ownership and requested
Build execution on 2026-10-17. The sections above retain their planning context.

### Inline planning self-review

Checked design sections 1–9 against Tasks 1–4: all scenario families, retained
regressions, source/half-colour/history/resource invariants, real PNG delivery,
repertoire limits, independent review and human acceptance have an owning task.
Checked exported helper/scenario names and lifecycle return values across tasks;
checked literal fixture indices against the existing hand-authored P2e oracles.
Sensitivity calibration is explicitly not product RED. No implementation or
product verification is claimed by this planning self-review.
