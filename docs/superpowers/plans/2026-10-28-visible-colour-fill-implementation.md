# Visible-colour Fill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for the recommended Sol-led execution, or superpowers:subagent-driven-development if the user selects that method. Steps use checkbox (`- [ ]`) syntax for tracking. Project Git and task-efficiency rules override generic commit/per-task-agent defaults.

**Goal:** Fill connected visible colours across spaces and supported Big5 block fragments without changing encoded identities or unrelated artwork.

**Architecture:** A pure attribute-region graph uses existing binary block geometry and physical-cell colours. The planner preflights the whole connected component, then existing render-before-commit session/history handling applies attribute-only changes. Fill-specific native-pixel input and left/right/Ctrl/Shift controls reuse existing panel/lifecycle boundaries. Alt colour sampling is explicitly deferred.

**Tech Stack:** Existing JavaScript/CommonJS, Node test runner, Electron 28/Chrome 120 software rendering and authenticated Xvfb wrapper; no dependencies or third-party assets added.

**Spec:** [Approved visible-colour Fill design](2026-10-28-visible-colour-fill-design.md), especially §§4–7 and cases A–I.

**Status:** Prepared after design approval on 2026-10-28. **Implementation-plan review and execution-method selection pending.** No product edits authorized by this document alone.

## Global Constraints

- Preserve all encoded bytes/aliases, owner relationships, layout, source retention, rendering metadata, cursor/selection and unrelated attributes.
- Initial supported geometric blocks: U+2581..U+258F, when present as exact byte identities in the active profile and using the existing geometric rendering path.
- Native cells remain 10×20; Big5 spans 20×20. `▌` covers x=0..7; `▄` covers y=10..19. Do not change `geometry.js`, renderer geometry, fonts, mappings or the model/project schema.
- Use four-way adjacency; no diagonal connection, row wrapping, tolerance, font-outline fill, shape synthesis or character replacement.
- Destinations 8–15 work only if the entire selected region can be recoloured through foreground attributes without any BG write. Otherwise refuse the whole click, preserving Redo/checkpoint/display.
- Alt colour sampling, Escape chooser, triangles/frames/shading support, iCE/blink interpretation, 16-background-colour implementation and ANSI export remain outside scope.
- Existing selection/clipboard, busy/input/modal, render-failure, lifecycle and ownership guards remain; one changed click is one Undo/Redo step.
- Electron checks use isolated Xvfb through `scripts/headless-run.sh`, pinned software resources, unchanged bounds; no user-desktop launch by the agent.
- Leave changes unstaged. No staging, commits, resets, pushes, cleanup/deletion, dependency installs or publication.
- Treat existing AAC/Azure handoffs as task-scoped references per `docs/architecture/aac-azure-handoff-references.md`. This plan consumes unchanged geometry, not a new font/rendering profile. Any proposed renderer/font/clipping change requires the relevant full intake and new approval first.

## Review Focus

1. Same-colour FG/BG fragments must connect across byte owners, but hidden/unused attributes must never bridge a visible gap (Task 1).
2. A mixed FG/BG component must not partially recolour when a bright destination cannot fit, including the last-discovered BG fragment (Tasks 1/3).
3. Pointer flooring at partial-block edges must match displayed native geometry under noninteger zoom, scrolling and continuation-half clicks (Tasks 2/3).
4. Deferred Alt sampling must not accidentally become an ordinary Fill: Alt+left/right/Ctrl/Shift combinations leave artwork, Typing colours, brush and history untouched (Task 3).
5. Updated authentic expectations must account for now-fillable blocks without silently replacing literal oracles with planner output, especially unused BG on `█` (Task 4).

## Execution and file ownership

Recommend **Sol-led inline execution with one independent Sol integration review**.
Shared geometry, input ownership and history are coupled; do not dispatch them as
independent Luna tasks. A settled mechanical fixture/doc batch may use Luna/low
after contracts are fixed. Resolve actual available model IDs/variants before any
dispatch; use Sol/medium for integration/review. No reviewer helpers or redundant
per-file review waves. Scoped correction review can cover actual findings.

The user controls whether to use current `p5.1.a` or an isolated workspace; do not
create/switch a branch or worktree without resolving this at execution handoff.
Recheck branch/HEAD/status before edits. Current inspected HEAD is `984beda`;
preserve outstanding handoff-reference, Escape-backlog and design documentation.

| File | Responsibility |
| --- | --- |
| Create `app/big5/fill-surface.js` | Pure surface classification and visible component traversal. No DOM/history/renderer instance. |
| Modify `app/big5/fill-edit.js` | Strict local request capture, attribute-write preflight and candidate transaction. |
| Modify `app/big5/session.js` | Existing guarded Fill transaction and refusal diagnostics; no sampling API. |
| Modify `app/big5/{input,controller,panel}.js` | Fill-only native seed/mouse conventions, captured colour and accurate feedback/guidance. |
| Create `test/big5/fill-surface.test.js` and `test/big5/fill-pointer.test.js` | Literal topology and pointer/modifier tests. |
| Modify `test/big5/{fill-edit,session-fill,fill-input}.test.js` | New request shape, bright rejection, lifetime and history regressions. |
| Modify `test/electron/{fill-tests,fill-harness}.js` | Trusted native interactions, early proof, preserved authentic workflow and completion markers. |
| Modify docs only at closeout | Current artist guide, this execution checklist, design status and scoped Fill backlog outcome. Historical P4c evidence stays historical. |

No new generic tool framework, project version, native IPC command or renderer API.

## Task 1: Pure visible surfaces and atomic attribute planner

**Files:** `app/big5/fill-surface.js`, `app/big5/fill-edit.js`, new surface tests;
existing Fill planner/session/input fixture request builders only as needed to keep
the strict new request coherent. No production UI wiring yet.

**Interfaces:**

- `FillPoint = {x, y, pixelX, pixelY}`: integer physical cell plus local native
  pixel x=0..9, y=0..19. Bounds checked against the actual document.
- `findFillRegion(state, point, profile) -> null | {color, writes}` in
  `fill-surface.js`; `writes` is a deterministic array of unique physical-cell
  entries `{index, channels}`, with channels `['fg']`, `['bg']` or `['fg','bg']`.
  It describes original-state visible connectivity, not post-edit state.
- Preserve `captureFillInput(command)` and `planFill(before, request, profile)`
  exports in `fill-edit.js`, but replace the old six-field request with exactly
  `{type:'fillColor', x, y, pixelX, pixelY, color, documentEpoch, profileHash}`.
  Old `bg` requests, mixed shapes and extra fields are invalid, not defaulted.
- `planFill` retains `{snapshot, transaction, diagnostics, refused}`. Barrier
  diagnostics use `FILL_BARRIER`; impossible bright BG uses
  `FILL_BRIGHT_BACKGROUND`, each with clicked x/y. Changed/no-op diagnostics empty.

- [ ] Add literal tests for cases A–I. A minimal A fixture is one space followed by
  Big5 `A2 69`, green source index2 and destination1: space `{fg:7,bg:2}` becomes
  `{fg:7,bg:1}`; each block half `{fg:2,bg:0}` becomes `{fg:1,bg:0}`. From all three
  cell seeds assert the same complete snapshot and byte/owner/context preservation.
- [ ] Add independently pinned vertical fixture using a local synthetic profile
  extended with `a26d:'▌'` (do not expand shared test helpers or production profiles).
  Assert local x7 selects green FG, x8 selects BG, and right physical half has no
  FG coverage. Green spaces touching only its right edge cannot join its left FG.
- [ ] Pin every allowed rectangular mask with literal dimensions/edge ranges, not
  `geometricMask()` as the expected oracle. Test disconnected islands, no-wrap,
  FG=BG cross-channel joins, different-colour split halves, hidden non-block halves,
  ordinary text/triangle/unsupported Blocks-bank barriers and unused attributes.
- [ ] Run `node --test test/big5/fill-surface.test.js test/big5/fill-edit.test.js`;
  retain expected RED before product edits. New API absence/old eligibility failure
  must be the reason; prerequisite/fixture errors do not count as RED.
- [ ] Implement the surface and revised planner. Classify exact profile identities;
  consume unchanged masks. Within each cell each nonempty FG/BG rectangle is one
  node; expose internal and neighbour edges from exact shared pixel contact.
  Wholly hidden non-block units use one flat node per physical cell writing both
  channels. Unsupported visible units expose no nodes. ASCII space writes BG only.
  Traverse iteratively from the seed using original colours and bounded visited
  nodes (≤48,000); never allocate a document-sized RGBA buffer or recurse per pixel.
- [ ] Preflight all writes before mutating a candidate. A destination≥8 with any
  required BG write returns a refused unchanged snapshot/transaction null. Pin the
  regression where a large FG region reaches one BG fragment at its far edge.
  Validate/freeze captures without invoking accessors or proxy traps; reject sparse,
  extra/symbol/named, inherited and out-of-range primitive fields as applicable.
- [ ] Adapt existing Node request builders to explicit pixel seeds and `color`;
  keep prior ownership/history assertions. Tests that BG8 was invalid must now
  separately test invalid color16 and valid-but-unrepresentable bright Fill.
- [ ] Run `node --test test/big5/fill*.test.js test/big5/session-fill.test.js`;
  require no failed/cancelled tests. Save full logs and exact source identities.

## Task 2: Narrow production proof and early artist feedback

**Files:** `input.js`, `controller.js`, `panel.js`, `session.js`, pointer tests,
`fill-tests.js` and `fill-harness.js`. Only the initial left-click proof is exposed
at this checkpoint; this is an intermediate state, not the shipped feature.

**Interfaces:**

- Add `fillPointFromPointer(event, element, state) -> FillPoint | null` to
  `input.js` exports. Scale finite viewport coordinates through actual container
  bounds to native `columns*10`/`rows*20`, floor once, then derive cell/local pixel.
  Exclude native right/bottom edges; do not clamp outside clicks into artwork.
- Revised `bindInput` Fill callback receives a copied intent
  `{button, ctrlKey, shiftKey}`; `panel.captureFill(intent)` returns captured
  `{color, profileHash, allowed}`. Its controller-owned callback receives
  `(point, admitted) -> Promise<Result>` and emits Task1's exact request.
- `session.fillArtwork(request, inputAllowed)` keeps its existing local-only
  signature/guarded transaction. For refusal return `{ok:true,changed:false,
  refused:true,diagnostics}` and publish those diagnostics as benign feedback.

- [ ] Add RED pointer literals for nonzero container offsets, scroll-origin bounds,
  scale0.75/1/1.5, fractional CSS bounds, split cells, native x7/x8 and row y9/y10.
  Assert NaN/Infinity/zero-size/outside coordinates return null. Existing
  `cellFromPointer` behavior for other tools must be unchanged.
- [ ] Add a focused trusted Electron method `visibleProof()` to `fill-tests.js`
  using literal A/B/C/D fixtures and exact expected attribute changes/rendered
  pixels. The `MOEB5_FILL_PROOF=1` test-harness mode runs only that method and emits
  an explicit completion marker. This flag is test-only; add no product debug API.
- [ ] Run the proof through the configured headless command in §Verification;
  retain missing-feature RED, then wire native seed/left FG and Task1's planner.
  Adapt session feedback without replacing any guard. Keep current pointerup,
  blur/reset and exactly-once legacy suppression behavior.
- [ ] GREEN the proof and focused Node/session tests; capture proof screenshot(s)
  from test-owned headless windows after fonts settle. Verify runtime/config/fixture
  identities and preserve the literal fixture under ignored evidence.
- [ ] **Artist checkpoint:** provide a short normal-launch/manual fixture procedure
  for green spaces joined to `█`, split `█`, `▌` left coverage/right gap and Undo.
  Let the user launch/test; do not auto-launch on their desktop. Stop for this
  feedback before full control/geometry integration. Record observations as early
  prototype feedback, not final acceptance. A disagreement reopens only the
  relevant design decision; no speculative geometry changes or scope expansion.

## Task 3: Complete mouse controls and trust-boundary integration

**Files:** same production integration files; Fill input/session/pointer tests and
Electron tests. Start only after the early artist checkpoint supports the contract.

**Interfaces:** use Task2's copied click intent, captured destination and local
`session.fillArtwork` API. Add no sample request, callback or session API.

- [ ] Add RED tests for left FG/right BG/Ctrl+left BG, Shift black,
  ignored Alt/Meta/middle, same-colour no-op, and
  context-menu suppression confined to accepted Fill artwork interactions.
  Preserve unaffected Select/Stamp/Freehand/Colorize/shape pointer behavior.
- [ ] Add RED modifier-guard tests: Alt+left, Alt+right, Alt+Ctrl+left,
  Alt+Shift+left/right and Meta combinations must not fill or sample. Assert exact
  artwork/Typing-colour/brush/context/history/dirty/source/display/Redo preservation.
- [ ] Implement full intent routing ahead of the old non-Fill modifier filter.
  Reject Alt, Meta and unsupported buttons before side effects.
  Prevent double editing through legacy mouse compatibility; keep held-movement
  behavior and reliable missing-pointerup recovery for Fill. Do not change
  Eyedropper or add a second palette-write path.
- [ ] Add raced RED/GREEN tests: tool away/back, chooser/Settings, blocked/closed,
  composition quarantine, replaced panel/resources/document, blur/dispose, changed
  artwork before delivery and pending palette updates. Admit no stale callbacks.
  Existing Fill Save/PNG cancellation/ordering and render-failure guards remain.
- [ ] Give `FILL_BRIGHT_BACKGROUND` the design's exact message: “This region needs
  a bright background colour, which is not supported yet. Nothing was changed.”
  Barrier feedback must describe supported visible regions, not old invisible-only
  rules. Display the current operation's diagnostic, not an unrelated old entry.
- [ ] Run focused Node tests and both complete headless Fill configurations. Require
  literal state/history and actual pixels, not changed-count-only assertions.

## Task 4: Authentic regression, final matrix and scoped closeout

**Files:** Fill tests/harness, current artist guide, this plan execution notes and
relevant Fill backlog entry. No historical ledger rewrites or unrelated polish.

- [ ] Update old BG-only fixtures deliberately: use right click to preserve their
  original selected-BG intent while leaving a different FG selected. Separately
  assert new left-FG behavior; do not make both selected colours equal to mask bugs.
- [ ] Independently inspect authentic block connectivity before updating literal
  expected regions. In B5-0021's continued fixture, `A2 69` at cells1433/1434 now
  has no exposed BG: preserve that unused BG rather than asserting the old whole
  hidden-unit write. Newly connected visible blocks may enlarge old regions;
  enumerate and document expected changed cell/channels from original state.
  Never derive the expected result by calling the planner under test.
- [ ] Retain visible ordinary B5-0021 F9DD and B5-0012 A2AB triangle barriers,
  genuine two Close/reopen cycles, source-file hashes, exact editable state and
  native artwork-only PNG equality. Add real supported visible-block evidence
  from the existing fixtures where available; synthetic coverage stays labelled.
- [ ] Add a final `PASS: complete visible-colour Fill integration and authentic
  checks` marker only after every mandatory Fill phase completes. Every harness
  exception/nonzero child/timeout must fail; keep a window alive until completion
  so exit0 cannot disguise unfinished work. Preserve120s/115s bounds.
- [ ] Run the final matrix below sequentially on a stable product/test/resource
  state. Verify log hashes, source/config/font/raw identities and explicit complete
  markers. Reuse matching unaffected evidence only where project policy permits;
  rerun affected tests after any correction. Do not count missing prerequisites
  or unrelated known subset-profile bank exceptions as product GREEN.
- [ ] One independent Sol integration review of approved design/plan, actual delta,
  strict captures, independent pixel oracles and final evidence. Correct actual
  findings with regression RED/GREEN and scoped review; no automatic new agent wave.
- [ ] Update the artist guide to the exact controls/whitelist/bright refusal. Record
  automated outcomes separately from prototype feedback and final Linux desktop
  acceptance. Mark only accepted outcomes; do not check off 16-background colours,
  Escape chooser, whole P5, Windows/macOS or BBS/release approval.
- [ ] Report changed files, actual verification counts/configuration and remaining
  limits. Leave all changes unstaged; committing belongs to the user.

## Verification commands and resources

Persistent evidence root: `.superpowers/sdd/2026-10-28-visible-colour-fill/`.
Capture baseline texts/hashes before product edits, RED/GREEN logs/exit status,
actual scoped diff, all final results, completion markers and before/after source,
test, script, configuration, profile, font and authentic-resource identity maps.
Do not overwrite earlier logs; distinguish baseline, proof and final runs.

Focused Node (new filenames become available in Tasks1/2):

```bash
node --test test/big5/fill*.test.js test/big5/session-fill.test.js
```

Early proof (after test-harness mode exists):

```bash
MOEB5_FILL_PROOF=1 timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js --config app/big5/data/default-config.json
```

Final required matrix; all commands exit0 with no unexplained skip/failure:

```bash
env -u MOEB5_LOCAL_CONFIG npm run test:big5
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js
npm run test:big5-all
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-settings -- --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-colorize
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-colorize-authentic
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/eyedropper-harness.js --config app/big5/data/default-config.json
git diff --check
```

`test:big5-all` is already bounded as three sequential240s stages; an outer tool
budget may cover their sum but must not increase any individual stage. Its shared
input/selection/Stamp/Freehand/workflow coverage does not replace explicit Fill.
Node covers retained Line/Rectangle/Ellipse session/input invariants; add focused
Electron shape checks if the actual delta changes their shared routing behavior.
Do not rerun the unrelated six-stage local subset bank matrix.

Expected resource identities (recheck rather than assume):

- Shipped config SHA-256 `91eb2e14cf37ef50da0f62b14bb1b1a17356220e3b140bb6060fcfae1d005792`,
  full-UAO profile `c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`.
- Wrapper local config `.local-corpus/moebius-experiment/profile-v1/config.json`,
  SHA-256 `182228fc0dbaaaaf6fb5647c08f9470002c381abbcc42bba9ecaf169167ccd5a`,
  subset profile `d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`.
- UMing face0 font SHA-256 `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`;
  runtime `linux-electron-28.0.0-chrome-120.0.6099.56-software`, unchanged palette.
- Authentic B5-0021/B5-0012 paths resolved from the existing local intake manifest;
  originals unchanged. No assets copied into public source or acquired.

## Plan self-review and handoff

- [x] Spec coverage: supported surfaces/controls/colour constraints → Tasks1–3;
  examples A–I → Tasks1/2; preservation/history/lifecycle → Tasks2–4; authentic
  save/reopen/PNG and documentation → Task4; deferred features remain excluded.
- [x] Interfaces match: cell-local pixel seed, `color` destination, diagnostics
  and session/controller capture use the same fields. No sampling API remains.
- [x] Five review-focus risks each have owning test steps; literal geometry,
  late bright-BG refusal, ignored Alt combinations and authentic unused attributes are explicit.
- [x] No production dependencies, global colour expansion, automatic Git actions
  or task-by-task approval loops. The early artist checkpoint is deliberate.
- [ ] User reviews implementation plan, chooses execution method and workspace.
- [ ] Execute approved tasks to the early artist checkpoint, then continue after
  its feedback or stop at a genuine blocker/new semantic decision.
