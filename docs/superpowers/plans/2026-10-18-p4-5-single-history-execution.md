# Single-authority history — execution ledger

Date: 2026-10-19. User approved written plan after summary and chose the recommended
native inline implementation with independent Sol review. Work is in the existing
user-managed `P4.5` checkout; no staging, commits or pushes are authorized.

Spec: [single history](2026-10-18-p4-5-single-history-design.md).
Plan: [implementation](2026-10-18-p4-5-single-history-implementation.md).

## Progress

P4.5 is now closed against the agreed usable-performance scope; see the
[closeout and P5 handoff](2026-10-19-p4-5-closeout-p5-handoff.md). The automated
matrix and approved local gates remain historical evidence, not a rerun for
closeout. Broader native profiling, Moebius parity and further optimization
(deferred to P6) are not claimed.

- [x] Task 1: freeze source/resources/probes; baseline; identity RED/GREEN.
- [x] Task 2: ownership/behavior RED/GREEN and single authority.
- [x] Task 3: performance gates, public/core/Electron/authentic matrix and review.
- [x] Scoped native Windows interaction acceptance for typing/F-key typing and
  selection Move (user-reported; no updated measurements).

Local probe/evidence directory: `.superpowers/sdd/2026-10-18-p4-5-single-history/`.
Skill progress ledger: `.superpowers/sdd/2026-10-18-p4-5-single-history-implementation/progress.md`.
Automated slice verification is complete. The user reports that Windows feels
"pretty speedy" and confirmed this includes both typing/F-key typing and selection
Move. This is scoped native interaction acceptance only—not automated evidence,
new traces, matched latency measurements, proven Moebius parity or broad Windows
release validation. Original Moebius performance parity and Move-preview
optimization are not claimed; P4.5 is closed by the subsequent explicit user
decision recorded in the handoff.

## Rulings

- Execute in existing approved P4.5 checkout and retain local evidence, with no
  commits: project policy/approved plan supersede generic worktree/commit/cleanup
  defaults. Cost if wrong: no extra filesystem isolation; user reviews unstaged work.
- Run ASCII/two-byte probes separately with unchanged sample counts and existing
  110-second watchdog/120-second outer timeout: avoids combining independent
  workloads under one deadline. Cost if wrong: between-case environment variation;
  each case retains its own paired baseline/current comparison.

## Implemented and verified

`app/big5/edit-history.js` now owns one current/context history, reuses exact frozen
entry snapshots and immutable peeks, deduplicates snapshot aliases only within a
commit, and weakly caches content identity only for instance-owned immutable states.
External inputs retain pre/post-clone snapshot validation. Context-only changes
share an owned state only after full document equality. Transactions, complete
cursor/half/preferred-column/rectangle context, dirty/save behavior and operation
ordering remain unchanged.

`app/big5/state-identity.js` extracts the existing canonical-key JSON/SHA-256
algorithm; `app/big5/history.js` changes only its import. New tests are
`test/big5/state-identity.test.js` (3) and
`test/big5/edit-history-ownership.test.js` (13). No planner, renderer, session API,
runtime, package, resource or original-Moebius files changed.

Baseline HEAD is `dcc73aac808f7162c1f057b667577794ea917f0b`; baseline history modules
were captured by read-only `git show`, checked against working source before edits
and loaded diagnostically without replacing production files. Original-Moebius
inspection/provenance and why its cell-local logic is guidance rather than a Big5
implementation are in the approved spec.

### RED/GREEN and full matrix

Every command below completed; logs remain in the local evidence directory.

| Check | Result |
| --- | --- |
| Pre-change focused existing histories | 81/81, exit 0 |
| New identity RED | exit 1, expected missing `state-identity` module |
| Identity + standalone history GREEN | 9/9, exit 0 |
| New ownership RED | 9 expected failures / 4 passes, exit 1 |
| Combined focused histories GREEN | 97/97, exit 0 |
| Public core `npm run test:big5` | 924 pass / one optional local-fixture skip, zero failures, exit 0 |
| Final `npm run test:big5-all` | configured core 925/925, zero skips/failures; all nine Electron groups and both workflow groups passed, exit 0 |

The ownership RED failures expose duplicate snapshot/peek/state work and redundant
alias admission. Existing-correct behavior tests passed before the change. The final
aggregate has 149 `PASS:` log lines (not 149 enumerated individual tests). It retains
existing internal 240-second phase deadlines, with no accidental shorter outer tool
deadline. Frozen authentic outputs were not updated. Headless checks do not replace
native Windows input/compositor testing. Existing Electron security/Canvas warnings
remain in full logs and are not silently treated as failures or eliminated.

Exact focused command:

```sh
node --test test/big5/state-identity.test.js test/big5/history.test.js test/big5/edit-history.test.js test/big5/edit-history-dirty-cache.test.js test/big5/edit-history-ownership.test.js test/big5/freehand-history.test.js
```

### Paired performance evidence

All four Electron runs, two heap runs and final comparator exited 0. Each Electron
invocation uses the isolated authenticated Xvfb wrapper, 1280×1024×24, no TCP,
original mandatory `MOEB5_LOCAL_CONFIG` and pinned software rendering. The probe
selects `app/big5/data/default-config.json` explicitly; no CPU throttling, tracing,
concurrent suites, product GPU/runtime changes or reference-app benchmarking.

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron .superpowers/sdd/2026-10-18-p4-5-single-history/probe-main.js baseline ascii
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron .superpowers/sdd/2026-10-18-p4-5-single-history/probe-main.js baseline twoByte
node --expose-gc .superpowers/sdd/2026-10-18-p4-5-single-history/heap-probe.js baseline
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron .superpowers/sdd/2026-10-18-p4-5-single-history/probe-main.js paired ascii
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron .superpowers/sdd/2026-10-18-p4-5-single-history/probe-main.js paired twoByte
node --expose-gc .superpowers/sdd/2026-10-18-p4-5-single-history/heap-probe.js paired
node .superpowers/sdd/2026-10-18-p4-5-single-history/compare.js
```

Paired runs alternate AB/BA over six rounds. Each mode/case has 384 measured
commits (16 warmups + 64 measured per round) and 192 measured session commands
(8 warmups + 32 measured per round), matching the frozen plan. Commit planning and
cursor reset are outside commit timing; session timing includes real rendering
and equal notification/status-query pressure. All edits change content. Full
outcomes and Undo/Redo restoration are asserted, with no validation/hash mocks.
ASCII alternates `[65]`/`[66]`; two-byte alternates `[a2,69]`/`[a2,cc]` on 80×23.

| Paired workload | Baseline median / p95 ms | Current median / p95 ms | Median reduction |
| --- | ---: | ---: | ---: |
| ASCII commit | 23.75 / 26.30 | 8.10 / 9.80 | 65.9% |
| Two-byte commit | 24.40 / 27.00 | 8.20 / 9.70 | 66.4% |
| ASCII full-session encoded typing | 51.40 / 61.20 | 35.30 / 42.10 | 31.3% |
| Two-byte full-session encoded typing | 53.00 / 64.70 | 35.75 / 42.00 | 32.5% |

Both commit cases exceed the approved 30% reduction with lower p95; both session
cases meet median/p95 regression ceilings. Separate baseline-only run medians were
21.30/21.70 ms for commits and 46.30/47.15 ms for session commands; variation is why
the current conclusions use paired rather than separate-run comparisons.

The heap probe uses separate fresh Node processes, five alternating pairs and
five settled collections per checkpoint, synthetic 80×23 resources, 128 edits,
64 Undo, 32 Redo and a 64-edit branch. It asserts 160 retained undo entries and no
redo. Median incremental retained heap: **213,563,760 → 71,413,592 bytes**, ratio
**0.3344**, within the 1.10 ceiling. Individual before deltas are
213,560,960–213,563,856; after 71,413,592–71,413,928 bytes. This is history retained
heap under synthetic resources, not full app memory, a leak-proof, or native memory
acceptance. `--expose-gc` is Node-only probe tooling, not a product runtime change.

Active mapping hash:
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`.
Font hash:
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`.
Exact runtime versions, config/authentic-config hashes and rendering geometry are
in result JSON. These match between baseline/current; native Windows is separate.

### Independent review and provenance

Resolved `openai/gpt-6.1-sol#medium` explicitly. Read-only independent review session
`ses_ea9079625ffeu8lTCrEV0H8GRc`: **no Critical/Important findings**, independently
reran 97/97 focused tests, and verified measured current-source/frozen-probe hashes
and permitted manifest differences against the checkout.

**Deferred minor:** local `compare.js` does not itself enforce `identity.current`
or the broader source manifest, including the new identity helper. Strengthen that
guard before future reuse. This does not invalidate this run: reviewer and
coordinator independently checked actual current-source identities and the full
baseline manifest. Current-source verification must not be inferred solely from
the comparator's successful exit.

Reviewer declined native Windows/Move-preview judgment and delegated full matrix
to coordinator. At the time, native responsiveness/preview acceptance remained
pending; the subsequent scoped user feedback is recorded above and below. The
coordinator ran and checked the entire configured/Electron/authentic matrix (cost
if wrong: undetected wider regression). No new product fixes were required by
review.

Final checks confirm only two existing product files differ in the 231-entry
baseline manifest; all old tests/config/resources remain unchanged. New helper,
tests and probes are included in the **241-entry final identity manifest**, along
with the frozen baseline modules. JavaScript syntax, document links and
`git diff --check` pass. Final identities are rechecked after documentation updates;
no staged changes, commits or pushes.

| Evidence | SHA-256 |
| --- | --- |
| `public-core.log` | `b775f0515fdd0d9b2815022ceafe4adfdf921eb3074a5c01bb66834e1c4b34b5` |
| `final-matrix.log` | `6cb7380366fe2c4a7c00a668aa3494a2901df994315aaa139fc47db8dac2cdc6` |

## Scoped native feedback and closeout

On 2026-10-19, after reporting that Windows "feels pretty speedy," the user confirmed this covered
"both" typing/F-key typing and selection Move. Record this as scoped user-reported
native interaction acceptance following the single-history change. Launch mode was
not explicitly identified. It is not automated evidence, new traces, matched latency
numbers, proof of Moebius parity or broad Windows release validation. The full-document
renderer and per-position Move planner remain unchanged. No extra optimization is
authorized. The user subsequently explicitly requested full P4.5 closure and a
transition to P5; the handoff records that decision and the deferred measurements.

The user clarified that both interactions are **fast enough to use for now**, not
fully optimized: further speed improvements remain desirable. This is provisional
usability acceptance, not a claim that no further optimization is needed or an
authorization to implement additional performance changes.
