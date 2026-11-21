# Half Block shapes — overnight resume handoff

Date: 2026-11-13. Repository: `/home/me/repo/moeB5ius`.

Status: **Historical overnight snapshot.** Execution subsequently resumed; the
user committed the partial feature as `849bfbd`. Consult the latest
[execution ledger](2026-11-12-half-block-shapes-execution.md) before choosing a
resume point. Do not repeat completed implementation from this snapshot's Task4
starting instructions or assume its old Git/unstaged state still applies.

## Immediate next action

Resume **Task4** of the approved
[implementation plan](2026-11-12-half-block-shapes-implementation.md): build the
production delayed-race, independent pixel and authentic editable-workflow checks.
Then complete Task5 independent Sol review/corrections, full final matrix,
documentation and separate final Linux artist acceptance. Do not redesign or ask
again for the already-approved plan/execution setup.

The user requested an overnight pause immediately after reporting **“works great”**
at the early interaction checkpoint. That report satisfies early feedback only;
it is not final acceptance or proof of every listed operation. Execution was paused;
there are no background test jobs to wait for.

## Approvals and constraints

- Written design approved after its summary; separate plan and recommended native
  inline Sol implementation / independent explicitly resolved Sol-medium review /
  existing checkout setup separately approved. No new branch/worktree required.
- No staging, commits, amendments, pushes, publication or unrelated cleanup. The
  user manages Git. Preserve all current implementation, tests, docs and evidence.
- Core pair solver/candidate/lifecycle integration stays with Sol; resolve actual
  model IDs/variants before dispatching independent review. No review has occurred
  for this feature yet. Coordinator owns sequential native verification.
- Keep all excluded scope unchanged: no flood Fill repair, Replace, ANSI export,
  resource/font/mapping/mask/geometry/storage-version changes or cross-platform/BBS
  claims. Two known Fill baseline failures remain explicitly outstanding.

## Essential reading

1. `AGENTS.md`; follow its required-reading and local-resource rules.
2. [Approved shape design](2026-11-12-half-block-shapes-design.md).
3. [Approved implementation plan](2026-11-12-half-block-shapes-implementation.md),
   especially Task4, Task5 and exact final matrix.
4. [Execution ledger](2026-11-12-half-block-shapes-execution.md), including rulings,
   RED/GREEN evidence and corrected checkpoint results.
5. [Accepted Draw design](2026-11-11-half-block-design.md) and
   [Draw execution/acceptance](2026-11-11-half-block-execution.md) for inherited rules.

The progress/design documents retain chronological earlier pending statements;
their front status and later ledger entries own current state. Do not treat older
Draw handoffs at `b1dcf4f` as current Git state.

## Git at pause — recheck on resume

Branch `p5.1.a`, HEAD `66647a6` (`Add accepted Draw Half Block painting`), local
tracking ref aligned without fetch. Previous `b1dcf4f` Shape Blink, `cafa72d` Draw
Blink. Index empty. All current shape implementation/test/docs work is unstaged;
new files are untracked. Never infer that the user committed/merged anything.

Changed tracked production:
`app/big5/{controller,draw-bar-view,half-block-edit,input,line-command,
notification-catalog,panel,session-line,session,tool-state}.js`, `app/css/big5.css`.
New production:
`app/big5/{half-block-pair,half-block-shape-path,half-block-shape-edit,
half-block-shape-view}.js`.
New tests: six `test/big5/half-block-shape-*.test.js` and
`test/electron/half-block-shape-process-tests.js`.
Only obsolete shape-Half-Block-disabled expectations changed in existing
`test/electron/{line-bar-process-tests,rectangle-bar-process-tests,
ellipse-bar-process-tests,shape-blink-process-tests,half-block-process-tests}.js`.
Design/plan/progress/ledger files dated2026-11-12 and this handoff are untracked.

## Implemented semantics

- Half Block mode in Line and Outline/Filled Rectangle/Ellipse, on square10×10
  half cells; centre-out Ellipse, equal radii circle, no new Shift constraint.
- Left paints captured sidebar FG; right captured sidebar BG. Glyph/Split/Right/
  Colorize settings remembered but inactive. Existing Draw remains sequential.
- Shapes group all current targets by gesture-start Big5 pair and solve complete
  masks before accepting each pair; no subset salvage. Safe other pairs still draw.
- Shared solver preserves untargeted visible/hidden pixels and physical Blink,
  exact aliases/no-op bytes and localized uniform bright→dark approximation.
- Replaceable full candidates from immutable original snapshot. Release waits for
  final captured endpoint and commits one full-context transaction. Interruption
  cancels the entire candidate; no Draw-style retained prefix.
- Actual visible-phase preview, event-transparent markers/status, one final counted
  approximation/skip notice. Explicit no-op static-phase enter/exit without clock
  reset. Projectv2/clipboardv3/static PNG unchanged.

## Verification at pause

Local evidence root: `/tmp/opencode/half-block-shapes/`. Preserve it; no cleanup.

- Fresh pre-change baseline public1210pass/2 optional skips, exit0. Separate Fill
  fixtures both exit1: `fill-tests.js:26` FG/BG0 instead of3 and
  `split-drawing-tests.js:79` BG0 instead of4. Exact bodies/log hashes are retained.
- Latest corrected checkpoint: **10/10 commands exit0**. Public core1234pass/
  3 labelled optional local-config skips/0fail,72.16s. Nine native runs include
  local/shipped shape **controls-only**, affected Draw/shape bars, Shape Blink with
  its delayed checks, Eyedropper bar, complete existing Draw Half Block checks.
- Configured shared pair matrices16/16 passed on unchanged pair dependencies;
  identity-checked reuse is documented. Complete configured aggregate and final
  matrix have **not** run for this feature yet.
- Results/argv/durations/log hashes: `corrected-checkpoint-results.json`.
  Public log SHA256
  `5c67e53c0b91afcdbe68abeb06898b2d63c6b2719478d8f29aa31618d8161f31`.
  All397 captured identities unchanged during/after those checks;
  `corrected-checkpoint-identities.json` and empty
  `corrected-checkpoint-identity-changes.json` bind source/test/script/config/font/
  original state. Recheck current identity before reuse; rerun affected checks.
- RED/GREEN preserved for missing shape APIs/input/controls, no-op hidden-phase
  preview, shared inventory array mutation, status input interception and missing/
  duplicated final feedback counts. No confirmed outstanding new defect is claimed,
  but pending broad race/pixel/workflow coverage and review may expose findings.
- Whitespace/local documentation links checked; nothing staged/committed. No
  native desktop compositor, Windows/macOS or BBS proof is claimed.

## Task4 starting points and resources

The session read (not modified) existing
`test/electron/{half-block-race-checks,half-block-raster-checks,
half-block-authentic-workflow-harness}.js` as reference. They show real
`Promise.resolve` renderer-yield gates, trusted CDP input, current-profile identity,
manifest-confined authentic reads, genuine Close/reopen, shaped clipping/overlapping
Move and decoded static PNG in both display phases. Adapt to whole-candidate
cancellation, not Draw prefix retention. Expected images must be independent.

Still create:
`test/electron/{half-block-shape-race-checks,half-block-shape-raster-checks,
half-block-shape-authentic-workflow-harness}.js`.
The new shape process harness unconditionally requires race/raster modules by
default; only explicit `--controls-only` skips them. Thus **no passing default/full
shape process run exists yet**. Do not mask missing modules with existsSync guards.

Use isolated authenticated Xvfb, never the user's desktop:

`timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/half-block-shape-process-tests.js`

Run authentic harness the same way. Repeat both with
`env MOEB5_LOCAL_CONFIG=app/big5/data/default-config.json` **after** the wrapper.
The wrapper's printed config precedes that override; record the harness's effective
resource identity, not just wrapper output. Default is the original-local config
`.local-corpus/moebius-experiment/profile-v1/config.json`.

UMing CN face0, baseline17, font SHA256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`;
local mapping `d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`,
shipped mapping `c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`.
Retain focused120s/115s watchdog and aggregate240s per-stage bounds, resource caps,
authentic originals and original-local B5-0022 byte58 exclusion. Three older
preview-feedback harnesses pin shipped config themselves; lifecycle helper
`line-control-lifecycle-tests.js` is renderer-loaded, not a standalone harness.

## Paste-ready resume

> Read AGENTS.md and
> docs/superpowers/plans/2026-11-13-half-block-shapes-resume-handoff.md; recheck Git
> status/branch/log and preserve all unstaged work. Design, plan and inline Sol /
> independent Sol-medium review / existing-checkout setup are approved. User said
> “works great” at the early interaction checkpoint, not final acceptance. Resume
> Task4 native races/pixels/authentic checks, then Task5 independent review/final
> matrix/docs and separate final artist gate. No staging or commits.
