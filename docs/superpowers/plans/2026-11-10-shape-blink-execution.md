# Shape Blink execution ledger

Plan and approved bounded design: [implementation plan](2026-11-10-shape-blink-implementation.md).

## Scoped user acceptance — 2026-11-10

After receiving the summarized five-part Linux desktop checklist, the user replied
**“confirmed all good”**. This records user-reported scoped acceptance of Shape
Blink for Line/Rectangle/Ellipse, including apply/remove, styles, independent-half
targeting, preview/cancellation/history, editable reopen/PNG and the listed accepted
tool regression checks. It is not screenshots, per-case attestation, new automated
evidence, Windows/macOS/BBS validation or broader release approval. It supersedes
pending desktop-acceptance wording at historical checkpoints below. The two known
Fill fixture failures, historical native Right assertion and deferred loader Minor
remain recorded; acceptance does not erase them.

## Setup

- User approved design/chat plan, then confirmed inline Sol execution, independent Sol review and existing checkout on 2026-11-10. No Git writes authorized.
- Rechecked `p5.1.a`, HEAD `cafa72d`; normal checkout, empty index. Only our untracked implementation plan existed at start. Preserve all subsequent user work.
- Full logs/private identities: `/tmp/opencode/shape-blink/`. Reuse dependencies and existing resources, no installations. Automated Electron uses `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron <harness>`; Node process drivers use `node` instead. Wrapper supplies original-local config; shipped overrides go after wrapper. Aggregate retains its existing 240s per-stage bounds.
- Ruling: use this tracked execution ledger and local logs instead of commit-based scratch tooling — user forbids staging/commits and explicitly selected the existing checkout — cost if wrong: evidence must be read from the ledger/diff, not per-task commits. Do not delete evidence at completion.

## Pre-flight interfaces

| Tasks | Producer → consumer | Finding |
| --- | --- | --- |
| 1 → 2 | Exact begin shape `mode: blink` plus Boolean; existing family token/update/commit | Input must omit all brush/colour fields and use state profile hash. |
| 1 → 3 | Replaceable width-one candidate rendered through existing paired renderer | Base remains committed until one release; cancel discards all, unlike Draw's published prefix. |
| 2 → 3 | Captured button/geometry and resource owner | Must validate through queued publication, not only pointer movement/release. |
| 1–3 → 4 | Final source/test/resource identities | Fresh matrix, independent review and desktop acceptance remain distinct. |

## Tasks

- [x] 1. Strict shape Blink command and candidate planner.
- [x] 2. Controls and captured pointer ownership.
- [x] 3. Delayed publication, paired previews and authentic workflow.
- [x] 4a. Independent review, final matrix and documentation.
- [x] 4b. User-reported scoped Linux desktop acceptance.

## Evidence

- Baseline public core exit0: 1160 total / 1159 pass / 1 optional skip / 0 fail (`baseline-core.log`).
- Task 1 genuine RED: 22 unsupported-mode failures (`task1-red.log`); focused GREEN: 97/97, no skips/failures (`task1-green.log`). Includes exact half flags/context/history, no-op Redo, replacement, clipping and delayed cancellation/immutability.
- Task 2 genuine production RED: disabled `#big5-line-blink` (`task2-red.log`). Trusted input then passed all three families/styles/actions (`task2-input-rerun.log`). Initial harness expected shared Split to reset per family; corrected its setup to explicitly enable the preserved shared state, not product behavior. Test-only attempted glyph-status replacement was removed on inspection because production renderer is frozen; actual two-cell sampled brush is covered in Electron and unavailable glyph is covered by core admission tests. Later final runs must include the corrected assertion.
- Shared test driver `shape-blink-driver.js` supplies explicit trusted CDP mouse type/button masks and controllable idle waits for input/race/authentic checks; no production test hooks added.
- Task 3 local production/races exit0 (`task3-races.log`): all three shape families, queued begin/update/commit, coalescing, tool/modal/style/geometry/capture/blur retirement, Undo/PNG, canceled/successful close and replacement, both displayed phases and view-only ticks. These are added tests of reused lifecycle paths, not newly reproduced product defects.
- Six sequential focused checks all exit0; exact argv/durations in `focused-results.json`: new authentic local/shipped, new shipped input/races, all three existing shape bars. Local authentic passes B5-0021/B5-0012 with unchanged B5-0022 byte58 mapping exclusion; shipped passes all three. Trusted shape edits retain original raw hashes, exact half flags/Undo/Redo, v2 save, true close/reopen, continued shape edits and static visible PNG when export starts hidden. No new frozen pixel baseline claimed.
- Independent read-only review dispatched to resolved `openai/gpt-6.1-sol#medium`, session `ses_e37458f66ffeea4EMJHjX7H16m`; no helpers/Git writes. Reviewer owns scoped Node checks only; coordinator owns sequential Electron matrix.
- Final sequential matrix started through `/tmp/opencode/shape-blink/run-matrix.py`; captures before/after source/test/script/config/font/corpus identities and full logs. Outcomes pending. Supplementary 132-cell/batch-boundary core test also awaits this final run. No full-completion claim yet.

## Independent review and correction

- Reviewer independently ran the six-file focused core suite: 98/98 pass, zero skips/failures, including the supplementary batching case. Scoped review found no Critical, one Important cadence defect and one Minor test-loader issue. No product edits by reviewer.
- Important reproduced through trusted production input and the actual controller clock with deterministic time/scheduling dependencies: original hidden at 500 ms, zero-Blink candidate at 600 ms, focused Escape cancellation at 650 ms incorrectly restored visible. Genuine RED `review-cadence-red.log`; the previous blur test could not prove cadence because blur intentionally resets it.
- Corrected only `controller.js` publication policy: while a shape candidate is active, retain committed Blink cadence even if displayed candidate has no flags; display visible-only candidate canvases independently of logical clock phase. Existing clock interface/timing unchanged. Focused GREEN `review-cadence-green.log`, including original hidden phase through 999 ms and original visible boundary at 1000 ms (not 1150 ms).
- First matrix interrupted for this correction by terminating only the identified agent-owned runner/process descendants. Completed public core: 1183 total / 1182 pass / 1 optional skip / 0 fail. Interrupted aggregate is not a pass or product failure. Preserve first logs/results under `/tmp/opencode/shape-blink/initial-matrix/`; rerun the entire final matrix after correction, rather than infer stale evidence.
- Final: minor (deferred): process fixture's `existsSync` guard can silently omit the mandatory race module if that file is absent. The module is present and explicitly ran in recorded checks; final source identities bind it. This test-harness robustness issue does not change product behavior or waive lifecycle coverage.
- Final: Ruling: reviewer did not execute Electron, native/platform/BBS or historical failures — coordinator owns fresh Electron/aggregate checks and comparison of the separate Fill failures; desktop/platform/BBS and historical Right-assertion cause remain unclaimed — cost if wrong: automated evidence cannot establish those excluded behaviors. Retain original-local B5-0022 mapping exclusion and no new frozen pixel oracle.
- Supplementary required reading completed: PNG-first handoff, completed intake and converter report. No acquisition, asset, rendering-profile or BBS scope change.
- Added a delayed SaveAs case to the production race suite: saved v2 state must equal committed base, not held flags; late release is inert. Full corrected matrix restarted with this final test/controller identity. No further product/source edits while it runs; outcomes pending.

## Final matrix and invocation correction

- Corrected-state matrix: 27 sequential commands; 22 exit0, two exit1 matching the documented Fill failures, three exit124 requiring diagnosis. All **595** source/test/script/config/font/corpus identities match before/after; `matrix-identity-changes.json` is empty. Full exact argv/exits/durations/log hashes: `/tmp/opencode/shape-blink/matrix-results.json`, SHA-256 `7f61a7f553764a6cb876185d1208252069f29428f097e147c1cf5ae25457f222`.
- Public core: **1182 pass / 1 optional local skip / 0 fail**. Configured aggregate: **exit0**, 308.688 s; core **1183/1183 pass**, no skips/failures, runtime/render/UI/editing/selection/Stamp/Freehand/authentic stages pass. Both integrated corpus checks retain **28 frozen exact renders / 2 exclusions / 1 newly supported Blink case** without new B5-0022 frozen-pixel approval. Aggregate log SHA-256 `096a3c4d94555c89ffb3d1af15d821691519eecfad96c9f1685269483776fc66`.
- Both final new Shape Blink input/race/authentic configurations exit0, including exact cancellation cadence and delayed SaveAs. Prior Draw Blink/raster/lifecycle/authentic, Draw bar/Colorize, all shape bars/Split, local/shipped Eyedropper/readout/startup and Fill wrapping exit0. Static visible PNG and original resource/source identities retained.
- Separate `fill-process-tests.js` still fails `fill-tests.js:26` with unchanged region FG/BG 0 instead of 3; `split-drawing-harness.js` still fails `split-drawing-tests.js:79` BG0 instead of4. Compared exact assertions with preserved untouched-HEAD logs `/tmp/opencode/draw-blink/baseline-{fill,split}.log`; same failure signatures. No later fail-fast checks are implied, no Fill fix or all-tests-green claim.
- Task 4: Ruling: `lines-process-tests.js`, `rectangles-process-tests.js` and `ellipses-process-tests.js` are Node drivers that spawn Electron, despite their names — correct the plan to launch them with Node at the same 120s bound — cost if wrong: a harness prerequisite/lifecycle failure could still obscure product results, so require fresh exit0. The three erroneous direct-Electron runs reached child-suite PASS messages then timed out because the extra Electron parent remained alive; these are invocation failures, not product timeouts or passes. No timeout/assertion/resource policy changed. Corrected sequential reruns pending in `corrected-drivers-results.json`.
- Final `git diff --check` exits0; index remains empty and HEAD unchanged at `cafa72d` on `p5.1.a`. Changed Markdown local links verified. No staging, commits, branch/worktree changes or publication.

## Final closeout — implementation and automated verification

- All three corrected Node drivers exit0 at unchanged bounds: Lines 18.269 s, Rectangles 21.912 s, Ellipses 34.803 s. Exact commands/log hashes in `corrected-drivers-results.json`; all 595 previously captured identities still match (`corrected-drivers-identity-changes.json` empty). No source/test/resource changes after the final matrix started. The three original invocation timeouts remain recorded, not erased or recast as passing runs.
- Effective final matrix: **25 exit0 / 2 known baseline Fill exit1**, with the three mis-invoked driver entries superseded by explicit corrected runs. Configured aggregate/core and all scoped new and affected tool checks pass. **Not all tests are green** because the separately run Fill assertions still fail as documented above.
- Final: fixed cancellation cadence — production focused Escape regression RED→GREEN, configured suite 1183/1183 and local/shipped shape/race checks pass. No fresh reviewer rerun is claimed; the independent review identified the defect and coordinator verified its scoped correction. One test-loader Minor remains deferred above; no remaining confirmed production defect is identified.
- Changed production files: `app/big5/{controller,draw-bar-view,input,line-command,panel,session-line,tool-state}.js`. Added `test/big5/shape-blink.test.js` and `test/electron/shape-blink-{driver,process-tests,race-checks,authentic-workflow-harness}.js`. Updated existing `test/electron/{draw-bar,draw-blink,ellipse-bar,line-bar,rectangle-bar}-process-tests.js`, `docs/development/{artist-workflow,ui-style}.md`, this ledger and its companion implementation plan. No third-party resources or formats changed.
- Automated/review work is complete; user subsequently confirmed scoped Shape Blink Linux desktop acceptance as recorded above. Draw's earlier scoped acceptance is preserved, not used as evidence for this acceptance. Half Block, colour Replace, ANSI output, platform/BBS and broader release approval remain outside this slice.
- Final evidence reconciliation (`final-reconciliation.json`): all 595 source/test/resource identities unchanged; all passing, known-Fill-failure and corrected-driver logs match their recorded hashes. Two superseded timeout logs gained only the exact late Electron `exited with signal SIGTERM` line after their hashes were captured; stripping that suffix reproduces each original hash. Preserve original hashes plus final hashes/suffix evidence rather than silently replacing the record. No success evidence changed. Final local-link/whitespace checks pass, index empty, branch/HEAD still `p5.1.a` / `cafa72d`.

## Scoped Linux desktop checklist — accepted by user report

Using normal `npm start` with the existing valid resources (not a diagnostic launch):

1. Select Blink in Line, Rectangle and Ellipse. Left drag applies; right drag removes. Check Rectangle/Ellipse Outline/Filled and the accepted corner/centre-out geometry.
2. Cross only one half of a split Big5 glyph. Only that physical half's ink disappears; its own background and the other half remain unchanged. Shape Blink must not inherit whole-character Colorize targeting.
3. Move the held endpoint: only the latest candidate remains. Release gives one exact Undo/Redo. Start removing the last blinking cell, then Escape while focused: artwork and original cadence restore. Changing mode/style or opening the chooser cancels, and late release must not commit.
4. Save `.mb5`, close/reopen and continue shape Blink edits. PNG stays static visible artwork even when export begins during hidden display.
5. Briefly check accepted shape Split/Right Character/Colorize, Draw Blink/Colorize, Eyedropper exact-byte/two-half readout and return, and ordinary Fill. Report any regression separately from the two known automated Fill fixture failures.

Automation is not a native-compositor demonstration or user acceptance. The user's
subsequent confirmation is recorded separately above. Windows/macOS, BBS/ANSI
export, Half Block, colour Replace and broader P5/release acceptance remain separate.

Acceptance bookkeeping changes documentation only; no product tests were rerun or
new automated evidence claimed. Git was rechecked at `p5.1.a` / `cafa72d`, preserving
existing source/test/documentation work. No staging, commits or publication.
