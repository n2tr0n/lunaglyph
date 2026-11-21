# P5 — Line, Rectangle and Ellipse sidebar migration

**Latest disposition (2026-10-31): user accepted the centre-out ellipse follow-up**
after the final automated matrix: “good job, accepted”. The accepted interaction
uses centre-out Outline/Filled ellipses; rectangles remain corner-to-corner.
This is user-reported scoped acceptance, not an attestation of every test/colour,
whole-P5 completion, Windows/macOS validation, BBS compatibility or release approval.
Earlier pending/checkpoint language below is historical; no further ellipse work
is active. Git actions remain with the user.

**Status: implementation and scoped review complete; relevant automated checks
pass, with one independently reproduced pre-existing artist/Fill fixture failure.
Desktop acceptance is pending.**

Approved bounded chat design: user requested all three tools in the sidebar,
accepted one combined presentation migration and said “proceed”. Fill is accepted
and closed; no Fill semantics or drawing algorithms are reopened.

Workspace: existing clean feature branch `p5.1.a`, baseline `9807f22` (rechecked).
Continue in this user-visible checkout, as with prior bounded UI slices. No Git
writes, commits or worktree cleanup. User manages commits in VS Code.

## Contract

- Separate accessible Line, Rectangle and Ellipse buttons in the established
  48px sidebar, correct family pressed state and existing admission guards.
- Contextual Character/Colorize selector maps to the existing six tool IDs;
  Rectangle and Ellipse keep their existing independent Outline/Filled controls.
- Remove Other tools, not merely hide it. Preserve channel controls and all
  bytes/colours/history/rendering/input semantics.
- All switches use `requestTool`, including context changes; no parallel state.
- A newly selected family starts in Character; clicking the already active
  family retains its current mode. No new persistent/per-family mode preference.
- Preserve existing shape eligibility during rectangle/preview selection; Draw
  remains separately guarded. Contexts and buttons disable under shared guards.

## Checklist and verification

- [x] Test-first buttons, no Other tools, six contexts, style/channel visibility,
  pressed/disabled state, guarded transitions, short-window reachability.
- [x] Minimal migration plus public-control test helper and obsolete selector
  assertion updates (retain exact artwork/history assertions).
- [x] Focused headless toolbox; line/rectangle/ellipse individual and cross-family
  interaction suites; public Node and relevant configured regression matrix.
- [x] Independent Sol review, corrections if needed, final verified status and
  desktop acceptance checklist. Implementation approval is not artist acceptance.

Delegation: settled isolated implementation/tests to latest resolved Luna/medium;
Sol owns contract, integration validation and independent final review. No further
brainstorm/spec ceremony for this approved bounded flow.

Exact Electron prefix: `timeout --kill-after=5s 120s bash scripts/headless-run.sh`.
Use pinned software rendering and authenticated isolated Xvfb, never desktop.
Default wrapper config `.local-corpus/moebius-experiment/profile-v1/config.json`;
full-profile checks explicitly use `app/big5/data/default-config.json`. Logs kept
under `/tmp/opencode/shape-sidebar/`. Missing prerequisites are not product passes.

## Final matrix (coordinator)

Run sequentially for Electron to avoid obscuring native-event diagnostics:

1. `env -u MOEB5_LOCAL_CONFIG npm run test:big5` (public, optional local skip
   distinct from configured evidence).
2. Headless prefix + `npm run test:big5-editing -- --toolbox`.
3. Headless prefix + `node test/electron/{lines,rectangles,ellipses}-process-tests.js
   --config app/big5/data/default-config.json`, each as a separate invocation.
4. `npm run test:big5-all` (established configured Node/Electron/authentic workflow
   aggregate; existing separate 240s wrapper bounds unchanged).
5. Headless prefix + `npm run test:big5-colorize-authentic`, then full-profile
   `artist-workflow-harness.js --new`, `--ordinary`, `--split` in separate runs.

Retain exact-state/pixel/Undo/Redo/save/reopen/PNG assertions. Do not claim a stale
Fill BG-only fixture is current Fill behavior: diagnose and record any pre-existing
fixture incompatibility instead of weakening its assertions or reopening Fill.

## Desktop acceptance (pending)

Normal `npm start`, using the existing valid local configuration:

- Reach Line/Rectangle/Ellipse in the sidebar (including a short window). Each
  button should highlight only its active family.
- In each tool try Character and Colorize. Rectangle/Ellipse offer Outline and
  Filled; Line offers no fill style. Paint FG/BG appears for Colorize modes.
- Draw each shape; check the existing preview, release, Undo and Redo behavior.
- Switch families and modes, including while a preview is held: the old preview
  must not place accidentally. The separate automated race checks are not native
  desktop acceptance.
- Other tools is gone. Draw/Colorize/Eyedropper/accepted Fill remain available.

No Windows/macOS, BBS or release-readiness claim follows from this migration.

## Implementation checkpoint

Latest available Luna resolved as `openai/gpt-6-luna#medium`; implementation
session `ses_e701be20effemyEmO9Yxa7g3JW` (no helpers). Product delta is limited to
`app/big5/panel.js` and `app/big5/toolbox-view.js`; no tool-state or CSS changes.
New context ID is `big5-shape-mode`. Shape styles/channel controls are reused.
Public-control helper and obsolete selector assertions were updated; no artwork
oracle was weakened. Historical Fill guidance assertion was stale (BG-only), so
it now matches the already implemented FG guidance without changing Fill.

Observed RED `/tmp/opencode/shape-sidebar/red.log`: missing Line sidebar button.
Focused GREEN `green.log`: exit0, eight toolbox assertion groups (including new
family/context cases); tool-state Node tests7/7. Coordinator separately added the
18-transition held-preview/late-release regression in `ellipses-tests.js`; this
is coordinator work, not unexplained pre-existing work from the implementer.

Broader final matrix is running sequentially via
`/tmp/opencode/shape-sidebar-matrix.py`; exact commands, exit codes, full logs and
tested source identities are retained in `/tmp/opencode/shape-sidebar/matrix.json`.
Independent read-only review dispatched to resolved `openai/gpt-6.1-sol#medium`,
session `ses_e7018602effeyblV6odBTaTu4Z`. Review and desktop acceptance pending.

Review returned one Important test-helper finding, no production blocker: the
compound shape helper waits for `ui.idle()` before sending a same-family context
intent even under `requestOnly`. A gated renderer can therefore postpone the
cancellation until after an old released candidate commits. This is a helper
regression, not authorization to change production admission or shape semantics.
Correction pass: add actual gated same-family mode cancellation to the Ellipse
suite, observe RED, then remove the unnecessary same-family helper wait and rerun
affected verification. Existing cross-family requests necessarily await their
family transition before contextual controls; gated family-only requests use the
bare sidebar family ID. No hidden parallel tool state will be added.

Observed correction RED: `/tmp/opencode/shape-sidebar/review-mode-red.log`,
exit1 at “Context intent registers before gated rendering retires”. The same
run passed all18 ordinary held-preview transitions; the new released/gated
same-family case exposed exactly the review finding. No product code was changed
to fix the helper: same-family requests now dispatch the context event immediately;
only a genuinely different family awaits its required transition. A fresh entire
matrix was launched after the correction. The interrupted first matrix's partial
results are not the final tested-state claim.

## Final verification — 2026-10-30

The Important helper finding is fixed: the new actual gated same-family test
went RED→GREEN, and the entire relevant configured aggregate passed afterward.
No further production changes followed independent review. No Critical issues,
deferred minors or unresolved migration findings were reported. Native desktop
acceptance remains separate; no per-tool artist approval is inferred.

Full logs, exact commands and source/resource/log SHA256s are retained in
`/tmp/opencode/shape-sidebar/final-verification.json`. Electron checks ran
sequentially on authenticated isolated Xvfb, existing software rendering and
unchanged timeout/resource rules. No assertion relaxation, desktop display,
package installation, commits, staging or cleanup of user work.

| Check | Result | Log under `/tmp/opencode/shape-sidebar/` |
| --- | --- | --- |
| Public `env -u MOEB5_LOCAL_CONFIG npm run test:big5` | exit0;1072 pass, one existing optional skip,0 fail;54.792s | `public-final.log` |
| Full-profile Line production process | exit0;16 PASS markers;54.508s | `lines-final.log` |
| Full-profile Rectangle production process | exit0;15 PASS markers;66.950s | `rectangles-final.log` |
| Full-profile Ellipse production process | exit0;17 PASS markers;82.573s; includes all18 family/mode held-preview transitions and released/gated same-family mode cancellation | `ellipses-final.log` |
| `npm run test:big5-all` configured aggregate | exit0;1073/1073 Node,0 skips/failures; all configured Electron/workflow stages passed, including eight toolbox groups, authentic storage/reopen/PNG;273.779s | `aggregate-final.log` |
| Authentic Colorize | exit0;9.894s | `colorize-authentic-final.log` |
| Full-profile artist ordinary and split | both exit0; cross-tool history, genuine reopen/continued edit, second durable save and native PNG passed | `artist-ordinary.log`, `artist-split.log` |
| Extra artist `--new` | exit1, pre-existing Fill expectation; see diagnosis below | `artist-new-final.log` |
| Baseline `9807f22` artist `--new` | same exit1 at same Fill assertion, independently reproduced in a temporary archived baseline | `baseline-artist-new.log` |

The individual shape suites retain literal whole-document/pixel expectations,
styles and FG/BG channels, exact aliases and displaced attributes, one-step
Undo/Redo, authentic save/reopen/continued editing, PNG excluding previews and
original raw-file SHA checks. Public and configured counts are intentionally
distinct. A PASS-marker count is not an independently enumerated test count.

Resources: wrapper profile
`d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`;
full profile `c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`;
both UMing face0, font
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`,
10×20 fixed cells, font20/baseline17, converter-shapes-v1,
Linux Electron28.0.0/Chrome120.0.6099.56 software rendering. Manifest verifies
configuration/profile/font identities and all tested source/test/script identities.

### Existing failure, not hidden or fixed by this task

`artist-workflow-tests.js:26`, “new literal enclosed Fill”, still expects the old
BG3 behavior after setting Typing FG7/BG3. Accepted Fill uses FG, so that legacy
oracle fails on this checkout **and on the unchanged baseline `9807f22`**, before
any modified selector assertion. Diagnosis used `git archive 9807f22` in a new
agent-owned temporary directory with existing read-only resource/dependency
links; the user's checkout/index/branch were not changed. Both runs pin the same
full profile and font. Ordinary/split artist workflows were then run separately
and passed; they were not silently skipped after `--new` stopped the matrix.

Scope ruling: leave this previously deferred legacy Fill-fixture migration
unchanged. Changing accepted Fill to satisfy a superseded BG-only oracle or
claiming the whole extra artist matrix green would be wrong. Cost: the extra
`--new` artist workflow still cannot complete until a separate fixture migration;
its downstream checks are not established by this run. Relevant shape suites and
the configured aggregate are independently green. This is not a deferred new
product bug or a reason to reopen the accepted Fill feature automatically.

## Changed files and next action

Product: `app/big5/{panel,toolbox-view}.js`. Tests:
`test/electron/{tool-controls,toolbox-tests,ellipses-tests,artist-workflow-tests,
colorize-tests,resource-tests}.js`. This record and the P5.1 UI workflow document
track scope/status. No other production files or Fill semantics changed.

Next action: user tries the desktop checklist above and reports appearance and
interaction feedback. Changes remain unstaged for VS Code review/commit.

## Approved follow-up — secondary-click Filled toggle (2026-10-31)

User clarified and approved this bounded interaction:

- Left-click selects Rectangle/Ellipse; if already selected, it does nothing.
- Right-click toggles that family's Outline/Filled style and selects it if
  inactive. Active Character/Colorize mode remains; newly selected families use
  the existing Character default. Independent family styles are retained.
- Active Outline is white on green; active Filled is white on black. These are
  placeholders for later inverted icons, not authorization to build icon assets.
  Inactive controls retain unselected appearance. The style dropdown stays synced.
- Filled Character repeats the selected character using the existing shape
  rasterization and colour rules. This is not the accepted Fill bucket.
- Existing admission, pending-intent/lifecycle, preview cancellation and history
  safeguards still apply. Disabled/rejected/stale requests must not change styles.

Prior unstaged migration work is preserved; no commits inferred. Follow-up baseline
snapshots and source identities: `/tmp/opencode/shape-toggle/baseline/` and
`baseline-identities.json`. This follow-up supersedes the old record only for the
new interaction/visuals; its final tested-state evidence will be recorded separately.

Checklist: [x] observed RED; [x] guarded toggle and synchronized visual GREEN;
[x] relevant final matrix; [x] independent scoped review; [ ] desktop feedback.
Coupled tool/style admission and lifecycle integration assigned upfront to explicit
resolved `openai/gpt-6.1-sol#medium` (`ses_e6fe0de8cffeLQ43h7DHMgmjD9`), not a
mechanical Luna task. No helper agents; coordinator owns independent final review.
Use the same authenticated isolated headless prefix/resources/bounds as above.
Logs remain under `/tmp/opencode/shape-toggle/`. Fill and the legacy artist-new
BG-only expectation remain closed/deferred; no artist-new fixture migration here.

Implementation checkpoint: follow-up changes `panel.js`, `toolbox-view.js`,
`big5.css`, `toolbox-tests.js` and `ellipses-tests.js`. Authoritative independent
style state replaces reading future/uncommitted dropdown values. Both dropdowns
and sidebar right-click use the existing guarded transition path; same-tool style
changes drain/cancel previews before committing the style. Context-menu handlers
are limited to the two buttons and disposed with them. No rasterizer, encoded
model, history, font/profile or Fill-bucket changes.

Observed RED `shape-toggle/red.log`: missing committed sidebar style. Focused
GREEN `green.log`: eight expanded toolbox groups, including trusted native right
click and computed green/black/white colours, style/mode memory, left-click no-op,
disabled/rejected/stale/latest/lifecycle behavior, and exact glyph-filled drawing
with Undo/Redo. Full-profile Ellipse `ellipses.log`:17 PASS markers, exit0.

Coordinator's initial Rectangle run exposed a fixture setup race at its first
literal character-drawing assertion (`rectangles-setup-check.log`, exit1): the
old test submitted `tool(...); fill(...)` without waiting for the mode switch.
Now that style changes use admission, those are competing intents; Colorize
remained effective. The fixture now settles mode before requesting style and
settles style before drawing, matching the Ellipse setup correction. Exact
artwork/pixel/history/alias expectations remain intact. This is test sequencing,
not an algorithm change or relaxed assertion.

Final matrix (public Node, all three full-profile shape processes, configured
aggregate) runs sequentially using `/tmp/opencode/shape-toggle-matrix.py`, with
source/config/resource/log identities in `shape-toggle/matrix.json`. Independent
read-only review uses resolved `openai/gpt-6.1-sol#medium`, session
`ses_e6fdaf8ddffeZznj12vXW3Yz4B`. Matrix/review and desktop feedback pending.

Independent review returned **no Critical/Important production findings**. It
confirmed committed style ownership, shared admission/generation/epoch/drain
guards, same-tool style transitions, context-menu scope/disposal, active-only CSS
and retained exact artwork/history oracles. No product changes followed review.

Two low-priority coverage gaps are recorded, not demonstrated product defects:

- Deferred minor: activation-reset test starts in Outline; it does not explicitly
  begin with both styles committed Filled before asserting reset to Outline.
- Deferred minor: the isolated “throw” case rejects a promise rather than making
  `finishFreehand` throw synchronously; that separate catch branch lacks its own
  targeted style-toggle assertion.

Review did not rerun Electron or judge real-desktop/cross-platform behavior.
Scope ruling: legacy artist-new Fill-fixture migration remains deferred exactly
as documented above; no whole-artist-matrix green or broad platform claim. Cost:
that separate legacy workflow remains unable to complete, not silently supported.
Final matrix and scoped desktop feedback are still pending at this checkpoint.

### Follow-up final evidence — 2026-10-31

The final unchanged-source matrix passed after the Rectangle setup correction:

| Check | Result | Log under `/tmp/opencode/shape-toggle/` |
| --- | --- | --- |
| Public Node | exit0;1072 passed,1 existing optional skip,0 failures;53.029s | `public-final.log` |
| Full-profile Line | exit0;16 PASS markers;57.442s | `lines-final.log` |
| Full-profile Rectangle | exit0;15 PASS markers;66.650s | `rectangles-final.log` |
| Full-profile Ellipse | exit0;17 PASS markers;88.473s | `ellipses-final.log` |
| Configured `npm run test:big5-all` | exit0;1073/1073 Node,0 skips/failures, all aggregate Electron/authentic-workflow stages passed;234.260s | `aggregate-final.log` |

Exact invocations, tested source/test/script identities, config/profile/font
identities and full-log SHA256s are sealed in
`/tmp/opencode/shape-toggle/final-verification.json`. Coordinator independently
checked them against current files, plus documentation links and `git diff --check`.
Resource configuration, headless display/authentication, software rendering and
timeout bounds are unchanged from the preceding migration. PASS-marker counts
are log summaries, not independently enumerated assertion counts.

Final follow-up delta versus its saved starting state: only
`app/big5/{panel,toolbox-view}.js`, `app/css/big5.css`, and
`test/electron/{toolbox-tests,ellipses-tests,rectangles-tests}.js`.
Earlier unstaged migration remains preserved. No staging, commits or pushes.
The two low-priority coverage gaps above remain documented, not product blockers.

**Next action — normal desktop check:** restart, select Rectangle/Ellipse and
right-click each sidebar button to toggle green Outline ↔ black Filled. Left-click
on the active tool should not change its style. Right-click an inactive shape
should select it and toggle its retained style; the dropdown should match. Draw
a filled shape with the chosen character and try Undo/Redo. This automated
completion is not user acceptance, Windows/macOS validation or release approval.

## Approved follow-up — centre-out ellipses (2026-10-31)

The user requested Moebius-style centre anchoring rather than corner dragging.
Read-only upstream comparison found both Outline/Filled ellipses use centre-out
geometry, while rectangles use opposing corners. The user confirmed **both ellipse
styles**, rectangles unchanged, then left Plan mode and authorized “proceed”.
This is a bounded change to the existing shape generator, not a new subsystem or
a change to the accepted Fill bucket. Prior right-click controls remain intact.

Clean user-managed baseline rechecked: `p5.1.a`, HEAD `5cc8057` (“drag modes”),
following `9807f22`. Earlier migration/toggle work is now user-committed; no agent
commit is inferred or authorized. Baseline source identities and scoped snapshots
are retained under `/tmp/opencode/ellipse-center/`.

Implementation contract: initial press is the centre brush anchor; absolute drag
distance sets horizontal/vertical radii. Both directions must give equal radii,
including odd physical-cell distances for two-cell brushes. Brush anchors stay
aligned to the initial anchor's one-/two-cell lattice; repeated two-cell glyphs
remain whole. A two-cell central brush occupies its existing two-cell unit; this
does not introduce fractional terminal coordinates.

Calculate the full centred oval before clipping derived targets to the artwork;
never shrink or recenter it to fit an edge. Preserve existing whole-character
no-fit skipping for a two-cell anchor at `x=-1` or the last physical column.
No out-of-row, beyond-right or `x<-1` target may reach the planners; do not relax
their validation. Existing pointer-departure cancellation remains. Single-click
draws one brush; degenerate axes produce a centre-out straight line. Preserve
preview replacement, first-release freeze, mode/style guards, exact history,
source bytes, attributes, save/reopen and PNG behavior.

Checklist: [x] geometry/session RED→GREEN; [x] migrated literal ellipse UI
oracles and authentic proof; [x] final relevant matrix; [x] independent review;
[x] user desktop acceptance of the scoped centre-out ellipse follow-up. Rectangles and Line retain their old geometry.
Coupled geometry/DBCS-boundary/preview validation is assigned upfront to resolved
`openai/gpt-6.1-sol#medium`, session `ses_e6dbe5ca6ffe7uNmAm6qdnH798`, with no helper
agents. Coordinator owns final matrix, review and this record. Logs stay under
`/tmp/opencode/ellipse-center/`; use the same pinned authenticated isolated Xvfb
invocation and timeouts as above. No Git writes or publication.

Implementation checkpoint: product changes only ellipse bounds/radius and output
clipping in `stroke-path.js`, plus `panel.js` guidance. Existing raster rounding
and planners are unchanged. Tests migrate old corner gestures to centre presses
where retaining the same independently authored literal oval; expected attributes,
aliases, overlap remnants, cursor/selection, history and pixels remain exact.
One new geometry case brings the focused Line/Rectangle/Ellipse Node set to51.
Large-batch coverage moved its centre inward, retains >128 targets and now checks
cardinal poles explicitly. Artist-new's ellipse gesture is updated, but its known
earlier legacy Fill assertion still prevents reaching that stage; no artist-new
pass is claimed and Fill is not reopened.

Observed RED: `red-node.log` exit1 (40pass/11fail), `red-ui.log` exit1 at literal
held-candidate pixels. GREEN: `green-node.log`51/51, `green-ui.log` full-profile
production Ellipse checks, `all-node.log`1073pass/one existing optional skip.
All paths are under `/tmp/opencode/ellipse-center/`. Agent reported exactly six
source/test changes against its464-file starting inventory, no resource changes.

Coordinator final matrix runs sequentially via `/tmp/opencode/ellipse-center-matrix.py`:
public Node, all three full-profile shape processes, then configured aggregate.
Source/config/profile/font/log identities are recorded in `ellipse-center/matrix.json`.
Independent read-only review is resolved `openai/gpt-6.1-sol#medium`, session
`ses_e6db7c13bffe1S3B6G7kNFykSY`. Broader matrix, review and desktop acceptance
remain pending at this checkpoint.

Centre-out independent review returned **no Critical/Important findings** and
independently ran the focused51-test Node command (all passed). It additionally
compared1,200 sampled configurations, including maximum corner clipping, against
the saved baseline raster translated to centre coordinates and clipped; no
differences. Baseline VM dimension limits were expanded only for that read-only
comparison, not in production or tests. Reviewer verified all six baseline
snapshots against recorded identities and Git `5cc8057`. No reviewer edits,
helpers, Git actions or Electron runs; final matrix was not independently judged.

Deferred minor coverage gap: the large batching session test still uses its
generated candidate as the final commit oracle. Cardinal-pole/>128-cell assertions
were retained/strengthened, but an independent whole-shape expectation could
better catch a dropped non-cardinal target in a later batch. This predates the
change and is not a demonstrated defect or weakened assertion.

### Centre-out final evidence — 2026-10-31

| Check | Result | Log under `/tmp/opencode/ellipse-center/` |
| --- | --- | --- |
| Public Node | exit0;1073 passed,1 existing optional skip,0 failures;46.666s | `public-final.log` |
| Full-profile Line | exit0;16 PASS markers;52.839s | `lines-final.log` |
| Full-profile Rectangle | exit0;15 PASS markers;65.879s | `rectangles-final.log` |
| Full-profile Ellipse | exit0;17 PASS markers;87.818s | `ellipses-final.log` |
| Configured aggregate | exit0;1074/1074 Node,0 skips/failures; all aggregate Electron/authentic-workflow stages passed;263.551s | `aggregate-final.log` |

Coordinator verified final source/test/script identities were unchanged across
the matrix and still match this checkout. Configuration/profile/font and full-log
hashes match the recorded resources. Exact commands and tested identities are
sealed in `/tmp/opencode/ellipse-center/final-verification.json`. Documentation
links and `git diff --check` pass. No code changes followed independent review.
The previous artist-new legacy Fill expectation remains a separately recorded
failure; no full artist-new success is inferred from this aggregate.

Final delta is six source/test files listed above plus this execution record.
No agent Git writes: changes remain unstaged for user review. Rectangle/Line
geometry and both shared planners are unchanged by identity. Review's single
pre-existing low-priority batching-oracle gap is retained, not silently resolved.

**Desktop check procedure (acceptance subsequently received):** restart and try Outline and Filled Ellipse. Press at
the intended centre, drag in each direction, and watch both sides expand around
that fixed centre. Near an edge, the visible shape clips without moving its
centre. Try a two-cell character, Undo/Redo, and verify Rectangle still starts at
a corner. User acceptance, Windows/macOS and release approval remain separate.

The user subsequently accepted the current centre-out ellipse change. Automated
evidence remains separate from that acceptance; platform/release limitations and
the documented minor batching-coverage gap remain. No further feature work or Git
action is inferred. Choose the next P5 slice with the user.
