# P4.5 — bounded dirty-check cache execution

## Authorization and scope

The user approved the short in-chat design and repeated-query target with
“sounds good”: optimize repeated dirty queries only in `app/big5/edit-history.js`,
without changing rendering, input scheduling, transaction validation, public APIs,
storage, bytes, split colours, history contents/order or runtime configuration.
The approved target is at least **90% less elapsed time** for warmed repeated
queries on an unchanged snapshot, measured against an unchanged baseline.
This is not an input-to-visible latency budget or P4.5 acceptance.

Execution stays on the user-managed `P4.5` checkout, HEAD `8b474b2` at baseline.
Existing profiling documentation changes are preserved. No Git staging, commits,
pushes, branch changes or resource acquisition are authorized or performed.

Checklist:

- [x] Capture unchanged Linux baseline before production changes.
- [x] Write regression tests and observe expected failures before implementation.
- [x] Implement instance-private ownership and weak dirty-answer caching.
- [x] Run focused history checks and public core tests.
- [x] Check repeated-query budget and matching benchmark/resource identities.
- [x] Independent read-only Sol review.
- [x] Complete configured core/Electron/authentic-workflow matrix.
- [x] Investigate mixed first-pass command timings with a paired comparison;
  full controller/native interaction conclusion remains open.
- [ ] Obtain native Windows before/after comparison and user feedback.

## Implementation and trust boundary

`app/big5/edit-history.js` registers only detached copies which have passed existing
snapshot validation and recursive freezing. An instance-private WeakSet records
ownership; a WeakMap stores boolean dirty answers. The first query still executes
the original validation/hash path. Further queries on the same owned snapshot
reuse that answer until a successful `markSaved()` replaces the WeakMap.

Successful save invalidation applies even when an older snapshot finishes saving
while newer edits exist. Failed saves retain both checkpoint and cache. Undo/Redo
context snapshots are owned; external candidates, arbitrary frozen objects,
snapshots from another history, and uncommitted stroke candidates remain on the
validating path. No global cache or strong snapshot collection was introduced.
Profiles are fixed for the history instance; production resource/profile changes
construct a new history. No assumption of trust is based on `Object.isFrozen()`.

`test/big5/edit-history-dirty-cache.test.js` adds 15 checks covering owned initial,
move/commit/no-op/Undo/Redo snapshots, successful/historical and failed saves,
mutable/shallow/deep-frozen/other-history candidates, invalid context wrappers,
separate checkpoints, foreign profile identities, and caller-mutation isolation.
Real profile lookups are counted without replacing lookup/validation results.

## Evidence so far

Full local artifacts:
`.superpowers/sdd/2026-10-17-p4-5-performance/dirty-cache/`.

- RED: `node --test test/big5/edit-history-dirty-cache.test.js`, exit 1;
  **7 failures / 8 passes**, expected repeated-validation assertions.
- GREEN: `node --test test/big5/edit-history-dirty-cache.test.js test/big5/edit-history.test.js test/big5/history.test.js test/big5/freehand-history.test.js`,
  exit 0; **81/81 passed**.
- Public core: `npm run test:big5`, exit 0; **908 passed, 1 optional local-fixture
  skip, zero failures (909 total)**. No configured local resources supplied to
  this public-core invocation.
- Independent read-only review: resolved `openai/gpt-6.1-sol#medium`, session
  `ses_eb2e16a18ffeSpHLd5pN10okK5`; no Critical/Important/Minor findings.
  Reviewer independently ran the focused **81/81** checks. Native Windows,
  full-suite and benchmark conclusions were explicitly outside its verification;
  the coordinator retains those responsibilities. Arbitrarily mutable injected
  profiles are outside the production-profile immutability assessment.

### Linux repeated-query and command probes

Exact invocations, each exit 0:

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron .superpowers/sdd/2026-10-17-p4-5-performance/dirty-cache/benchmark.js before
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron .superpowers/sdd/2026-10-17-p4-5-performance/dirty-cache/benchmark.js after
```

Authenticated isolated Xvfb 1280×1024×24, no TCP; the wrapper supplies mandatory
original `MOEB5_LOCAL_CONFIG`. The probe explicitly selects
`app/big5/data/default-config.json` (full UAO), as in the prior exploration.
No desktop display, GPU/runtime changes, CPU throttling or tracing is used.
The probes ran sequentially, without concurrent test-suite execution.

Each case uses the same real renderer/profile; three command-workload repetitions,
then a separate edit history built from that case's state, 20 warmup dirty queries
and five timed batches of 500 queries. All results are asserted clean. Cases:
blank-equivalent one-byte-space import (not a cold File/New measurement), authentic
B5-0021 and authentic B5-0012. Exact state restoration after each command Undo
group and raw-input hash preservation are asserted by the reused probe. This is
not a complete correctness or native interaction oracle.

| Case | Before median batch, ms | After median batch, ms |
| --- | ---: | ---: |
| Blank-equivalent 80×23 | 1,069.9 | 0.1 |
| B5-0021 | 1,080.1 | below timer resolution |
| B5-0012 | 1,047.1 | below timer resolution |

Every after batch was at most approximately 0.1 ms, so the **90% reduction target
is met**. Zero clock deltas do not mean zero computation; do not report an infinite
speedup or literally 100% eliminated work. This measures repeated unchanged
queries only, not first queries, edits, rendering or Windows latency.

The benchmark and renderer-probe hashes, config hash, Electron versions, CPU/OS,
case dimensions, profile/rendering identities and authentic input hashes agree
before/after. Of the selected production source hashes only `edit-history.js`
differs. The mapping hash is
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`, font hash
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, matching
the user-supplied Windows resources. Linux/Windows runtime fingerprints differ
by platform as expected; this is not a claim of equivalent native presentation.
Memory samples are retained, but noisy `process.memoryUsage()` readings are not
a retained-heap/leak test or a memory-regression-budget result.

First-pass command medians are **mixed**: Move-position completion improves about
5–19%, while typing ranges from approximately unchanged to 15% slower depending
on case. The simple before/after runs do not establish the cause of that variation
or an overall typing win. No speculative additional product change is authorized
by these results.

A follow-up paired probe alternated baseline/optimized session implementations in
the same Electron renderer, using actual production resources/rendering, six rounds
per implementation, four warmup ASCII edits and twelve measured edits per round.
Baseline source was loaded from `8b474b2` using an isolated diagnostic module;
the working-tree production source was not swapped or modified. Saved baseline
and optimized hashes match the first benchmark's source identities.

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron .superpowers/sdd/2026-10-17-p4-5-performance/dirty-cache/paired-main.js
```

Exit 0; 72 measured commands per implementation: **57.65 ms baseline median →
51.60 ms optimized median** (about 10.5% less elapsed time). Every optimized
round median was below every baseline round median. This isolates a session-level
benefit under explicit repeated status reads; it does **not** reproduce full
controller/native input or explain all first-pass controller timing variation.
No artificial CPU throttling or trace profiler, no concurrent test suite.

### Aggregate invocation recovery

The first `npm run test:big5-all` attempt was interrupted by the coordinator's
120-second shell-tool deadline while authentic editing checks were still making
progress. The aggregate already has separate 240-second deadlines for each of
its three phases; this was a shorter accidental outer deadline, not evidence of
a product timeout or a passing matrix. Its remaining agent-owned process group
was identified and terminated; no user desktop process was touched. Full partial
output remains in `final-matrix.log`.

The rerun used `npm run test:big5-all` with the shell-tool deadline disabled,
retaining every existing internal timeout and assertion. Output is retained in
`final-matrix-retry.log`: **exit 0**, configured core **909/909 passed**, zero
skips/failures; all nine Electron script groups and both workflow groups completed.
The log contains 149 `PASS:` lines, not 149 individually enumerated tests, and no
failure markers. Authentic checks cover exact resources, continued edits,
split-colour/history/save/reopen and artwork-only PNG. Existing Electron security
and Canvas readback advisories remain in the full log; they are not test failures.

### Local artifact identities

| Artifact | SHA-256 |
| --- | --- |
| `before.json` | `2159ccf7245414c1128ff8881266c23ae824f21f3e63a43c7ed6a812e91aa00c` |
| `after.json` | `89a1a7ad4f4b5cfd9fa9c2eea507d39d68a2a65c6de37143961e2dfb830f85b6` |
| `comparison.json` | `2c8b8b51686b61d0512be11c7916bbc10af2b3ae16e2a8a050219b99a7d7952b` |
| `red.log` | `fca200c681840fea590b8883bf175cd6ff760f8e0aab7e32682b8b671dfe1441` |
| `green.log` | `92ba82d9ac5f8ebcd38c0e43a9069eb86278cbea4ae6aebc401666c7a54134d6` |
| `public-core.log` | `f6a9087d13ed3b0d0bbc378ad8f981129dcdd1fae3652a432e8f8f9b02e67ea3` |
| `paired.json` | `a4a01b1f09d7b001f8adf63d10b2b9dd7bb379fdaf6f48599e20cd75ccd8156a` |
| `identities.json` | `3970a57643927f2a00b3d4111fa08d8ecb9442085959abe2ae88606ecae6fafc` |
| `final-matrix-retry.log` | `f0d69576b5ce20d73fc311860610c9d993122552b2cd5d83f1e3ee6d36c4535d` |

The 419 source/test/config/resource identities from the prior recorder execution
were rechecked: only the approved `app/big5/edit-history.js` changed. The current
manifest includes the new regression test and four local probe scripts (424
entries total). Final verification rechecked all 424 entries unchanged, with
JavaScript syntax, documentation links and `git diff --check` passing.

## Remaining gates

### Native Windows follow-up (2026-10-18)

The user committed/synced the cache and reports that the updated build is still
too slow; scoped responsiveness acceptance is not obtained. Pair-2 captures had
inadvertently used old code and are excluded from post-cache conclusions.
The [pair-3 Windows analysis](2026-10-18-p4-5-windows-post-cache-analysis.md)
shows source positions matching the cache, much less status-query work, but
substantial remaining edit-commit and Move-preview work. No additional product
change is approved by that investigation.

No improved Windows responsiveness, input-to-visible latency, matched full native
baseline, memory budget or P4.5 exit is claimed. Native before/after workload
identity, timing variation and user feedback remain required. Preserve the pinned
runtime and frozen visual/PNG baselines; no baselines may be updated to hide a
regression. The [P4.5 plan](2026-10-17-p4-5-performance-plan.md) remains open.
