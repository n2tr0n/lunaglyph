# P5.5 Half Block Responsiveness Implementation Plan

**Approved scope:** Reuse the dirty-check result for repeated reads of the
same live Half Block snapshot and save checkpoint. The user approved proceeding
from the Linux evidence; cross-machine measurement is still pending.

- [x] Add a deterministic regression that counts real hashes during repeated
  reads, and verify the dirty answer changes if a pending Save completes
  while a later Half Block stroke is active.
- [x] Keep the memo private to the session and scoped to the live Half Block
  snapshot and its history. Invalidate at a successful checkpoint update
  and when no Half Block stroke remains. Use the existing dirty check on a
  cache miss, retaining its validation and exact saved-state comparison.
- [x] Compare the same Linux replay before/after, including exact document and
  pixel hashes and one-step Undo/Redo. Run focused session and trusted-input
  Half Block checks and review save/activation boundaries.

Do not change brush geometry, gesture scheduling, rendering, history
transactions, or other tools. Leave changes unstaged.

## Linux baseline

At `b716b2f`, Electron 28.0.0, Xvfb/software, Intel Core Ultra 7 155H:
local B5-0012 (`376.ans`, SHA-256
`c73415d547e21cf9e0685ac15802796a8678fa0dee284b3adf76d949dbfdf4b5`),
80×23 cells at actual size; an editable right-edge test strip, width 1,
FG 14/BG 4, left button and a 43-point zigzag. Three unprofiled warm runs
of the serialized replay delivered all 42 move events and changed 54 cells
each. Median pointer-to-artwork DOM update was 158–160 ms; per-run p95 was
170–174 ms. At fixed 16 ms dispatch only 4 of 42 moves reached the renderer
in each warm run and the resulting stroke varied, so use the serialized run
for matched stroke comparisons. These measurements are not compositor latency.

The largest sampled path was `session.snapshot()` → `history.isDirty()`:
about 6.0 s of 9.6 s sampled, validating and hashing the same working document
repeatedly. A diagnostic-only memo gave 53–55 ms median / 63–67 ms p95 and
identical before/after cells and pixels, with exact one-step Undo/Redo.
Local evidence: `/tmp/opencode/p55-half-block-K3fiIN/summary.json`,
`/tmp/opencode/p55-half-block-puvVqL/summary.json`, and
`/tmp/opencode/p55-half-block-vMvvjb/summary.json`.

## Verification commands

The focused session test failed on five hashes for five repeated status reads
before the fix, then passed all 14 cases, including the pending Save regression.
To repeat the same headless benchmark with the local profile and without the
diagnostic memo, run from the repository root:

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh env \
  P55_MODE=serial P55_RUNS=4 ./node_modules/.bin/electron /tmp/opencode/p55-half-block-probe.js
```

For a matched comparison, use the same source SHA-256, mapping/font and actual
size, and verify that all 42 move events arrive. Exclude the first (warm-up)
and last (profiled) samples from the timing comparison. Keep the corpus and
probe outputs local; compare exact cells and pixel hashes between builds on the
same machine.

For a second machine, copy the probe privately, launch its locally installed
Electron from the same checkout root with `P55_MODE=serial`, `P55_RUNS=4` and
the equivalent `MOEB5_LOCAL_CONFIG`, and record display scale and whether
the run is native or headless. The probe uses isolated user data and verifies
the original artwork's hash before and after. Record each machine's before and
after separately; do not treat a native run and Xvfb as identical environments.

## Product replay and review

Without diagnostic overrides, the same three warm trials measured 52–55 ms
median and 62–66 ms p95 from pointer event to artwork DOM update. The p95
frame-callback gap was 83 ms in each trial (233 ms before). Across all five
replays, both builds received the same 42 moves, produced 43 artwork updates,
and changed the same 54 cells. State and canvas pixel hashes matched exactly;
each test verified one Undo restores the original state and pixels and one
Redo restores the stroke. Timing uses Xvfb, not native display presentation.
Product evidence: `/tmp/opencode/p55-half-block-Ro4lmw/summary.json`.

Independent Sol/medium review found no blocking issues. The focused
regressions now also prove that a new snapshot inside the same stroke
recomputes the result, and that an early Save failure cannot hang the test.

The configured Xvfb Half Block process checks passed (both buttons, native
input, exact pixels/history, and delayed Save/Undo/interruption). The authentic
workflow passed B5-0012 and B5-0021, with the existing B5-0022 exclusion for
the original-local mapping (`UNMAPPED_PAIR` at byte 58). Logs:
`/tmp/opencode/p55-product-process.log` and
`/tmp/opencode/p55-product-authentic.log`.
The configured Big5 core suite (`scripts/headless-run.sh npm run test:big5`)
passed all 1,423 tests; see `/tmp/opencode/p55-product-core.log`.
