# P2a — Evidence and acceptance handoff

Date: 2026-10-08 task; fresh execution logs use UTC 2026-10-09.

## Outcome and authority

**P2a implementation and independent review complete; scoped user outcome accepted.**
Acceptance record updated 2026-10-09: before P2b execution the user explicitly
confirmed, “i accepted the p2a handoff,” and requested this correction. This records
acceptance of the completed pure-core handoff, not a live-typing test, full P2
completion or new automated evidence. Retained execution records below describe
the original pre-acceptance state; their logs and limitations remain unchanged.
The initial ten matrix commands passed, but source/contract review found a
reproducible overwrite-colour violation. That defect has since received a scoped
correction, genuine regression RED, independent SPEC/QUALITY PASS and fresh
post-fix configured/full/authentic evidence below. Subsequent independent whole-change
review found two Important defects; both have now received scoped corrections with
genuine behavioral RED/GREEN and fresh verification in the final-fix section below.
User approval covered design, implementation plan and sequential execution, **not
acceptance of the results**. Independent whole-change review and the scoped fix
re-review are complete, SPEC/QUALITY PASS, with no residual Critical/Important
findings (`W/final-rereview.md`). P2a scoped user outcome acceptance is now recorded
above; full P2 completion is not claimed. P1 remains previously user-accepted
within its scoped Linux limits.

Historical blocker (corrected): `app/big5/text-edit.js` repainted overwrite residual
spaces with brush colours after `editRow` correctly preserved prior attributes. Approved design
decisions 6/11 and plan Tasks 2/3 require those residual spaces to retain prior
per-cell colours. The earlier text test instead expected the conflicting
behaviour. The original independently literal `task6-overwrite-contract-probe.log` exits 1:
ASCII overwrite at owner 1 with fg6/bg3 leaves residual cell2 fg6/bg3, not its
original fg4/bg1. This is a contract failure despite the green matrix, not an
approved rule change. Controller-scoped correction removed only the repaint and
corrected/extended literal tests: `task3-overwrite-red.log` has 14 tests, 12 pass,
exactly two intended attribute failures before the fix; focused GREEN has 67 pass;
`overwrite-fix-review.md` independently records SPEC/QUALITY PASS. The same Task 6
literal probe now exits 0 without changed assertions. Original failure evidence
is retained; Task 6 itself made no product/test fixes or contract amendments.

## Workspace and change boundary

Verified checkout: `p2a-a`, HEAD `423221a` (PR #9 planning merge); preceding log
entries `bd98efa`, `a22c983`, `afb2644`, `0cbd2d6`. Tasks 1–5 added four pure core
modules and eight test/helper/harness files, all unstaged/untracked at inspection.
Task 6 changes only design status, living-roadmap P2a evidence and this handoff,
plus ignored evidence/report artifacts. No staging, commits, branch changes,
pushes, helpers, resource cleanup or Git writes occurred. Recheck Git on resumption.

Pure-core scope: whole-unit navigation/preferred column, fixed-row edits and
whole-unit clipping, prepared encoded batches/explicit row breaks/diagnostics,
cursor/selection history and document-only saved/dirty semantics. Original encoded
aliases, per-cell split attributes, source bytes/warnings and render identity are
retained by the passing preservation/storage tests. The corrected overwrite now
retains residual per-cell attributes, with fresh behavioral evidence. Base `history.js`,
project schema, mappings/lexical alias choice and live application files stay
unchanged. Real normal main/document startup positively checks usable Big5 routing
before proving the four new editing modules are absent from both caches.

## Initial exact sequential verification matrix (pre-fix)

Evidence directory `W = .superpowers/sdd/2026-10-08-p2a-editing-contracts-implementation/`.
Every row ran via `node W/evidence.js run LABEL COMMAND [ARGS ...]`, with a unique
label and its own full log, terminal exit, signal, error and completion timestamp.
Shell-tool orchestration used timeout 0. In this table `H` expands **exactly** to
`timeout --kill-after=5s 240s bash scripts/headless-run.sh`; all native invocations,
including Node startup subprocess tests, have that prefix. Internal harness and
startup child deadlines were unchanged. `task6-matrix-manifest.json` records full
expanded argv, SHA-256 log identities, counts, PASS markers and timestamps; its
audit asserts all ten exits/completions and sequential ordering.

This table remains historical pre-fix evidence. The post-fix section below
supersedes its public/full/authentic/whitespace/preservation results and explicitly
identifies unchanged checks reused with user authorization.

| Log (`W/`) | Exact command (expand H as above) | Exit / evidence |
| --- | --- | --- |
| `task6-public.log` | `env -u MOEB5_LOCAL_CONFIG npm run test:big5` | 0; 249 tests, 248 pass, 0 fail, 1 existing labelled optional local-fixture skip. |
| `task6-headless-unit.log` | `node --test test/headless-run.test.js` | 0; 6/6 pass, no skip. Wrapper tests use fake display tools, not Electron. |
| `task6-all.log` | `H npm run test:big5-all` | 0; configured core 249/249, no skip, then runtime/render/UI/local/authentic-workflow stages; 29 PASS markers including genuine Close, queued pre-boot Close, both original workflows, four authentic supported files, three unchanged exclusions and Help artwork. |
| `task6-authentic.log` | `H node_modules/.bin/electron test/electron/edit-core-harness.js` | 0; five PASS markers: normal-bootstrap cache isolation, B5-0021, B5-0012, B5-0030 and final `PASS: P2a authentic core contracts`. No authentic skip. |
| `task6-config.log` | `H node_modules/.bin/electron test/electron/config-harness.js` | 0; two PASS markers: native incomplete-font rejection/unchanged memory+disk; validated bridge/persistence/fresh process. |
| `task6-startup.log` | `H node test/electron/startup-process-tests.js` | 0; nine named PASS cases: invalid environment/remembered recover+close, no-file, obsolete-backend, pre-ready Linux OS simulation, multiple CLI, invalid CLI. |
| `task6-corpus.log` | `H npm run test:big5-corpus -- --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json` | 0; `pass-reviewed-outcomes`, 31 exact reviewed outcomes, 28 `reviewed-exact-match` renders and three unchanged blocked outcomes. |
| `task6-compare.log` | `H npm run compare:big5` | 0; `pass-approved-working-baseline`; B5-0021/B5-0012 both `exact-pixel-match` against accepted snapshots. Original converter differences remain diagnostics, not exact converter agreement. |
| `task6-resources.log` | `node .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-verify-resources.js` | 0; 62 originals, 12 recorded resources, original fingerprint and 393 observed pairs unchanged. Existing read-only verifier, no baseline freezer. |
| `task6-diff-check.log` | `git diff --check` | 0; no tracked whitespace errors before documentation changes. Post-doc check recorded separately. |

The unchanged exclusions are B5-0005 `MISSING_GLYPH` (retained incomplete escape
warning too), B5-0022 `UNSUPPORTED_SGR` and B5-0027 `ROW_OVERFLOW`. B5-0030 remains
`supported-with-diagnostics` with its accepted incomplete-escape warning.
Authentic core checks demonstrate exact restored/continued-edit PNG RGBA through
the editor path, not independent converter or BBS fidelity.

No native stall or historical Close/modal recurrence occurred; no retry, assertion
weakening, internal timeout increase or rebaseline was used to obtain native exits.

## Post-fix verification and evidence reuse

Fresh native commands ran sequentially via the same `evidence.js`, exact H prefix,
mandatory local config, authenticated Xvfb and software runtime; orchestration
timeout 0 and all internal deadlines unchanged. Both exited 0 with completion
markers; no native stall, retry or Close/modal recurrence. Public correction
evidence was already fresh and is reused as requested, not redundantly rerun.

| Log (`W/`) | Command | Exit / evidence |
| --- | --- | --- |
| `task3-overwrite-public.log` | `env -u MOEB5_LOCAL_CONFIG npm run test:big5` | Post-fix reused; 0, 250 tests / 249 pass / 1 labelled optional skip / 0 fail. |
| `task6-postfix-all.log` | `H npm run test:big5-all` | Fresh post-fix; 0, configured core 250/250, 0 fail/skip; same 29 full-suite PASS markers, including Close and authentic workflows. |
| `task6-postfix-authentic.log` | `H node_modules/.bin/electron test/electron/edit-core-harness.js` | Fresh post-fix; 0, bootstrap isolation + three named B5-0021/B5-0012/B5-0030 PASS markers + final `PASS: P2a authentic core contracts`; no skip. |
| `task6-postfix-overwrite-contract-probe.log` | Original literal probe's exact `node -e` argv, unchanged | Fresh post-fix; 0, residual space retains fg4/bg1; full command in log. |
| `task6-postfix-preservation.log` | Read-only Node hash comparison against original `preservation-before.json` | Fresh post-fix; 0, 935/935 originals unchanged; exact added-file set unchanged. |
| `task6-postfix-diff-check.log` | `git diff --check` | Fresh post-doc; 0. |
| `task6-postfix-untracked-whitespace-classified.log` | Read-only `git diff --no-index --check /dev/null FILE` plus explicit trailing-whitespace/blank-EOF checks for each untracked repository file | Fresh post-doc; outer exit 0, 13 files (12 code/test files + handoff), no whitespace diagnostics. Individual no-index exits 1 denote new-file differences. |

The initial untracked-whitespace orchestration log
`task6-postfix-untracked-whitespace.log` exits 1 because it incorrectly required
no-index exit 0 for a new file despite empty stdout/stderr. The classified check
retains that evidence, checks every file for actual diagnostics and also directly
asserts no trailing whitespace or blank line at EOF. No source/assertion fix or
native retry was performed for this verification-script exit interpretation.

Reused **pre-fix** evidence: `task6-headless-unit.log`, `task6-config.log`,
`task6-startup.log`, `task6-corpus.log`, `task6-compare.log`, `task6-resources.log`.
The scoped correction changes only new `text-edit.js` and its test; existing
application/bootstrap/schema/resources/harnesses and corpus/font identities remain
unchanged. These original checks exercise unchanged paths; new editing modules
remain unloaded by normal startup. No redundant comparator run or new diagnostic
baseline acquisition. The 31 reviewed outcomes/28 exact renders/three exclusions
remain the earlier verifier evidence, backed by fresh immutable-resource hashes,
not a claimed new post-fix corpus-verifier execution.

`task6-postfix-matrix-manifest.json` records fresh versus reused evidence, exact
argv, counts/markers, timestamps and log hashes without replacing the original
matrix manifest. Fresh authentic scratch: `/tmp/opencode/moeb5-p2a-core-evngMX`.

## Resources and preservation manifest

All actual native checks used authenticated Xvfb `DISPLAY=:99`, `1280x1024x24`,
`-nolisten tcp`, a fresh per-run Xauthority under `/tmp/opencode`, cleared inherited
desktop DISPLAY/XAUTHORITY/ELECTRON_RUN_AS_NODE, and mandatory original config
`.local-corpus/moebius-experiment/profile-v1/config.json`. Wrapper tooling uses the
established persistent extraction under `$HOME/.local/share/moeb5ius/headless/usr/bin`
when an installed pair is absent. Existing software-rendering flags remain pinned;
corpus runtime is `linux-electron-28.0.0-chrome-120.0.6099.56-software`.

Original/expanded profile configs and accepted manifests/PNGs remain local under
`.local-corpus/moebius-experiment/{profile-v1,profile-p1a-v1,accepted-baseline-v1,accepted-p1a-v1}/`.
Font remains the existing AR PL UMing CN collection face 0; exact profile/font/derived
fingerprints are retained in the ignored authentic/resource logs, not newly
published private asset identifiers. Original comparator also requires the existing
sibling `big5-ansiart-png-converter` source; no acquisition or copying occurred.

`W/task6-preservation-manifest.json` compares `preservation-before.json` to
`preservation-task6-after.json`: **935/935 pre-existing entries unchanged** —
693 local-corpus entries, one system font, 201 app files, 38 build files and both
package files. This includes all originals, profiles, font identities and accepted
PNGs/manifests. There was no separate `fonts/` tree in the baseline inventory.
Only four new core files appear under app; no pre-existing production file differs.

Fresh post-fix `task6-postfix-preservation-manifest.json` compares the same original
baseline against `preservation-task6-postfix-after.json`: still **935/935** unchanged
with the same groups and exact additions, not an assumed increased baseline count.
The four new core identities are current in the after-inventory. No original,
profile/font/accepted PNG or pre-existing app/build/package identity differs.

The unchanged comparator writes diagnostic baseline sweeps to a **new** directory:
`.local-corpus/moebius-experiment/render-comparison-1791512595326/` (14 PNGs plus
report). These are not accepted-baseline replacements. The initial supplemental
inventory check (`task6-preservation.log`, exit 1) passed every prior identity but
incorrectly expected only four additions. Source inspection of unchanged
`scripts/big5-compare.js:57–93` explained the 15 new diagnostics. The explicit
classified check (`task6-preservation-classified.log`, exit 0) preserves all prior
assertions and enumerates exactly those additions plus four modules; both logs
are retained. Final authentic owned scratch is `/tmp/opencode/moeb5-p2a-core-gwJaiQ`;
projects/userData and matrix evidence are retained, not cleaned up.

## Limits, process debt and next action

- Initial Task 4 RED logs demonstrate missing-module/nonfunction errors, **not
  original behavioral RED**. This test-first provenance gap remains explicit;
  later diagnostic fixes have genuine regression RED and independent review.
  Do not invent retrospective proof or erase the initial logs.
- Existing isolated test-renderer insecure-CSP warning remains visible verbatim in
  `task6-authentic.log`; earlier review traced unchanged setup. Deferred harness
  security debt is not a new product fix or proof that packaged CSP is validated.
- P2b live cursor/typing/Insert/Delete/Backspace integration is unimplemented;
  P2c selection/clipboard and warning presentation, P2d real Traditional Chinese
  IME, and P2e combined integration acceptance remain outstanding. P2a consumes
  prepared encoded tokens only, not Unicode conversion or visible substitution UI.
  Do not ask the user to test unavailable typing as P2a acceptance.
- No Windows/macOS, real desktop IME, packaging, full repertoire, malformed-source
  repair, native BBS behaviour or faithful ANSI export claim.

Original next gate (now satisfied by the explicit acceptance above): user reviews
these P2a contracts/results, not a typing test; at P2a completion the new core
remained unloaded. All six independent
task gates and final whole-change/scoped fix gates passed. `W/final-rereview.md`
addresses both Important findings without waiving them; prior failures, reports,
logs and untouched `W/final-fix-before/` remain retained. Only after user acceptance
plan/review P2b; no automatic UI activation. Read this handoff, approved design,
accepted P1c handoff and preservation manifest on resumption, and recheck
branch/log/status without assuming commits or merges. User manages Git; leave
all changes unstaged and preserve this execution workspace.

## Final-review corrections and fresh verification

`W/final-review.md` reports Important findings 1/2, not a passing whole-change gate.
Finding 1: context records accepted inherited/non-enumerable fields that cloning
dropped. Required snapshot/cursor/selection fields now must be own enumerable data
properties; unknown hidden/symbol fields and accessor records are rejected, including
pointer/action boundaries. History validates each cloned snapshot before state or
stack mutation, including constructor, move, commit before/after and saved checkpoint.
Malformed context is never repaired/snapped; caller records are not frozen.
Finding 2: ROW_END/BOTTOM_TRUNCATION skipped annotated fallback provenance.
Every annotated token now emits transient SUBSTITUTED_INPUT before clipping,
retaining original text/input index without requiring optional originalText.
Substitution coordinates clamp to the physical last column; bottom truncation
retains its approved local one-past-column coordinate. No Unicode conversion,
project schema change, source repair or visible warning UI was added.

All following commands use `node W/evidence.js run LABEL COMMAND [ARGS ...]`.
Each full log records exact argv, exit/signal/error and UTC completion; RED logs
precede any production correction. H is the exact 240s/kill-after5s prefix above.

| Log (`W/`) | Command | Exit / evidence |
| --- | --- | --- |
| `final-fix-red.log` | `node --test test/big5/edit-cursor.test.js test/big5/edit-history.test.js test/big5/edit-text.test.js` | 1; 66 tests, 27 pass, 39 genuine validation/provenance assertion failures. |
| `final-fix-admission-red.log` | `node --test --test-name-pattern=before_mutation test/big5/edit-history.test.js` | 1; five admission regressions fail, including missed rejection and wrong validation error. Retained initial test version. |
| `final-fix-admission-red2.log` | Same command after strengthening malformed no-op commit/after admission cases, still before code | 1; five fail: move/no-op commit/after/checkpoint admit invalid clones; before reports INVALID_TRANSACTION rather than INVALID_CONTEXT. |
| `final-fix-green.log` | Three focused test files as above | 0; 71/71, no skip/fail. Includes populated undo/redo atomic rejection and planner→history one-entry/no-op-redo checks. |
| `final-fix-public.log` | `env -u MOEB5_LOCAL_CONFIG npm run test:big5` | 0; 294 tests, 293 pass, one labelled optional local-fixture skip, zero fail. |
| `final-fix-all.log` | `H npm run test:big5-all` | 0; configured 294/294, zero skip/fail, 29 native PASS markers. |
| `final-fix-authentic.log` | `H node_modules/.bin/electron test/electron/edit-core-harness.js` | 0; real normal-bootstrap cache isolation, B5-0021/B5-0012/B5-0030 and final authentic core PASS. |
| `final-fix-preservation.log` | Original-baseline read-only hash comparison (full argv in log) | 0; 935/935 original entries unchanged; only prior four core additions and prior comparator diagnostics. |
| `final-fix-diff-check.log` | `git diff --check` | 0; post-documentation tracked whitespace verification. |
| `final-fix-untracked-whitespace.log` | Read-only no-index and explicit whitespace checks (full argv in log) | 0; all 13 untracked repository files checked, no whitespace diagnostics. |

Native checks were freshly run sequentially: full suite completed before authentic
launch, with no native stall, retry or internal-timeout change. Fresh Xvfb Xauthority
paths and mandatory original config are recorded in each log. Pinned software
rendering and original/expanded profile/font configurations remain unchanged.
Authentic scratch: `/tmp/opencode/moeb5-p2a-core-6wLj38`.
`W/final-fix-preservation-manifest.json` identifies original baseline and fresh
`preservation-final-fix-after.json`; all original groups remain 935/935 unchanged.

Unchanged wrapper/config/startup/corpus/comparator/resource evidence remains
explicitly **reused**, not regenerated: `task6-headless-unit.log`, `task6-config.log`,
`task6-startup.log`, `task6-corpus.log`, `task6-compare.log`, `task6-resources.log`.
The final fixes touch only three new editing modules/their three tests and status
documents; original application/bootstrap/schema/resources/harnesses remain
unchanged and the new modules remain unloaded during normal bootstrap. No assets
or accepted baselines were regenerated. All old logs and frozen before-files remain.
Task 4 initial behavioral RED gap and the visible insecure-CSP warning remain
nonblocking debt; later regression RED does not retroactively close either.

## Final closure

`W/final-rereview.md`: independent SPEC/QUALITY PASS; both Important findings
addressed, no residual/new Critical/Important findings. All six task gates passed.
Controller `W/closure-check.log` exits 0: all 935 originals and four tested core
identities unchanged; all 16 selected RED/GREEN/reused evidence log hashes, exits
and completion markers intact; tracked/untracked whitespace clean; empty index;
branch `p2a-a` still at `423221a`. Only status documentation changed after review.
The execution workspace, original failures, private resources and scratch outputs
remain retained. The original next gate was user outcome acceptance, now explicitly
confirmed above. Acceptance itself authorizes no Git action or later slice work;
P2b has its own separately approved design/plan/execution authorization.
