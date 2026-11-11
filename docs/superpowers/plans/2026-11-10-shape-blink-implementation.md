# Shape Blink Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `executing-plans` for inline execution, or `subagent-driven-development` if the user selects it. Track steps with the checkboxes below. Repository Git restrictions override generic commit steps.

**Goal:** Enable independent physical-cell Blink apply/remove through Line, Rectangle and Ellipse without changing accepted tools.

**Architecture:** Extend the existing strict endpoint-candidate command union with Blink mode. Reuse shape target generators at width one and `planBlinkBatch`, retaining render-before-publication, replaceable previews and one commit per completed shape. Reuse the completed paired renderer, view clock and project/clipboard formats unchanged.

**Tech Stack:** Existing CommonJS JavaScript, Node tests, Electron 28/Canvas and tracked Xvfb wrapper; no new dependencies/assets.

**Spec:** The approved bounded design is recorded in “Approved design” below. Background authority: [Draw Blink design](2026-11-10-blink-design.md), [Draw execution/acceptance](2026-11-10-draw-blink-execution.md), and [accepted shape Split](2026-11-09-shape-split-execution.md). This plan adds Shape Blink only; it does not retroactively broaden the Draw slice.

**Status:** User approved the short chat design and plan with “yes” on 2026-11-10, including gestures and physical-cell targeting, then confirmed inline Sol implementation with independent Sol review in the existing checkout. Implementation, automated verification, independent review and scoped correction are complete. The user subsequently confirmed scoped Linux desktop checks with “confirmed all good” on 2026-11-10, separately from automation. Progress, known failures, deferred minor and evidence: [execution ledger](2026-11-10-shape-blink-execution.md).

## Approved design

- Blink is mutually exclusive with Character/Colorize in each shape bar. Left-drag applies; right-drag removes, captured at pointerdown. Clicking active Blink returns to that family's Character mode; Colorize remains directly selectable.
- Reuse existing Line endpoints, Rectangle opposite corners and Ellipse centre-to-radius geometry. Rectangle/Ellipse retain Outline/Filled. Single-point and degenerate shapes use existing width-one targets; ellipse edge clipping remains centred on the original origin.
- Target only generated physical cells, never whole owners or the selected glyph's width. A touched continuation changes independently; bytes, owners, colours, cursor and selection are unchanged. Spaces may carry Blink without visible ink.
- Held previews replace the preceding endpoint candidate from the committed base; they do not accumulate. Release commits one exact Undo step. Cancel discards all candidate work. No-op/rejected/canceled work preserves Redo and dirty/checkpoint state.
- Capture button, geometry and document/resource ownership. Matching release is required. Tool/style/modal/resource/geometry changes, capture loss, blur and replacement invalidate the candidate; late input cannot revive it. Retain matching held-button mousemove fallback. Restrict context-menu suppression to Blink's right-button action.
- Preserve Split/Right and FG/BG masks, but make them inactive in Blink. Do not require a usable selected drawing glyph to edit Blink. Preserve Eyedropper sampling/readout/cursor and return to the originating shape Blink mode.
- Reuse paired visible/hidden candidate rendering and the existing 500 ms visible / 500 ms hidden clock without restarting cadence on publication. PNG remains static visible-phase committed artwork. No new storage/render/clock interface is authorized.

## Global constraints

- Starting inspection: clean branch `p5.1.a`, HEAD `cafa72d`, newer than the Draw ledger's historical unstaged checkpoint. Recheck status/branch/log before execution; preserve all subsequent user work.
- No staging, commits, pushes, branch/worktree changes or publication without specific user authorization. Leave changes unstaged.
- Keep Boolean per-cell Blink, FG 0–15, BG 0–7, exact bytes/aliases, source retention, pinned mapping/font/palette and 10×20 cells unchanged.
- Preserve Draw Blink, shape Character/Colorize Split/Right, Draw Colorize, standalone Colorize, Eyedropper and Fill. Do not route through legacy CP437 BG-bit Blink.
- Half Block, colour Replace, ANSI export, optional IME and broader release/platform/BBS work are excluded.
- Electron automation uses isolated Xvfb through `scripts/headless-run.sh`, pinned software rendering, existing 120s focused bounds and 240s per aggregate stage. No installs, relaxed assertions, increased resource caps or automatic timeout increases.
- Distinguish public, configured, authentic and user-reported desktop evidence. Preserve the two baseline Fill failures, historical unreproduced native Right assertion, original-local B5-0022 byte58 mapping exclusion and lack of a separately approved B5-0022 frozen pixel baseline. Xvfb is not native-compositor, Windows/macOS or BBS proof.
- Sol owns coupled command/input/lifecycle/history integration. Recommend inline Sol implementation plus independent Sol review. Resolve actual model and effort before dispatch; do not assume effective effort or change global configuration. Narrow settled mechanical work may use resolved latest Luna under AGENTS.md; no extra dispatch is required for coordination.

## Review focus

1. Right-button chord/release mismatch must not accidentally commit a remove shape or broaden non-Blink admission (Task 2).
2. Selected glyph unavailable or two cells wide must not block or widen Blink targets (Tasks 1–2).
3. Delayed rendering plus away/back admission, modal or geometry changes must not revive stale candidates (Task 3).
4. Shrinking/moving endpoint previews must restore prior candidate-only flags, including both displayed phases (Tasks 1/3).
5. Removal of the last Blink flag must retire hidden-phase display safely; cancellation must restore the committed phase collections without restarting cadence (Task 3).

## File responsibilities

- Modify `app/big5/line-command.js`: strict mode-specific capture, retaining public exports/command names.
- Modify `app/big5/session-line.js`: explicit Character/Colorize/Blink planner selection; existing target generation, batching and history ownership.
- Modify `app/big5/{tool-state,panel,draw-bar-view,input}.js`: three tool values, mode controls, captured input and cancellation. Change `controller.js` only if needed to invalidate ownership at an observed transition; do not add a parallel lifecycle.
- Reuse unchanged `app/big5/{blink-command,blink-edit,stroke-path,renderer,blink-clock}.js` unless a scoped defect demonstrably requires escalation.
- Create `test/big5/shape-blink.test.js`, `test/electron/shape-blink-process-tests.js`, `test/electron/shape-blink-race-checks.js` and `test/electron/shape-blink-authentic-workflow-harness.js`.
- Modify existing Blink/shape bar test expectations only where enabled Shape Blink intentionally supersedes pending status. Preserve remaining behavior assertions.
- Update `docs/development/{artist-workflow,ui-style}.md` and create `docs/superpowers/plans/2026-11-10-shape-blink-execution.md` with evidence/acceptance status at execution.

## Task 1: Strict shape Blink commands and replaceable candidates

**Interfaces:** Keep `captureCandidateCommand(command)` and the existing begin/update/commit/cancel Line/Rectangle/Ellipse families. Begin Blink fields are exactly `{type, lineId, documentEpoch, profileHash, mode: 'blink', origin, blink}` plus required `fill: 'outline' | 'filled'` for Rectangle/Ellipse. `blink` is strictly Boolean; reject bytes/attrs/fg/bg/paint flags/right/extras. Updates and terminal commands retain their current exact schemas. Reuse `planBlinkBatch(before, {blink, targets}, profile)` in batches of at most 128.

- [ ] Add `shape-blink.test.js` tests for all families/apply/remove and outline/filled where applicable. Assert continuation-only edits, unchanged owner partner, colours/aliases/context, spaces, reverse/degenerate/clipped paths and selected two-cell brush independence. Assert endpoints replace rather than accumulate candidates, base history is unchanged while held, one exact Undo/Redo, and no-op Redo retention.
- [ ] Add strict capture tests rejecting non-Booleans, missing/extra fields, accessors/proxies without invoking traps, malformed identity/points/style, and caller mutation. Assert Blink needs no glyph lookup/status; Character retains those checks.
- [ ] Run `node --test test/big5/shape-blink.test.js`; record genuine unsupported-Blink RED, not setup failures.
- [ ] Extend exact command capture and coordinator mode routing. Generate width-one shape targets and call Blink planner with `{blink, targets}`, not `{brush, targets}`; preserve explicit Character/Colorize behavior, cancellation/version guards and whole-shape transaction.
- [ ] Run `node --test test/big5/shape-blink.test.js test/big5/session-line.test.js test/big5/rectangle-session.test.js test/big5/ellipse-session.test.js test/big5/shape-split.test.js test/big5/blink-edit.test.js`; require zero new failures.

## Task 2: Shape controls and captured pointer ownership

**Interfaces:** Add `line-blink`, `rectangle-blink`, `ellipse-blink` to tool state and shape-family predicates. Reuse `createDrawBarView(... onBlink)` / `update({blink, ...})` for every family. Blink input captures `{blink: event.button === 0}`, matching button/mask and geometry plus existing token/resource owner; no new session command family or public sampling attribute.

- [ ] Add trusted production input tests for each shape, both actions and styles, half-only flags, held candidate versus committed state, pressed/disabled controls and unchanged compact bar layout. Assert right press is rejected for Character/Colorize, wrong-button release does not commit, extra press cannot replace an active gesture, and pointer/mouse fallback cannot edit twice.
- [ ] Cover unavailable/two-cell brush independence, preserved inactive Split/Right/masks, active Blink toggle to Character, direct Colorize switch and Eyedropper return without artwork mutation. Retain Half Block/Replace disabled.
- [ ] Run `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/shape-blink-process-tests.js`; record disabled controls or absent tool route RED.
- [ ] Implement controls/tool routes and mode-specific input ownership. Check captured geometry before movement and release; cancel the entire candidate on mismatch. Reuse existing mouse-pointer fallback and cancellation paths. Matching-button release only; scope context-menu suppression as for Draw Blink. Do not alter accepted Character/Colorize targeting or Draw stroke-prefix semantics.
- [ ] Update only obsolete shape-Blink-disabled expectations in existing shape bars and `draw-blink-process-tests.js`, preserving other assertions. Run the new harness and all three bar fixtures via the focused wrapper; require exit 0.

## Task 3: Delayed publication, paired previews and authentic workflow

**Interfaces:** Reuse the production coordinator's `snapshot().line.render`, both phase canvas collections and actual renderer-yield gating pattern in `test/electron/blink-race-checks.js`. No test-only rendering implementation. The process harness invokes new race checks before exit.

- [ ] Add core tests for cancellation during render, render failure, token reuse, stale epoch/profile and immutable queued capture. Assert no history/Redo/dirty change and no candidate publication after revocation.
- [ ] Add race checks using trusted input without unconditional idle waits: delayed begin/update/commit; endpoint replacement; tool/style and modal away/back; geometry change while held or after release before render completes; capture loss/blur; Undo, Save/PNG, canceled/successful close, replacement and disposal. Assert committed base survives cancellation and late release is inert. Cover both phase collections, removal of last flag, unchanged cadence and no tick history/raster work.
- [ ] Run new core/process checks before lifecycle changes; record behavior gaps honestly. A new scenario passing already is added coverage, not a fabricated product RED. Make only scoped lifecycle corrections required by failing assertions.
- [ ] Add authentic workflow harness using intake manifest paths/hashes, not guessed filenames: ordinary/split authentic artwork, shape Blink on an independent half, exact Undo/Redo, v2 save to agent-owned output, true close/reopen, continued shape editing and PNG equal to visible committed artwork even during hidden display. Keep originals read-only. Reuse explicit shipped resources for B5-0022 and record original-local mapping exclusion separately.
- [ ] Run new process/authentic harnesses with the focused wrapper and original-local configuration; repeat both with `env MOEB5_LOCAL_CONFIG=app/big5/data/default-config.json` after the wrapper. Require zero unexpected failures and record any case exclusions precisely.

## Task 4: Independent review, final matrix and desktop gate

- [ ] Obtain independent resolved Sol review of scoped implementation/tests against this approved design, especially strict schemas, right release, candidate replacement, paired publication and admission round-trips. Correct findings test-first; rerun affected checks. Reviewer must not dispatch helpers or write Git.
- [ ] Run sequential final matrix, retaining exact argv/exit/count/duration and source/test/config/font/corpus/log hashes under `/tmp/opencode/shape-blink/`:
  - `env -u MOEB5_LOCAL_CONFIG npm run test:big5`
  - `npm run test:big5-all` (no shorter outer timeout).
  - New shape process/authentic harnesses in both configurations described above.
  - Through `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron`, run `test/electron/{draw-blink-process-tests,blink-renderer-harness,blink-lifecycle-process-tests,blink-authentic-workflow-harness,draw-bar-process-tests,draw-colorize-process-tests,line-bar-process-tests,rectangle-bar-process-tests,ellipse-bar-process-tests,shape-split-process-tests,eyedropper-bar-process-tests,eyedropper-startup-process-tests,fill-wrap-process-tests}.js`, each separately.
  - Through `timeout --kill-after=5s 120s bash scripts/headless-run.sh node`, run `test/electron/{lines-process-tests,rectangles-process-tests,ellipses-process-tests}.js`, each separately. These are Node drivers that spawn their own Electron child, not direct-Electron harnesses (corrected during execution; original invocation failures retained in ledger).
  - `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/eyedropper-process-tests.js`, original-local and explicit shipped configuration after wrapper.
  - Separately `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js` and direct-Electron `test/electron/split-drawing-harness.js`. Compare the two known failures against recorded evidence and untouched baseline if necessary; do not silently fix/omit them or claim all tests green.
  - `git diff --check`, scope review, and read-only index/status inspection.
- [ ] Update workflow/UI docs and execution ledger with exact final results, independent review, exclusions and outstanding acceptance. Historical Draw evidence remains historical; do not represent it as a fresh run.
- [ ] Request normal-launch Linux desktop checks: all three Blink shapes/apply/remove; Outline/Filled; one-half boundaries and visible own-BG hiding; replaceable held candidate/cancel; exact Undo/Redo; save/reopen/continued editing/static PNG; accepted Split/Right, Draw Blink/Colorize, Eyedropper and ordinary Fill regression. Record the user's report separately from automation. No Windows/macOS/BBS/release claim.

## Self-review and execution handoff

Approved interactions map to Tasks 1–2, asynchronous/paired/authentic invariants to Task 3 and preserved evidence/acceptance boundaries to Task 4. Review-focus items 1/2/3/4/5 have explicit tests above. Blink planner and shape coordinator call shapes remain distinct; no mode falls through to a colour planner. No resource, storage, renderer or cadence redesign is included.

Confirmed execution: inline Sol plus independent Sol review in the existing checkout (user: “yes”). Continue approved execution without repeating settled design or execution questions. No Git writes authorized.
