# Shape Replace — execution ledger

Approved [design](2026-11-15-shape-replace-design.md) and
[implementation plan](2026-11-15-shape-replace-implementation.md). User authorized
inline Sol execution followed by independent Sol review.

BASE `23436d7`, branch `p5.1.a`; existing untracked design/plan preserved.
No staging, commits, pushes, branch/worktree changes, installations or resource edits.
Evidence: `.superpowers/sdd/2026-11-15-shape-replace-implementation/`.

- [x] Task1: strict commands, physical targeting, candidate/history lifecycle.
- [x] Task2: production controls and trusted shape input.
- [x] Task3: authentic workflows, review, final matrix.
- [x] Separate normal-launch Linux user acceptance (user-reported; see scoped checklist below).

Ruling: keep this requested checkout, installed dependencies and evidence rather
than creating a worktree or committing per generic skills; preservation relies on
scoped diffs. No scratch cleanup is authorized.

Pre-flight: Task1's from/to shape contract matches Task2's existing choice/input
callbacks. Task3 consumes complete snapshots and real release/reopen behavior.
No interface conflict identified. All prior retirement/Draw acceptance is retained,
not treated as verification of this new feature.

## Focused evidence

Baseline identity capture records644 source/test/script/config/mapping/font/original
paths. `command-red.log` witnessed three unsupported-mode failures; command GREEN
passed6/6. `session-red.log` failed the valid shape operation at `Invalid colour
brush`, proving the missing coordinator branch. `task1-green.log` then passed
**140/140**,0skips/failures, including existing shape/Draw regressions and maximum
80×300 conversion, batch/source/geometry/history/cancellation coverage.

`native-red.log` failed the production enabled-button assertion (actual disabled).
`native-line-r4.log` passed with one `SHAPE_REPLACE_COMPLETE` on original local
resources. Earlier native attempts exposed fixture errors, not product defects:
the glyph chooser preserves Replace rather than selecting Character; releasing
pending native capture before it is applied produces no capture-loss event.
`capture-diagnosis.log` recorded trusted down/move/up but no lostpointercapture.
The corrected fixture first applies capture with native movement, then requires
trusted got/lost events before releasing the raster gate. No weakened assertions,
resource changes or timeout increase. The subsequent final matrix reruns this
fixture including later roundtrip/style cases; early runs are not final evidence.

Ruling: migrate additional old disabled/null Replace expectations in the existing
Shape Blink and Half Block shape fixtures; availability is intentionally changed,
their painting/phase/history assertions are retained. Cost if wrong: missing mode
isolation could be overlooked, so both fixtures are included under both profiles
in the final matrix.

Independent source/coverage review dispatched to explicitly resolved
`openai/gpt-6.1-sol#medium`, requested/effective medium, session
`ses_e200e293dffeY4tBFwwHSUnAOV`. Reviewer is read-only, no helpers/Electron; final
matrix runtime outcomes remain coordinator-owned. No verdict is claimed yet.

Final sequential matrix started with `verify.py final` in the evidence workspace;
exact argv/exits/required markers/log hashes and before/after input identities
are recorded by that verifier. Public/configured/native/authentic/desktop routes
remain distinct. Exploratory `baseline-core.log` passed1305/1308 with3optional skips,
but loaded command changes while running and is not stable baseline/final evidence.
No final completion claim is made from that exploratory run.

## Focused matrix and independent review

Focused new native/authentic matrix: **12/12 commands exit0**, each with exactly
one declared completion marker; all12 retained log SHA256s match `focused/results.json`,
SHA256 `edfeb72f173e13d59549ee5cd5d31758655fa26d62fbda43ab312b3ebfbc151c`.
All three families ran both production interaction and original B5-0021/B5-0012
workflows under local and shipped profiles. Authentic checks include two actual
Close/reopens, continued editing/history and both-phase-start PNG. The process
fixture gained roundtrip/style cases while this exploratory matrix was running,
so the separate final matrix reruns all12; these are not uniform final-state evidence.
The final Node command/session focus passed79/79,0skips/failures.

Independent Sol/medium review of the complete delta (including untracked files)
reported **no Critical, Important or Minor findings**. Reviewer independently ran
79 command/session tests including maximum-grid, one focused odd-origin batching
test, four syntax checks and `git diff --check`; all passed. No edits, helpers,
Electron, Git writes or installs. This is independent source/test review, not
coordinator matrix or normal-desktop proof. No review-driven correction needed.

Final: Ruling: review leaves the final matrix to the coordinator; require actual
exits/markers/identity reconciliation, never infer them from source review. Cost
if wrong: runtime coverage could be overstated.

Final: Ruling: normal-launch Linux interaction/compositor visibility remains a
separate user gate. Cost if wrong: desktop-specific interaction issues could escape
automated Xvfb checks.

Final: Ruling: Windows/macOS, BBS fidelity/export and release readiness remain
excluded. Cost if wrong: no validation exists here for those environments/claims.

Final: Ruling: preserve accepted Draw replacement/solver semantics rather than
reopening them; review covers integration preservation. Cost if wrong: limitations
of the accepted solver remain, rather than being resolved by this shape extension.

## Final verified outcome — Linux desktop acceptance recorded separately

`verify.py final` completed successfully: **67/67 fresh commands exit0**, all
required completion evidence present. `final/audit.log` independently reconciles
all67 exits, declared markers, log SHA256s,647 final source/test/script/config/
mapping/font/original identities, and66 unchanged original resource identities.
Before/after/current input identities all match; no mismatch. All12 new fixture
completions occur exactly once. No exploratory result is reused as final evidence.

| Check | Final evidence |
| --- | --- |
| Public Node core |1382 tests:1379pass,3optional skips,0fail; `final/public.log` |
| Configured aggregate |1382/1382 core,0skips/failures; all aggregate Electron/authentic stages completed; `final/aggregate.log` |
| New shape Replace interaction/authentic |12/12: three families × two modes × local/shipped; protected half, conversion, history, two genuine reopen cycles, continued editing and PNG |
| Existing Line/Rectangle/Ellipse |6/6 local/shipped interaction/authentic harnesses |
| Retained Draw Replace/bright BG/Colorize, retirements, shape Split/Blink/Half Block |Both actual profiles exit0 with their declared completion evidence |
| Eyedropper, full Fill, Split interaction/authentic/controls |Both profiles exit0/completion |
| Artist new/ordinary/split |Both profiles exit0; actual editable lifecycle/PNG retained |
| Seven toolbar/closeout fixtures, comparison sheet, bank matrix |Explicit shipped routes; exit0/completion |
| Independent review |Sol/medium, no findings; its independent checks are recorded above |

Exact argv, exits, markers/counts and log hashes: `final/results.json`, SHA256
`6e122880803f49d05e384cfa3dcf7f991b7cec74da77d72ba890cfafea9a00c2`.
Final identity record: `final/identities-after.json`, SHA256
`13be8af6c593272fac4c2799d06601b230f5627a3a6e276e96273c1e0b776e06`.
Paths are relative to the evidence workspace. Native commands use
`timeout --kill-after=5s 120s bash scripts/headless-run.sh` with explicit inner
local/shipped overrides; aggregate retains240s per-stage bounds. Local config:
`.local-corpus/moebius-experiment/profile-v1/config.json`, profile `d56bae3c…`;
shipped: `app/big5/data/default-config.json`, profile `c7ae48e7…`.
Both use unchanged uming SHA256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`,
face0,10×20, pinned Linux Electron28 software runtime. Full resource fingerprints
and actual routes are in individual logs; fixed-shipped drivers are not called
local runs. The comparison sheet ran shipped-only.

Original raw files freshly matched their manifest hashes:

- B5-0012: `c73415d547e21cf9e0685ac15802796a8678fa0dee284b3adf76d949dbfdf4b5`.
- B5-0021: `c81d64f4b269847e10609d3b8a4e9b0b377dd2a979eaf0ef9733d85026b9a3e0`.

All18 changed/new JavaScript syntax checks, changed Markdown links/whitespace
and `git diff --check` passed. Production changes are confined to
`app/big5/{line-command,session-line,input,tool-state,panel,draw-bar-view,notification-catalog}.js`.
New tests: command/session and production interaction/authentic harnesses.
Existing odd-origin work regression and six pending-only fixture expectations
were supplemented/migrated. Current guidance: `README.md`,
`docs/development/artist-workflow.md`, `docs/final-polish.md`. Design, plan and this
ledger are separate records. No model, renderer, solver, Draw coordinator,
geometry algorithm, storage/schema, resource or dependency change.

No deferred review minors. Existing historical evidence is not rewritten; this
feature does not retroactively re-review earlier solver work. Final evidence
reconciliation and status documentation are post-review bookkeeping, not a second
independent review. All agent changes remain unstaged; no staging/commit/push,
branch/worktree change, install, original-resource edit, scratch cleanup or release
action occurred. Keep the requested checkout/evidence intact under user-managed Git.

### Normal-launch Linux desktop checkpoint

Use normal `npm start` with the existing valid configuration and scratch/editable
copies, never overwrite authentic originals:

1. In Line, Rectangle and Ellipse enable Replace. Sidebar BG is source and FG is
   destination. Check Rectangle/Ellipse Outline/Filled and Ellipse centre/radius.
2. Cross only one half of an existing Big5 character: the other half must not
   recolour. Try dark→bright on spaces/blocks and behind ordinary letters:
   safe conversion where possible, necessary dark fallback otherwise, no added Blink.
3. While held, extend then shrink/reverse the preview; no replacement trail.
   Escape or tool/colour/style changes must discard the pending shape.
4. One release is one Undo/Redo step, including converted helpers. Toggle Replace
   off/on and confirm Character/Colorize/Blink/Half Block and remembered Split/Right/
   masks/styles remain usable; shape Colorize still targets whole touched characters.
5. Save `.mb5`, Close/reopen, continue shape Replace and Undo/Redo, then export PNG.
   Confirm artwork-only output and expected appearance.

### 2026-11-15 scoped normal-launch Linux user acceptance

The user replied exactly “approved” after receiving all five parts of the
normal-launch Linux checklist above: Line/Rectangle/Ellipse shapes and styles;
physical-half targeting and dark-to-bright conversion/brightness behavior;
held-preview reversal and cancellation; one-step history plus settings/mode
retention; and editable save/reopen, continued editing/Undo/Redo and artwork-only
PNG. This is user-reported scoped Linux acceptance, not new automated evidence,
per-fixture/screenshot/compositor proof, or evidence of Windows/macOS, BBS/export,
iCE, whole-P5 or release acceptance. The prior 67/67 automated matrix and
independent review evidence above are unchanged.

No Windows/macOS, BBS/export, iCE, whole-P5 or release acceptance is implied.
