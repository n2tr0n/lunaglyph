# P4.5 profiling launcher — bounded execution record

## Authorization and scope

User approved a development-only opt-in launcher opening the existing app with
DevTools, without changing normal startup, real preferences or GPU setup. This
implements capture preparation only, not an optimization or P4.5 completion.
User reports that native Windows new documents are slow for ordinary typing,
F1 character typing and moving selections; ordinary typing/F1 feel similar.
This is subjective reproduction, not a quantitative Windows baseline.

Read with the [P4.5 milestone plan](2026-10-17-p4-5-performance-plan.md) and
[capture guide](../../development/performance-profiling.md).

Initial/final checkout: branch `P4.5`, tracking `origin/P4.5`, HEAD `d38e836`.
No staging, commits, pushes or branch changes by the agent. Changes remain unstaged.

## Checklist and changes

- [x] User approves bounded diagnostic design in chat.
- [x] Resolve implementer: `openai/gpt-6-luna#medium`; diagnostic implementation,
  tests and guide delegated as one narrow task, no helpers.
- [x] Coordinator Sol corrects test-harness invocation and Windows file-URL handling.
- [x] Independent read-only review: `openai/gpt-6.1-sol#low`; no
  Critical/Important/Minor findings. Windows execution and interactive shutdown
  are explicitly not established by process tests.
- [x] Focused real-process checks and public core verified.
- [x] Relevant aggregate regression run completed (record result below).
- [ ] Native Windows launcher check and two warm Performance recordings.

Files:

- `scripts/profile-big5.js`: dedicated opt-in Electron main entry, isolated
  temporary userData before production startup, detached DevTools for document
  windows only; production owns configuration, software runtime and lifecycle.
- `package.json`: `profile:big5`; ordinary `start` unchanged.
- `test/electron/profile-big5-{process-tests,observer}.js`: actual startup
  observation, no launcher-only test switches, default/environment config,
  ordinary startup control, untouched real-preference sentinel, unrelated-window
  exclusion, software flag/fingerprint and clean new document checks. Profiling
  starts outside the repo cwd to check launcher root resolution.
- `docs/development/performance-profiling.md`: Windows launch, two warm capture
  workloads, environment/resource identity, privacy/measurement limits and Linux
  focused invocation.

## Verification and failed attempts

Full local logs: `.superpowers/sdd/2026-10-17-p4-5-performance/launcher/`.

- Initial test-first absent-launcher run: failed with missing launcher, then a
  missing observation file (`red.log`). This is missing-feature evidence, **not**
  behavioral performance RED or a successful diagnostic launch.
- Initial implementation run: outer deadline exit 124 (`green.log`, retained
  historical name, **not** a GREEN claim). Observer erroneously passed launcher
  filename as a positional argument; production treated it as an artwork request
  and opened a blocking modal error. No timeout increase or product behavior
  relaxation. Corrected helper passes its mode through test-only environment,
  traps native startup error dialogs as failures and bounds children with SIGKILL.
- Corrected-harness run: exit 0, three startup cases (`corrected-harness.log`).
- Final focused invocation below: exit 0, **3/3 cases** (`final-launcher.log`).
  The wrapper uses authenticated isolated Xvfb 1280×1024×24, TCP disabled,
  supplied original `MOEB5_LOCAL_CONFIG`; one case removes the override to verify
  the tracked full-UAO default. Both retain the exact production software runtime.

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/profile-big5-process-tests.js
env -u MOEB5_LOCAL_CONFIG npm run test:big5
node --check scripts/profile-big5.js
node --check test/electron/profile-big5-process-tests.js
node --check test/electron/profile-big5-observer.js
git diff --check
```

All above exit 0. Public core: **893 passed, 1 optional local-fixture skip,
0 failed (894 total)**; `final-public-core.log`. Syntax/whitespace checks are not
product behavior or performance evidence.

Aggregate: `npm run test:big5-all`, **exit 0**, log `final-aggregate.log`.
Configured core: **894/894 passed, zero skips/failures**. All nine configured
Electron checks and both workflow checks completed; 87 `PASS:` lines across
Electron/workflow output, not a claim of 87 individually enumerated tests.
This retained the tracked sequential group wrappers and their deadlines/resources;
Electron suites were not run concurrently. No failures were found in the log.

Aggregate log SHA-256:
`fa2f4b2f390c6eb733ee60b337a861b11c98af0a5cda802ba23371f355d2073e`.
Source/config/resource and focused/public-log identity manifest:
`verified-identities.json`, SHA-256
`987b8c0e6311854af617badf39a338033728230f12f5a8fb16fef607ddeccbf9`.
All entries were freshly rechecked unchanged after aggregate completion. This
manifest covers the scoped launcher/tests and relevant production/config/resources,
not an exhaustive whole-repository identity inventory. The milestone plan links
this record and the capture guide; no optimization approval was added.

## Next action and limits

User syncs these unstaged changes to Windows through their own Git workflow,
then follows the capture guide with the existing authorized local Windows
configuration/resources. First confirm the isolated launch reproduces sluggishness;
if not, investigate preference/config differences before claiming a match.
Record identity and selected trace ranges; keep full traces/artwork local/private.
No GPU toggle, storage/API change, automatic tracing or resource acquisition.

Linux command-path exploration remains local at
`.superpowers/sdd/2026-10-17-p4-5-performance/investigation.md` and is not native
Windows timing, input-to-visible latency, reviewed budgets or a complete cold/warm
baseline. Windows traces are still needed before reviewing optimization budgets
and implementation. P4.5 remains open; P5 is not started by this addition.
