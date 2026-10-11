# P3b — editable-save failure coverage

## Approved scope and checklist

The user approved a bounded existing-flow slice: strengthen editable-save failure
tests (close, cleanup, destination recheck and missing/moved imported source),
fix only demonstrated defects, and preserve `.mb5` rather than redesigning it.
No new recovery policy, storage schema, ANSI serialization, resource substitution,
crash-durability or platform guarantees are authorized.

- [x] Recheck Git and inspect existing I/O/session contracts and coverage.
- [x] Add real-filesystem I/O fault coverage.
- [x] Verify full session/history/path/dirty preservation and same-session retry.
- [x] Distinguish existing passing coverage from genuine product RED/GREEN.
- [x] Complete focused checks, independent review and final regression matrix.
- [x] Record results and retained limitations; leave changes unstaged.

Baseline: clean `main` at user commit `c4335ec` (P3a and the earlier P6 append are
committed). No Git write actions were performed by the agent.

## Existing contract

The live imported source path participates in protection checks. A missing source
fails explicitly; do not bypass that check or silently find a different file.
Failures retain the old project and active unsaved work. Retry after restoring
the original source path uses the same session/I/O queue. Reopened `.mb5` projects
retain source bytes as historical metadata and do not require the old import path.
Temporary cleanup is operation-owned only; if cleanup itself fails, its private
staged file may remain. Lower-level I/O errors retain primary and secondary error
details. Existing artist-visible session errors carry the primary code/message.

## Ownership and verification

Isolated I/O test additions: `openai/gpt-6-luna#medium`, only
`test/big5/project-io.test.js`. Sol owns cross-layer session/history tests and any
demonstrated integration fixes. Meaningful work receives independent Sol review.

Focused pure checks use real scratch files under `/tmp/opencode` and narrow injected
OS failures. Tests which pass the existing implementation are coverage, not product
RED/GREEN. In-memory test-sensitivity mutations, if used, are calibration only and
do not change repository production files or count as product defects.

Final native regression checks use authenticated isolated `scripts/headless-run.sh`
with the wrapper's explicit `.local-corpus/moebius-experiment/profile-v1/config.json`
and pinned software rendering. No desktop display, resource acquisition, timeout
increase, assertion weakening, staging, commits or pushes.

## Focused findings

The added I/O and session checks passed against unchanged production code: no
product defect or product RED/GREEN was observed. The focused baseline covered
21 tests (12 existing/extended I/O checks and nine new session checks), including
populated Undo/Redo targets, exact alias bytes, independent half attributes,
historical source/tail diagnostics, old project bytes and same-queue retry.
Log: `/tmp/opencode/p3b-focused-baseline.log` (exit 0).

Missing-source coverage distinguishes the live import path from a reopened
project: the live import fails safely when its original path disappears; a
separate reopened `.mb5` still restores historical source bytes and allows
continued editing/saving without needing that path. No new recovery UI or source
relocation rule was introduced. Only agent-owned synthetic scratch source files
were moved; no authentic original was renamed or deleted.

Five test-sensitivity probes changed code only in memory through external
`/tmp/opencode/p3b-calibration-hook.js`: omit initial close, omit owned cleanup,
omit destination recheck, omit source protection and prematurely mark a failed
save clean. Each selected test failed with an expected assertion (exit 1), not a
missing-module/runtime error. Logs:
`/tmp/opencode/p3b-calibration-{no-close,no-cleanup,no-recheck,no-source-check,premature-clean}.log`.
These are calibration failures, not production bugs or production RED evidence.

## Independent review

`openai/gpt-6.1-sol#medium`, session `ses_ed7733440ffex4XtOVefrbHK62`, approved the
bounded test-only slice with no Critical/Important/Minor findings requiring changes.
The reviewer independently ran the focused Node command (21/21, exit 0) and
`git diff --check`, without modifying files, Git state or starting Electron.

Review confirms real partial-write side effects, exact primary/secondary I/O error
identity, old-destination preservation, cleanup ownership, actual populated
Undo/Redo targets and clean checkpoint restoration, failed save-on-close, exact
retained source/alias/split state and same-session retry. Missing source paths are
not silently bypassed. The separate reopened-project case covers the existing
historical-source representation, not automatic relocation.

Retained limitations: close faults report an error after actual descriptor closure,
not every possible OS close-failure state. Pure fixtures deliberately do not prove
pixels or native window closure; existing authentic/native regression stages cover
those paths separately. Power-loss/hostile namespaces, multi-process conflicts,
Windows/macOS, licensing/BBS/full-P3 acceptance and new recovery/secondary-error UI
remain outside this slice. No production changes were needed.

## Final current-state verification

All commands ran sequentially; native stages used authenticated isolated Xvfb,
the established software runtime/resource configuration and original timeout bounds.
Full logs/JSON argv, counts, configuration and log-hash records:
`/tmp/opencode/p3b-verified-{public,configured,banks}.{log,json}`.

| Command | Result | Full-log SHA-256 |
| --- | --- | --- |
| `npm run test:big5` | exit 0; 716 total, 715 pass, one optional local skip; 12.07s | `0c21bb030454ff7ffd3b8365bb71462d4ac81a510ff6d5cbbcfe49166709e772` |
| `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-all` | exit 0; 716/716 core checks, no skips/failures; all native regression stages passed; 199.54s | `386b6ab19f61aa695f494319e3084ebf7b78703bf8ff00ee69e84d7647db9984` |
| `npm run test:big5-banks -- --config app/big5/data/default-config.json` | exit 0; all six sequential bank stages passed, including six authentic original/UAO workflows and two second genuine Close/reopen cycles; 53.70s | `6dd91105c873dd077557e0641eeee6d44fc73ad717ee4367ebbd15aa1cfae948` |

All 1,125 captured source/test/script/configuration/local-resource/font hashes
remained exact before/after every stage and the final recheck; baseline:
`/tmp/opencode/p3b-verification-baseline.json`. Default configuration SHA-256 remains
`91eb2e14cf37ef50da0f62b14bb1b1a17356220e3b140bb6060fcfae1d005792`.
Production files have no diff against `c4335ec`. Existing authentic/native checks
retain 31 accepted corpus outcomes, 28 exact supported renders and three unchanged
exclusions, genuine Close/reopen/continued editing and artwork-only PNG delivery.
No assertions, resource rules or timeout bounds were relaxed.

Changed files: `test/big5/project-io.test.js`, new
`test/big5/project-save-failures.test.js`, `docs/architecture/big5-experiment.md`,
and this execution record. `git diff --check` passes. All changes remain unstaged;
no staging, commits, branch changes or pushes were performed.

This completes automated coverage and review for the approved P3b slice only.
It is not full P3 acceptance, fresh human desktop acceptance, cross-platform
readiness or a change to the provisional `.mb5` production-format decision.
