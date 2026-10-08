# PR #7 review corrections

Authorized by the user after independent PR review of `f6e89ad`.
Keep changes unstaged; no commit, push, merge or P1c work.

## Verified causes and intended contracts

1. Configuration selection throws in main before a document window exists.
   Surface that error in the recoverable setup shell without falling back to
   lower-priority configuration. Preserve chooser, queued Open and Close.
2. Open/Revert prepares a candidate before dirty-work confirmation. A subsequent
   Save can change the candidate's backing file; never activate pre-save content
   as a clean checkpoint. Preserve preparation-before-confirmation for invalid
   opens, resource ownership, cancellation and successful-save state on failure.

## Checklist

- [x] Inspect PR head, clean branch and both failing control flows.
- [x] Reproduce with regression tests before changing production code.
- [x] Fix selection error handoff and verify production startup/setup recovery.
- [x] Fix post-save candidate freshness and verify state/history/resources.
- [x] Run core and isolated authenticated Xvfb application/authentic checks.
- [x] Independently review correction diff; record evidence and remaining risks.

Electron invocation: `bash .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-headless-run.sh <command>`.
The wrapper supplies the original `MOEB5_LOCAL_CONFIG`, authenticated isolated
Xvfb and pinned software rendering. Startup override cases must explicitly replace
that variable in their child environments. Historical Close/modal stalls remain
unexplained; passing runs do not establish a fix.

## Implementation evidence and independent review

Snapshots, raw RED/GREEN logs, implementation report and exact snapshot diff:
`.superpowers/sdd/2026-10-07-p1b-pr-review-fixes/` (`report.md`,
`correction-diff.md`, `correction.diff`, `base/`).
Production startup passed all nine subprocess cases. Focused session/I/O passed
46/46; public core passed 169 with one expected local-resource skip; configured
headless full suite passed 170/170 core tests and every Electron stage including
the final authentic P1b completion marker. No staging or commits performed.

The original independent PR reviewer rechecked both corrections and marked both
findings addressed, SPEC/QUALITY PASS, with no actionable fix-induced defects.
See `review.md` in the same evidence directory. Controller verification reran
session/I/O (46/46) and all nine production startup cases successfully; raw logs
are `controller-session.log` and `controller-startup.log`. Historical Close/modal
stalls remain unexplained. These corrections are local and unstaged; updating
PR #7 requires the user's commit/push. No fresh manual acceptance is asserted.
