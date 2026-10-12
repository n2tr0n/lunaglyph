# P4a Colorize Implementation Plan

Execution status: user approved the design and this plan, then chose the current
`P4a` checkout. Moved here as the sole authoritative plan during Build execution;
the external copy no longer exists. Historical approval/Plan-mode wording below
records the original planning gate, not a request to repeat approval. Progress and
verification are in [the execution ledger](2026-10-11-p4a-colorize-execution.md).

> **For agentic workers:** REQUIRED SUB-SKILL: Use `executing-plans` for coordinator-owned work and follow project-local Luna/Sol ownership rules for delegation. Steps use checkbox syntax. No staging, commits or pushes; the user manages Git.

**Goal:** Paint foreground/background attributes on individual physical cells without changing encoded character identities, with live drawing and one Undo per stroke.

**Architecture:** Extend the existing bounded stroke input/session pipeline with a distinct Colorize command family and a pure attribute-only planner. Colorize and overwriting Freehand share one active staged stroke, effective artwork, finalization barriers and history transaction; no second queue or Undo stack. Preserve existing Freehand command shapes and behavior.

**Tech Stack:** Existing JavaScript/CommonJS Big5 core, Node tests, Electron 28 and fixed-cell Canvas; authenticated sequential Xvfb. No dependencies or resources added.

**Spec:** The user-approved short chat design, reproduced below. This is a bounded extension of the existing flow, not approval for a new subsystem. This explicitly requested plan does not authorize execution. While Plan mode remains active, this file is the sole plan and no repository edits are allowed. When Build execution is authorized, move it to `docs/superpowers/plans/2026-10-11-p4a-colorize-implementation.md`, leaving no competing external authority.

## Approved design and evidence

- One **Colorize** artwork tool with independent FG/BG toggles; initial FG on, BG off.
- One physical cell per brush position, including a continuation cell of a two-cell character. Paint either half independently; do not snap to its owner.
- Preserve exact bytes, owner links, layout, unselected channel, source metadata, diagnostics, rendering configuration, cursor and selection context.
- Live interpolation, frozen settings at press, one complete-context Undo per drag.
- Reuse accepted Freehand interruption and edit/save/export/lifecycle safeguards.
- Exclude Shift-clear, larger brushes, eyedropper, shapes/fill, IME, half-block, blink, ANSI export and unrelated polish.
- Inherited Moebius evidence: `app/document/ui/ui.js:592–595,630–637` supplies channel toggles/defaults; `app/document/tools/brushes.js:155–171` preserves cell codes while changing enabled channels; `app/document/tools/brush.js:22–53` supplies drag interpolation and chunk grouping. Its one-code-per-cell model does not prove a Big5 half policy. The physical-cell adaptation is the approved choice here.
- Baseline inspection: clean `P4a`, HEAD `4e4cfc9` (`p4a freehand`); preceding `366f758` and `b973fda`. Recheck at execution, never infer the user has not committed since this inspection.

## Global constraints and resolved defaults

- No format, profile, font, palette, grid or resource changes. Maximum grid remains 80×300 (24,000 cells); batch maximum128.
- FG0–15 and BG0–7 only. Capture both numeric values and both boolean toggles at press, even when a channel is disabled.
- Both channels off is a no-op: consume the Colorize press without selecting, drawing, dirtying, clearing Redo or creating history; no warning needed. Keep this ordinary toggle combination possible.
- Primary-button drawing only, like accepted Freehand. No right-button background shortcut and no Shift eraser; Shift does not change Colorize paint semantics. Alt/Ctrl/Meta retain existing rejection.
- Colour source is the existing **Typing colours** selectors, not sampled left/right split controls. Colorize does not require a chosen character or glyph-preview availability.
- Keep interrupted content on release, first departure, blur, Escape, owning cancel/capture loss, control changes and before ordinary commands. No held re-entry or fresh stroke while terminal drain is outstanding.
- Tool and channel controls are transient UI state, not project storage. Successful document activation resets tool to Select/Text and toggles to FG on/BG off. Cancelled/failed replacement keeps current choices.
- Renderer failure retains the last successfully displayed prefix, one Undo and effective dirty state; later pending input is discarded. Colour-only strokes need no new glyph-availability check, but still use the existing artwork renderer and resource safeguards.
- All new stroke commands are local strict ingress, not accepted through native menu IPC. Native ordinary commands must still drain admitted input first.
- Run Electron sequentially through `scripts/headless-run.sh`; focused120s and existing aggregate240s/group bounds unchanged. Diagnose functioning-display timeouts; do not increase limits or omit checks.

## Review focus

1. Continuation-cell painting changes only its attributes, preserving owner bytes and the other half (Task1).
2. Both-off/equal-colour strokes preserve Redo, clean checkpoint and complete context; repainting spaces still works (Tasks1–2).
3. Native Save/Undo/cancelled Open arriving while an actual bent input path/render is queued drains every admitted point exactly once (Tasks2–3).
4. Channel/colour/tool/chooser changes stop admission without altering queued settings; Colorize must work without a selected glyph (Task3).
5. Failed artwork rendering retains state, displayed prefix, dirty identity, PNG and exact Undo; no overlap between the two stroke families (Tasks2–4).

## Files and contracts

Create `app/big5/colorize-edit.js` and `app/big5/colorize-command.js`. Extend `freehand-command.js`, `session-freehand.js`, `session.js`, `input.js`, `controller.js` and `panel.js` narrowly; reuse `stroke-path.js` at width1 and existing `snapshot.freehand.render`/preview promotion unchanged. Do not rename public compatibility fields or extract a new generic framework for this slice.

New tests: `test/big5/colorize-edit.test.js`, `test/big5/colorize-command.test.js`, `test/big5/session-colorize.test.js`, plus `test/electron/colorize-{harness,tests}.js`. Reuse the existing test-owned Freehand fault-preload/fault wrapper and production window creation pattern. Do not add product test APIs.

## Task 1 — Literal attribute-only planner

**Interface:** `planColorizeBatch(before, {brush, targets}, profile)` returns deeply frozen `{snapshot, transaction, diagnostics: [], skipped: []}`. Brush is exact `{paintFg:boolean, paintBg:boolean, fg:integer, bg:integer}`. Targets are dense exact `{x,y}` records, 1..128 entries, in the current physical grid (no x-1). Reject accessors, extra/named fields, sparse arrays, invalid types/channels or out-of-grid values. Duplicate targets are harmless. Validate complete input even when both channels are off.

- [ ] Write independent literal tests with a split pair at cells2–3: left bytes `[162,98]`, owner2, fg9/bg4; continuation owner2/bytesnull, fg14/bg2. FG painting at cell3 to6 yields unchanged cell2 and continuation fg6/bg2, not a space or owner rewrite. Test BG-only and both-channel variants, ASCII/spaces, aliases, duplicate targets, unchanged metadata/context and immutable capture.
- [ ] Assert both-off and already-equal changes return `transaction:null`; assert invalid records and channel values reject rather than silently normalize. Test the last grid cell and width2 boundary without wrapping.
- [ ] Run `node --test test/big5/colorize-edit.test.js`; retain behavioral RED after resolving module-load scaffolding separately.
- [ ] Implement planner by cloning validated editor state, updating only targeted attributes, validating and comparing complete state. Do not reuse overwrite cleanup or whole-unit `applyOperation` targeting.
- [ ] Run the focused file and `npm run test:big5`; record GREEN. No source/test expectations relaxed to make it pass.

## Task 2 — Strict command family in the existing staged coordinator

**Interface:** `colorizeCommands = ["beginColorize","extendColorize","endColorize"]`, `captureColorizeCommand(command)` and `MAX_COLORIZE_BATCH=128` in `colorize-command.js`. Exact begin fields: `type,strokeId,documentEpoch,profileHash,origin,paintFg,paintBg,fg,bg`; extend: identity fields plus `targets`; end: identity fields only. Use positive safe stroke IDs, nonnegative safe epoch, lowercase64hex profile hash and x0..79/y0..299. Deeply freeze/copy captured records.

Keep `freehandCommands` and `captureFreehandCommand` backward-compatible. Add exported `strokeCommands` (union) and `captureStrokeCommand` in `freehand-command.js` for shared controller/session routing. Do not make native IPC accept either family. Extend the same coordinator, tracking active family as well as token: an `endFreehand` or extension must not finish/alter Colorize and vice versa. Use one monotonically increasing input ID across both families. Colorize target phase is width1; Freehand still validates its original encoded width/phase and glyph availability.

- [ ] Write strict-capture and real-session tests: mutable capture, sparse/named/accessor/extra data rejection, stale epoch/profile, reused ID, mixed-family movement/end, second begin, late movement/end, receipt-time dedup and maximum24,000 anchors. A failed mixed-family command must not destroy the active legitimate stroke.
- [ ] Gate successful begin/extension renders; assert no publication before render, live effective status, one whole history commit, exact Undo/Redo and no-op Redo preservation. Test begin failure and failure after a successful prefix with later admitted commands.
- [ ] Gate Save/SaveAs/PNG/Undo/Redo/Open/Revert/Close and public prepare/activate paths using the real session. Assert complete final effective state, cancelled replacement retention and no deadlock. Existing Freehand tests must remain unchanged and passing.
- [ ] Run `node --test test/big5/colorize-command.test.js test/big5/session-colorize.test.js test/big5/session-freehand.test.js test/big5/freehand-command.test.js`; record genuine behavioral RED.
- [ ] Add capture/routing and planner branch to the existing coordinator. Preserve its admission/render/commit/error ordering and the existing ephemeral `freehand` snapshot field for both tools. Colour-specific failure feedback is `COLORIZE_FAILED`; admit both-off as valid no-op for strict direct callers, though input does not start a stroke for it.
- [ ] Rerun focused tests and `npm run test:big5`. Independent Sol review of the shared staging/ingress changes before UI integration; fix Important findings with regression evidence.

## Task 3 — Toolbar and trusted physical-cell painting

**Interfaces:** Add tool value `colorize` with label **Colorize**; add checkboxes `big5-colorize-fg` / `big5-colorize-bg`, labelled **Paint FG** / **Paint BG** and default true/false. Show their container only for Colorize. Panel exposes `getColorizeChoice()` returning `{profileHash,paintFg,paintBg,fg,bg}` or null under normal unit/chooser/closed/blocked guards, independently of stampChoice/glyph preview.

Extend `bindInput` with `getColorizeChoice=()=>null`. Reuse its single bounded pump, terminal ownership, primary-mouse fallback and identity checks. Capture stroke command family and tool at press; use geometry width1 for Colorize. Keep `finishFreehand()` / `freehandBusy()` names as compatibility methods covering either active drawing tool, rather than changing all consumers. Switching tools/toggles calls the same finish barrier synchronously, then restores artwork focus only if epoch/lifetime still match.

- [ ] Add trusted production tests: defaults, FG/BG/both/off, exact physical continuation painting, sparse movement, literal reverse/diagonal/bent path, held live pixels, stationary and pointer/mouse duplicate routes, one Undo, no character choice, missing stamp preview, old split controls unaffected and no Shift-clear.
- [ ] Gate the actual production renderer and admit a bent path without `ui.idle()`. Deliver real main-owned native Save/Undo/cancelled Open while blocked; assert exact admitted state/save bytes/one end, blocked later movement, cancelled epoch retention. Change toggles, Typing colours, tool and chooser while gated; assert old captured settings drain, and a fresh subsequent press uses new settings.
- [ ] Test release/outside/re-entry/blur/Escape/owning versus unrelated cancel/capture loss, rapid release/fresh press/Save, rectangle/preview/quarantine/activation rejection and no late controls after disposal. Label simulated cancellation/fallback tests separately from trusted native input.
- [ ] Run focused native RED under the exact headless invocation below; fixture or missing-display failures are not product RED.
- [ ] Wire union capture, native rejection and local begin guard; add panel getter/toggles/reset/guidance and colour failure visibility. Preview should need no behavioral changes; verify live prefix promotion is reused.
- [ ] Run GREEN plus existing Freehand, Stamp and selection checks. Independent scoped Sol review before requesting early Linux feedback; no unrelated polishing.

## Task 4 — Authentic workflow, final matrix and acceptance record

- [ ] For authentic B5-0021 (`503.ans`) and B5-0012 (`376.ans`), independently select visible ordinary/genuine split content. Require unequal half attributes for split coverage. Construct expected full state without the planner; paint FG/BG on physical halves, Undo/Redo, save, genuine Close/reopen, continued Colorize, save/Close/reopen again. Verify unchanged bytes/owners/source/resources and artwork-only PNG dimensions/RGBA.
- [ ] Gate/fail a real second artwork batch with later input pending: assert successful prefix in state, displayed pixels, effective dirty status and PNG; one Undo restores full pre-stroke context. Test live-stroke PNG drain, not only export after release.
- [ ] Add `test:big5-colorize` = `electron test/electron/colorize-harness.js --interaction` and `test:big5-colorize-authentic` = same harness `--authentic`. Keep new focused commands separately bounded in the final matrix; do not enlarge the existing240s tools group without explicit scheduling review. Every original aggregate check remains included.
- [ ] Run all final commands below sequentially on unchanged source/test/config/resource/corpus identities. Retain exact argv, exit/count/time, full local logs and SHA256. No silent authentic skips, baseline refreshes or assertions/tolerances weakened.
- [ ] Independent Sol whole-change and correction review; no unresolved Critical/Important issues. Request scoped Linux artist feedback separately from automated evidence.
- [ ] Record execution/verification, failed/repaired invocations, manual acceptance status and remaining P4a gaps under repository `docs/superpowers/plans/` once edits are authorized. Update current handoff/project status faithfully. Do not claim P4a complete while eyedropper remains missing; never claim Windows/macOS/BBS acceptance.

## Final verification commands

Run all Electron sequentially. New harness accepts exactly `--interaction` or `--authentic` plus `--config PATH`; mirror existing resource identity and authentic source-hash enforcement.

```bash
npm run test:big5
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/colorize-harness.js --interaction --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/colorize-harness.js --authentic --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/colorize-harness.js --interaction --config .local-corpus/moebius-experiment/profile-v1/config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/colorize-harness.js --authentic --config .local-corpus/moebius-experiment/profile-v1/config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/freehand-harness.js --authentic --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/freehand-harness.js --interaction --config .local-corpus/moebius-experiment/profile-v1/config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/freehand-harness.js --authentic --config .local-corpus/moebius-experiment/profile-v1/config.json
npm run test:big5-all
npm run test:big5-banks -- --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-corpus -- --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json
```

`test:big5-all` owns its two sequential authenticated headless groups with240s each; do not add a240s total wrapper. The bank runner enforces120s per each of six stages. Original reviewed corpus requires all31 outcomes,28 supported exact renders and three unchanged exclusions. Keep Electron28/Chrome120 pinned software runtime, UMing face0, font SHA256 `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2` and explicit original/expanded profile identities.

## Ownership, review and execution gate

Recommended ownership: Luna/medium for isolated Task1 planner after exact briefing; Sol/medium for strict ingress, shared lifecycle/history and UI/native integration (Tasks2–4), with independent Sol reviews and same-reviewer correction review. Resolve latest available IDs/variants before dispatch; never assume effort defaults or allow implementers to dispatch helpers. Batch documentation housekeeping; no fresh reviewer seat for trivial status edits. Existing checkout versus isolated worktree is a user execution choice, not assumed from previous Freehand approval.

Plan self-review: approved scope maps to Tasks1–3; byte/half preservation and no-op identity to Tasks1–2; native lifecycle and control barriers to Tasks2–3; failure/PNG/authentic retention to Tasks2–4. Shared signatures/families, batch bounds and final commands are explicit. Both-off, button behavior and activation defaults are resolved here for review; they were not separately artist-tested. If integration requires redesigning the shared interfaces beyond this narrow family extension, stop and escalate rather than refactoring speculatively.

No tests or product edits were performed while writing this plan. Please review this file, including the resolved defaults, and choose execution ownership/workspace. Implementation requires your plan approval and switching out of Plan mode.
