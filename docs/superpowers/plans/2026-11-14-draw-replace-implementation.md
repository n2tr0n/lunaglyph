# Draw colour Replace Implementation Plan

> Historical first-draft plan, superseded for colour semantics by the
> [conversion/bright-selection plan](2026-11-14-replace-bright-bg-implementation.md).
> The [revised execution record](2026-11-14-replace-bright-bg-execution.md) owns
> current results; historical evidence and its profile-routing correction remain
> in the first-draft ledger below.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for the Sol-owned integration, or superpowers:subagent-driven-development for scoped delegation. Steps use checkbox (`- [ ]`) syntax for tracking. Repository model/delegation and no-Git-write rules override generic skill defaults.

**Goal:** Enable Draw-only exact-index BG→FG colour substitution, preserving encoded characters and independently editing either physical half.

**Architecture:** Add a pure substitution planner and strict Replace stroke command family to the existing freehand coordinator. Wire the Draw button and primary-button input through existing queued/render-before-publication stroke handling; keep all three shape Replace controls deferred. Reuse storage, rendering and PNG unchanged.

**Tech Stack:** Existing JavaScript, Node test runner and Electron 28 software-rendered Linux harnesses; no new dependency or API migration.

**Spec:** [Approved Draw Replace design](2026-11-14-draw-replace-design.md).

**Execution status:** Tasks1–4 implemented and automatically verified; see the
[execution ledger](2026-11-14-draw-replace-execution.md) for completed steps and
evidence. The checklist below preserves the original task briefs, not live status.
Normal-launch Linux desktop acceptance remains pending. All changes are unstaged.

## Global constraints

- Primary-button Draw only; BG is exact source index 0–7, FG destination 0–15.
- Matching FG receives destination; matching BG receives `destination % 8`, silently.
- Physical width-one targeting; preserve bytes, owners, Blink, unmatched colours and context.
- Replace is exclusive with other Draw modes; disable Split/Right and channel controls without resetting their values. Toggle off returns to Character.
- One Undo per changed stroke; no-op preserves Redo and dirty state. Retire admitted prefix using existing Draw lifecycle; do not invent shape-like rollback.
- No global/selection/flood/shape Replace, right-button reversal, Shift erase, format/profile changes, new assets or standalone Colorize retirement.
- Preserve unrelated work; no staging, commits or pushes. Sol owns queue/history/lifecycle/integration. Resolve actual model IDs and effort before any delegation; no helpers from delegated implementers.
- Run Electron only under `scripts/headless-run.sh`, sequentially; preserve resource checks and 120-second native limits. Missing resources/display are blockers, not passes.

## Review focus

1. Exact index versus hue: source1 must not match bright FG9 (Task1).
2. Darkened destination equals source: BG-only no-op may coexist with a real FG change; preserve Redo for truly unchanged work (Tasks1–2).
3. Mode/chooser away-and-back while a raster is pending must retire ownership; late movement cannot resume (Tasks2–3).
4. Duplicate pointer/mouse fallback, wrong-button release and second press must not split or duplicate the stroke (Task3).
5. Recolouring Blink-hidden cells must preserve flags and update both rendered phases, saved state and visible-phase PNG (Task4).

## File map

- New `app/big5/replace-command.js`: immutable strict command/plan capture.
- New `app/big5/replace-edit.js`: pure physical-cell colour substitution.
- Modify `app/big5/freehand-command.js`, `session-freehand.js`, `session.js`: family registration, admission/dispatch, history and rendering.
- Modify `app/big5/tool-state.js`, `toolbox-view.js`, `draw-bar-view.js`, `panel.js`: Draw tool membership, pressed/disabled state and captured sidebar colours.
- Modify `app/big5/input.js`, `controller.js`: input provider, captured stroke settings and existing ownership/lifecycle guards.
- Modify `app/big5/notification-catalog.js` only to register the new bounded failure code if the coordinator emits `REPLACE_FAILED`; silent darkening emits no feedback.
- New core tests `test/big5/replace-command.test.js`, `replace-edit.test.js`, `session-replace.test.js`; extend existing view/tool tests if available.
- New native tests `test/electron/draw-replace-process-tests.js` and `draw-replace-authentic-workflow-harness.js`.
- Migrate only obsolete Draw-Replace-disabled expectations in `test/electron/draw-bar-process-tests.js` and `half-block-process-tests.js`; retain every shape pending assertion and unrelated control check.
- New execution ledger `docs/superpowers/plans/2026-11-14-draw-replace-execution.md`; update `docs/final-polish.md` only for this slice's actual outcome and remaining shape work.

### Task1: Strict command contract and pure substitution

**Interfaces:** `replaceCommands = ["beginReplace", "extendReplace", "endReplace"]`;
`captureReplaceCommand(command)` returns a frozen detached command;
`captureReplacePlan({from, to, targets})` returns a frozen detached plan;
`planReplaceBatch(before, plan, profile)` returns
`{snapshot, transaction, diagnostics: [], skipped: []}` using the existing editor-snapshot transaction shape.

Begin contains exactly `type, strokeId, documentEpoch, profileHash, origin, from, to`;
extend contains exactly the four identity fields plus `targets`; end only the four
identity fields. Identity and points follow `blink-command.js`: positive safe stroke
ID, nonnegative safe epoch, lowercase64-hex profile hash, integer x0–79/y0–299,
1–128 dense targets. `from` is integer0–7, `to` integer0–15. Reject proxies,
accessors, unknown/symbol fields, sparse/named arrays and out-of-state coordinates.

- [ ] Write `replace-command.test.js`: valid detached/frozen begin/extend/end and plan; invalid types, bounds, descriptors, identities and dense-array limits reject before mutation.
- [ ] Write `replace-edit.test.js`: exact independently authored expected snapshots for ASCII, spaces and both owner/continuation targets; unmatched channels and FG9/source1 preserved; source1/destination12 gives FG12/BG4; all16 destinations; preserved Blink/aliases/context; duplicate targets idempotent; rectangle-active and invalid targets reject atomically.
- [ ] Pin `from:4,to:12`: matching BG4 stays4, matching FG4 becomes12. BG-only case has null transaction; identical low source/destination and no matches likewise return null transactions.
- [ ] Run `node --test test/big5/replace-command.test.js test/big5/replace-edit.test.js`; retain genuine missing-feature RED.
- [ ] Implement the two modules, following strict Blink capture conventions and existing snapshot validation. Clone first; mutate only matching channel values; validate before return and use deep equality for null transaction.
- [ ] Rerun the same command; require zero failures/skips and record counts/logs. Leave files unstaged.

### Task2: Queued stroke/history integration

**Files:** family registry/coordinator/session and `session-replace.test.js` from map.
**Interfaces:** register Task1 commands in `strokeCommands`/`captureStrokeCommand`;
session `dispatch(beginReplace|extendReplace|endReplace)` uses existing identity,
admission and effective-snapshot contracts. No alternate history or direct UI mutation.

- [ ] Write session tests: origin plus extension, repeated visits deduplicated, width-one continuation-only edit, no glyph-availability requirement, one complete-context Undo/Redo, no-op Redo/dirty retention and mixed FG-change/BG-no-op.
- [ ] Cover source/destination capture against caller mutation; stale epoch/profile, reused stroke ID, wrong-family/end, selection/preview/resources/closed guards and mutually exclusive drawing coordinators.
- [ ] Add gated-render cases: no publication before successful raster; first failure produces no history, later failure retains only published prefix; tool-level retirement finishes admitted work once; Undo/Save/PNG drain ordering, canceled/successful close, replacement/resource recovery and late extends do not target another document. Use existing session tests as fixtures, not weakened assertions.
- [ ] Run `node --test test/big5/session-replace.test.js`; witness unsupported-family RED.
- [ ] Integrate `Replace` in `session-freehand.js` with `{from,to}` brush and Task1 planner. Add begin admission in both relevant `session.js` branches; use existing finish/queue/dedup/render/error machinery. Register failure feedback if emitted, with no darkening warning.
- [ ] Run `node --test test/big5/replace*.test.js test/big5/session-replace.test.js test/big5/session-colorize.test.js test/big5/session-blink.test.js`; require all applicable cases passing. Escalate coupled lifecycle changes rather than refactoring other families.

### Task3: Draw control, captured input and trusted interaction

**Interfaces:** add tool `draw-replace`; `createDrawBarView` gains optional `onReplace`
and `update({replace: boolean, ...existing})`. Only `family === 'draw'` activates
Replace; shape buttons remain deferred. Panel `getReplaceChoice()` returns
`{from: sidebar.bg, to: sidebar.fg, profileHash}` or null under existing guards;
bindInput receives that provider through controller. It must not depend on the
selected glyph or on Split/Right/channel-mask values.

- [ ] Add trusted production tests in `draw-replace-process-tests.js`: reachable button, pressed state and unchanged compact layout; toggling off returns freehand Character; exclusive switching from every Draw mode; inactive Split/Right/masks retained and disabled; all three shape Replace buttons remain disabled.
- [ ] Test ordinary/continuation click and drag with full expected-state comparisons, unavailable/two-cell selected brush independence, exact Undo/Redo and no-op Redo. Vary Split/Right/masks to prove irrelevance. Source BG1/destination FG12 must produce explicit FG12/BG4, no notification.
- [ ] Cover primary-only admission, right press/no reversal, wrong-button release, extra press, Shift never erases, held mousemove fallback with admitted trusted mouse, and duplicate pointer/mouse observations.
- [ ] Cover captured colours and retirement on tool/chooser/palette away-and-back, blur/capture loss, geometry/resource/document change and delayed begin/extend/end. Do not assert rollback: only the admitted prefix may survive; one Undo restores it. Use immediate input around gates, not unconditional idle waits hiding races.
- [ ] Run `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/draw-replace-process-tests.js`; witness disabled-button RED.
- [ ] Wire the view, panel, tool membership/sidebar pressed state, controller guard and input family. Reuse width-one paths, 128-target pumping, capture, matching release and guarded held-mousemove fallback. Include Replace in existing generation/geometry retirement where needed; leave Character/Colorize/Blink/Half Block and shape semantics unchanged.
- [ ] Update `draw-bar-process-tests.js:76` to exercise enabled Replace and return to Character without editing; update only the final Draw Replace disabled expectation in `half-block-process-tests.js:20` from true to false. Preserve the remaining exact control states and all shape pending checks. If failure feedback is registered, update the catalog's exact-count/coverage fixtures without dropping existing examples.
- [ ] Rerun the native test under both wrapper-default local config and explicit shipped config using `MOEB5_LOCAL_CONFIG=app/big5/data/default-config.json` before the command. Require explicit terminal completion plus exit0. Add a checked parent wrapper if the child can exit successfully without completion; otherwise require completion evidence in the execution runner.

### Task4: Authentic workflows, independent review and final matrix

**Interfaces:** authentic harness accepts `--config PATH`, defaulting to wrapper
`MOEB5_LOCAL_CONFIG`; uses existing local corpus/config loaders, real production
startup and true Save/Close/reopen. Keep full private paths/artifacts in ignored logs.

- [ ] Write authentic workflow tests for the two retained originals (B5-0021 ordinary and B5-0012 split-pattern), under both local and shipped configurations. Capture original hashes before/after. Drive Replace through visible controls/trusted input, with independently computed exact-index expected full snapshots, not the new planner as oracle.
- [ ] Include matching FG/BG and one-half-only edits, unchanged bytes/aliases/source/context, bright destination darkened only in BG, Blink preservation and both visible/hidden rendered phase pixels, exact Undo/Redo, genuine save/Close/reopen, continued Replace edit and artwork-only visible-phase PNG equality. No original rewriting or corpus publication.
- [ ] Run `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/draw-replace-authentic-workflow-harness.js` and repeat with `--config app/big5/data/default-config.json`; require completion evidence, no optional authentic skips. Gate new workflow assertions before declaring them GREEN.
- [ ] Obtain independent resolved Sol/medium review of implementation/tests against the approved spec, especially physical halves, strict capture, silent background mapping, history and delayed ownership. Fix findings test-first; rerun affected checks. Reviewer must not dispatch helpers or write Git.
- [ ] Run final public core `env -u MOEB5_LOCAL_CONFIG npm run test:big5` and configured core `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5`; report exact pass/skip counts, not the preceding maintenance counts.
- [ ] Run all new Replace native checks in both configs. Run relevant existing native regressions below; use both configs for shared Draw regressions, retain each harness's existing configuration overrides, mandatory resources and terminal markers.

```bash
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/draw-colorize-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/draw-blink-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/split-drawing-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/split-drawing-process-tests.js --authentic
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/draw-bar-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/half-block-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/half-block-shape-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/shape-blink-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/eyedropper-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/eyedropper-bar-process-tests.js
```

- [ ] Use each existing driver's actual config source: Draw Colorize reads `DRAW_COLORIZE_CONFIG` (set it explicitly to the local or shipped path); most other drivers read `MOEB5_LOCAL_CONFIG`. Inspect remaining drivers before labelling a run local/shipped and record effective hashes. Never infer the effective config merely from wrapper environment. Retain shape pending assertions unchanged; run Line/Rectangle/Ellipse bar drivers if their shared view expectations change.
- [ ] Record commands/exits/counts/completion markers and source/test/config/mapping/font/original hashes under `/tmp/opencode/draw-replace-2026-11-14/`. Capture exact effective resource identity (software Electron28/Chrome120,10×20,face0; local/shipped profile identities from current configs). No timeout increases, resource relaxation or reuse of stale maintenance evidence.
- [ ] Run `git diff --check` and inspect product/test/docs diff and Git status. Update execution ledger and scoped P5 status with automation/review versus pending desktop acceptance separately. Leave all changes unstaged.
- [ ] Request normal-launch Linux desktop checks: physical-half BG→FG replacement, bright FG/dark BG, mode preservation, one-stroke Undo/Redo, retirement, true save/reopen/continued editing and PNG. Record user acceptance only when reported; no platform/BBS/release completion.

## Planning self-review and execution boundary

- [x] Read approved spec against each task: substitution1, lifecycle/history2, UI/input3, authentic storage/PNG/review4.
- [x] Check command/provider names and exact source/destination ranges across tasks.
- [x] Assign every Review Focus case to a task; retain Draw-prefix rather than shape rollback semantics.
- [x] Preserve current Fill maintenance outcome and no-Git-write rules; no product changes during planning.
- [x] User reviewed plan and approved recommended execution method before implementation.

Recommended execution: Sol implements Tasks2–4 integration/lifecycle work inline,
with independent Sol review. Task1's settled isolated planner/capture can be delegated
to the latest resolved Luna/medium per repository policy. Do not dispatch until the
plan review/execution gate is satisfied; do not change global model configuration.
