# Shape Replace Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement task-by-task. Steps use checkbox syntax. Repository delegation, preservation and no-Git-write rules override generic workflow defaults.

**Goal:** Enable physical-cell Replace in Line, Rectangle and Ellipse without changing accepted geometry/styles or endpoint-candidate history.

**Architecture:** Extend existing shape command capture and input modes; feed width-one shape targets to the existing Draw replacement work engine. Each preview starts fresh from the immutable gesture base, accumulates only that candidate's targets in bounded batches, renders before publication, and commits only on valid release. Keep shape cancellation, not Draw's admitted-prefix retirement.

**Tech Stack:** Existing CommonJS JavaScript, Node test runner, Electron 28 and isolated authenticated Xvfb through `scripts/headless-run.sh`; no new dependencies.

**Spec:** [Approved short design](2026-11-15-shape-replace-design.md), recorded from the user's 2026-11-15 approval. Design approval authorizes this planning, not execution of this plan.

Execution subsequently authorized by the user (“proceed”). Implementation,
independent review and final67-command matrix are recorded in the
[execution ledger](2026-11-15-shape-replace-execution.md); normal-launch Linux
acceptance is recorded separately as scoped user-reported Linux acceptance in the
ledger. The unchecked detailed steps below retain the original
planning text; execution status/evidence is authoritative in that ledger.

## Global constraints

- Work in `/home/me/repo/moeB5ius`. Planning baseline: clean `p5.1.a`, HEAD `23436d7`; recheck status, branch and log before execution and preserve all later user work.
- Do not stage, commit or push. Retain this checkout, installed dependencies, local resources and scratch evidence; no branch/worktree changes, installations or original-resource edits are needed.
- “Target physical cells only. Touching one Big5 half does not expand colour replacement to its partner.”
- “Conversion may change a shared encoding, but must preserve the untargeted half's appearance in both Blink phases. Ordinary characters retain their bytes; Blink flags remain unchanged.”
- “Preserve existing shape geometry, clipping and Rectangle/Ellipse outline/filled styles. Replace ignores selected character width.”
- “Rebuild each preview from gesture-start artwork and the current shape only”; capture source/destination at press. No accumulating previous previews or matching converted intermediate pixels.
- “Release commits one Undo step”; cancellation discards previews and stale renders. No-ops preserve dirty state and Redo. Include helper encodings and repaired cursor/selection references in history.
- Keep exact source indices0–15, destination0–15, unchanged stored BG0–7/Blink rules, safe active-profile block repertoire, phase masks, brightness ranking and necessary-darkening fallback from accepted Draw Replace.
- Disable/remember Split/Right and Colorize masks while Replace is active; retain all other modes and shape styles. No shape Colorize targeting change, obsolete control cleanup, new UI layout, storage/renderer/profile change or compatibility/release claim.
- Planning and execution evidence are distinct. Normal-launch Linux user acceptance remains a separate gate; Xvfb does not establish desktop compositor, Windows/macOS or BBS behavior.

## Review focus

1. An outline hits only a continuation cell: do not expand matching to the owner or change untargeted pixels/phase behavior (Tasks1–3).
2. A shrinking/reversed candidate removes one half of an earlier conversion pair: reconstruct from the base, including helper bytes and repaired context, with no target leakage (Task1).
3. A held or released candidate loses ownership during rasterization: prevent late publication, commit and darkening notices after tool/style/palette/modal/document changes (Tasks1–2).
4. A pair straddles target batches or an odd-origin existing block: solve against original content with cumulative targets for this candidate, independent of target order/batching (Task1).
5. No selected/available drawing glyph, same-colour source/destination, or fallback with unchanged stored BG: Replace must remain usable without glyph dependency and truly unchanged snapshots must preserve Redo (Tasks1–2).

## File map, interfaces and ownership

Production modifications:

- `app/big5/line-command.js`: add strict `mode:"replace"` capture to existing beginLine/beginRectangle/beginEllipse commands.
- `app/big5/session-line.js`: rebuild Replace candidates with existing `createReplaceWork`/`planReplaceWorkBatch`; retain render/version/history and synchronous cancellation guards.
- `app/big5/input.js`: route the three shape Replace tools, capture colours, check ownership and retire invalid candidates.
- `app/big5/tool-state.js`, `app/big5/panel.js`, `app/big5/draw-bar-view.js`: recognize/activate modes, enable buttons and broaden the existing `getReplaceChoice()` route. No new controller API.
- `app/big5/notification-catalog.js`: only add the shape producer to existing Replace notice provenance if needed; keep the existing notice contract.

Existing interfaces retained:

- `createReplaceWork(before, {from,to}, profile) -> opaque work`.
- `planReplaceWorkBatch(work, targets) -> {work,snapshot,transaction,summary,diagnostics,skipped}`; `summary` has `darkenedCells` and `convertedPairs`. Targets are dense `{x,y}` records,1–128 per call. Carry returned work between batches **within one candidate only**.
- Existing `createLineTargets`, `createRectangleTargets`, `createEllipseTargets`: pass `width:1` for Replace, current endpoints and existing `fill`; no algorithm changes.
- Existing `createLineCoordinator(...)` and `bindInput(...)` signatures unchanged. Controller already supplies `getReplaceChoice` and shape input ownership.
- Begin commands add only `mode:"replace",from,to` instead of glyph/Colorize/Blink fields; retain `type,lineId,documentEpoch,profileHash,origin` and Rectangle/Ellipse `fill`. Updates/commit/cancel stay unchanged.
- `getReplaceChoice() -> {profileHash,from,to} | null` becomes valid for Draw and all three shape Replace modes with existing usable/unit/modal guards.

New tests:

- `test/big5/shape-replace-command.test.js`: strict all-family command contract.
- `test/big5/session-shape-replace.test.js`: shared coordinator geometry, physical targets, conversion, history and race cases.
- `test/electron/shape-replace-process-tests.js`: production trusted interaction, one family per invocation.
- `test/electron/shape-replace-authentic-workflow-harness.js`: genuine authentic save/Close/reopen/continued editing and PNG, one family per invocation.

Modify existing `test/big5/replace-work.test.js` for the permanent odd-origin/batch proof; `test/electron/{draw-replace,line-bar,rectangle-bar,ellipse-bar}-process-tests.js` for deliberately superseded pending assertions. Inventory other pending-only expectations before editing; retain unrelated assertions.

Docs: update current artist guidance in `README.md`, `docs/development/artist-workflow.md` and the specific pending Replace wording in `docs/final-polish.md` if present. Create `docs/superpowers/plans/2026-11-15-shape-replace-execution.md` for execution evidence. Leave historical evidence historical.

Sol owns this coupled command/input/preview/history integration, native validation and final review coordination. Recommend inline Sol implementation plus one independent Sol whole-delta review; do not split shared lifecycle edits across implementers. Resolve current model IDs and explicit variants before any dispatch. Delegate only a genuinely isolated, settled mechanical task to Luna under AGENTS.md.

## Task 1: Strict shape Replace commands and transactional candidates

**Files:** `line-command.js`, `session-line.js`, new two Node test files, existing `replace-work.test.js`.

**Interfaces:** Produce the begin-command contract above; consume existing replacement work and shape target APIs. Keep existing session command names, line snapshot/publication and history APIs.

- [ ] Record execution BASE, existing work and source/test/config/mapping/font/authentic-resource identities in the execution ledger before product edits.
- [ ] Add all-family command tests accepting `from:0,to:15`, `from:15,to:0`, and Rectangle/Ellipse `fill:"outline"|"filled"`. Reject out-of-range/noninteger colours, missing/extra fields, mixed `bytes/attrs/right/paintFg/paintBg/blink/color`, wrong fill, getters/proxies/inherited records and malformed points without invoking getters. Mutating caller data after capture must not change the frozen captured result.
- [ ] Run `node --test test/big5/shape-replace-command.test.js`; witness unsupported-mode RED. Implement descriptor-safe colour capture in `captureCandidateCommand(command)` using existing validation patterns; rerun to pass.
- [ ] Add parameterized session cases for Line, Rectangle outline/filled, Ellipse outline/filled. Use literal width-one target sets, not production target generators as expected-value oracles: horizontal Line `(2,1)→(4,1)` targets2/3/4; Rectangle `(2,1)→(4,3)` outline has8 cells, filled9; Ellipse centre `(4,3)` endpoint `(6,4)` has perimeter rows `{3,4,5}`, `{2,6}`, `{3,4,5}` at y2/3/4, filled adds3/4/5 at y3. Include click-only, vertical/diagonal, reverse endpoints, degenerate sizes and clipped centre/radius edge cases.
- [ ] Pin a protected nonrectangular two-cell character at owner82, continuation83, with source1: left9/1, right1/1, independent Blink true/false. Touch83 only with destination12: assert right FG12/BG4, identical left cell and original bytes/owners/Blink. Touch82 only: only its matching BG changes. Source1 must not match9; source9 must not match dark1 plus Blink.
- [ ] Add literal bright-space conversion and ordinary-text dark fallback cases, full-context Undo/Redo, and source=destination/no-match/BG-only unchanged fallback no-ops with an existing Redo checkpoint. Use independently authored expected cells and visible/hidden colour tiles, not solver-generated expected results.
- [ ] Add `replace-work.test.js` coverage for an existing supported block at odd owner3, protected neighbors2/5, independent Blink flags, both target orders and pair halves across separate batches. Compare literal phase pixels and exact deterministic result/history. Keep this permanent test separate from historical reviewer-only supplemental evidence.
- [ ] Run `node --test test/big5/session-shape-replace.test.js test/big5/replace-work.test.js`; witness unsupported shape Replace RED before coordinator implementation.
- [ ] Implement Replace in `createLineCoordinator`: capture immutable base at admitted begin, verify source identity/equality before publication, create fresh work for every version, feed only current width-one targets in128-cell batches, retain final summary and compare complete snapshots for transaction/no-op decisions. Never call whole-owner Colorize for Replace. Do not alter the shared replacement solver, geometry algorithms or Draw coordinator.
- [ ] Add and run gated-render tests: old preview extended then shrunk/reversed restores removed targets/helpers/context to base; superseded renders never publish; more than128 targets solve cumulatively only within current candidate;1000 endpoint updates coalesce rather than produce a render backlog. A maximum80×300 filled candidate completes within existing process/resource bounds; diagnose failures rather than raising bounds.
- [ ] Add and run cancellation/raster-failure tests with Redo present for all families: explicit cancel, ownership revocation, Save/SaveAs/PNG/Undo/Redo, typing colours, Open/Revert/Close/prepareOpen/resource resolution. Cover held input and release waiting for raster, repeated terminal commands and stale IDs/epochs/profile tokens. Assert base state/history stays intact and no canceled preview/notice publishes. Retain existing non-Half-Block shape cancellation policy; do not add Half Block's released-drain exception to Replace.
- [ ] Emit existing `{code:"REPLACE_DARKENED",cells,convertedPairs}` only for a valid committed changed candidate requiring darkening, once per gesture, not preview updates/cancellation/no-ops. Render failures use existing family failure feedback and discard all candidate work. Verify current notification presentation supports the same diagnostic and update producer provenance only.
- [ ] Run `node --test test/big5/shape-replace-command.test.js test/big5/session-shape-replace.test.js test/big5/replace-work.test.js test/big5/session-line.test.js test/big5/rectangle-session.test.js test/big5/ellipse-session.test.js test/big5/session-replace.test.js`; require exit0, zero failures and no new optional skips.

## Task 2: Production controls and trusted shape input

**Files:** four UI/input/state production files above, new native process fixture, four existing process fixtures with pending-only assertions.

**Interfaces:** Add `line-replace`, `rectangle-replace`, `ellipse-replace`. Existing `onReplace` callback and `getReplaceChoice` suffice. New process fixture accepts exactly `--family line|rectangle|ellipse`, resolves explicit `MOEB5_LOCAL_CONFIG`, and emits exactly one `SHAPE_REPLACE_COMPLETE <family> <profileHash>` after assertions.

- [ ] Add native assertions that each shape's existing Replace button is enabled, toggles the corresponding mode/pressed states and returns to that family's Character mode. Mode switches alone leave artwork/history unchanged. Assert sidebar family remains pressed and retained bar layout/style controls remain usable. Run new fixture once with `--family line` using the command template below; witness disabled-button RED.
- [ ] Extend tool recognition, shape-family predicates and panel view updates; wire `onReplace` for each shape and broaden `getReplaceChoice`. Enable Replace in shared bar presentation without changing layout or glyph chooser behavior. Disable/remember Split/Right/channel masks and preserve style when toggling Replace or switching modes. Do not make Replace depend on selected glyph bytes, selected glyph width or Half Block availability.
- [ ] Extend `bindInput` shape mode/brush capture to `{from,to}` from `getReplaceChoice`, capturing at primary press. Retain ordinary shape admission: no right-button reverse, no Shift erase (existing Shift shape admission remains rejected), no new modifier interaction. Include Replace in geometry/ownership refresh checks so palette/tool/style/modal/zoom/layout/document retirement cannot be undone by late movement/release. Preserve expected pointer-capture loss on pointerup, wrong-button release rejection and one gesture identity across held-mouse fallback and duplicate observations.
- [ ] Add native all-family tests for continuation-only protected replacement, bright conversion/helper protection in both phases, exact source selection, selected ASCII versus two-byte brush giving identical targets, style retention, outline versus filled, centre/radius clipping and shrink/reversal without trails. Snapshot state/history before held input; preview may render but artwork remains unchanged until release.
- [ ] Add native delayed-raster tests for stale preview/cancel/mode/palette/style/chooser/geometry changes, including away-and-back mode changes and release pending at retirement. Verify no late artwork edit/summary. Exercise primary pointer and existing held-mouse fallback, wrong release, out-of-grid cancellation, blocked/selected/modal/form-focus routes, unavailable selected glyph and Eyedropper previous-tool return.
- [ ] Replace only pending-shape assertions in existing Draw/Line/Rectangle/Ellipse process fixtures with new enabled/inert-toggle contracts; retain Draw's separate stroke/history/retirement tests and all shape layout/chooser/Colorize/Blink/Half Block coverage. Search `test` for other assumptions that shape Replace is deferred; classify before editing.
- [ ] Run new fixture separately for each family under local and shipped configurations. Run three existing fixed-shipped bar fixtures plus Draw Replace under both actual profiles; require exit0 and their declared completion evidence. Do not relabel fixed-shipped runs as local.

## Task 3: Authentic workflows, independent review and final gates

**Files:** new authentic harness, current guidance and execution ledger; scoped fixes only if verification/review identifies defects.

**Interfaces:** Authentic harness accepts `--family line|rectangle|ellipse` plus optional `--config PATH` (otherwise explicit `MOEB5_LOCAL_CONFIG`); emits exactly one `SHAPE_REPLACE_AUTHENTIC_COMPLETE <family> <profileHash>`. Reuse production startup, `half-block-driver.js` trusted input, existing render gates and genuine Close/reopen patterns. No production test setter or new IPC trust boundary.

- [ ] On original B5-0021 and B5-0012 for every family, find existing supported protected characters and independent spaces; record original hashes and exact actual resource identity. Use real shape Replace gestures, not core commands as substitutes for editing. Setup commands may prepare selection/Blink context; distinguish those transactions from Replace.
- [ ] Assert full-context exact Undo/Redo, untargeted half preservation, conversion helper visible/hidden pixels and raw-source/diagnostic retention. Save a scratch `.mb5`, actually Close, reopen in a fresh production window, verify exact persisted state with fresh history, continue shape Replace, Undo/Redo, save/close/reopen again and export artwork-only static visible-phase PNG. Compare PNG to displayed renderer path starting from both Blink phases; original resources stay unchanged. Run separately per family/profile within existing bounds.
- [ ] Update current artist guidance to explain physical shape targets versus whole-owner shape Colorize, exact sidebar BG→FG, conversion protection/fallback, remembered controls and shape cancellation/commit history. Do not mark desktop acceptance complete from tests. Leave existing retirement and earlier Draw acceptance records unchanged.
- [ ] Obtain one independent read-only Sol review of complete delta against execution BASE, including untracked files and these approved contracts. Resolve model/explicit effort first; requested medium for coupled integration/trust/history review. Reviewer must not dispatch helpers. Record findings and test limits. Correct defects with focused failing-test evidence; independently re-review meaningful corrections.
- [ ] Run the final matrix below on the final tested state, preserving full logs and concise exact argv/exit/count/config/hash/marker evidence in the ledger. Rerun affected checks after corrections; reuse only with documented dependency/resource/log identity proof and never describe reused results as fresh.
- [ ] Check changed/new JS with `node --check PATH`, local Markdown links, `git diff --check`, and final Git status. Record changed files, source/test/resource identities, original hashes and limitations. Static checks are not product RED/GREEN.
- [ ] Request normal `npm start` Linux acceptance on scratch artwork: each shape's Replace, outline/filled and centre/radius behavior; partial Big5 halves and safe bright conversion; shrink/reversal/cancel; remembered settings and other modes; one gesture Undo/Redo; genuine save/Close/reopen/continued editing and PNG. Record user acceptance separately.
- [ ] Stop at this scoped feature. No Git action, publication or unrelated cleanup; completion does not authorize another feature.

## Exact verification commands and resource routes

Run Node focus commands from Task1 normally. Public core:

```sh
env -u MOEB5_LOCAL_CONFIG npm run test:big5
```

Configured aggregate (retains existing240s per-stage bounds and wrapper):

```sh
npm run test:big5-all
```

For **each** new native driver, each family and each profile, use this template,
replacing only `CONFIG`, `DRIVER`, and `FAMILY` with the named values below:

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh env MOEB5_LOCAL_CONFIG=CONFIG node_modules/.bin/electron test/electron/DRIVER.js --family FAMILY
```

- `CONFIG`: absolute `/home/me/repo/moeB5ius/.local-corpus/moebius-experiment/profile-v1/config.json` or `/home/me/repo/moeB5ius/app/big5/data/default-config.json`.
- `DRIVER`: `shape-replace-process-tests` and `shape-replace-authentic-workflow-harness`.
- `FAMILY`: `line`, `rectangle`, `ellipse`. Twelve independent runs total.
- Inner environment override is mandatory: wrapper defaults must not overwrite the intended shipped route. Assert profile fingerprint, font hash `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, face0,10×20 and `linux-electron-28.0.0-chrome-120.0.6099.56-software`.
- Local profile currently `d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`; shipped `c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`. Check actual configs/resources before execution; never fabricate profile coverage or add mappings to make a fixture pass.

Final supplements to aggregate, using the same120s wrapper prefix for each invocation:

1. Existing shape interaction/authentic harnesses: direct Electron `test/electron/{lines,rectangles,ellipses}-harness.js --config CONFIG`, both profiles (six runs). They already include original preservation and true reopen.
2. Direct Electron `test/electron/{draw-replace,bright-bg,shape-split,apply-colours-retirement,colorize-retirement}-process-tests.js` and `test/electron/draw-replace-authentic-workflow-harness.js`, both profiles. Set inner `MOEB5_LOCAL_CONFIG`; assert each driver's actual declared completion evidence.
3. Direct Electron `test/electron/draw-colorize-process-tests.js`, both profiles, setting both inner `MOEB5_LOCAL_CONFIG=CONFIG` and `DRAW_COLORIZE_CONFIG=CONFIG`. Colorize interaction/authentic: direct Electron `test/electron/colorize-harness.js --interaction --config CONFIG` and `--authentic --config CONFIG`.
4. Node drivers `test/electron/eyedropper-process-tests.js --config CONFIG`, `test/electron/fill-process-tests.js --config CONFIG`, and `test/electron/split-drawing-process-tests.js --interaction|--authentic|--draw-controls --config CONFIG`, each mode/profile separately.
5. Fixed-shipped direct-Electron `test/electron/{draw-bar,line-bar,rectangle-bar,ellipse-bar,select-text-bar,eyedropper-bar,upper-bars-closeout}-process-tests.js`. Keep their fixed resource route explicit.
6. Direct Electron `test/electron/artist-workflow-harness.js --new|--ordinary|--split --config CONFIG`, each mode/profile separately. Existing shipped-only twelve-example comparison remains shipped-only; do not run it against the known incomplete local subset or claim local comparison coverage.
7. `npm run test:big5-banks -- --config app/big5/data/default-config.json` uses its own established sequential headless stage bounds.

No desktop-display automation, prerequisite installation, timeout increases or assertion weakening. A missing prerequisite/invalid fixture-profile combination is not product RED or a pass. A functioning-headless timeout requires focused diagnosis. Keep invocation failures and failed attempts as evidence rather than quietly replacing them.

## Planning self-review

- Physical matching/conversion/phase protection and source capture map to Task1; current-candidate-only replay, batching, history and cancellation have explicit tests.
- All three family/style geometries have literal width-one oracles; geometry algorithms remain unchanged. Task2 covers real UI routing, remembered settings, glyph independence and event retirement.
- Task3 covers authentic original content, actual Close/reopen, continued editing and PNG; source review, automation and user acceptance remain distinct.
- Existing controller callbacks and replacement-work return fields match the interfaces above. New files are tests/docs only; no unnecessary product abstraction or shared-solver rewrite.
- Five review-focus risks have assigned tests. Final resource routes include aggregate omissions and retain prior accepted modes/retirement checks.
- This is planning only. No product implementation, test run, RED/GREEN, independent review or new desktop acceptance is claimed here.
