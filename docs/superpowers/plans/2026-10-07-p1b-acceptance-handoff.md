# P1b scoped Linux acceptance handoff

Date: 2026-10-07. **Scoped Linux P1b accepted:** automation and independent
implementation review were completed, and the user completed the requested manual
guide, confirming, “all tests passed.” This is a general manual-test confirmation;
no per-fixture result or timing is inferred. Umbrella P1 remains incomplete; this
does not accept P1c, BBS fidelity, full tools/IME, or cross-platform readiness.
No P1c implementation/deletion is authorized by this acceptance record.

## Authority and accepted outcomes

Read the approved [P1b design](2026-10-07-p1b-workflow-design.md), especially §8,
and [implementation plan](2026-10-07-p1b-workflow-implementation.md).
[P1a working profile](../../architecture/p1a-working-profile.md) retains the
user-accepted 31 outcomes: 27 supported, one supported with diagnostics, three
excluded deferrals. No new human visual decisions, profiles, baselines, schema,
assets or BBS/cross-platform claims were introduced by this task.

Tasks 1–5 were independently reviewed. The separately reviewed Task 6 IPC guard
rejects logical-close/non-main-frame config requests before/after validation.
Task 6 adds authentic normal Open/resource/save/close/reopen/edit/PNG integration
and one test-first correction: failed controller Open now displays the requested
path alongside the existing reason/offset. Independent Task 6 review passed.
Whole-branch review found a stale reservation after failed initial Open; the
single scoped correction and re-review passed. Initial requests now acknowledge
terminal completion with an owning-window token, preserving pending deduplication
while allowing failed/cancelled requests to be retried. Added real routing tests
cover failure, replacement with other artwork, repair/retry, cancellation,
pending setup/preparation and forged/stale completion messages.

Latest evidence is in `final-fix-report.md` and `final-fix-review.md` under the
execution ledger directory. `final-fix-full-final.log` completes 161 configured
Node tests and all Electron/authentic stages; `final-fix-corpus.log` retains all
31 exact outcomes, `final-fix-original-compare.log` both original snapshots, and
`final-fix-resources.log` all 62 originals/12 recorded resources. A preceding
`final-fix-full.log` reproduced the historical preboot-Close stall; its later
passing run is not a diagnosis or fix. Manual review must report any Close issue.

## User's manual gate (completed by user; retained for reproducibility)

Use the existing prepared local resources; no acquisition or installation needed.
The new ignored pointer-only setup configuration is:

`.local-corpus/moebius-experiment/p1b-resource-setup/config.json`

It was created exclusively after checking absence; it uses expanded default
profile `64b5f8bf64628f6ffe94c6defd3f07a4ec090c6a6a2d658ceda81f34a781a38c`
and original auxiliary profile
`d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`.
Both reference the existing UMing TTC face 0 with unchanged identities. The two
old configuration files remain untouched. Do not overwrite a later user edit to
this setup file or clear unrelated preferences.

1. In your normal shell with **no `MOEB5_LOCAL_CONFIG` override**, run `npm start`.
   Choose this setup JSON using **Choose local configuration…**. Check that one
   usable blank document appears and the selection is remembered (no temporary
   selection/persistence-error notice). If a valid configuration was already
   remembered, it opens directly; do not delete preferences to force setup.
   Report that situation to the controller before changing the remembered default.
2. Use ordinary **File → Open…** for B5-0030:
   `.local-corpus/intake/ANS/63.ans`. Inspect the artwork and persistent warning
   `INCOMPLETE_ESCAPE_TAIL at byte offset 16848: retained incomplete final escape; not rendered`.
   Select a two-cell unit, choose a supported picker glyph, Replace, enable Split
   colours and Apply different left/right colours. Check undo/redo, warning
   visibility, and save to a **new** `.mb5` path (never overwrite source/artwork).
3. Close/reopen that project, continue editing/undo, and export to a new PNG.
   Check that warning/source identity and split colours survive and PNG contains
   only artwork, not zoom/selection/guide/reference/preview UI.
4. Quit. Restart with `npm start` again **without an override**. Check the remembered
   setup selection and ordinary Open. Reopen an original-profile `.mb5`; it must
   use original resources while New/ANSI import remains expanded. A test-created
   editable original project is currently retained at
   `/tmp/opencode/moeb5-authentic-p1b-wxgwRY/B5-0021.mb5` (temporary, not a bundled
   fixture). Continue editing/undo and save to a new destination. The corresponding
   B5-0012 project is in the same directory. Do not assume temporary paths survive
   cleanup; rerun the authentic harness through Xvfb if needed.
5. Ordinary Open B5-0018 `.local-corpus/intake/ANS/4364.ans`: inspect/scroll lower
   rows and export 800×5320 PNG (266 rows). With active edited work, use **Open in
   Current Window…** for excluded B5-0005 `ANS/3.ans`, B5-0022 `ANS/5044.ans`, and
   B5-0027 `ANS/5867.ans`. Check visible requested path/reason, unchanged work,
   history and warning; they must not activate a partial candidate. Check Help →
   Acknowledgements and Escape closure. These checks are user acceptance, not
   something the headless pass can decide. The user's confirmation accepts the
   requested guide at the scope stated above; it is not a newly recorded per-fixture
   checklist or a claim that this agent observed those interactions.

## Automated evidence and exact invocations

Ignored ledger: `.superpowers/sdd/2026-10-07-p1b-workflow-implementation/`.
All commands below exited 0. No Electron commands ran concurrently or on the
desktop. Prefix every Electron invocation with:

```sh
bash .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-headless-run.sh
```

The established wrapper uses `/tmp/opencode/moeb5-xvfb/usr/bin/Xvfb`, installed
`/usr/bin/xauth`, an automatically free authenticated display, `-nolisten tcp`,
isolated Xauthority and unset desktop DISPLAY/XAUTHORITY/ELECTRON_RUN_AS_NODE.
It explicitly supplies absolute original `profile-v1/config.json` through
`MOEB5_LOCAL_CONFIG`; pinned production software rendering is configured before
Electron initialization. Each harness uses isolated `/tmp/opencode` userData.
The corpus command's explicit `--config` selects expanded resources.

| Command (Electron commands use prefix above) | Log / result |
| --- | --- |
| `env -u MOEB5_LOCAL_CONFIG npm run test:big5` (Node, no prefix) | `task-6-public.log`: 161 tests, 160 pass, one honest optional authentic-fixture skip, zero failures |
| `npm run test:big5-all` | `task-6-full-final-3.log`: 161 configured Node tests pass, zero skips; runtime/render/UI/setup/routing/startup/old authentic loops and new authentic harness finish |
| `npm run test:big5-authentic-workflow` | `task-6-authentic-final-2.log`: all four normal Open/edit/split/save/logical-close/reopen loops, exact old→expanded→old resources, continued edits/PNG, three exclusions, real Help artwork/Escape; final completion marker present |
| `node_modules/.bin/electron test/electron/config-harness.js` | `task-6-config.log`: native incomplete-font rejection, canonical persistence, foreign/malformed rejection, fresh-process remembering |
| `node test/electron/startup-process-tests.js` | `task-6-startup-process.log`: production no-file/obsolete-backend/multiple CLI/invalid CLI/pre-ready simulated OS subprocess cases pass |
| `npm run test:big5-corpus -- --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json` | `task-6-corpus.log`: 31 exact reviewed outcomes, 28 rendered exact matches, three unchanged exclusions |
| `npm run compare:big5` | `task-6-original-compare.log`: B5-0021/B5-0012 original approved snapshots exact-pixel-match; original converter differences retained |
| `node .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-verify-resources.js` (Node, no prefix) | `task-6-resources.log`: 62 originals, 12 recorded resources, original fingerprint and 393 pairs unchanged |
| `git diff --check` | `task-6-diff-check.log`: clean |

`task-6-accepted-identities.log` records read-only hashes of the accepted manifest,
provenance and 28 PNGs; decoded PNG dimensions/RGBA equal the frozen manifest.
`task-6-user-config.log` validates the new setup pointers/exact profile/font hashes.
No accepted asset was edited or baseline regenerated. The focused harness's final
full-suite scratch config/project paths are printed in `task-6-full-final-3.log`:
`/tmp/opencode/moeb5-authentic-p1b-wxgwRY/{original-default,expanded-default}.json`.
These new pointer configs register both untouched bundles, not new profiles.
Accepted profiles share the ten picker entries; distinct real profile/rendering
identities are checked, while synthetic picker differences remain separate tests.
Tall accepted RGBA checks pin real 100-row chunks, both joins and final row 265.
The accepted verifier separately pins the private derived font identity.

## Failures retained / remaining gaps

- `task-6-authentic-red-path-2.log` is the genuine product RED: excluded Open
  preserved state/history but omitted requested path. Final focused/full runs
  validate the narrow presentation correction. Earlier draft harness failures
  (private font field, wrong exclusion default profile, renderer cloning,
  HTML-script cache expectation) are test-development errors, not product defects.
- `task-6-authentic-green-3.log` and `task-6-full-final.log` exited 0 too early:
  Linux last-window Close could quit before final Help/integrity assertions.
  They are superseded, not accepted evidence. The harness now keeps a normal
  blank document open and fails an application quit before its completion marker.
- `task-6-authentic-final.log` and `task-6-authentic-diag.log` timed out on functioning
  Xvfb. Stage diagnosis localized the await after Escape: a JavaScript evaluation
  reply was awaited from the renderer that closed itself. Native key delivery plus
  awaiting the owned `closed` event completes the same assertion without a timeout
  increase. This harness issue is separate from the historical unexplained modal
  workflow/preboot Close stalls; those remain unresolved despite current passes.
- Task 4's low test-strength observations remain: retry double-click covers disabled
  UI suppression, not independently re-entered attempts/listener counts; pending
  native-font shutdown checks use timing, not controlled post-render/persistence
  barriers. No exhaustive event-interleaving proof is claimed or speculative
  product race rewrite made.
- Scoped Linux user setup/interaction acceptance is complete. Full artist
  tools/IME/clipboard, faithful BBS ANSI export, macOS OS events and Windows/macOS
  release verification remain outside this gate.
  Retained licences/acknowledgements/tool migration/exclusion registers remain in
  [dependency audit](../../architecture/p1-dependency-audit.md). No physical
  retirement, asset acquisition, package installation or dependency deletion.

## Next action / Git constraints

Controller implementation reviews and the scoped final correction are complete.
The user has accepted the scoped Linux P1b gate. Next: user-managed commit, merge,
create a fresh P1c branch from the updated base, then P1c design/audit review only.
No automated Git action or deletion is implied or authorized here. Fresh sessions must read this
handoff and recheck status/branch/log; current checkout is `p1b`, inspected HEAD
`6d54501`. All agent changes remain unstaged. No staging, commits, reset, push,
helpers or global model configuration changes were performed; user manages Git.
