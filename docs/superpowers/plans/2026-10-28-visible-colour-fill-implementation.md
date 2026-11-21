# Visible-colour Fill Implementation Plan

**Current disposition — accepted and closed for now (2026-10-30).** The user
explicitly accepted the current implemented Fill feature after the preservation
correction. See the [acceptance record](2026-10-30-fill-colour-preservation-checkpoint.md).
Historical incomplete steps below remain truthful records of unimplemented or
unrun work; they are deferred, not instructions to resume automatically. No further
Fill changes, Git actions, platform/BBS claims or publication are authorized here.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for the recommended Sol-led execution, or superpowers:subagent-driven-development if the user selects that method. Steps use checkbox (`- [ ]`) syntax for tracking. Project Git and task-efficiency rules override generic commit/per-task-agent defaults.

**Goal:** Fill connected visible colours across spaces and supported Big5 block fragments, preserving encoded identities except for necessary exact ASCII-space/full-block conversions and never changing unrelated artwork pixels.

**Architecture:** A pure attribute-region graph uses existing binary block geometry and physical-cell colours. The planner preflights the whole connected component, preferring attribute-only changes; approved bright-space conversions use deterministic same-row space pairing and a full-block representation. Existing render-before-commit session/history and Fill-specific point/control boundaries remain. Alt colour sampling is explicitly deferred.

**Tech Stack:** Existing JavaScript/CommonJS, Node test runner, Electron 28/Chrome 120 software rendering and authenticated Xvfb wrapper; no dependencies or third-party assets added.

**Spec:** [Approved visible-colour Fill design](2026-10-28-visible-colour-fill-design.md), especially §§4–7 and cases A–I, as superseded for bright conversion by the [approved representation amendment](2026-10-28-bright-fill-conversion-design.md). The amendment takes precedence over the old no-byte-change/blanket bright-refusal clauses.

**Status:** User approved reduced-plan execution (“proceed with the plan”). Sol-led inline execution in existing `p5.1.a`, starting clean user-created HEAD `28b5afd`. Task1 complete; Task2 automated production proof verified, **awaiting mandatory early artist feedback** before Tasks3/4. See the [checkpoint](2026-10-28-visible-colour-fill-checkpoint.md). Changes stay unstaged; full-feature verification/review/acceptance remain pending.

**Checkpoint feedback:** the user needs bright Fill without iCE, as in Moebius.
The user approved the written [space/full-block conversion amendment](2026-10-28-bright-fill-conversion-design.md).
It deliberately changes the old byte-preservation/blanket bright-refusal contract;
do not continue with that outdated acceptance target or silently edit the model
to accept bright BG. The user approved inserted Task2a and its automated proof is
now verified; **updated early artist feedback remains pending**. Keep the selected
Sol-led/current-checkout method. No other task is reopened.

## Approved bounded revision — 2026-10-29 (takes precedence below)

**Latest approved representability policy:** colour every safely representable
part and leave impossible cells unchanged, with a skipped-cell notice. This
supersedes all-or-nothing refusal for unmatched spaces/hidden-nonspace bright BG
below. DP priority: maximum selected-cell coverage, minimum blank helpers,
lexicographically earliest pair starts. Both cells of selected partials remain
mandatory. Skip all channels on an unrepresentable hidden nonspace physical cell.
No-change/skipped-only result has no transaction or refusal; retain history/Redo/
checkpoint. Changed result still uses atomic render/guard/history commit. Publish
local Fill feedback only after that succeeds, keeping text-history diagnostic
admission unchanged. Missing full-block resource errors remain explicit refusals.

- [x] New RED tests6/6 fail old policy; GREEN local safe-skip and exact userfile.
- [x] Deliberate old refusal-oracle migration with protected-cell assertions.
- [x] Focused59/59; public1013 passed/one optional skip; configured exact-userfile
  pointer proof, protected text/skipped spaces, grey blocks, notice, Undo/Redo,
  genuine save/reopen/PNG and continued edit; original file hash unchanged.
- [x] Independent scoped Sol/medium review: no findings, own focused59/59.
- [ ] User desktop feedback on same `visible-fill-demo2.mb5` after restart.

**Subsequent approved boundary fix:** after reproducing grey half-block Fill
refusal at odd columns, the user explicitly approved re-pairing across selected
spaces and the partial blocks already scheduled for whole-glyph replacement.
For bright destinations, both physical cells of every such partial are mandatory
in the same-row matching run, even if only one original fragment was touched.
New pairs may cross their original character boundaries; they may not move pixels,
leave an old continuation stranded, consume unselected glyphs or change unrelated
helper pixels. Normal-colour partial replacement stays at original ownership.
Original-state connectivity and atomic preflight remain unchanged. Existing full
blocks/aliases, hidden-nonspace units and unselected partials are not new helpers.
Cursor owners and physical selected halves normalize to the new pairs; Undo
restores original bytes, split attributes, ownership and full editor context.

- [x] RED→GREEN odd/even placements for all14, row edges, adjacent partials,
  necessary helper pixels, protected glyphs, disconnected islands and context/history.
- [x] Focused52/52; public1006 passed/one optional skip; actual-pointer configured
  odd/even grey-block proof with save/reopen, PNG and continued editing.
- [x] Independent scoped Sol/medium review: no findings, own focused52/52.
- [ ] Desktop feedback on the boundary fix.

The user approved whole-glyph replacement for these 14 two-cell partial blocks:
`▁ ▂ ▃ ▄ ▅ ▆ ▇` and `▏ ▎ ▍ ▌ ▋ ▊ ▉`. A changed Fill touching any
original visible fragment replaces the entire glyph with exact-profile `█`, both
foregrounds set to the destination. Retain now-hidden original backgrounds.
This intentionally overwrites its other visible colour, for normal and bright
destinations alike. Same-source-colour clicks remain no-ops. Original-state
connectivity stays authoritative; do not traverse replacements into new islands.

This supersedes earlier partial-colour/byte preservation and partial-BG refusal.
Solid blocks still use per-fragment edits and retain their bytes. Thin edges
`▔ ▕`, visible text, lines, frames and triangles remain barriers. Existing
hidden-nonblock behavior is unchanged. Preflight full-block availability and
bright-space pairing before any edits; isolated spaces lacking a legal blank
partner still refuse atomically. No geometry/font/model/storage/IME/iCE changes.

- [x] RED→GREEN all14/split attributes/both cells and FG/BG seeds, ordinary/bright,
  original connectivity, exclusions, missing block and exact session Undo/Redo.
- [x] Update superseded partial-preservation/refusal expectations deliberately.
- [x] Final focused/public/configured production proof for this revised state.
- [x] Scoped independent review and revised partial demo prepared for artist feedback.
- [ ] User feedback on revised whole-partial/black-background interaction.

Remaining controls and full authentic matrix are not completed by this revision.
Earlier Task2a verification is historical for changed code.

## Global Constraints

- Preserve encoded bytes/aliases, owner relationships, layout, source retention, rendering metadata and unrelated attributes, except for approved Task2a space-pair conversions and their required cursor/selected-half normalization. Never change unselected artwork pixels.
- Initial supported geometric blocks: U+2581..U+258F, when present as exact byte identities in the active profile and using the existing geometric rendering path.
- Native cells remain 10×20; Big5 spans 20×20. `▌` covers x=0..7; `▄` covers y=10..19. Do not change `geometry.js`, renderer geometry, fonts, mappings or the model/project schema.
- Use four-way adjacency; no diagonal connection, row wrapping, tolerance, font-outline fill or arbitrary shape synthesis/replacement. Only Task2a may replace exact ASCII-space pairs with a supported full block.
- Destinations8–15 may use existing FG writes or Task2a exact space conversions. Otherwise refuse the whole click, preserving Redo/checkpoint/display. All stored BG values remain0–7.
- Alt colour sampling, Escape chooser, triangles/frames/shading support, iCE/blink interpretation, 16-background-colour implementation and ANSI export remain outside scope.
- Existing selection/clipboard, busy/input/modal, render-failure, lifecycle and ownership guards remain; one changed click is one Undo/Redo step.
- Electron checks use isolated Xvfb through `scripts/headless-run.sh`, pinned software resources, unchanged bounds; no user-desktop launch by the agent.
- Leave changes unstaged. No staging, commits, resets, pushes, cleanup/deletion, dependency installs or publication.
- Treat existing AAC/Azure handoffs as task-scoped references per `docs/architecture/aac-azure-handoff-references.md`. This plan consumes unchanged geometry, not a new font/rendering profile. Any proposed renderer/font/clipping change requires the relevant full intake and new approval first.

## Review Focus

1. Same-colour FG/BG fragments must connect across byte owners, but hidden/unused attributes must never bridge a visible gap (Task 1).
2. A mixed component must not partially recolour when its final fragment or space matching is unrepresentable; helper pixels and converted cursor ownership must be exact (Tasks2a/3).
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
| Create `app/big5/fill-conversion.js` | Task2a pure minimum-helper space pairing and exact-profile full-block placements; no region discovery, renderer or generic optimizer. |
| Modify `app/big5/fill-edit.js` | Strict local request capture, attribute-write preflight and candidate transaction. |
| Modify `app/big5/session.js` | Existing guarded Fill transaction and refusal diagnostics; no sampling API. |
| Modify `app/big5/{input,controller,panel}.js` | Fill-only native seed/mouse conventions, captured colour and accurate feedback/guidance. |
| Create `test/big5/fill-surface.test.js` and `test/big5/fill-pointer.test.js` | Literal topology and pointer/modifier tests. |
| Create `test/big5/fill-conversion.test.js` | Task2a matching, helper-pixel preservation, owner/context normalization and conversion refusal literals. |
| Modify `test/big5/{fill-edit,session-fill,fill-input}.test.js` | New request shape, bright rejection, lifetime and history regressions. |
| Modify `test/electron/{fill-tests,fill-harness}.js` | Trusted native interactions, early proof, preserved authentic workflow and completion markers. |
| Modify docs only at closeout | Current artist guide, this execution checklist, design status and scoped Fill backlog outcome. Historical P4c evidence stays historical. |

No new generic tool framework, project version, native IPC command or renderer API.

## Task 1: Pure visible surfaces and atomic attribute planner

**Files:** `app/big5/fill-surface.js`, `app/big5/fill-edit.js`, new surface tests;
existing Fill planner/session/input fixture request builders only as needed to keep
the strict new request coherent. No production UI wiring yet.

**Historical checkpoint:** completed Task1 steps below describe the first prototype.
Task2a deliberately replaces its space-related bright-refusal expectation; keep
old RED/GREEN evidence historical and add new conversion regressions.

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

- [x] Add literal tests for cases A–I. A minimal A fixture is one space followed by
  Big5 `A2 69`, green source index2 and destination1: space `{fg:7,bg:2}` becomes
  `{fg:7,bg:1}`; each block half `{fg:2,bg:0}` becomes `{fg:1,bg:0}`. From all three
  cell seeds assert the same complete snapshot and byte/owner/context preservation.
- [x] Add independently pinned vertical fixture using a local synthetic profile
  extended with `a26d:'▌'` (do not expand shared test helpers or production profiles).
  Assert local x7 selects green FG, x8 selects BG, and right physical half has no
  FG coverage. Green spaces touching only its right edge cannot join its left FG.
- [x] Pin every allowed rectangular mask with literal dimensions/edge ranges, not
  `geometricMask()` as the expected oracle. Test disconnected islands, no-wrap,
  FG=BG cross-channel joins, different-colour split halves, hidden non-block halves,
  ordinary text/triangle/unsupported Blocks-bank barriers and unused attributes.
- [x] Run `node --test test/big5/fill-surface.test.js test/big5/fill-edit.test.js`;
  retain expected RED before product edits. New API absence/old eligibility failure
  must be the reason; prerequisite/fixture errors do not count as RED.
- [x] Implement the surface and revised planner. Classify exact profile identities;
  consume unchanged masks. Within each cell each nonempty FG/BG rectangle is one
  node; expose internal and neighbour edges from exact shared pixel contact.
  Wholly hidden non-block units use one flat node per physical cell writing both
  channels. Unsupported visible units expose no nodes. ASCII space writes BG only.
  Traverse iteratively from the seed using original colours and bounded visited
  nodes (≤48,000); never allocate a document-sized RGBA buffer or recurse per pixel.
- [x] Preflight all writes before mutating a candidate. A destination≥8 with any
  required BG write returns a refused unchanged snapshot/transaction null. Pin the
  regression where a large FG region reaches one BG fragment at its far edge.
  Validate/freeze captures without invoking accessors or proxy traps; reject sparse,
  extra/symbol/named, inherited and out-of-range primitive fields as applicable.
- [x] Adapt existing Node request builders to explicit pixel seeds and `color`;
  keep prior ownership/history assertions. Tests that BG8 was invalid must now
  separately test invalid color16 and valid-but-unrepresentable bright Fill.
- [x] Run `node --test test/big5/fill*.test.js test/big5/session-fill.test.js`;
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

- [x] Add RED pointer literals for nonzero container offsets, scroll-origin bounds,
  scale0.75/1/1.5, fractional CSS bounds, split cells, native x7/x8 and row y9/y10.
  Assert NaN/Infinity/zero-size/outside coordinates return null. Existing
  `cellFromPointer` behavior for other tools must be unchanged.
- [x] Add a focused trusted Electron method `visibleProof()` to `fill-tests.js`
  using literal A/B/C/D fixtures and exact expected attribute changes/rendered
  pixels. The `MOEB5_FILL_PROOF=1` test-harness mode runs only that method and emits
  an explicit completion marker. This flag is test-only; add no product debug API.
- [x] Run the proof through the configured headless command in §Verification;
  retain missing-feature RED, then wire native seed/left FG and Task1's planner.
  Adapt session feedback without replacing any guard. Keep current pointerup,
  blur/reset and exactly-once legacy suppression behavior.
- [x] GREEN the proof and focused Node/session tests; capture proof screenshot(s)
  from test-owned headless windows after fonts settle. Verify runtime/config/fixture
  identities and preserve the literal fixture under ignored evidence.
- [ ] **Artist checkpoint:** provide a short normal-launch/manual fixture procedure
  for green spaces joined to `█`, split `█`, `▌` left coverage/right gap and Undo.
  Let the user launch/test; do not auto-launch on their desktop. Stop for this
  feedback before full control/geometry integration. Record observations as early
  prototype feedback, not final acceptance. A disagreement reopens only the
  relevant design decision; no speculative geometry changes or scope expansion.

## Task 2a: Bright space conversion without iCE

**Status:** Task2a implementation steps approved by the user (“proceed”); pure
conversion and production proof verified. Awaiting updated early artist feedback.
Insert this task before resuming the artist checkpoint and Tasks3/4. Do not rebuild
the region graph or re-execute completed Tasks1/2 from scratch.

**Files:** create `app/big5/fill-conversion.js` and
`test/big5/fill-conversion.test.js`; modify `fill-edit.js`, current refusal mapping
in `controller.js`, Fill Node/session tests and `test/electron/fill-tests.js`.
Reuse the current proof harness/mode, exact renderer and evidence root. No renderer,
model, storage, palette or unrelated tool changes.

**Interfaces:**

- `planSpaceFillConversions(state, region, color, profile)` consumes the original
  validated state, Task1's `{color,writes}` region and captured destination.
  Returns frozen `{pairs, refused}`. Each pair is
  `{owner, bytes, attrs:[{fg,bg},{fg,bg}]}`; `owner` is the left flat index.
  `refused` is null, `FILL_NOT_REPRESENTABLE`, or `FILL_BLOCK_UNAVAILABLE`;
  any refusal has `pairs:[]`. This internal helper does not mutate/freeze inputs.
- Preserve `planFill`/request/result shapes. Convert a helper refusal into its
  current-operation x/y diagnostic. Add no native route, callback or schema.
- Existing `FILL_BRIGHT_BACKGROUND` prototype refusal is superseded. Refusals now
  distinguish unsupported representation from missing exact-profile full block.

- [x] **RED literals:** two adjacent green spaces to destination10 become one
  full-block pair with FG10/10 and original BG2/2; no bright BG or lost source.
  A selected space next to unselected blue space uses FG10/4 and original BG2/4.
  On normal destination1, the same space inputs retain byte32 and their old FGs.
  An already matching destination produces no transaction or normalization.
- [x] **RED matching:** only-left helper, only-right helper, col0/79, final row,
  three selected spaces with one helper, two selected adjacent spaces choosing no
  helpers over two separate helpers, and equal-cost alternatives choosing the
  lexicographically smallest sorted starting columns. A three-space run with
  targets at both ends and no outside helpers must refuse rather than overlap.
  Pin existing Big5 continuations, hidden nonspace and visible letters as forbidden
  partners; no wrap/shift, existing-unit split or seed-order dependence.
- [x] **RED context/atomicity:** cursor and physical selected half in either
  converted cell/helper normalize to valid owners; preserve row/preferredX.
  Exact before/after context Undo/Redo restores old bytes, unused FGs and owners.
  A late partial-block BG or hidden-nonspace BG requirement rejects all proposed
  space pairs/FG changes. No partial publication, dirty/Redo/checkpoint change.
  A profile without `█` returns `FILL_BLOCK_UNAVAILABLE`; existing `█` aliases
  on attribute-only edits retain their exact bytes.
- [x] Run `node --test test/big5/fill-conversion.test.js`; observe expected new
  conversion/matching/context failures against the prototype before product edits.
  Missing fixtures, syntax errors or illegal byte pairs are not feature RED.
- [x] Implement `planSpaceFillConversions`: preflight all bright-BG requirements
  as original independent ASCII spaces, resolve/check `encodeExact('█')`, then
  solve each maximal original-space run with bounded row DP. Skip only untargeted
  cells or take a legal adjacent pair; minimize helper count then sorted pair
  starts lexicographically. Cover every target once, never return partial pairs.
  New FG is destination for a target or original BG for a helper; keep both old BGs.
- [x] Integrate `planFill`: keep normal-colour/FG-only/no-op paths unchanged. Plan
  all conversions before cloning/writing. Apply ordinary FG writes, skip the
  bright-space BG writes, place returned pairs, normalize owner-sensitive cursor
  and selection exactly as amendment§5 specifies, then validate/freeze/return one
  transaction. Never rediscover regions from the new full blocks.
- [x] Map `FILL_NOT_REPRESENTABLE` to “This fill cannot be represented with supported
  Big5 blocks without changing other artwork. Nothing was changed.” Map
  `FILL_BLOCK_UNAVAILABLE` to “The active profile has no supported two-cell full
  block for this fill. Nothing was changed.” Do not tell the user iCE is required.
- [x] GREEN the conversion tests and
  `node --test test/big5/fill*.test.js test/big5/session-fill.test.js`. Deliberately
  revise old space-bright-refusal fixtures to conversion successes; retain the
  far-edge whole-click refusal regression using truly unrepresentable partial/
  hidden-nonspace BG content, not an ordinary ASCII space.
- [x] Extend `visibleProof()` with actual bright-left Fill on demo A, exact helper
  pixels, original existing-block bytes/BGs, normalized context and Undo/Redo.
  Keep its normal A–E cases. Replace its old A-bright-refusal assertion with
  literal conversion state; add an explicit unrepresentable partial-BG example
  with no candidate publication. Require the existing proof completion marker.
- [x] Run the §Verification proof command with a fresh
  `MOEB5_FILL_ARTIFACTS` directory, then `env -u MOEB5_LOCAL_CONFIG npm run test:big5`.
  Record full commands/exits/counts/source/config/resource identities and screenshot.
  No full final-matrix claim yet. Return the updated demo for the same early artist
  feedback checkpoint, rather than adding a second unrelated prototype track.
- [ ] After checkpoint feedback, proceed with Tasks3/4 including genuine
  converted-owner save/Close/reopen/continued edit and PNG checks, render failure
  and queued-colour/document ownership tests. One independent final Sol review
  must cover both base graph and conversion delta. No extra per-task agent waves.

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
- [ ] Retain Task2a's exact representation/missing-block refusal messages rather
  than the superseded `FILL_BRIGHT_BACKGROUND` message. Barrier feedback must
  describe supported visible regions, not old invisible-only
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
- [ ] Add converted-space owner persistence to the genuine save/Close/reopen/
  continued-edit workflow. Verify exact new byte pairs/attributes, helper pixels,
  normalized context and native PNG, while raw source bytes remain unchanged.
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
- [x] User reviews implementation plan, chooses execution method and workspace.
- [x] User reviews inserted Task2a after approving the written conversion amendment;
  preserve existing Sol-led/current-checkout selection, no re-selection loop.
- [ ] Execute approved tasks to the early artist checkpoint, then continue after
  its feedback or stop at a genuine blocker/new semantic decision.
