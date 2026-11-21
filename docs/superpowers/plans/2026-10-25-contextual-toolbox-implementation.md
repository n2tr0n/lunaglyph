# Contextual Toolbox First Slice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Project-local delegation, review and no-commit rules override generic skill defaults.

**Goal:** Add Select/Text and Draw sidebar controls with contextual top-bar options, preserving existing Big5 editing behavior.

**Architecture:** A pure renderer-local tool-state owner replaces the tool dropdown as authority. The panel coordinates guarded tool transitions and derives sidebar/top-bar presentation from that owner; existing input/session commands continue to perform artwork edits. Other tools retain a visible transitional dropdown until separately approved migration.

**Tech Stack:** Existing CommonJS JavaScript, DOM/CSS, Electron 28, Node test runner, established Xvfb harnesses. No new framework or dependency.

**Spec:** [Contextual toolbox design](2026-10-25-contextual-toolbox-design.md).

**Status:** Approved for scoped implementation by the user's “sounds good, proceed” after the summary of both documents on 2026-10-25. Use the recommended Sol/Luna arrangement in the current checkout; no Git write actions. Baseline: `p5.1.a`, `37c691f`; execution recheck found only the two session-authored untracked drafts before product work.

**Execution outcome:** Tasks 1–3 automated implementation/verification and independent
review are complete, including the short-window scrollbar correction and full
post-review matrix. Desktop feedback/acceptance is still pending; see the
[execution record](2026-10-25-contextual-toolbox-execution.md). No subsequent tool
migration, staging or commits are authorized.

## Global constraints

- New documents remain in Select/Text; first Draw activation defaults to Freehand.
- Normal tool round trips remember Draw mode and settings within the document.
- Preserve 48px sidebar width and 264px toolbar allocation.
- Keep Stamp spaces-only, Freehand overwriting, existing split rules and history.
- No core model, serialization, font, mapping, new shortcuts or persisted tool preferences.
- Use `scripts/headless-run.sh` for every automated Electron check; never use the desktop display.
- Preserve exact resource identity; no asset substitutions, original corpus edits, assertion weakening or timeout inflation.
- Do not stage, commit, push, create a worktree, or change branches without specific authorization. Execute in the current checkout with the approved Sol/Luna arrangement.
- Changes to test UI drivers must exercise actual public controls, not hidden selectors or production test-only setters.

## Review focus

1. A slow stroke drain followed by rapid requests/replacement/blur must not switch or refocus a retired context (Task 2).
2. Rectangle/floating block, modal, saving, blocked-resource and composition states must not gain an unintended drawing route (Task 2).
3. Eyedropper return/Escape and Other tools must preserve prior behavior despite removing DOM-value authority (Tasks 1–2).
4. Context-dependent layout must not shift artwork, change pointer mapping, or hide errors/controls in short windows (Task 2).
5. Tests that used the all-tools dropdown must not keep passing by editing invisible controls; authentic workflow drivers must use the new UI (Tasks 2–3).

## File responsibilities

| File | Responsibility |
| --- | --- |
| New `app/big5/tool-state.js` | Pure effective-tool/remembered-Draw state and validation. |
| `app/big5/panel.js` | Sole state owner instance, guarded transition path, contextual control groups, eyedropper return/reset and disposal. |
| New `app/big5/toolbox-view.js` | Native sidebar buttons, accessible active/disabled presentation and event cleanup; no artwork state or stroke ownership. |
| `app/big5/controller.js` | Current-context authorization, input blocking during transitions, and production idle integration. |
| `app/css/big5.css` | Big5 toolbox allowance, context visibility, stable geometry and short-window reachability. |
| New `test/big5/tool-state.test.js` | Pure owner behavior. |
| New `test/electron/tool-controls.js` | Shared test-only driver for visible tool controls and effective-tool observation. |
| New `test/electron/toolbox-tests.js` | Production toolbox/context/lifecycle assertions, invoked by the existing editing harness. |
| `test/electron/editing-harness.js` | Add `--toolbox` stage; test-owned trusted pointer/key and fault hooks, following existing ownership checks. |
| Existing affected `test/electron/*` modules | Migrate Select/Text, Stamp, Freehand drivers/readbacks; keep genuine other-tool dropdown coverage. |
| `package.json` | Include toolbox stage in the existing default editing harness execution, not a new parallel test system. |

`package.json` needs no change if the existing `test:big5-editing` default harness
automatically includes `toolbox`; prefer that smaller delta. Do not edit legacy
`app/document` handlers or turn the old hidden HTML panels back on.

## Task 1 — Establish one explicit tool-state owner

**Owner:** Sol for state integration; a settled pure-state module/test may be
delegated to latest resolved Luna/medium with the exact contract below.

**Files:** create `app/big5/tool-state.js`, `test/big5/tool-state.test.js`;
modify `app/big5/panel.js`.

**Interfaces:** `createToolState()` returns `snapshot()`, `selectTool(tool)`,
`selectDraw()`, `reset()`, all returning frozen `{tool, drawMode}` snapshots.
Allowed tool strings and invalid-input behavior are fixed by design §5. Existing
`panel.getTool()` retains its effective-tool string contract for input consumers.

- [ ] Write pure tests that fail if Draw forgets Stamp across Select/Text or other
  tools, initial Draw is not Freehand, invalid requests mutate state, or reset
  retains old mode. Literal key expectations:

  ```js
  const state = createToolState();
  assert.deepEqual(state.snapshot(), {tool: "select", drawMode: "freehand"});
  assert.deepEqual(state.selectDraw(), {tool: "freehand", drawMode: "freehand"});
  state.selectTool("stamp"); state.selectTool("select");
  assert.deepEqual(state.selectDraw(), {tool: "stamp", drawMode: "stamp"});
  state.selectTool("eyedropper"); state.selectTool("stamp");
  assert.equal(state.snapshot().drawMode, "stamp");
  assert.throws(() => state.selectTool("half-block"));
  assert.deepEqual(state.reset(), {tool: "select", drawMode: "freehand"});
  ```

- [ ] Run `node --test test/big5/tool-state.test.js`; observe expected RED because
  the module/behavior is absent. Include every allowed other tool and immutable
  snapshot/no-mutation-on-error cases.
- [ ] Implement the pure owner; run that command to GREEN.
- [ ] Refactor panel reads of `tool.value` to the owner, including guidance,
  shape/drawing choice predicates, capture guards, reset, and eyedropper's
  previous-tool return. During this task keep the existing dropdown presentation
  as an adapter, synchronizing it from the owner rather than owning state.
- [ ] Run focused panel, eyedropper and split checks from the verification section.
  Existing tool operations must still work before changing presentation.
- [ ] Sol reviews ownership and eyedropper/reset integration. Leave changes unstaged.

## Task 2 — Ship the Select/Text ↔ Draw vertical slice

**Owner:** Sol/medium for transition/input/lifecycle integration and review.
Delegate only settled view/CSS work to latest resolved Luna/medium with exact
interfaces; do not parallelize edits to `panel.js` with another implementer.

**Files:** create `app/big5/toolbox-view.js`, `test/electron/toolbox-tests.js`,
`test/electron/tool-controls.js`; modify `app/big5/{panel,controller}.js`,
`app/css/big5.css`, `test/electron/editing-harness.js` and affected existing UI tests.

**Interfaces:**

- `createToolboxView({root, onSelect, onDraw})` returns
  `update({tool, disabled, drawDisabled, busy})` and `dispose()`. The root is the
  Big5-owned `#big5-toolbox`; handlers request changes, never mutate document/state.
- Panel-local `requestTool(tool) -> Promise<boolean>` resolves true only when the
  requested effective tool is accepted/current, false for denied/stale requests.
  Errors are handled visibly without unhandled rejections. One generation governs
  outstanding requests. Same-tool no-op returns true without a drain/reset.
- Extend `createPanel` arguments with `isToolChangeAllowed = () => true`;
  panel's own status/modal checks always apply independently.
- Panel exposes `toolChangeBusy() -> boolean`, `idle() -> Promise<void>`.
  Include those in `controller` artwork admission / `ui.idle()` respectively.
- `#big5-panel.dataset.activeTool` mirrors the effective owner for accessible UI
  state/debugging and test observation; it is never an input or state setter.
- Test utility `selectTool(value) -> Promise<void>` uses the actual sidebar
  buttons and `#big5-draw-mode` for the three moved modes, Other tools dropdown
  otherwise; awaits production `ui.idle()`. `activeTool() -> string` reads the
  derived root attribute. No direct import of the production owner to select tools.

- [ ] Extend the editing harness with `--toolbox` and default `toolbox` execution;
  add test-module dispatch and an independently specified marker/group count for
  the new stage. Reuse trusted input hooks and the established stroke gate;
  test-only mechanics stay in tests/preload.
- [ ] Write tests for missing sidebar and contextual behavior, then run:
  `timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-editing -- --toolbox`.
  Observe RED for missing production behavior, not a harness/import setup error.
- [ ] Add the native-button view and scoped CSS. Mount directly after the palette;
  render Select/Text/Draw pressed states, accessible names/focus, and disabled
  states. Dispose its DOM/listeners with the panel. Do not acquire new icons.
- [ ] Implement `requestTool` per design §5: capture context/generation, set busy,
  drain/cancel existing input through `finishFreehand`, revalidate, publish owner
  and derived UI, conditionally refocus. Guard stale completion, failure, blur,
  resource replacement, disposal and document departure. Do not introduce new
  session commands or clear composition quarantine.
- [ ] Add stable top-bar context groups and `#big5-draw-mode` with exact values
  `freehand` and `stamp`. Use design §4's visibility table, including shared banks,
  warning availability and floating-block action override. Change `#big5-tool-mode`
  to visible Other tools with disabled `""` placeholder and existing unmigrated
  options only. No hidden duplicate Select/Draw selector.
- [ ] Add production assertions: initial Select/Text + remembered Freehand; first
  Draw click; Stamp → Select → Draw memory including split pairs/chosen bytes;
  idle switches preserve exact artwork/context/dirty/Undo/Redo; successful
  activation resets, failed/canceled Open retains; eyedropper returns to both
  Draw variants and Escape restores the prior tool; Other tools remain reachable.
- [ ] Add trusted/gated assertions: stroke-switch creates exactly the existing one
  Undo; latest authorized request wins; stale request after Open/panel disposal or
  blur cannot switch/refocus; blocked/saving/modal/quarantine/rectangle/preview
  cannot admit Draw; Select retains floating-block placement/cancel controls.
- [ ] Add geometry/accessibility assertions: same toolbar/artwork bounds at fixed
  zoom after switching, same target cell from trusted pointer input, 48px-wide
  sidebar/tool buttons, keyboard Enter/Space activation and return to artwork,
  no focus stealing after modal/blur, short-window scrolling reaches tools/errors.
- [ ] Migrate affected existing drivers/readbacks to `tool-controls.js`, awaiting
  transitions instead of setting removed dropdown options. Inspect hits with
  `grep` for `big5-tool-mode`: keep other-tool tests, replace moved-tool drivers
  and universal effective-tool reads. Update isolated panel tests to click their
  own scoped visible controls; do not use a global driver against a second panel.
- [ ] Run toolbox, panel/input, drawing/split/eyedropper and other-tool checks below
  to GREEN. Sol reviews lifecycle boundaries and the complete first slice.
- [ ] Get early desktop feedback for design §7 before treating layout as accepted.
  Continue approved automated checks; if feedback changes semantics/scope, obtain
  that approval rather than silently extending the slice.

## Task 3 — Integrated regression and acceptance handoff

**Owner:** Sol coordinates and independently reviews; Luna/low may batch settled
test-driver or evidence-document edits. Resolve exact model IDs/variants at
dispatch; no helpers from an implementer.

**Files:** affected existing UI test drivers (inventory below),
`docs/development/artist-workflow.md`, and new
`docs/superpowers/plans/2026-10-25-contextual-toolbox-execution.md`.

**Interfaces:** use Task 2's public-control driver and production `ui.idle()`.
No additional product capabilities.

- [ ] Confirm coverage for consumers found by source inspection: `editing-tests`,
  `stamp-tests`, `freehand-tests`, `colorize-tests`, `eyedropper-tests`, `fill-tests`,
  `lines-tests`, `rectangles-tests`, `ellipses-tests`, `split-drawing-tests`,
  `resource-tests`, `character-bank-production-harness`, `personal-bank-workflow`,
  `personal-bank-authentic-tests`, `artist-workflow-ui`, `artist-workflow-tests`.
  Preserve old assertions on bytes, colours, history and safeguards; only replace
  UI access/observation and old presentation expectations where needed.
- [ ] Add a combined authentic workflow assertion using sidebar Draw/Select plus
  top-bar Stamp/Freehand, not direct tool-state mutation. Cover ordinary and split
  examples, one-stroke Undo/Redo, genuine save/Close/reopen, continued editing and
  artwork-only PNG. Observe a focused expected RED before any missing integration
  correction; run existing authentic harnesses unchanged in resource policy.
- [ ] Run the full final matrix below for the final tested source state. Preserve
  complete logs under `/tmp/opencode/contextual-toolbox/`, exact commands/exits,
  counts/skips, runtime/config/profile/font identities, original-file preservation
  evidence, and any failure/diagnosis. Rerun affected checks after corrections.
- [ ] Update the artist guide to describe actual accepted control locations and
  transient Draw memory; do not promise cross-document preference persistence.
  Record automation separately from user-reported Linux acceptance and outstanding
  platform/rights/BBS gates in the execution ledger.
- [ ] Independent Sol review covers the final diff, meaningful fixes and evidence;
  resolve blockers. Run `git diff --check`. Leave every change unstaged for user
  review; ask for scoped final desktop acceptance if not already obtained.

## Verification commands and resources

These are planned invocations, **not test results**. Actual execution evidence is
recorded separately. A missing local configuration/display tool is
a prerequisite failure, not a passing check or permission to install packages.

Public pure state check: `node --test test/big5/tool-state.test.js`.

Configured aggregate (the existing script runs three bounded headless stages):

```bash
npm run test:big5-all
```

Focused/extra stages below each use this exact prefix:

```bash
timeout --kill-after=5s 120s bash scripts/headless-run.sh
```

| Purpose | Command after prefix |
| --- | --- |
| First-slice UI/lifecycle | `npm run test:big5-editing -- --toolbox` |
| Existing panel/input | `npm run test:big5-editing -- --panel` then a separate invocation with `--input` |
| Freehand native/admission/authentic | `npm run test:big5-freehand-input` and separately `npm run test:big5-freehand-authentic` |
| Colorize regressions | `npm run test:big5-colorize` and separately `npm run test:big5-colorize-authentic` |
| Eyedropper return/capture | `node_modules/.bin/electron test/electron/eyedropper-harness.js` |
| Split settings/history | `node_modules/.bin/electron test/electron/split-drawing-harness.js` and separately the same with `--authentic` |
| Other tools reachable | `node_modules/.bin/electron test/electron/lines-harness.js`, then separate invocations for `rectangles-harness.js`, `ellipses-harness.js`, `fill-harness.js` |
| Personal-bank production interaction | `node_modules/.bin/electron test/electron/personal-bank-harness.js --interaction` |
| Integrated new/ordinary/split art | `node_modules/.bin/electron test/electron/artist-workflow-harness.js --new --config app/big5/data/default-config.json`, then separate `--ordinary` and `--split` invocations with that config |

Also run the existing six-stage bank matrix, which supplies its own per-stage
headless wrapper and 120s bounds:

```bash
npm run test:big5-banks -- --config app/big5/data/default-config.json
```

Headless wrapper default config:
`.local-corpus/moebius-experiment/profile-v1/config.json`. Full-UAO artist/bank
checks explicitly use `app/big5/data/default-config.json`; these are distinct
configurations, not interchangeable evidence. Use their existing resource
resolvers and report actual hashes at execution. Baseline rendering remains
Linux Electron 28 software rendering, 10×20 artwork cells, UMing face 0, and
`converter-shapes-v1`; do not silently fall back to other resources.

## Plan self-review and approval gate

- [x] Spec sections 1–4: Task 2 implements first-slice presentation and transitional access.
- [x] Spec section 5: Tasks 1–2 implement one owner and guarded production transitions.
- [x] Spec section 6: Task 2 covers reset/availability/preservation and stale work.
- [x] Spec section 7: Tasks 2–3 cover early feedback, final automation and acceptance.
- [x] Interface names match across tasks; test helpers remain in test files.
- [x] Review-focus cases have explicit owning tests; no new drawing semantics.
- [x] User reviews design and plan via summary, approves scope and recommended execution arrangement.

Recommended execution: Sol handles the coupled panel/input/lifecycle work, with
one narrow Luna assignment for settled pure/view code where useful, followed by
independent Sol review. This follows the project efficiency pilot rather than
spawning a fresh agent for every mechanical edit. The user has approved this
arrangement; implementation evidence and artist acceptance are recorded separately.
