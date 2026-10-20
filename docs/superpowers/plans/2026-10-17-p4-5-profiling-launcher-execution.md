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
- [x] Native Windows launcher used and two trace files supplied; exact resource/
  workload comparison settings remain pending (see trace-analysis follow-up).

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

## Direct native trace saving follow-up

The original launcher above was subsequently committed by the user as `ef42215`
(`big5 windows diag/capture mode`). This follow-up began on clean `P4.5`
tracking `origin/P4.5` at that commit; the agent did not make that commit.

### Authorization and scope

On native Windows, Performance Save opened a dialog then failed with
`NotAllowedError`, also in Documents. [Electron issue 39818](https://github.com/electron/electron/issues/39818)
documents the exact error persisting on Electron 28: a strong upstream match,
not independent proof of every detail of this installation. Changing folders,
elevating privileges, upgrading Electron or allowing filesystem permissions was
not selected as a fix. The user explicitly approved direct trace recording/saving
in the existing opt-in launcher, bypassing DevTools Save.

Sol owns this bounded main-process lifecycle/input change. Luna
`openai/gpt-6-luna#low` updated only the capture guide against settled controls,
without helpers. No separate architectural spec/implementation plan or
performance optimization is implied.

Changes:

- `scripts/profile-trace.js`: manual native `contentTracing`, unique destination
  per capture under isolated userData, nonempty-file check before success.
  Transitions cannot overlap; errors require a fresh launch. Automatic stop
  after 30 seconds from start acknowledgement; 32 MiB record-until-full buffer,
  not an output-size guarantee.
- `scripts/profile-big5.js`: artwork-local Ctrl+Shift+F9, document URL checked at
  receipt; no global shortcut, new IPC, permissions, screenshots, heap snapshots
  or startup recording. Existing software runtime/config/preference isolation
  remains. Owner destruction requests best-effort stop, but normal quit is not
  delayed: await `PROFILE TRACE SAVED` before closing. Tracing covers this app's
  processes; do not concurrently record in DevTools.
- `test/profile-trace.test.js`: controller filesystem/transition/automatic-stop/
  failure checks with tracing and scheduler doubles; not a substitute for native
  artifact verification.
- `test/electron/profile-trace-{process-tests,observer}.js`: real startup/native
  shortcut capture; two distinct preserved JSON files with actual renderer
  markers/CPU samples, no screenshot events, unchanged normal preferences and
  artwork, unrelated-window/navigation exclusion.
- `docs/development/performance-profiling.md`: direct-save instructions replace
  broken Save workflow; recapture old unsaved timelines; preserve privacy,
  overhead, early-close and importer/UI caveats.

### Verification

Local evidence: `.superpowers/sdd/2026-10-17-p4-5-performance/direct-trace/`.

- `red.log`: exit 1 before implementation, assertion **Ctrl+Shift+F9 must start
  native trace recording**. Diagnostic behavior RED, not performance RED.
- `native-green.log`: initial native integration exit 0; two nonempty JSON
  captures with renderer markers/CPU ProfileChunks and no screenshot events.
- `navigation-red.log`: exit 1 detecting controls retained after navigation to
  a non-document; corrected with receipt-time URL gating.
- `final-native.log`: native integration exit 0 after that correction, including
  preserved first trace, unchanged normal preferences/artwork and route checks.
- `final-launcher.log`: existing real default/environment/ordinary startup
  checks **3/3 passed**, exit 0, after recorder integration.
- `syntax-results.json`: five JavaScript syntax checks and `git diff --check`,
  all exit 0. Not Windows or performance evidence.
- `identities.json`: initial 419 source/test/config/resource hashes, including
  production runtime, both configured profiles and pinned font.
  `final-identities.json` refreshes only the review-added unit-test cases; all
  other source/test/config/resource identities were rechecked unchanged.

Focused commands:

```sh
node --test test/profile-trace.test.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/profile-trace-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/profile-big5-process-tests.js
```

Both Electron invocations retain authenticated isolated Xvfb 1280×1024×24, TCP
disabled, mandatory original `MOEB5_LOCAL_CONFIG`, pinned software runtime and
existing deadlines. Launcher checks separately cover unoverridden full-UAO.
No concurrent Electron suites, timeout increases or relaxed assertions.

Independent read-only Sol review `openai/gpt-6.1-sol#medium`: no
Critical/Important findings; one nonblocking missing/empty trace-file validation
test gap. Two regression cases were added without changing the implementation.
The reviewer independently ran the original six unit cases successfully.
Coordinator final unit run: **8/8 passed, zero skips/failures**, exit 0
(`final-unit.log`; `TMPDIR=/tmp/opencode` for temporary unit fixtures).
Public core: **893 passed, 1 optional local-fixture skip, zero failures (894 total)**,
exit 0 (`final-public-core.log`), using `env -u MOEB5_LOCAL_CONFIG npm run test:big5`.
Configured aggregate `npm run test:big5-all`: **exit 0**; configured core
**894/894 passed, zero skips/failures**, all nine Electron checks and both workflow
checks completed (`final-aggregate.log`, 87 `PASS:` lines, not 87 enumerated tests).
Aggregate SHA-256:
`0ebf361dda4a2bce12db4bc901d4247855a7781649203330ac12def4184c0efb`.
Final identity manifest SHA-256:
`29bed10d7aa3bf5a7b08f50d89b3a250bf0cece0644a4185f26028cbb12b9ae1`.
All 419 manifest entries were freshly rechecked unchanged after completion.

Native artifact details (`trace-artifacts.json`): **652,110 bytes / 2,838 events /
76 CPU ProfileChunks**, and **486,366 bytes / 2,021 events / 66 CPU ProfileChunks**;
zero Screenshot events in either. Artifact sizes are observations, not a size
budget. Full traces remain local; file identities are in the artifact manifest.

At that verification point, no Windows direct-save or viewer-import UI verification was claimed. Parsed JSON
with CPU events is not input-to-visible latency evidence or a full comparable
performance baseline. User must sync through their own Git workflow and perform
the Windows captures; no staging/commits/pushes by the agent.

### User-supplied Windows trace follow-up

The user subsequently supplied `typing-trace.json` and `moving-trace.json` under
ignored `.local-corpus/intake/other/`. Both parse as native trace JSON, contain
Electron 28.0.0 Windows metadata and actual artwork-renderer CPU samples, and
remain unchanged/local. This establishes receipt of usable native capture data,
not Windows product/readiness acceptance, viewer-import verification or improved
responsiveness. See the [analysis](2026-10-17-p4-5-windows-trace-analysis.md) for
individual hashes, metrics, method, measured common costs and comparison gaps.
No application optimization, performance budget or runtime change is approved
by these observations. This analysis changed documentation only.
