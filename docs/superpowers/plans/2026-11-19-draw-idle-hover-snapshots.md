# Draw idle-hover snapshot implementation plan

**Status: closed on 2026-11-19.** The user reported that the desktop Draw
sanity check “seems fine” and asked to close the review. This is user-reported
acceptance, not native timing evidence or approval of broader optimizations.

Approved narrow design: [Draw panel refresh follow-up](../../development/draw-performance-baseline.md#approved-scope). Defer snapshots at the two idle-hover decision points rather than changing dirty tracking, panel fan-out, or rendering.

- [x] Add an opt-in deterministic regression assertion to the Draw benchmark: after collecting each detailed gesture, verify each changed publication still invokes the panel callbacks but reads zero full input snapshots inside them. Leave existing exact artwork and history checks intact. Run the blank fixture headlessly and verify it fails on the observed snapshot count before editing production code.
- [x] In `app/big5/input.js`, check whether ordinary hover is absent before fetching the snapshot, preserving the null-hover callback and prior tool/ownership checks. In `app/big5/half-block-input.js`, check whether hover is absent before fetching the snapshot, preserving preview cleanup and active ownership/interrupt checks. Preserve the existing evaluation order for actual hover and leave other modes unchanged.
- [x] Run the deterministic check against all three baseline fixtures and compare click/drag timings. Run the relevant Linux interaction/ownership and authentic split-colour workflow checks under `scripts/headless-run.sh` sequentially. Record evidence and desktop limits; do not stage, commit, push or switch branches.

Verification: run each fixture in a fresh process with
`MOEB5_DRAW_EXPECT_IDLE_HOVER=1 MOEB5_DRAW_PANEL_DETAIL=1` and
`MOEB5_DRAW_FIXTURE` set to `blank`, `B5-0012`, or `B5-0016`. Use the
report's benchmark command and reducer. Then run `npm run test:big5-all`
as configured, plus the following focused suites (each through
`timeout --kill-after=5s 120s bash scripts/headless-run.sh`):

- `node test/electron/fill-process-tests.js --hover-only`
- `node test/electron/eyedropper-process-tests.js`
- `node_modules/.bin/electron test/electron/half-block-process-tests.js`
- `node_modules/.bin/electron test/electron/half-block-shape-process-tests.js`
- `node_modules/.bin/electron test/electron/draw-replace-process-tests.js`
- `node_modules/.bin/electron test/electron/draw-blink-process-tests.js`
- `node test/electron/split-drawing-process-tests.js --authentic`

Execution evidence: `/tmp/opencode/draw-hover-red.log` shows the deterministic
failure on four snapshot reads before the production edit; the same blank
command afterward completed 30 gestures, including nine with tracing
(`/tmp/opencode/draw-hover-green.log`).

Independent review confirmed the guard order and real hover/ownership paths.
It identified that the assertion initially selected batches by the callback
count itself; the corrected assertion selects by the independent publication
marker and the review confirmed that correction. The measured files matched
all fixture/resource identities; a reduction of the recorded data using the
corrected predicate verified 540 publications with two callbacks and zero
idle-hover snapshots. The first outer verification runner expired mid-matrix;
completed benchmark, Fill hover, and Eyedropper evidence was retained.

The remaining runner completed Half Block, Half Block shapes, Draw Replace,
Draw Blink, authentic split drawing, and the corrected blank benchmark (all
exit 0). The configured aggregate exited 1 after 1,406 core passes and
successful runtime/renderer/UI suites: `test:big5-editing` failed on native
Backspace not changing B5-0012 (`test/electron/editing-tests.js:491`). Later
aggregate stages did not run. Logs: `/tmp/opencode/moeb5-draw-idle-final-VwcK6a/`.

Isolated comparison: `test/electron/editing-harness.js --authentic` exited 0
on both an archive of `902acba` and the optimized workspace, each using the
headless wrapper and the same local resources. The isolated runs did not
reproduce the aggregate Backspace failure and cannot establish its cause.
Logs: `/tmp/opencode/moeb5-idle-hover-head-oFPEZS/{baseline,current}.log`.

The unchanged aggregate rerun exited 0: 1,406 core passes, zero failures or
skips, and all configured Electron and workflow stages passed. The first
failure remains recorded; it was not reproduced or fixed. Log:
`/tmp/opencode/moeb5-draw-idle-aggregate-repeat.log`.
