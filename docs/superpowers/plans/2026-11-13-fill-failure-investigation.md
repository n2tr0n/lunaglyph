# Investigation — two unchanged automated Fill failures

**Current authorization:** complete bounded test-suite maintenance, approved after
the chronological investigations below. Earlier “diagnosis only” and per-case
stop boundaries describe historical stages, not the latest approved scope. No
product behavior changes, staging or commits are authorized. See the final sections
for current verification; do not treat historical failures as current outcomes.

**Final outcome:** complete corrected-state native matrix12/12 exit0 with explicit
completion evidence; public core1243pass/3optional skips and configured core1246/1246.
Both originally failing suites now complete in local/shipped configurations. Tests
and harnesses changed only; no product behavior changes or Git writes. Final
evidence and limitations are recorded at the end of this document.

## Scope and checklist

User requested diagnosis only of `fill-tests.js:26` and
`split-drawing-tests.js:79`. No Fill behavior change, fixture migration, expanded
scope, staging or commits is authorized. Half Block shapes retain their scoped
Linux acceptance; these failures are separate.

Initial checkout: clean `p5.1.a`, HEAD `cf5d652`.

- [x] Read repository instructions and historical baseline/final evidence.
- [x] Reproduce each failure independently on isolated Xvfb; retain exact logs.
- [x] Trace input → captured colour → region/planner → observed state separately.
- [x] Compare current authority and working checks; test specific hypotheses.
- [x] Record diagnosis, verification limits and approval boundary without fixes.

Evidence directory: `/tmp/opencode/fill-investigation-2026-11-13/`.

## Findings — separate causes, both obsolete expectations

### 1. `test/electron/fill-tests.js:26`

The trusted click reaches `(2,2)`, native pixel `(5,10)`, physical index162,
the continuation of owner161. In this local profile the owner's bytes are
`A262`; both cells have FG0/BG0. The test expects all nine interior cells to
receive BG3, including hidden ASCII A at81 and hidden Big5 cells161/162, whose
FGs should also become3. That is the old hidden-glyph bridge/BG-only contract.

Observed controller receipt: `color:12`, matching Typing FG12, not Typing BG3.
The decisive earlier failure is eligibility: `fill-surface.js:24–27` admits
real ASCII spaces but excludes fully hidden non-space units. Region discovery
returns `null`; `fill-edit.js:32` reports `FILL_BARRIER`. No state/context cell
changes occur. The actual trusted-click full context equals the pure planner's
snapshot exactly. A planner-only counterfactual changing **only** destination
to3 still returns the same barrier and zero changes. Therefore switching colour
alone cannot repair this test's expectation; its protected seed and hidden
bridge/hidden-text oracle are also obsolete. This is not a missed click or
render-timing failure in the observed run.

### 2. `test/electron/split-drawing-tests.js:79`

The trusted click reaches `(60,0)`, pixel `(5,10)`, a genuine ASCII space.
Observed controller receipt: `color:9`, matching Typing FG9, not Typing BG4.
It discovers a BG0 region with1808 selected physical cells. The current bright
conversion changes1798 cells, reports10 skipped cells and commits; it is not
a no-op. At60/61, ASCII spaces become a Big5 `A269` full-block pair with FG9,
retained BG0 and retained Blink=false. Index60 is owner60; index61 is its
continuation. `fill-conversion.js:54–60` deliberately represents a bright
visible destination through FG while retaining original BG (the model does not
permit bright BG9). The test's BG4 assertion therefore rejects successful
current-contract work.

Again, actual trusted-click full context equals the pure planner exactly.
A planner-only counterfactual changing **only** destination to4 changes1808
cells with no skips and leaves index60 an ASCII space with BG4. This isolates
the stale BG-only expectation from split controls or failed tool admission.

## Authority and history

- [Visible-colour design](2026-10-28-visible-colour-fill-design.md): latest
  eligibility amendment at24–35 overrides historical hidden-glyph clauses.
- [Visible-colour checkpoint](2026-10-28-visible-colour-fill-checkpoint.md):
  current production slice uses left-click Typing FG/native-pixel seeds; legacy
  interaction expectations were explicitly not claimed migrated or GREEN.
- [Space-identity plan](2026-10-29-fill-space-identity-implementation.md):
  genuine spaces only, hidden-unit barriers, and explicit legacy-fixture
  migration gap at68. [Final Fill acceptance](2026-10-30-fill-colour-preservation-checkpoint.md)
  closes the implemented scope, not historical fixture migration.
- Git blame dates the first expected region/click to `b567bb67` (P4c), and the
  split test's BG4 assertion to `b528d818` (P4d). Later Blink fixture edits did
  not migrate those expectations. Hidden-unit protection is present in
  `9807f22`, predating Half Block shapes. The preceding shapes ledger separately
  records matching baseline/final failures; no shapes regression is inferred.

## Fresh verification and reproducibility

Commands run sequentially for Electron, each on authenticated isolated Xvfb;
no desktop display, timeout increases, assertion relaxation or product edits.
The wrapper unsets inherited display/auth and ELECTRON_RUN_AS_NODE. Runtime:
software Electron28/Chrome120, fixed10×20 cells, face0, font SHA256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`.
Default wrapper config is `.local-corpus/moebius-experiment/profile-v1/config.json`,
effective profile `d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`.
Proof explicitly overrides with shipped `app/big5/data/default-config.json`,
profile `c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`.

| Exact invocation | Exit / evidence |
| --- | --- |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js` | 1; `fill-baseline.log`; expected `fill-tests.js:26` FG/BG0 vs3, hover stage passes first |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/split-drawing-harness.js` | 1; `split-baseline.log`; expected `split-drawing-tests.js:79` BG0 vs4, initial split interaction group passes |
| `FILL_DIAG_KIND=fill timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron /tmp/opencode/fill-investigation-2026-11-13/diagnostic-harness.js` | 1; `fill-instrumented.log`, `fill-diagnosis.json`; exact planner/context assertion passes, original assertion still fails |
| `FILL_DIAG_KIND=split timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron /tmp/opencode/fill-investigation-2026-11-13/diagnostic-harness.js` | 1; `split-instrumented.log`, `split-diagnosis.json`; exact planner/context assertion passes, original assertion still fails |
| `node --test test/big5/fill*.test.js test/big5/session-fill.test.js test/big5/blink-fill.test.js` | 0;121pass/0fail/0skip,15.43s; `fill-core.log` |
| `MOEB5_FILL_PROOF=1 MOEB5_FILL_ARTIFACTS=/tmp/opencode/fill-investigation-2026-11-13/proof timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js --config app/big5/data/default-config.json` | 0;12 behavioral PASS groups plus identity/completion; `fill-proof.log`; includes hidden barriers, bright conversion, context/history, synthetic editable reopen and PNG |

Instrumentation exists only outside the repository. The external harness compiles
the original test source with a temporary controller-command capture and diagnostic
assertions immediately around the failing click. Original assertions remain and
still fail; this is **not** an adapted passing suite. The counterfactuals invoke
the pure planner only, not production edits or a changed Fill policy.

`manifest.json` in the evidence directory records all six command exits, hashes
of full logs/diagnostic scripts/JSON/artifacts, both configs/mappings/font and355
source/test/script identities. Every captured tracked file equals HEAD at final
inspection; no product/test changes. Manifest SHA256:
`20500ab60acf76cf2f4336ecb559925d972bfe8452f54a478ed0ada332005a89`.

## Limits and approval boundary

Diagnosis complete for these two assertions; **both legacy suites remain failing**.
Later assertions/races/authentic branches after their aborts are not verified by
these runs. The passing proof is separate, shipped-profile synthetic integration
coverage, not complete authentic legacy coverage, new desktop acceptance or
Windows/macOS/BBS evidence. No broad final matrix was needed or claimed for this
documentation-only investigation. Half Block scoped Linux acceptance is unchanged.

No Fill fix is indicated by the two observed mismatches against the accepted
contract. A possible next task is explicitly scoped migration of these stale
tests to current approved semantics, retaining meaningful routing/history/pixel
coverage rather than merely changing constants. That is **not performed or
authorized here**; obtain approval and bound the fixture scope first. Restoring
hidden-glyph traversal or BG-only left-click Fill would instead change accepted
behavior and requires separate explicit user approval. No staging or commits.

## Approved two-case migration — partial suite progress

The user subsequently approved test-only migration and then the bounded chat
design: update the two initial cases, retain drawing/history checks, rerun both
suites, and stop if later failures require broader changes. No Fill behavior
change or whole-suite migration was approved.

- `test/electron/fill-tests.js`: initial hidden continuation now explicitly
  asserts barrier feedback, unchanged full context/pixels and no Undo entry.
  A real-space click with Typing FG3/BG5 fills only the six literal eligible
  spaces, preserves hidden nonspaces, matches rendered pixels, ignores held
  movement outside the ring and roundtrips full context with one Undo/Redo.
- `test/electron/split-drawing-tests.js`: initial Fill assertion now checks
  literal A269 owner/continuation at60/61 with FG9/BG0/Blink=false, preserves
  all pre-existing non-space cells, and roundtrips complete before/after context
  through Undo/Redo. It is a targeted pair oracle plus history check, not a
  full-region independently authored oracle.
- Luna/medium implementer explicitly resolved as `openai/gpt-6-luna#medium`,
  session `ses_e27d010baffeAO7QlBrKSZzd3D`. Its first test draft contained
  incorrect space-channel expectations, missing release and an incomplete
  full-state oracle; those failures are retained in `migration/fill-process-tests.log`
  and `migration/split-drawing-harness.log`. Coordinator corrected the tests
  within the approved cases; no product edits or assertion/resource relaxation.
- Independent read-only Sol/low review (`openai/gpt-6.1-sol#low`, session
  `ses_e27cbf491ffeD3P8QkrFBIdPE6`) found no material scoped findings. It inspected
  the diff and supplied logs, did not run Electron or judge whole-suite success.

Fresh coordinator verification, same headless commands/config/runtime as above:

| Command | Outcome / local log under evidence root |
| --- | --- |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js` | exit1; `migration/fill-corrected.log`; migrated first case PASS, later unchanged channel-flags loop fails at `fill-tests.js:33` because it clicks protected hidden owner161 and expects six filled spaces |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/split-drawing-harness.js` | exit1; `migration/split-corrected.log`; migrated Fill/history and subsequent guards PASS, later `controlChanges` fails at `split-drawing-tests.js:110` (“Control change drains only admitted old-colour path”); cause not diagnosed |
| `env -u MOEB5_LOCAL_CONFIG npm run test:big5` | exit0;1237pass/3 labelled optional local-config skips/0fail,82.18s; `migration/public-core.log` |

**Stopped at the agreed boundary.** Neither legacy Electron suite is GREEN.
Later failures are newly reachable, not proven newly introduced product bugs.
Further fixture migration or investigation of the drawing-control failure needs
approval. Only the two test files and this report changed; no production edits,
staging or commits. Half Block shapes' scoped Linux acceptance remains unchanged.

## Approved follow-up investigation — next two failures

User approved investigating the next two failures, not implementing further
test migration or changing product behavior. Current unstaged test edits from
the approved two-case migration were preserved exactly.

Checklist: [x] reproduce each failure; [x] inspect actual inputs/state and
expected outputs; [x] test isolated hypotheses; [x] record limits and next
approval boundary. All instrumentation and probes are external, under
`/tmp/opencode/fill-investigation-2026-11-13/next-failures/`.

### Fill flags loop — `fill-tests.js:33`

Hypothesis: the channel-flags loop retains the obsolete hidden-glyph seed,
not a flag-dependent routing failure. Instrumentation around its first iteration
captures real controller receipt `(1,2)`, pixel `(5,10)`, `color:3`, flags
`[false,false]`. This is owner161, hidden A262 with FG0/BG0 in the local profile.
The actual full context equals both the pre-click context and pure planner's
snapshot. The planner reports `FILL_BARRIER`, no transaction. The unchanged
test incorrectly expects the six neighbouring real spaces to fill through this
protected glyph. This is the same obsolete eligibility assumption in another
scenario, not a failure caused by toggling channel flags. Later flag iterations
are not reached, so this run does not establish the full flag matrix.

### Drawing control — `split-drawing-tests.js:110`

Hypothesis: the earlier bright Fill changes fixture ownership, exposing an
incomplete later overwrite oracle rather than broken captured-colour draining.
The instrumented failing row7/left-fg case has **exactly two cell mismatches**:

- At index584 (x24), the old full-block owner becomes a standalone ASCII space,
  retaining FG9/BG0/Blink=false. Its old continuation at585 is overwritten by the
  new stroke starting at x25.
- At index591 (x31), the old continuation of owner590 becomes a standalone
  ASCII space, retaining the same attributes. Owner590 is overwritten by the
  new stroke's last continuation at x30.

All six intended stroke cells585–590 equal the literal split-colour oracle;
cursor, selection and rectangle also match. There is no extension to x35.
`stroke-edit.js:45–55` clears each overlapping old unit before placing the new
unit, preserving old attributes in leftover spaces. Keeping a dangling old
continuation, as the test expects at591, would violate document integrity.
The earlier FG9 Fill intentionally populated these formerly empty rows with
even-aligned A269 pairs; the later odd-aligned stroke crosses their boundaries.
Thus the original failure is a suite fixture dependency on pre-bright-Fill
ownership, not evidence of the named colour-control drain defect.

Single-variable counterfactual: only in the external in-memory test copy,
issue one Undo immediately before `controlChanges`, and assert artwork exactly
equals the captured pre-Fill state. All five control-change cases (left-fg,
left-bg, right-fg, right-bg, split) then pass with unchanged literal oracles,
including subsequent new-choice drawing/history checks. Receipt and preview
checks also pass. The probe later fails a separate final project-open defaults
assertion (`split-drawing-tests.js:101` in the instrumented compiled source),
observing left Typing colours12/1 rather than7/0. That later failure is recorded
but not diagnosed or fixed; it does not invalidate the earlier five-case result
and does not make the probe a passing full suite.

The real tracked harness's independent `--draw-controls` mode also exits0,
covering all five colour-control changes, receipt capture, stale preview and
blur revocation on a fresh blank canvas. No test rewrite is needed to observe
that existing working comparison.

### Fresh verification, unchanged source state

All native runs sequential, authenticated isolated Xvfb,120s outer bound,
unchanged software runtime and default local profile/font as above. Exact
commands below use `E=/tmp/opencode/fill-investigation-2026-11-13/next-failures`
as shorthand only; actual shell commands used that full absolute path.

| Invocation | Exit / retained evidence |
| --- | --- |
| `NEXT_DIAG_KIND=fill timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron $E/harness.js` | 1; `fill.log`, `fill.json`; migrated first case passes, original flags-loop assertion still fails |
| `NEXT_DIAG_KIND=split timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron $E/harness.js` | 1; initial `split.log`, then `split-strict.log`; `split-normal-7.json` records the two semantic mismatches. Initial diagnostic used JSON key order for cell comparisons and overstated differences; corrected to `isDeepStrictEqual` and reran. Original production/test assertions never changed |
| `NEXT_DIAG_KIND=split NEXT_DIAG_UNDO_FILL=1 timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron $E/harness.js` | 1; `split-undo-fill.log`, `split-undo-{7,8,9,10,11}.json`; all five target cases pass, later project-open defaults assertion fails as recorded above |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/split-drawing-harness.js --draw-controls` | 0; `isolated-draw-controls.log`; all four behavioral PASS groups plus identity |

The previous full public-core run remains historical unchanged-source evidence
(1237pass/3optional skips), not a fresh run in this follow-up. No new full-core,
authentic, shipped-profile or desktop validation is claimed. Both normal legacy
suites remain failing. Final source/log identities and exits are recorded in
`next-failures/verification.json`; product diff remains empty and the two tracked
test files match their approved-migration final hashes.

### Next approval boundary

No fixes performed. A bounded test-only follow-up could use a real-space seed
for the flags loop and isolate the later drawing-control fixture from preceding
Fill (or explicitly account for displaced owners). That needs approval; do not
change Fill eligibility or drawing overwrite semantics. The further project-open
defaults observation remains a separate pending investigation, not authorized
scope. Existing work stays unstaged; no commits.

## Approved next two setup corrections

User approved the two test-only setup corrections above. Implemented narrowly:

- Fill flags-loop mouseDown/up now target real space `(2,1)` instead of hidden
  owner `(1,2)`. All three flag combinations still assert the literal six-cell
  expected context and Undo; no channel expectations or later cases changed.
- After the prior split Fill/history/selection checks, one Undo restores artwork
  before `controlChanges`; an exact state assertion against `beforeFill.state`
  verifies isolation. All five control-change oracles remain unchanged.

Implementation: explicitly resolved `openai/gpt-6-luna#medium`, session
`ses_e27be93dfffekYqbsI1dj02JMz`; coordinator scoped Sol review confirmed these
small edits preserve prior work and do not change product behavior. No additional
scope, product files, resources, timeouts, staging or commits.

### Corrected-state verification and remaining limits

Coordinator reran the exact two native commands from the migration table with
unchanged default local profile/runtime and isolated Xvfb, sequential Electron.
Logs under `/tmp/opencode/fill-investigation-2026-11-13/setup-corrections/`;
`results.json` retains exact argv/exits/durations/hashes.

- **Fill: corrected scenarios pass, complete suite NOT established.** Wrapper
  command exits0 after115.130s, but log `fill-final.log` ends after the modifier/
  selection/chooser/native-refusal group. There are no race/isolated/authentic
  completion markers. This aligns with the child process's115s timeout, not a
  verified complete run. The implementer's claim that exit0 meant Fill passed
  was rejected during coordinator log/completion review. The next unchanged
  race fixture clicks hidden ASCII A at `(1,1)` and waits for a render gate;
  investigating that stall and wrapper timeout-result handling is separate
  pending work. Neither assertions nor timeout bounds were weakened to proceed.
- **Split: corrected fixture and all five control cases pass; suite exit1.**
  `split-final.log`,7.542s, reaches receipt/preview checks then fails the separate
  project-open defaults assertion at `split-drawing-tests.js:100`: observed
  Typing12/1 rather than7/0. This matches the earlier external probe; no fix or
  diagnosis for that case is claimed.
- **Public core:** `env -u MOEB5_LOCAL_CONFIG npm run test:big5`, exit0,
  1237pass/3labelled optional local-config skips/0fail,81.269s; `public-core.log`.
- `node --check` both edited tests and `git diff --check`: exit0. Product diff
  against HEAD remains empty; index unchanged/empty. No complete native matrix,
  authentic coverage, desktop or platform acceptance inferred.

The two approved setup corrections are complete, but **neither complete legacy
suite is claimed passing**. Stopped without modifying the remaining race/wrapper
or reopen-defaults cases. Further investigation/fixes require approval.

## Complete test-maintenance scope — approved

User approved one bounded cleanup of both suites: inventory all scenarios first,
reject incomplete runner outcomes, migrate stale fixtures without changing product
semantics, verify complete local/shipped runs and regressions, independent review.
Routine test corrections continue without per-assertion approval; stop only for a
product defect, unclear intended behavior or genuine blocker. Preserve all prior
work and no Git writes. Existing checkout remains `p5.1.a`, HEAD `cf5d652`.

### Consolidated inventory before implementation

| Area | Classification / required action |
| --- | --- |
| Fill initial barrier/space/flags/held motion/history | Already migrated; retain literal checks. Same-colour test currently seeds hidden A, so change to actual space with FG equal to source BG to truly exercise no-op rather than barrier. |
| Fill modifiers/selection/clipboard/modal/native refusal | Routing-only but hidden A seeds mask edit admission; use eligible space for these guards and retain state/pixels/Redo assertions. |
| Fill races | Old BG-only destination, hidden A seed prevents render gate entry, nine-cell hidden bridge oracle obsolete. Use normal FG3/different BG, real space seed, six-cell literal oracle; retain repeat-click, palette capture, tool/modal/native replacement/render-failure cancellation and exact history/pixels. |
| Fill isolated input | Stub sends obsolete `bg` request instead of strict `color`; migrate request to current shape, keep blocked/owner/quarantine/disposal/queued source change/synthetic suppression checks. |
| Fill authentic initial/continued | Old BG-only colour capture; B5-0021 continued seeds protected hidden A269 and expects it edited. Use normal FG destination; preserve hidden bytes/attrs as barrier and target actual neighbouring space only. Inspect literal topology against authentic source before settling expectation. B5-0012 exterior literal retained only if fresh run confirms no obsolete connectivity. |
| Fill hover/proof/acceptance modes | Already current behavior; preserve and require mode-specific completion evidence. Run shipped proof/acceptance as regression. |
| Fill parent runner | Checks status only;115s child timeout can return status0 while error is set. Add unit-tested checks for error/signal/status and explicit mode-specific terminal completion; no timeout increases. |
| Split interaction/controls/receipt/preview | Already migrated with pre-Fill fixture isolation; retain all five literal control cases. |
| Split same-window Open | Old defaults oracle conflates retired independent Left pair with shared Typing palette. Approved Draw-bar contract uses sidebar/Typing colours for Left, while activation resets split/right, not Typing. Assert captured Typing colours survive activation and split/right reset. |
| Split authentic/fresh reopen | Fresh windows legitimately start7/0; do not change those assertions. Audit overwrite/history/context/I/O/PNG/original-hash checks by executing authentic mode in both profiles. |
| Split completion | Add terminal mode-specific marker and parent process validation equivalent to Fill, including draw-controls/authentic modes. |

Authority for shared-left migration: `2026-11-02-draw-bar-execution.md:5–9,31–42`
supersedes historical independent-left controls; `panel.js:422–430` resets
split/right on activation while using session Typing colours. `session.js:129–142`
preserves Typing palette on activation. This is test migration, not a new reset rule.

### Execution checklist

- [x] Consolidated scenario/authority inventory above.
- [x] Regress runner timeout/error/signal/missing-marker rejection before hardening.
- [x] Migrate settled synthetic/isolated/race fixtures; preserve or strengthen coverage.
- [x] Validate authentic literals, true Close/reopen/continued edit/PNG and original hashes.
- [x] Complete local/shipped Fill and Split interaction/authentic/control runs with markers.
- [x] Independent review, scoped corrections, fresh final matrix and identity reconciliation.

Full evidence root for this stage:
`/tmp/opencode/fill-investigation-2026-11-13/complete-maintenance/`.

### Implementation and focused findings

- Runner task explicitly resolved `openai/gpt-6-luna#medium`, session
  `ses_e27b3e389ffeIflbQSEnYRWWY4`; settled test infrastructure and same-window
  reset oracle only. Sol owns Fill cross-layer/race/authentic fixture validation.
- Added shared test-only `test-process-result.js`, Split process wrapper and
  Node regressions. RED6 missing-helper failures, GREEN6/6; full logs
  `process-result-{red,green}.log`. Real short child fixtures exercise exit/signal/
  timeout; status0 plus timeout error also explicitly rejected. Both wrappers
  require clean status/error/signal and one exact expected mode-completion line.
  Harnesses emit it only after all selected awaited work and owned-window cleanup;
  premature quit is guarded. Existing115s child/120s outer bounds unchanged.
  Node22 child_process documentation independently confirms timeout errors must
  be checked separately from status (Context7 `/nodejs/node/v22.23.4`).
- Fill race/guard/no-op/isolated fixtures migrated as inventoried. Existing full
  context, exact pixels, retained Redo, single-transaction Undo/Redo and all
  interruption routes retained. Guard tests now seed eligible space, so a broken
  guard cannot pass merely because the seed was already a barrier.
- Authentic initial/continued tests use Typing FG destinations3/5 and a different
  valid selected BG1. The first migrated authentic run exposed another old
  assumption: space1432 is not isolated from visible supported partial blocks.
  `fill-local-first.log` preserves that oracle failure, not a product regression.
  Source neighbourhood inspection (`authentic-topology.json`,
  `continued-component.json`) plus manual fixed-mask adjacency establishes row16
  x69–74 A267 lower-six-eighths FG7 joining row17 A262 x70/71 BG7 and space72.
  The lower strip of A267 touches the upper BG of A262 and space72. BG0/ordinary
  text/hidden A269 bound the region. Literal expected writes: FG1349–1354,
  BG1430–1432, original bytes/other colours retained. Hidden A2691433/1434 remains
  an explicit barrier from both physical seeds. No planner helper is imported
  into the test oracle. Both profiles have the same inspected byte/attribute
  neighbourhood. This supersedes the inventory's provisional space-only target.
- Coordinator complete local Fill run now reaches all race/isolated checks,
  both authentic originals with initial+continued edits and two genuine Close/
  reopen cycles each, unchanged source hashes and terminal full-mode marker
  (`fill-local-second.log`, exit0). No complete matrix result inferred yet.
- Initial10-command local/shipped matrix is running with source/resource/original
  identity manifests. Independent read-only Sol/medium review explicitly resolved
  `openai/gpt-6.1-sol#medium`, session `ses_e27ae8190ffe5wG0IYUk8oKiww`.
  It reviews contracts/coverage, not native outcomes; coordinator owns those.

- Review identified one Important coverage gap: native Fill refusal still used
  an obsolete malformed request and hidden seed. Verified the request lacked
  current `color/pixelX/pixelY` fields and could pass unchanged for unrelated
  reasons. Correction will send a valid current-profile/epoch request at eligible
  space and retain state/pixels/history checks, after the immutable initial matrix
  finishes. Native ingress and local ownership remain separate defensive layers;
  no claim that unchanged pixels alone isolate a particular rejection line.

### Review correction and final verification in progress

- Initial matrix:10/10 commands exit0, one expected terminal marker each; local/
  shipped Fill full and Split interaction/draw-controls/authentic, plus shipped
  Fill proof/acceptance. Source/resource/original identity changes empty. Results
  retained separately in `complete-maintenance/initial-matrix/results.json`.
- Review correction: native request now uses strict current fields, epoch/profile,
  normal destination3 and editable real space `(2,1)`. It validates the request
  before native delivery and asserts the complete session snapshot and displayed
  pixels stay unchanged. Aggregate native refusal is the contract: ingress filter
  and local input-owner checks remain separate defense-in-depth layers.
- Same independent Sol/medium reviewer re-reviewed the correction: previous
  Important addressed, no new Critical/Important/Minor. No product changes.
- Fresh corrected-state12-command matrix adds both hover-only runs to the ten
  initial commands. `complete-maintenance/final-matrix/` holds fresh logs/argv/
  exits/marker counts and before/after source/resource/original identities.
  Separate fresh public and configured core runs also underway. No final passing
  claim before all finish and identities/logs reconcile.

- Fresh corrected-state public core finished exit0:1243pass/3labelled optional
  local-config skips/0fail (1246tests),94.157s wall clock. Configured core finished
  exit0:1246/1246, no skips/failures,96.593s wall clock. Exact commands/exits/log
  hashes in `complete-maintenance/core-final-results.json`. Native matrix completion
  and final reconciliation remain pending at this chronological checkpoint.

## Final complete-maintenance outcome

**All12 corrected-state native commands exit0, each with exactly one matching
terminal completion marker.** No timeout increases, removed scenarios, loosened
resource checks or product changes. Both initially failing suites now execute to
completion with local and shipped profiles; later race/isolated/authentic checks
are no longer hidden behind early assertions or a misleading timeout exit0.

Final native matrix:

| Modes | Local | Shipped |
| --- | --- | --- |
| Fill full (hover, interactions, races, isolated input, both authentic originals and continued workflows) | exit0 / complete | exit0 / complete |
| Fill hover-only | exit0 / complete | exit0 / complete |
| Split interaction (including all five control changes and same-window Open) | exit0 / complete | exit0 / complete |
| Split draw-controls | exit0 / complete | exit0 / complete |
| Split authentic (both originals, continued edits and genuine Close/reopens) | exit0 / complete | exit0 / complete |
| Fill visible proof / acceptance sheet | Not separately rerun | exit0 / complete for both |

Both Fill full runs and both Split authentic runs retain exact full-context
Undo/Redo, bytes/attributes, source metadata, true editable Close/reopen, continued
editing and PNG comparisons. Original hashes remain unchanged:
B5-0021 `c81d64f4b269847e10609d3b8a4e9b0b377dd2a979eaf0ef9733d85026b9a3e0`,
B5-0012 `c73415d547e21cf9e0685ac15802796a8678fa0dee284b3adf76d949dbfdf4b5`.
No authentic case exclusion, skip or substituted original was needed.

- Public core: **1243pass/3 labelled optional local-config skips/0fail**,1246tests.
- Configured core: **1246pass/0skip/0fail**. Includes the six new runner-regression
  checks; earlier121 focused Fill checks also passed. Public/configured results
  are separate and not reported as a passing complete `test:big5-all` aggregate.
- Independent whole-delta review and correction re-review complete; no remaining
  reported Critical/Important/Minor findings. Reviewer did not claim the later
  native matrix; coordinator owns all final outcomes.
- Syntax checks on all eight changed/new JavaScript files and `git diff --check`
  exit0. All365 source/test/script/config/mapping/font/original identities match
  before/after and current state. All final log hashes and effective profile
  identities reconcile. Product diff and index remain empty.

### Retained evidence and repeat commands

Root: `/tmp/opencode/fill-investigation-2026-11-13/complete-maintenance/`.

- Final exact12 argv/env overrides/exits/timings/log hashes/marker counts:
  `final-matrix/results.json`, SHA256
  `d82fa4938b87c757c149a7eda10ca3f9a36f1c67d9a46952aa8e2ab437976de6`.
- Core exact commands/results: `core-final-results.json`, SHA256
  `8f9c9f93c3ef008d0531d23e4393d7d5e65ebb2f6eec36ae5429fc7f384ace5f`.
- `final-matrix/identity-changes.json` is empty. Final reconciliation:
  `reconciliation.json`, SHA256
  `c556581e657f7472a1b4a3f4daaaa01a523c9a207fb0b51ec287f8ec37b6e314`.
- Historical failed assertions, initial matrix and incomplete115s runs remain
  separate; none were relabelled passing or substituted for corrected-state logs.

Repeat normal full suites using their checked **parent wrappers**:

```bash
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/split-drawing-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/split-drawing-process-tests.js --authentic
```

Append `--config app/big5/data/default-config.json` for shipped resources; omit
for the mandatory existing local wrapper configuration. Fill's full mode already
includes authentic workflows. Split `--draw-controls` and Fill `--hover-only`
remain separately checked modes. Proof/acceptance use their existing environment
flags and fresh artifact destinations; exact invocations are in the final matrix.

### Changed files and scope closure

Modified `test/electron/{fill-tests,fill-harness,fill-process-tests,
split-drawing-tests,split-drawing-harness}.js`; added
`test/electron/{test-process-result,split-drawing-process-tests}.js` and
`test/big5/test-process-result.test.js`; this chronological report records approvals,
diagnosis and verification. No files under `app/` changed; no assets, dependencies,
formats, staging, commits or publication. Work remains unstaged for user review.

The approved test-maintenance scope is complete with no demonstrated product
defect requiring a behavior change. This is automated Linux/headless verification,
not new desktop artist acceptance, Windows/macOS/BBS/ANSI compatibility or public
release approval. Half Block shapes' existing scoped Linux acceptance is unchanged.
