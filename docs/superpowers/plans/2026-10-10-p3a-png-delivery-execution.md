# P3a — failure-safe PNG delivery

## Approved scope

The user approved this bounded existing-flow change in chat: export the same
artwork-only PNG, but do not leave a partial destination after a failed save.
Keep existing destinations untouched, preserve artwork/history/dirty state, and
allow retry. `.mb5`, renderer output, ANSI serialization and wider P3 contracts
are unchanged. No Git write actions are authorized.

## Execution checklist

- [x] Inspect current export, project I/O, renderer and native test boundaries.
- [x] Reproduce partial destination failure through the production export route.
- [x] Add isolated PNG I/O fault tests and observe meaningful RED.
- [x] Write/sync/close a private sibling, then publish without overwrite.
- [x] Integrate the writer and distinguish delivery failure from cleanup warning.
- [x] Verify focused core/native checks and the relevant final regression matrix.
- [x] Complete independent Sol review and record results/limits.

## Implementation contract

Use an exclusive sibling temporary file and hard-link publication into the new
destination. A normal rename could overwrite a file created during export; link
publication instead fails when the destination already exists. No direct-write
fallback is permitted. Cleanup removes only this operation's temporary file.
After publication, cleanup failure must say the PNG was saved, not falsely report
that delivery failed. Unsupported filesystem operations fail explicitly.

This is failure-safe publication on the tested Linux filesystem, not universal
power-loss durability, hostile-namespace protection or cross-platform acceptance.

## Ownership and verification

Sol owns controller integration, native regressions and final coordination.
The isolated writer/tests are delegated to `openai/gpt-6-luna#medium` with a narrow
contract; no helper dispatch. Independent Sol review follows meaningful changes.
All Electron runs use authenticated isolated `scripts/headless-run.sh`, not the
desktop display, with pinned software rendering and the wrapper's explicit
`MOEB5_LOCAL_CONFIG=.local-corpus/moebius-experiment/profile-v1/config.json`.
Full logs remain under `/tmp/opencode/p3a-*`.

Baseline: clean `main` at `9efc9bd` before the separately user-requested P6
documentation append. That append in `docs/final-polish.md` is preserved.

## Focused evidence and retained failure history

- `/tmp/opencode/p3a-native-red.log`: exit 1 on the original controller after an
  injected real partial write; the regression fails because the destination exists.
- `/tmp/opencode/p3a-png-io-red.log`: initial direct-write adapter fails four of
  seven checks, including the real partial destination and absent cleanup result.
  The later create/close/link tests are additional coverage, not claimed initial RED.
- `/tmp/opencode/p3a-png-io-correction-red.log`: exit 1, 11 pass/one fail; Sol caught
  an uppercase-extension compatibility regression and the new `.PNG` test rejects
  before correction. `/tmp/opencode/p3a-png-io-correction-green.log`: 12/12 pass.
- `/tmp/opencode/p3a-native-green.log`: exit 0, existing native UI stages and new
  production dialog/file route pass with a clean project.
- `/tmp/opencode/p3a-native-dirty-green.log`: exit 1 from the strengthened test
  fixture comparing exported committed artwork against the floating-preview display.
  This was an incorrect test expectation, not a product failure. The fixture now
  captures committed artwork pixels before enabling the preview.
- `/tmp/opencode/p3a-native-dirty-green-02.log`: exit 0 under the unchanged 120s
  bound. Production delivery checks preserve dirty split-colour artwork, complete
  history/paths and floating preview, with exact committed-artwork PNG pixels.

Native focused invocation:
`timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/ui-harness.js`.
These are automated headless checks, not new user-reported desktop acceptance.

## Independent review

`openai/gpt-6.1-sol#medium`, session `ses_ed7803a20ffevLcRoPKPzc3YHp`, reviewed
the writer, controller integration and pure/native regressions read-only and
approved the bounded implementation with no Critical/Important findings. The
reviewer independently ran the 12 pure writer tests successfully and inspected
the native RED/GREEN logs without starting competing Electron suites.

Two nonblocking test-hardening notes remain: the test named "failed publication"
actually injects sync failure rather than combined link/cleanup failure; and the
successful write→sync→close→link→unlink ordering is implemented but not explicitly
asserted as an event sequence. Existing fault tests establish the principal
failure behavior. These notes do not claim untested branches are verified.

Review exclusions are retained: parent-directory/power-loss durability, hostile
namespace changes, cross-process project-save conflicts, unsupported-filesystem
success, Windows/macOS, licensing/BBS acceptance and whole-P3 completion. All are
outside this approved slice, not silently waived guarantees.

## Final current-state verification

Commands ran sequentially with existing bounds and unchanged software/headless
configuration. Full logs and JSON command/config/hash records are
`/tmp/opencode/p3a-verified-{public,configured,banks}.{log,json}`. Before/after
hashes match for all 1,124 captured source, test, script, configuration, local
corpus/resource and font files; no identity mismatch or assertion relaxation.
The baseline is `/tmp/opencode/p3a-verification-baseline.json`. Default config
SHA-256 remains `91eb2e14cf37ef50da0f62b14bb1b1a17356220e3b140bb6060fcfae1d005792`.

| Command | Result | Full-log SHA-256 |
| --- | --- | --- |
| `npm run test:big5` | exit 0; 702 total, 701 pass, one optional local skip; 12.78s | `4edbbc5e6a0d941c9b181ba77e0908fb3726baa2ef8078e8d83035c7782e39bc` |
| `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-all` | exit 0; 702/702 core checks, no skips/failures; all native regression stages pass, including production PNG delivery and authentic save/Close/reopen/continued-edit/PNG; 200.67s | `b387e830d80f52e33a16249c39bfa56f744e2f836a1e92d2ba42d061fcfe5725` |
| `npm run test:big5-banks -- --config app/big5/data/default-config.json` | exit 0; all six sequential renderer/view/input/persistence/authentic/process bank stages pass; 53.35s | `3a135a4ca44f4484645a10161fd21edc1c15214129c367d07bb86fe5e440c7e7` |

Configured automation additionally reports unchanged 31 accepted corpus outcomes
and 28 exact supported renders/three exclusions. The full-UAO bank stage retains
both second genuine Close/reopen workflows. These results establish automated
Linux verification of this bounded slice, not full P3 or new desktop acceptance.

Changed product files: new `app/big5/png-io.js` and `app/big5/controller.js`.
Verification files: new `test/big5/png-io.test.js`, new
`test/electron/png-delivery-tests.js`, and `test/electron/ui-harness.js`.
Documentation: this execution record and `docs/architecture/big5-experiment.md`.
The earlier user-requested `docs/final-polish.md` append remains separate.
All changes are unstaged; no commits, branch changes or pushes were performed.
