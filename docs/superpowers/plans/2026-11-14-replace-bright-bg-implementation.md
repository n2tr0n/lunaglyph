# Replace conversion and bright BG selection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for Sol-owned integration; superpowers:subagent-driven-development applies to any separately dispatched isolated task. Track progress with checkbox steps and a task-specific execution ledger. Project delegation, human-feedback and no-Git-write rules override generic skill defaults.

**Goal:** Keep bright Replace results where safe block conversion can represent them, darken only necessary fragments, and enable Moebius-style bright BG palette choices without real bright document backgrounds.

**Architecture:** Separate raw palette selection from canonical document attributes in one small pure module; resolve each consumer explicitly. Replace gets a source-anchored per-pair solver and immutable cumulative work handle, reusing the existing queued freehand lifecycle and paired renderer. No cell, project or clipboard format expansion.

**Tech Stack:** Existing JavaScript, Node tests, Electron28/software-rendered Linux/Xvfb; no new dependencies/assets or library/API migration.

**Spec:** [Approved revised design](2026-11-14-replace-bright-bg-revised-design.md), especially sections3–4 and acceptance examples in5. Earlier first-draft design/results are historical, not this task's behavior or verification.

**Execution tracking:** the checklists below preserve the approved task briefs;
current task status, exact outcomes, retained failures, review limits and final
desktop acceptance are tracked in the [execution ledger](2026-11-14-replace-bright-bg-execution.md).
Early Task2 examples were user-accepted (“looks good”); that is separate from
final shared-consumer acceptance, subsequently recorded as “all looks good” after
the practice sheet and five-part checklist. All changes remain unstaged/uncommitted.

## Global constraints

- Raw sidebar/Right BG selection0–15; cells retain FG0–15/BG0–7/Blink Boolean, existing `.mb5`v2 and shaped clipboard transport.
- Character creation: bright BG becomes dark counterpart plus Blink; normal BG creates nonblinking characters. Split halves resolve independently.
- BG-enabled Colorize: bright BG sets Blink; normal BG preserves existing Blink. FG-only/both-off never change BG/Blink.
- Replace: exact source0–15; destination0–15. Preserve original per-cell Blink. Conversion only for existing Half Block rectangular repertoire and bounded space pairs; protect ordinary text and every unmatched/unaddressed pixel in both phases.
- Try conversion before localized darkening. No iCE, real bright stored BG, shape Replace, new repertoire, Fill behavior change, standalone Colorize retirement, ANSI export, optional IME or platform/BBS/release claims.
- Work in requested checkout; preserve existing user work. Starting inspection: `p5.1.a`, HEAD `6724b92`; only approved revised design untracked. Recheck before execution. No staging, commits, pushes, checkout/reset or automatic cleanup.
- All Electron checks use isolated `scripts/headless-run.sh`, pinned resources and existing120s native/240s core limits. Missing prerequisites block verification; do not weaken assertions or increase timeouts blindly.
- Sol owns solver, shared integration, history, clipboard boundaries and review coordination. A narrowly scoped Task1 helper may go to latest resolved Luna/medium. Resolve exact model IDs/variants before dispatch; no helper/reviewer dispatch by implementers.

## Review Focus

1. A bright BG selected in Replace must remain the bright source, never a coerced dark source or a Blink instruction (Tasks1–3).
2. Re-entering a pair after it converted must use gesture-start matches and all accumulated targets; path order, duplicates and128-target chunking must not change final output (Task2).
3. A helper/partner may change encoding, but not its unselected visible/hidden pixels or Blink; text/odd owners/row edges cannot be consumed (Task2).
4. A bright palette choice must not leak Blink into FG-only Colorize, Delete/overlap cleanup/paste padding, internal clipboard paste, Fill or Half Block (Tasks1,3).
5. Raster failure, mode/modal/resource changes and delayed native file actions must retain only the published/admitted prefix, one history step and correct pair phases/summary; no stale callbacks (Tasks2,4).

## File map and interfaces

**Task1 — pure intent boundary:** create `app/big5/colour-selection.js` and `test/big5/colour-selection.test.js`.

**Task2 — Replace core and narrow production slice:** create `app/big5/replace-pair.js`, `replace-work.js`; modify `replace-command.js`, `replace-edit.js`, `session-freehand.js`, `notification-catalog.js`; test `test/big5/replace-pair.test.js`, `replace-work.test.js`, existing `replace-command.test.js`, `replace-edit.test.js`, `session-replace.test.js`; update `test/electron/draw-replace-process-tests.js`, `draw-replace-race-checks.js`; create `test/electron/replace-conversion-feedback-harness.js` for concrete early examples.

**Task3 — palette/creation/colour consumers:** modify `app/big5/typing-palette.js`, `draw-bar-view.js`, `panel.js`, `session.js`, `drawing-attributes.js`, `freehand-command.js`, `line-command.js`, `stamp-input.js`, `input.js`, `stroke-edit.js`, `operations.js`, `text-edit.js`, `row-edit.js`, `colorize-command.js`, `colorize-edit.js`, `clipboard-codec.js`, `session-selection.js` as specified below. `controller.js` changes only if additional forwarding is necessary. No renderer/model/schema modification. Add `test/big5/bright-bg-consumers.test.js` and `test/electron/bright-bg-process-tests.js`; extend existing affected operation/text/clipboard/drawing/Colorize tests.

**Task4 — final integration evidence:** extend `test/electron/draw-replace-authentic-workflow-harness.js` and affected native tests; create an execution ledger next to this plan. Update `docs/final-polish.md` and first-draft Replace docs only with explicit supersession/outcome links, preserving historical evidence.

Raw selection is `{fg,bg}` with both integer0–15. Canonical cell attributes are `{fg,bg,blink}` with BG0–7. Never interchange these shapes implicitly. The code plan below makes the conversion names explicit.

### Task 1: Pure palette-intent conversion contract

**Produces** in `colour-selection.js`:
- `captureColourSelection(value) -> frozen {fg,bg}`: exact own data fields;0–15 integer values, no proxies/accessors/extras.
- `characterAttrs(selection) -> frozen {fg,bg,blink}`: `bg = selection.bg % 8`, `blink = selection.bg >= 8`.
- `colorizeAttrs(selection, previousBlink) -> frozen {fg,bg,blink}`: `blink = previousBlink || selection.bg >= 8`; validate previousBlink Boolean. Caller uses resulting Blink only when painting BG.
- `cleanupAttrs(selection) -> frozen {fg,bg,blink:false}`: normalized colours, never Blink.
- `previewColours(attrs) -> frozen {fg,bg}`: project already canonical attributes to renderer's existing strict two-colour preview shape; do not overload renderGlyph with raw selection or Blink fields.

- [ ] Write `colour-selection.test.js` using literal outcomes: `{fg:14,bg:12}` → Character `{fg:14,bg:4,blink:true}`, cleanup `{fg:14,bg:4,blink:false}`; normal BG4 → Character false; Colorize BG4 preserves true/false, BG12 sets true; preview returns only FG/BG. Exercise all16 choices, detached/frozen values, invalid negative/16/fractional values, symbols/accessors/proxies without evaluation.
- [ ] Run `node --test test/big5/colour-selection.test.js`; require witnessed missing-feature RED, log under `/tmp/opencode/replace-bright-bg-2026-11-14/task1/`.
- [ ] Implement only this pure boundary and rerun the same command to zero failures/skips. Do not wire callers or change current palette UI in this task. Leave unstaged.

### Task 2: Source-anchored Replace solver and early artist slice

**Consumes:** unchanged document/profile/geometry contracts; existing `halfBlockRepertoire`, `locateHalfBlockPair`, `halfBlockPairPixels`. Do not modify the accepted Half Block solver to make it a Replace solver.

**Produces:**
- `solveReplacePair({sourceCells,owner,targets,from,to,profile})` in `replace-pair.js`, where sourceCells is the original two-cell pair, targets is unique addressed physical offsets0/1, and result is frozen `{cells, darkenedOffsets, converted}`. Include direct substitution as a candidate; use the approved existing rectangular repertoire and masks for alternative candidates.
- `createReplaceWork(before,{from,to},profile) -> opaque frozen handle`, `planReplaceWorkBatch(work,targets) -> {work,snapshot,transaction,diagnostics:[],skipped:[],summary}` in `replace-work.js`. `summary` is frozen `{darkenedCells,convertedPairs}`: distinct original physical positions darkened in either phase; convertedPairs counts representation changes. A handle is backed by a private WeakMap, as in Half Block work. Keep source immutable and do not advance published work until raster succeeds.
- Preserve `planReplaceBatch(before,{from,to,targets},profile)` as a one-shot wrapper around new work. It keeps its existing result shape and may add `summary`. Existing begin/extend/endReplace identity fields and128-target bound stay; widen only source from0–7 to0–15.

- [ ] Write strict source-range tests: source12 matches FG12, never FG4+Blink; old source1/FG9 distinction stays. Pin explicit full snapshots/colour tiles for BG4 space → bright12 on a two-space pair (visible bright12, helper unchanged, no new Blink) and protected A BG4 →12 (same A, BG4 fallback).
- [ ] Write pair tests with independently authored mask/pixel oracles: one physical half only; both halves; partial block choosing another shape; localized BG-only darkening; all four original Blink combinations with independent visible/hidden replacement masks; unselected opposite half/helper unchanged in both phases; original aliases retained on ties; odd existing owner; spaces blocked by text, last-column/row-edge fallback, absent rectangular repertoire.
- [ ] Pin latent matching attributes: an unused FG source on a space is still directly substituted and can create history. Do not manufacture representation-only edits when `from===to` or direct substitution is a true no-op. Default unused candidate fields to valid direct-substitution attributes, preserving unrelated ones whenever possible.
- [ ] Run `node --test test/big5/replace-pair.test.js test/big5/replace-work.test.js test/big5/replace-command.test.js test/big5/replace-edit.test.js`; require genuine new behavior RED without misclassifying unrelated fixture/setup failures.
- [ ] Implement candidate constraint solving for arbitrary original fragments, not quarter-uniform painting. For each candidate mask, intersect required colours for each half's FG/BG from both original phases: unmatched/unaddressed pixels demand exact original indices; matched foreground-representable pixels demand `to`; matched pixels forced into BG demand `to % 8` when bright. Preserve original Blink flags. Reject inconsistent candidates. Rank by most requested visible pixels retained bright, original bytes, fewest attribute changes, stable byte order; only convert when this strictly improves visible brightness over direct substitution.
- [ ] Implement immutable work grouping from original owners/even-column original-space pairs; accumulate targets across batches and re-solve affected pairs from original cells, not converted cells. Invalid targets reject the entire batch before publishing work. Update cursor/selection owner references without moving the physical focus; retain all document context. Compute transaction relative to the preceding work snapshot; overall coordinator history remains base→final.
- [ ] Add replay tests comparing every permutation/chunk split of the same targets, including pair endpoints across separate128-target batches, revisit after conversion, all-grid limits and duplicate targets. Assert summary is unique-position based, not movement/candidate counts; prefixes and final snapshots are valid. Run the Task2 core command plus `test/big5/session-replace.test.js` to zero failures/skips.
- [ ] Extend `session-freehand.js` only for Replace: create work at stroke begin, plan batches through new work, publish/install result.work only after raster success. Keep the existing stroke admission/visited guards and one Undo per stroke. Add delayed/failure/end tests proving no stale work/summary, one exact full-context Undo/Redo and no-op Redo retention.
- [ ] Emit one compact `REPLACE_DARKENED` finish diagnostic when matched bright intent actually required fallback; no dialog or markers. Include only bounded count fields (`cells`, `convertedPairs`), and add catalogue wording. No summary for `from===to`/no matches. A genuine matched but unchanged dark fallback may report the limitation without creating history. Raster failure summarizes only retained prefix, never failed candidates; first failure emits no approximation summary. Preserve `REPLACE_FAILED` detail.
- [ ] Update trusted production Replace tests to assert explicit converted bytes/owners/pixels and unchanged Blink/context/history, replacing only obsolete always-dark expectations. Run `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/draw-replace-process-tests.js` under local and shipped configs; retain exact markers and gated-race coverage.
- [ ] Create the early feedback harness using production startup/controls and trusted input: small editable copies of (a) two dark-blue spaces → bright blue, (b) supported two-colour block convertible to retain bright, (c) protected ordinary A requiring dark fallback. Use literal expected state/visible+hidden pixel checks, exact Undo/Redo and safe Save/PNG. No external assets or different renderer. Run it under the same120s headless wrapper.
- [ ] Present these three concrete examples to the user on a normal launch (or a permitted visual artifact from the tested slice) and record feedback **before Task3 broad integration**. This is a deliberate artist-feedback gate from the approved spec, not final acceptance. Stop only for that gate or a genuine blocker; do not ask to proceed between other tasks. If the outcome requires different semantics, amend the design before coding them.

### Task 3: Bright BG palette and every shared consumer

**Consumes:** Task1 helpers; Task2 Replace now accepts source0–15. **Produces:** enabled16-BG selection with canonical per-consumer behavior and no document/schema changes.

- [ ] Add `bright-bg-consumers.test.js` and native `bright-bg-process-tests.js` tests before changes. Pin raw `{fg:14,bg:12}` retained in transient selection with inert artwork/history, then A drawn/typed/stamped with BG4/Blinktrue; normal BG4 creation clears Blink on new characters; independent split-left/right selections. Native RED must come from unavailable bright selection/ignored creation Blink, not missing resources.
- [ ] Extend `captureDrawingAttrs` to canonical `{fg,bg,blink}` records: accept existing exact FG/BG pairs with defaultfalse or exact FG/BG/Blink triples, validate Boolean/strict keys and BG0–7. Existing `uniformDrawingAttrs(fg,bg,width)` remains canonical low-BG/defaultfalse; it does not start accepting raw bright backgrounds. Legacy begin/stamp/shape FG/BG command alternatives remain canonical0–7; live bright creation uses the explicit canonical attrs route. This avoids changing the meaning of unrelated low-level callers.
- [ ] Enable raw BG0–15 in `typing-palette.js` and drawing-bar Right BG popup, including tooltips/hints; retain layout and input gestures. `session.js:setTypingColors` captures/detaches `{type,fg,bg}` synchronously using strict descriptors and Task1 selection validation; keep raw values in transient typingColors. Do not normalize globally or write the raw bright BG into document cells.
- [ ] In `panel.js`, resolve each drawing selection/Right half through `characterAttrs` before `captureDrawingAttrs`. Project canonical attrs with `previewColours` for all glyph previews (draw bar, chooser drawing previews); keep current static actual dark-BG appearance and no preview clock. Right is raw selection, not a document-attribute record. `input.js`, freehand/shape/stamp capture forward canonical attrs including Blink without coercing/re-reading them.
- [ ] In `stroke-edit.js` and explicit character creation in `operations.js`, honor validated optional canonical Blink/defaultfalse on the newly authored character only. Preserve existing non-Blink cleanup spaces; untouched source cells retain flags. `session.js:stampEncoded` must pass canonical attrs intact rather than recreate two-field attrs and drop Blink.
- [ ] In `text-edit.js`, selected FG/BG are raw palette intent0–15; resolve authored tokens through `characterAttrs`, pass normalized BG and explicit optional Blink into `row-edit.js`. Extend row-edit's canonical optional Boolean/defaultfalse for inserted/overwritten units only. Preserve Delete/edge/overlap/shift cleanup non-Blink semantics and existing colours. Never route optional IME or CP437 into this work.
- [ ] In external-text `clipboard-codec.js:decodeClipboard`, resolve the raw selected pair through `characterAttrs` for actual text tokens. Padding spaces use `cleanupAttrs`. Internal typed/HTML artwork transport still ignores palette and preserves its stored0–7/Blink attributes exactly; do not change envelope/schema or weaken malformed-envelope rejection. `session-selection.js` forwards captured transient selection as raw input only to the external-text branch.
- [ ] Let Colorize command/brush FG/BG and Right records be raw selections0–15, captured by Task1 helper instead of canonical drawing-attrs capture (including `line-command.js` Right path). In `colorize-edit.js`, enabled FG paints FG; enabled BG uses `colorizeAttrs(selection,cell.blink)` for BG/Blink. Normal BG preserves old Blink; FG-only and both-off preserve it. Keep existing Draw physical/owner-aware and shape whole-owner targeting unchanged.
- [ ] Leave Half Block/Fill/Blink meanings intact: Half Block capture receives raw selected BG0–15 as its paint colour; Fill reads only FG; explicit Blink ignores palette. Independent Apply selectors stay0–7. Eyedropper samples actual stored colours and does not encode Blink into BG8–15. Add explicit tests for these boundaries, including sampling a blinking dark-BG half while Replace is the return tool.
- [ ] Pin all Review Focus leakage cases: FG-only/both-off Colorize with BG12; normal BG painting retaining true/false; character overlap leftover spaces; Delete and insert-edge padding; external text plus padded rows; internal block paste with conflicting bright selection; Fill and Half Block with bright BG selected. Preserve bytes, aliases, independent half flags and exact contextual history.
- [ ] Run `node --test test/big5/colour-selection.test.js test/big5/bright-bg-consumers.test.js test/big5/drawing-attributes.test.js test/big5/colorize-command.test.js test/big5/colorize-edit.test.js test/big5/session-colorize.test.js test/big5/session-replace.test.js` and the existing text/row/stamp/clipboard test files affected by these edits. Require zero failures and no silently dropped scenarios; record exact commands in ledger.
- [ ] Run `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/bright-bg-process-tests.js` under both configs. Verify actual trusted palette/Right selection, typing/bank/Draw/all character shapes, Colorize channel rules, bright-source Replace, no iCE-looking preview, inert selection, captured colour changes and modal/geometry/document/resource retirement. Correct only assertions deliberately superseded by approved behavior.

### Task 4: Combined authentic workflow, independent review and final evidence

- [ ] Extend the authentic Replace harness for both retained originals B5-0021/B5-0012, local and shipped profiles: real conversion and protected-text fallback, actual bright-source selection, mixed left/right original Blink, untouched partner/helper pixels, full-context Undo/Redo. Use independent literal pixel/state oracles, never the new solver as expected output. Hash originals before/after; keep private sources local.
- [ ] Add ordinary bright-BG character creation followed by Replace in the same workflow; Replace never adds/removes flags, while subsequent Colorize follows the approved channel rules. Include internal artwork copy/paste, external plain text creation/padding, true `.mb5` Save/Close/reopen/continued editing and static visible-phase PNG from both displayed phases. Reopen must preserve document attrs, not raw palette state or Undo history.
- [ ] Obtain independent explicitly resolved Sol/medium review of the whole unstaged/untracked delta against this spec, focused on both-phase constraints, latent attributes, pair/source/work ownership, clipboard intent boundaries and no iCE/storage expansion. Reviewer does not dispatch helpers or write Git. Fix findings test-first and rerun affected checks.
- [ ] Run public `env -u MOEB5_LOCAL_CONFIG npm run test:big5`; configured `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5`; then the existing `npm run test:big5-all` aggregate (its tracked240s per-stage limits) and `npm run test:big5-banks -- --config app/big5/data/default-config.json` under the headless wrapper. Record full exits/pass/skip counts; mandatory authentic stages cannot skip.
- [ ] Run both new native drivers, early-feedback harness and revised authentic harness under both configs; run the previous24-mode affected native matrix from the first-draft execution record, plus notifications. The old24 log results are not reusable evidence after shared palette/creation changes. Include Select/Text typing/editing, clipboard/selection and all three shape-bar paths through the aggregate and dedicated drivers where not already exercised.
- [ ] Native invocation template: `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/<driver>.js`; Fill/Split/Eyedropper checked parent drivers use `node`. **Execution-discovered correction:** the wrapper unconditionally supplies the local config. For a shipped driver reading that variable use `bash scripts/headless-run.sh env MOEB5_LOCAL_CONFIG=/home/me/repo/moeB5ius/app/big5/data/default-config.json node_modules/.bin/electron ...` (or its supported explicit `--config`), not an environment assignment outside the wrapper. Require the driver's effective profile identity to match the intended run. `DRAW_COLORIZE_CONFIG` has separate routing; Draw/Eyedropper bar drivers use fixed shipped config. Run sequential native processes with explicit completion checks and do not mislabel these routes.
- [ ] Pin configs `.local-corpus/moebius-experiment/profile-v1/config.json` (profile `d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`) and `app/big5/data/default-config.json` (`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`), font `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, face0/10×20/software Electron28/Chrome120. Recheck identities; no silent resource substitution.
- [ ] Retain full logs, exact argv/env/exits/counts/markers and before/after source/test/config/mapping/font/original hashes under `/tmp/opencode/replace-bright-bg-2026-11-14/`; record source identity for each evidence state. Rerun affected checks after any code/test correction; never relabel setup failures or first-draft green counts as new behavior evidence.
- [ ] Run JavaScript syntax checks for changed/new files, `git diff --check`, Markdown link/whitespace checks and read-only Git inspection. Update ledger/P5 status and explicitly supersede first-draft behavior without rewriting its historical results. Leave everything unstaged.
- [ ] Request final normal-launch Linux desktop checks after automation: bright fill conversion and localized dark fallback, protected ordinary text, bright-source Replace/no introduced Blink, Moebius-style character/Right BG drawing, Colorize channel rules, whole-stroke Undo/Redo, true editable reopen/continued editing and PNG. Record user report separately; early Task2 feedback is not final acceptance.

## Self-review and execution gate

- [x] Spec section3 maps to Tasks1/3; section4 to Task2; section5 examples to early Task2 and combined Task4; verification/scope to Task4/global constraints.
- [x] Raw `{fg,bg}` selection and canonical `{fg,bg,blink}` remain distinct. Legacy canonical command alternatives stay0–7; selection-only commands widen explicitly. No schema/renderer widening.
- [x] Source-anchored work and both-phase masks specified, with arbitrary fragments rather than quarter-mask reuse. Caller publishes work only after successful raster.
- [x] Review Focus cases assigned to concrete tests, including latent edits/no-op distinction, helper representation and cleanup/clipboard leakage.
- [x] Early human feedback gate precedes broad consumer integration; no per-task permission prompts otherwise. No Git writes/dependencies/assets authorized.
- [x] User reviewed implementation plan and approved Sol-led execution with isolated Luna delegation.

Recommended execution: Sol-led inline integration with independent Sol review;
delegate only Task1's settled isolated helper/test contract to latest resolved
Luna/medium if useful. Both creation/palette consumers and the Replace solver are
coupled cross-layer work assigned to Sol upfront. Preserve the repository's model
resolution/effort rules and use separate narrow briefs if delegating.
