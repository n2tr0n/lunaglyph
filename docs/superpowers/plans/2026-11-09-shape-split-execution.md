# Line/shape Split controls — bounded execution

## User acceptance — 2026-11-10

After the implementation and final verification summary, the user replied
**“accepted”**. The scoped Line/Rectangle/Ellipse Split/Right workflow is accepted.
This is user-reported acceptance, not per-case attestation, screenshot evidence,
Windows/macOS or BBS proof, broader P5 completion or release approval. It
supersedes pending desktop-acceptance wording at the historical checkpoints below.
The two separately run baseline Fill failures remain open and unchanged.

Acceptance bookkeeping changes documentation only; product tests were not rerun.
Fresh Git inspection still shows branch `p5.1.a`, HEAD `37a5a6f`, existing unstaged
feature work and an empty index. All existing work is preserved; no Git writes.

## Approved scope

On 2026-11-09 the user approved the short chat design with “proceed”.

- Enable Split and Right FG/BG for Line, Rectangle and Ellipse Character/Colorize.
- Share Draw's transient Split/Right state, including existing Eyedropper samples.
- Character OFF places uniform sidebar colours; ON places physical left/sidebar
  and right/Right colours. ASCII uses sidebar only. Preserve shape geometry.
- Shape Colorize touches the whole existing character from either half. OFF
  applies sidebar colours uniformly to enabled channels; ON applies independent
  physical left/right colours. Disabled channels remain exact; both OFF is a no-op.
- Retain physical-cell shape paths, expanding touched owners to their complete
  characters (including a partner just outside an outline). Preserve bytes.
- Capture settings at gesture start; changes cancel pending shape previews and
  late releases. Preserve one-step Undo/Redo and editable save/reopen/PNG.
- Preserve Draw's distinct Split-OFF physical-cell Colorize, standalone Colorize,
  accepted Eyedropper readout/two-half sampling, Fill-plus cursor, bar layout,
  palette/profile/font/storage and unrelated tools. No unrelated pending controls.

No architectural restructuring or new storage contract is approved. Escalate if
needed. Starting checkout: clean `p5.1.a`, HEAD `37a5a6f`; no Git writes authorized.

## Checklist

- [x] Read AGENTS and task context; inspect controls, targeting, attributes/tests.
- [x] Present bounded design and obtain explicit approval.
- [x] Observe meaningful test-first RED; implement and verify focused GREEN.
- [x] Independent Sol integration/quality review and scoped corrections.
- [x] Run final public/configured and affected Electron/authentic matrix.
- [x] Record evidence and request scoped desktop feedback/acceptance.

## Ownership and verification

Resolved implementer: `openai/gpt-6.1-sol#medium` for shared command/input,
attribute/history and cross-layer integration. No implementer helpers. Coordinator
owns independent review/final verification. Narrow settled documentation uses Luna
with model/effort resolved before dispatch.

Evidence directory: `/tmp/opencode/shape-split/`. Keep full logs and exact final
commands, exits, counts and source/test/config/resource/log identities locally.
Electron runs sequentially via `timeout --kill-after=5s 120s bash
scripts/headless-run.sh`, never desktop. Wrapper supplies local profile-v1;
explicit shipped configuration overrides follow the wrapper. Retain pinned
software runtime, 10×20 cells, palette, font and 120s focused/240s aggregate-stage
bounds. Run public core and `npm run test:big5-all` plus affected shape bars,
interactions/lifecycle, Draw/Colorize, Eyedropper readout/sampling and Fill checks.
Authentic save/reopen/continued editing/PNG remain required. No installs/assets,
weakened assertions or automatic timeout increases. Automated evidence is not
desktop acceptance or Windows/macOS/BBS proof. No release/publication authorized.

## Implementation checkpoint

Implementer Sol/medium: `ses_e3c650291ffe337D9DgeO2fo5c`. Product changes are
limited to five files: `app/big5/{panel,draw-bar-view,input,line-command,session-line}.js`.
Existing attribute/planner/render/storage machinery is reused. New core and trusted
production feature fixtures accompany intentional shape-targeting expectation
migrations. Queued Split/Right changes also capture transition ownership so a
modal/admission round-trip cannot revive stale settings.

Meaningful RED: `core-red.log` rejects missing attrs/Right and exposes physical-cell
instead of whole-owner OFF targeting; `electron-red.log` cannot reach Line Split;
`lifecycle-red.log` exposes stale queued Split intent after a modal round-trip.
Implementer focused GREEN and exact commands are recorded in
`/tmp/opencode/shape-split/implementer-summary.md`; these are not the coordinator's
final verification. Full logs remain local. Independent review/final matrix pending.

Two broader checks failed in implementer verification and were reproduced from an
untouched `git archive HEAD` extraction under the evidence directory, with unchanged
resources: `fill-process-tests.js` at `fill-tests.js:26` (first Fill click leaves
region unchanged) and `split-drawing-harness.js` in its Fill assertion (BG 0 versus
expected 4). No assertions were weakened or Fill fixes attempted. Later checks in
the fail-fast split-drawing fixture are not covered by that run. Baseline logs:
`fill-baseline.log`, `split-drawing-baseline.log`.

Independent review used resolved `openai/gpt-6.1-sol#medium`, session
`ses_e3c460282ffeadVxNzIi0impNo`, with no helpers or product edits. No Critical,
Important or Minor findings. Independently ran 124 focused Node tests (all passed,
zero failures/skips) and `git diff --check` (exit 0). Full review and explicit
unjudged areas: `/tmp/opencode/shape-split/review.md`. Native/Electron/aggregate
checks and the reported baseline Fill failures were not executed by the reviewer;
these remain coordinator-owned, not reviewer proof.

Scoped documentation used resolved `openai/gpt-6-luna#low`, session
`ses_e3c45dd6cffe493IBrJwrLhTIa`, no helpers. Coordinator corrected remaining
obsolete uniform-shape/physical-cell statements in those same sections. Four
changed Markdown documents have zero missing local link targets. Coordinator
owns final verification; Electron remains sequential.

## Coordinator matrix and scoped correction

First final matrix: 28 sequential commands, 24 exit 0, four nonzero entries.
Public core: 1130 tests, 1129 pass, one optional-resource skip, zero failures.
Configured core in aggregate: 1130 pass, no skips/failures. All shape bars,
lifecycle suites, local/shipped feature and authentic shape workflows passed;
Draw bar/Colorize, local/shipped Eyedropper readout/sampling, Fill wrap and
standalone Colorize passed. The two baseline Fill failures persisted unchanged.
539 source/test/config/resource inputs were identical before/after this matrix.
Exact commands/exits/durations/log hashes and identities:
`/tmp/opencode/shape-split/coordinator-verification.json`, SHA-256
`62cb41e0499896b68c5429d87f3a6e3f902bd465cefd7e27fec7fb8b652f0bae`.

Other nonzero entries were:

- Aggregate reached `freehand-input-tests.js:102`, which still required shapes to
  use uniform stamp colours instead of the approved shared drawing attributes.
  Resolved `openai/gpt-6-luna#medium`, session `ses_e3c374a58ffelc5bH1CwQW6zve`,
  changed only that obsolete test expectation/PASS label. Each placed shape unit
  now asserts exact left FG12/BG7 and right FG3/BG6, retaining byte and standalone
  physical Colorize checks. Coordinator Sol reviewed this narrow correction.
  Focused Freehand input command exited 0; log
  `freehand-shape-routing-correction.log`. No product changes or assertion relaxation.
- Coordinator incorrectly invoked the Electron-only Eyedropper startup fixture
  with Node (undefined Electron `app`, exit 1). This is invocation failure, not a
  product defect. Correct direct-Electron invocation is pending below. Initial
  runner launch also used unavailable `python` (exit 127), then used `python3`;
  this did not execute product tests or change the environment.

Aggregate and corrected startup/cursor checks are being rerun at the final
test-only correction. Unaffected checks may reuse the preceding evidence only
after source/test/config/resource identity comparison; no product inputs changed.
Final results and disposition remain pending below. Git index remains empty.

## Final coordinator verification — 2026-11-09

Implementation and scoped automated verification complete; **desktop acceptance
pending**. No product changes were needed after independent review or the matrix.
The sole post-review test correction is described above. Final follow-up:

- `npm run test:big5-all` exited 0 in 275.78s (existing separate 240s per-stage
  bounds retained, no outer aggregate timeout). Configured core: **1130/1130 pass,
  zero failures/skips**. Configured Electron and authentic workflow groups passed,
  including save/close/reopen, continued editing and PNG equality.
- Corrected startup command: `timeout --kill-after=5s 120s bash
  scripts/headless-run.sh node_modules/.bin/electron
  test/electron/eyedropper-startup-process-tests.js` exited 0 in 3.45s. It proves
  setup recovery enables tools without extra focus/artwork events and preserves
  the actual Fill-plus cursor choice.
- Final `git diff --check` exited 0. Public core evidence remains 1129 passed,
  one optional skip, zero failures. The earlier 24 exit-0 entries include all
  three shape bars/lifecycle and local/shipped shape/authentic and Eyedropper
  checks, Draw bar/Colorize, Fill wrap and standalone Colorize.
- Before reusing unaffected evidence, compared all **539** recorded inputs:
  only `test/electron/freehand-input-tests.js` changed, and its affected suite was
  rerun through the final aggregate. All 539 final inputs stayed identical during
  the follow-up. Resource/config/runtime/font/palette identities are unchanged.

Final evidence: `/tmp/opencode/shape-split/coordinator-final-verification.json`,
SHA-256 `61eab89615f08ce2d6c676b50cfc78cead092d2bb9aebbd460ecfa4e0a676a0c`.
It links the original manifest, exact reused commands/log hashes, correction path,
final commands/exits/durations and before/after input identities. Final aggregate
log: `coordinator-aggregate-final.log`, SHA-256
`b13cd797bd70976531885d6219d17dfa2672cf8bd07c79ccedb45824aeab1c5a`.

**Not an all-tests-green claim:** separately run Fill production and split-drawing
fixtures still fail at the baseline-reproduced assertions described above. Their
latest coordinator logs are `coordinator-fill-known-failure.log` and
`coordinator-split-drawing-known-failure.log`. No later checks in a fail-fast
fixture are implied to have run. No new Fill diagnosis/fix is included.
Native desktop acceptance, Windows/macOS and BBS fidelity remain separate.
All changes remain unstaged for the user; no Git writes or publication performed.

## Scoped desktop checks — requested before acceptance

With the existing valid configuration on normal `npm start`:

1. Line Colorize: touch either half of a split Big5 character with Split OFF.
   FG-only makes both foregrounds equal while preserving both backgrounds;
   BG-only does the converse. Both channels OFF must not change artwork/history.
2. Turn Split ON and choose different sidebar/Right colours. Click either half,
   then drag in both directions: physical left/right ordering remains fixed.
   Undo/Redo restores exact colours and characters in one step. ASCII uses sidebar.
3. Try Rectangle/Ellipse Character and Colorize, Outline/Filled. Split character
   placement uses independent halves; Colorize includes the complete touched
   character even when its other half is just outside the shape boundary.
4. Sample with Eyedropper, return to a shape, and draw with the shared Split/Right
   sample. Readout/plus cursor and two-half sampling stay unchanged. While holding
   a shape preview, change Split/Right/channels: the old preview must not commit on
   release. Save/reopen, continue editing and export PNG as usual.

The user subsequently accepted the scoped workflow as recorded above. This
checklist is not evidence of separate per-case attestation.
