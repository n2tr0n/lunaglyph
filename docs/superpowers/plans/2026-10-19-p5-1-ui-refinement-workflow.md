# P5.1 UI refinement workflow

**Status:** Agreed user-guided process. Individual UI changes remain unselected
and unapproved. This is a workflow/design brief, not a concrete UI design or an
executable implementation plan.

P5.1 covers UI/layout and menu/shortcut refinement. It has two coordinated
tracks: **P5.1.A — layout and control groups/banks** and **P5.1.B — original
Moebius menu and shortcut comparison**. The exhaustive B comparison is useful
context, but is not a prerequisite for beginning a bounded A slice. Other P5
features are not authorized by this workflow.

## P5.1.A — layout and control groups/banks

**Next-session clarification (2026-11-01):** the user explicitly wants browser HTML
mockups of **all upper bars together**, to establish a coherent aesthetic using
original Moebius as the visual guide while retaining Big5 needs. Only production
implementation is one bar at a time. This supersedes the design-one-bank-at-a-time
sequence below for this upcoming upper-bar presentation task, not the implementation
approval/verification gates or completed slices. See the
[fresh-session handoff](2026-11-01-upper-bars-mockup-handoff.md). Begin with a factual
inventory, then a coordinated all-bars mockup; no first-bar choice is required for
design. Individual layouts and production implementation remain unapproved.

Begin with a read-only inventory of the current visible controls and banks:
actual labels, purpose, location, shared state, tool/focus interactions, and
relevant source paths. Include a rough overall arrangement so proposed slices
fit together, but do not redesign the whole interface upfront or invent an
inventory before inspecting the application.

The user chooses the first bank; do not assume the upper character bank or stamp
bar is first. Work on one control group/bank at a time, considering placement,
grouping, size, appearance, labels and interaction. The user directs what to
move, redesign, combine or remove. Present concrete alternatives or mockups when
useful, and ask one focused question at a time. Separate visual changes from
behavior changes and missing features.

Before each slice, agree a short chat design for the existing bounded flow. If
the investigation reveals actual architectural changes, stop and escalate for
design rather than guessing. After the user selects a slice, inspect its actual
files and pin regression tests and exact commands; do not fabricate functions or
test commands in advance. Implement only that approved slice when edit mode
permits. Seek early desktop feedback, then record final user acceptance
separately from automated evidence. Each slice is considered only when the user
is ready; agreement on one does not approve the next bank.

Existing upper-bank/F# label and stamp-bar Apply Colours/Typing Colours requests
are candidates and useful context, not approval to implement either whole bank.

### Current P5.1.A slice — shape sidebar migration (2026-10-30)

After accepting Fill as done for now, the user approved one combined
Line/Rectangle/Ellipse presentation migration: three sidebar buttons, contextual
Character/Colorize and existing applicable Outline/Filled controls, removal of
Other tools, and unchanged drawing/colour/history/guard semantics. No further Fill
work is authorized by this slice. See the
[execution and acceptance checklist](2026-10-30-shape-sidebar-execution.md) for
verification status; implementation approval is not desktop acceptance.

Subsequent approved refinements added right-click Outline/Filled toggles and
placeholder active-button colours, then centre-out dragging for both ellipse
styles (rectangles unchanged). On2026-10-31 the user explicitly accepted the
centre-out ellipse follow-up. That scoped slice is closed; remaining character
banks, Stamp-bar workflow and shared top-bar refinement still need user selection.

### Approved bounded cleanup — obsolete top glyph row (2026-10-31)

**Accepted and closed:** the user subsequently said “looks good, accepted”.
This is scoped user-reported acceptance of row removal, separate from automated
verification and not whole-bank styling/P5/platform approval. Read-only Git check
afterward found clean `p5.1.a`, user commit `7522f90` (“remove obsolete top glyph
row”), following `5cc8057`. No agent Git action is inferred or authorized.
Pending-acceptance language in the historical checkpoints below is superseded.

The user approved removing only the old standalone `big5-picker` row, its unused
`choice` state/highlighting and obsolete CSS. The newer functional bank, F-key
bindings, drawing brushes, Eyedropper, history and artwork geometry must remain
unchanged. Toolbar resizing and bank restyling are separate, unapproved tasks.
Keep profile picker data/API and resource fingerprints; removing UI does not
authorize changing encoded profiles or asset provenance.

Starting checkout `p5.1.a`, HEAD `5cc8057`, included the prior unstaged accepted
centre-out ellipse work and its acceptance documentation. All of that is preserved.
Baseline snapshots/identities live under `/tmp/opencode/remove-glyph-row/`.
Settled removal/test-reference work was delegated to explicitly resolved latest
`openai/gpt-6-luna#medium`, session `ses_e6cd04a11ffe1jjRJObhAW0ZoY`, no helpers.
Sol owns resource-identity test migration and independent review, not Luna.

Checklist: [x] approved scope; [x] obsolete-row-presence RED observed;
[x] minimal removal and eight-group toolbox GREEN; [x] focused UI/resource
recovery GREEN; [x] final regression matrix (known pre-existing split/Fill exception recorded); [x] independent review;
[x] user desktop acceptance of scoped row removal.

Product delta is limited to `panel.js` and obsolete-row CSS in `big5.css`.
Startup/session/workflow tests now identify the working bank/panel, not the old
row; Fill's old-row check asserts absence rather than visibility of a null node.
No Fill algorithm or toolbar-height change. Tests retain encoded-resource and
history oracles instead of simply deleting them with the retired UI.

The resource recovery test previously clicked the dead row and then separately
issued direct replacement. Its replacement now navigates and activates the real
bank entry, checks exact encoded bytes and one exact Undo, retains old/new/old
profile and renderer identity assertions, and checks same-resource bank-host reuse.
An initial focused run failed because cursor movement rerenders/retire glyph
nodes: the helper had captured a glyph before that publication. Setup now moves
the cursor first, then queries/activates the current bank control. No product
behavior was changed to accommodate the fixture; `ui-green.log` passes.

Evidence: `/tmp/opencode/remove-glyph-row/{red,green,ui-final,ui-green}.log`.
Final public/configured aggregate/Eyedropper/split drawing/full-profile bank matrix
runs sequentially via `/tmp/opencode/remove-glyph-row-matrix.py`; exact commands,
tested source/resource identities and log SHA256s are in `matrix.json` there.
Electron uses authenticated isolated Xvfb through `scripts/headless-run.sh`, pinned
software rendering/resources and unchanged bounds, never the user's desktop.
No stage/commit/push; user acceptance and platform readiness remain separate.

Independent scoped review by resolved `openai/gpt-6.1-sol#medium`, session
`ses_e6ccc98c3ffeTYMTHFzEsgASG4`, found no actionable findings. It verified all
eight saved baseline snapshots and exactly two product/six test deltas across464
recorded identities, preserving the prior ellipse changes. Effective bank brush
updates/drain/epoch/disposal guards and Eyedropper resource/palette/brush behavior
remain intact. Resource tests now exercise real public bank admission and exact
single-Undo restoration; same-bundle host identity is non-null and meaningful.

Review limits: `workflow-tests.js`'s `bankKeys` reports profile identities, not DOM
admission (the resource test supplies that actual oracle). Duplicate-Unicode
aliases are covered by unchanged bank/alias suites, not newly established by this
resource fixture. Reviewer launched no Electron processes or helpers and made no
edits/Git actions; final matrix and user desktop acceptance remain pending.

Final-matrix checkpoint: public Node, configured aggregate and focused Eyedropper
passed. The extra split-drawing suite passed its initial actual brush/Stamp/
Freehand/Undo/selection/Eyedropper checks, then failed at
`split-drawing-tests.js:68` (`0 !== 4`): its older Fill oracle still expects BG4
after setting Typing FG9/BG4. The accepted Fill uses FG, not that superseded rule.

Coordinator reproduced the identical failure on an exact copy of the task's
starting source state: all464 baseline identities verified before launch, including
the accepted unstaged centre-out changes. This is not merely a comparison to
older Git HEAD. Temporary baseline directory and command/log hashes are recorded
in `/tmp/opencode/remove-glyph-row/baseline-split-diagnosis.json`; the user's tree,
index and branch were not switched or written.

Scope ruling: do not reopen accepted Fill or weaken its behavior to satisfy a
legacy BG-only test. That separate fixture migration remains deferred, with the
cost that the extra split suite stops there and its subsequent checks are not
proven by this run. No whole-split-suite green claim. The bank matrix, which was
not reached after that sequential failure, is running separately; retain its
six required stages rather than silently omitting it.

**Removal implementation verified; user acceptance subsequently received.** Final
evidence after independent review, with no subsequent source/test changes:

| Check | Result | Log under `/tmp/opencode/remove-glyph-row/` |
| --- | --- | --- |
| Public Node | exit0;1073 passed,1 existing optional skip,0 failures;48.163s | `public-final.log` |
| Configured aggregate | exit0;1074/1074 Node,0 skips/failures; all aggregate Electron/authentic workflow stages passed;262.992s | `aggregate-final.log` |
| Focused Eyedropper | exit0;10 PASS markers;6.705s | `eyedropper-final.log` |
| Full-profile character banks | exit0; all six renderer/view/input/persistence/authentic/process stages passed | `banks-final.log` |
| Extra split drawing | exit1 at pre-existing BG-only Fill assertion, identically reproduced on exact baseline | `split-drawing-final.log`, `split-baseline.log` |

Final source/test/script, configuration/profile/font and log hashes match the
tested state; exact commands and baseline diagnosis are sealed in
`/tmp/opencode/remove-glyph-row/final-verification.json`. Product delta versus
the cleanup baseline remains only `panel.js` and `big5.css`; accepted ellipse
geometry is unchanged. PASS markers are log summaries, not assertion counts.
The configured aggregate includes actual resource switching/recovery, startup,
bank/F-key input, drawing/history, editable save/reopen and PNG workflows.
Documentation links/whitespace and `git diff --check` pass. No Git writes.

Next action: restart and confirm the obsolete top glyph row is gone; select a
character from the surviving bank, try F-key input/drawing and Eyedropper. The
toolbar height was deliberately not changed. Further bank styling and shared
toolbar-height work remain separate tasks; no desktop or platform acceptance is
inferred from these automated results.

### Inserted next P5.1.A item — Fill hover readout (2026-10-25)

The user requested this next, **before the proposed Line/Rectangle/Ellipse
sidebar migration**. It is an inserted active-track item, not merely a
final-polish backlog idea. After confirming that filling behavior must remain
unchanged, the user authorized this readout-only implementation (“ok let's go”).

- When Fill is active, the top bar should contain only three fields:
  **Code**, **Foreground**, and **Background**.
- These display the artwork under the pointer, updating on hover like original
  Moebius, rather than presenting the general character-bank/tool controls there.
- Code identifies the hovered character by its original encoded Big5-family
  bytes (one byte for ASCII, two for Big5/UAO), not Unicode or a picker ordinal.
  Display hexadecimal representation such as `0x41` / `0xA4A4`.
- For split-colour characters, show the same owner byte identity over
  either half and the foreground/background of the physical half under the
  pointer. This is our Big5 UI adaptation, not an assumed upstream rule.
- Preserve tool-independent error/recovery access: relevant diagnostics remain
  accessible without adding ordinary controls to the three-field context. Keep artwork geometry,
  bytes, aliases, history, and existing sampling/fill safeguards unchanged.

Read-only source check: original
`/home/me/repo/moebius/app/document/tools/fill.js` activates `toolbar.show_sample()`
and updates `toolbar.set_sample(x, y)` on mouse movement; the original
`app/document/ui/ui.js` readout displays code, foreground/background indices and
previews. Its fill algorithm separately operates on CP437 half-block geometry,
with left/right palette choice and Shift-to-black. Our current
`app/big5/fill-edit.js` is the accepted spaces/invisible-flat-colour bucket.
Toolbar resemblance does not establish equivalent filling behavior.

**Confirmed scope:** the user explicitly said to keep how our Fill works for now;
the Fill fix is scheduled separately for later. This inserted item changes only
the toolbar/hover readout, not fill eligibility, traversal, colour source, click
behavior, or history. The existing
[Fill-tool colour-problems backlog item](../../final-polish.md) remains separate
and is not advanced or implemented by this slice. Do not port the CP437
half-block algorithm. Pin hover/half/edge/lifecycle and no-mutation tests during
the approved implementation. Verification and user-reported desktop acceptance
are recorded in the [Fill readout execution record](2026-10-25-fill-hover-execution.md).

### Approved active UI slice — bottom notifications and temporary tester (2026-10-31)

User approved replacing the top transient-error field with a bounded, scrollable
stack immediately above the bottom status bar, without shifting artwork. Include
errors and actionable warnings; preserve persistent document/resource status and
dialog-specific validation in their existing contexts. Each message has × and a
10-second lifetime, paused during hover/focus/interaction; Dismiss all is available.
Successful commands must not prematurely clear existing messages. Repeated UI
publications must not replay the same input diagnostic; genuine repeated events
remain independent. Expiry/dismissal is UI-only, not history or source mutation.

User also approved a temporary movable, non-modal **in-app** floating tester,
not another OS window. It provides known-type groups, explanations/recovery,
Generate and Generate burst, injecting clearly marked simulated examples into
the same notification path without invoking destructive/failing artwork actions.
Inventory current message producers and code/message families; do not pretend
every possible OS/dynamic string is enumerable. Persistent/modal messages outside
the new stack are documented separately. The tester is temporary and will be
removed in a later explicitly requested cleanup, not automatically at acceptance.

Starting checkout rechecked: `p5.1.a`, user HEAD `7522f90` (“remove obsolete top
glyph row”), followed by `5cc8057`. Existing unstaged acceptance documentation in
this file and `docs/final-polish.md` is preserved. Source/test/script identities
and text snapshots: `/tmp/opencode/bottom-notifications/{baseline-identities.json,baseline/}`.
No Git writes, dependencies, third-party assets or core-document semantic changes.

Checklist: [x] short chat design approved; [x] known-type/source inventory;
[x] notification/timer/view/tester RED→GREEN; [x] real-route/lifecycle proof;
[x] relevant final matrix and independent review/corrections; [ ] scoped desktop feedback.
Coupled event/lifecycle/controller/input integration is assigned upfront to
explicitly resolved `openai/gpt-6.1-sol#medium`, session
`ses_e6c9bba1fffe7HvSBd4204vlCx`, with no helpers. Coordinator owns documentation,
final matrix and independent review. Focused logs stay under
`/tmp/opencode/bottom-notifications/`. All Electron tests use existing authenticated
isolated Xvfb/software rendering with the tracked wrapper and unchanged bounds.
Do not silently fix or claim green the known separate legacy artist-new/split
Fill BG-only fixture failures.

Implementation checkpoint: new window-local notification store/view/catalogue/
temporary tester, plus controller/panel/CSS routing and scoped Electron fixtures.
No core session/model/storage/renderer or resource changes. The UI is bounded to
100 entries and16,384 UTF-16 code units per message, oldest-first overflow and
explicit truncation, with one timer scheduler. The real feedback cursor consumes
each new session diagnostic once; controller detail updates reuse its event key.
Expiry/dismissal leave core input diagnostics/history/source intact. Native queued
controller exceptions no longer bypass the stack via direct DOM replacement.

The catalogue has33 examples across existing feeding routes and explicitly
dynamic families; it does not enumerate every reachable internal/OS exception.
The [notification/testing guide](../../development/notifications.md) explains
the known types, causes, recovery, retained persistent surfaces and manual checks.
The tester is opened with **Test messages** at the upper-right, can be dragged or
moved by arrow keys on its header, and has a close/reopen path without persistence.

Observed RED logs: `store-red.log` (missing store), `production-red.log` (missing
bottom panel). Implementer focused GREEN: five clock/store tests; configured
Node1079/1079; production `production-green-6.log`; existing panel/toolbox8groups
each and Stamp/selection/Freehand checks. Coordinator independently reran the
production harness successfully in `coordinator-production.log`. It checks real
10-second expiry, hover/focus pause, native tester drag/keys, stacking/dedup,
safe example bursts, unchanged session/files/clipboard/resources, modal exclusion,
resource-panel replacement and canceled/genuine Close. These are isolated-Xvfb
checks, not human acceptance. Intermediate fixes addressed timer callback binding,
a generic-code expectation and superseded success-clears-notifications assertions.

Independent scoped Sol/medium review is session `ses_e6c8b1e9fffeHlHIqHVzxZxuRy`.
Coordinator final matrix and desktop acceptance remain pending; no completion or
all-message-route claim follows merely from injecting simulated examples.

Review returned four P2 findings and one P3 usability finding. Coordinator checked
them against real paths and completed one correction pass, without core session,
document or storage changes:

- Publication failure: observed Node RED where a throwing notification observer
  made a committed substituted-text edit report failure. Store observers are now
  isolated; real-session assertion verifies truthful changed/Undo state and safe
  error reporting. `review-publish-red.log`→`review-publish-green.log`.
- Concurrent correlation: observed production RED where control-text rejection
  plus a concurrent admission warning yielded three notices for two events.
  Controller now uses result-owned diagnostics rather than the latest global
  record; input results are already reported by their diagnostic publications.
  Fill enrichment requires a unique matching diagnostic event; ambiguous identical
  events keep their individual originals. Distinct underlying drawing-failure
  details may be reported separately from their retained-work warning.
  Concurrent distinct/identical event cases now pass without duplicates.
- Cross-profile fixture: observed authentic RED where a missing-file Open correctly
  added an error but the migrated test wrongly required identical whole-stack
  text. It now retains prior notice IDs/text, asserts exactly one new path/code
  error, asserts canceled Open adds nothing, and preserves all prior byte/history/
  resource invariants. `review-activation-fixture-{red,green}.log`.
- Reading anchor: observed production RED on oldest-entry eviction. The view now
  preserves a surviving visible node and viewport offset, while retaining bottom
  following when pinned. `review-scroll-red.log`→later production GREEN.
- Ruling: regrade the tester resize issue as Important for this temporary feature,
  because a stranded panel with hidden opener prevents reaching its controls.
  A native resize RED proved it; clamping on resize/reopen and listener disposal
  now pass. Cost if wrong: a small additional resize handler, not scope expansion
  into another window or persistent layout system. An intermediate anchor fix
  used a false/null sentinel incorrectly; its initial-visibility assertion caught
  this and it was corrected before final GREEN, not hidden or relaxed.

Coordinator correction evidence: `review-production-green.log` (real-clock and
native concurrent/eviction/resize proof) and `review-activation-fixture-green.log`
both exit0. Node notification tests now6/6 (`review-store-final.log`). All logs
remain under `/tmp/opencode/bottom-notifications/`; no second reviewer/helper or
agent Git writes. Final fresh public/notification/aggregate/three-shape/accepted-
Fill/full-bank matrix is running sequentially via
`/tmp/opencode/bottom-notifications-matrix.py` with tested identities and log hashes.

Deferred coverage limit: exception cleanup during an unexpected failure inside
`activate()` is not exhaustively fault-injected. Initial-render rejection,
resource-panel replacement, canceled Close and genuine Close have explicit proof;
this does not claim every startup exception was tested. Native desktop acceptance
and platform validation remain separate.

The first coordinator aggregate passed1080/1080 configured Node tests but stopped
in `png-delivery-tests.js:71`: its old retry-success oracle expected earlier error
text to be cleared. This contradicts the approved retained-notification behavior.
The fixture now preserves prior IDs/text and asserts only the current outcome's
new messages: none for success/cancel, one for failure or cleanup warning. Existing
partial-write, retry, no-overwrite, exact PNG pixels, extension/cleanup and unchanged
artwork/history assertions remain. The full UI/resource/setup/startup harness
then passed in `png-fixture-green.log`; original RED is retained in
`aggregate-png-fixture-red.log`. A fresh full eight-stage matrix was started on
the corrected fixture state; the earlier partial aggregate is not claimed green.

The next matrix passed public Node, the notification proof, configured aggregate
and all three full-profile shape processes. Accepted-Fill proof then exposed the
same obsolete clearing assumption in its no-op assertion. Its outcome checks now
measure only notice IDs newly added by that Fill: no-op adds none, barrier/skip
adds one, and each yellow14 partial-fill warning is checked on its own new entry.
All independently authored state/pixel/attribute/source/Undo/Redo expectations are
unchanged; no Fill product code changed. RED is retained as
`fill-acceptance-retention-red.log`.

Evidence reuse follows the project policy: coordinator verified the only changed
source/test identity after those six successful stages was
`test/electron/fill-acceptance-tests.js`, which none of those stages imports or
executes. All their other source/test, configuration, profile/font and log hashes
are unchanged. The old manifest is retained as
`matrix-prior-fill-fixture-failure.json`; `bottom-notifications-remaining.py`
reruns the affected accepted-Fill proof with a fresh artifact directory, then the
not-yet-run full-profile bank matrix. This is explicit scoped evidence reuse, not
a claim that an edited test passed without running or a timeout/assertion change.

The affected Fill rerun then reached A19 and exposed a real test-input obstruction:
the accumulated bottom stack overlaid the final artwork rows. A new pre-injection
hit test proved the trusted click reached `big5-notification-list`, not artwork.
The fixture now explicitly dismisses an obstructing stack before painting and
asserts the actual hit target belongs to `canvas_container`. This models a user
closing overlay messages; it does not paint through UI or alter artwork scrolling,
geometry, Fill rules or literal expected pixels. `fill-hit-route-red.log` retains
the diagnostic RED. The corrected30-native-check accepted-Fill proof and the
remaining six-stage bank matrix both passed.

### Bottom-notification final evidence — 2026-10-31

**Implementation and scoped correction verification complete; human acceptance
pending.** All eight final stages exited0:

| Check | Result | Log under `/tmp/opencode/bottom-notifications/` |
| --- | --- | --- |
| Public Node |1079 pass,1 existing optional skip,0 failures;46.241s | `public-final.log` |
| Notification production harness |12 PASS markers;35.297s; real expiry/pause, concurrent event correlation, observer-failure Node proof separately, eviction anchor, resize, tester safety and lifecycle | `notifications-final.log` |
| Configured aggregate |1080/1080 Node,0 skips/failures; all aggregate Electron/authentic workflow stages passed;251.504s | `aggregate-final.log` |
| Full-profile Line |16 PASS markers;52.373s | `lines-final.log` |
| Full-profile Rectangle |15 PASS markers;60.902s | `rectangles-final.log` |
| Full-profile Ellipse |17 PASS markers;83.788s | `ellipses-final.log` |
| Accepted Fill |30 native checks plus authored state/pixels/history/save/reopen/PNG/continued edit;15.503s | `fill-acceptance-final.log` |
| Full-profile character banks |all six renderer/view/input/persistence/authentic/process stages;54.541s | `banks-final.log` |

PASS-marker counts summarize logs, not independent test counts. Real message
paths and safe simulated catalogue coverage are distinct. The catalogue covers33
examples/families with stated dynamic limits; it does not prove all internal/OS
failures are reachable or every startup exception has been injected.

Exact commands, final source/test/script/config/profile/font identities, log hashes,
correction RED/GREEN hashes and documented identity-checked evidence reuse are in
`/tmp/opencode/bottom-notifications/final-verification.json`. Coordinator rechecked
them against current files, plus documentation links/whitespace and
`git diff --check`. Relevant source identities were unchanged during the final
affected runs; no code changed afterward. Same authenticated isolated Xvfb, pinned
software rendering/resources and existing bounds; never the user's display.

Final product delta: `controller.js`, `panel.js`, `big5.css` and four new
`notification-{store,view,catalog,tester}.js` modules. Added Node store/session
failure tests and trusted Electron notification harness/tests; migrated existing
UI/error fixtures without changing document/history/codec/render/storage rules.
The testing guide lists causes/recovery and explains temporary tester removal.
All changes remain unstaged. Known separate legacy artist-new/split BG-only Fill
fixtures are not silently declared green or fixed by this work.

Next action: user restarts and uses **Test messages** for expiry, pause, individual
dismissal, Dismiss all, bursts/scrolling, dragging/resizing and catalogue review.
Temporary tester removal is a later explicit task; do not remove it yet. Keep
the documented startup-fault coverage limit and human/platform acceptance separate.

### Approved retention refinement — 30 seconds

User requested increasing notification retention from10 to **30 seconds**.
This supersedes only the duration/wording in the earlier approved design and
10-second evidence above. Pause-on-hover/focus with remaining-time resume,
individual dismissal/Dismiss all, stacking, scrolling, bounds and tester behavior
remain unchanged. No separate spec/plan or behavior redesign is required.

Starting unstaged notification work is preserved; narrow baseline snapshots and
identities are under `/tmp/opencode/notifications-30s/`. Settled implementation/
test/documentation batch is assigned to explicitly resolved latest
`openai/gpt-6-luna#medium`, session `ses_e6c6b9113ffelfRlcVdlDpaFM8`, no helpers.
Coordinator performs a scoped Sol check rather than a fresh review seat for this
small change. Checklist: [x] timing RED→GREEN; [x] public Node and actual30-second
production proof; [x] coordinator diff/identity review. Existing120s outer/115s
child bounds remain; longer waits must not be accommodated by raising them.
Logs stay under `/tmp/opencode/notifications-30s/`; no Git writes or tester removal.

Completed narrow correction: store deadline30000ms and displayed30-second wording;
updated exact fake-clock boundary/paused-remaining-time tests and real production
waits. No other product behavior or existing watchdog bounds changed. Observed
RED against10-second behavior, then6/6 focused GREEN (independently rerun by Sol),
public1079 pass/one existing optional skip/zero failures, and full real-clock
notification proof exit0 including expiry, pause, concurrent events, scroll/resize,
safe tester and lifecycle. Full logs and current source/test/log identities are
sealed in `/tmp/opencode/notifications-30s/verification.json`. Coordinator verified
the task-relative delta is only the two notification modules and two test files,
plus requested wording/documentation. Existing unstaged work is preserved.
Current human guide/backlog now say30 seconds; earlier10-second records remain
historical evidence, not the current duration. `git diff --check` passes; no Git
writes. Restart the app for the updated runtime duration.

### Approved tester removal from normal startup

User said the 30-second behavior “looks good” and requested removing or hiding
**Test messages**. User approved removing tester construction from normal startup,
not merely hiding its button, while keeping explicit automated-test access.
This accepts the scoped notification UI; it does not broaden platform acceptance.
Real notifications, catalogue explanations, 30-second retention, pause, dismissal,
stacking and scrolling must stay unchanged. No new launch flag or hidden controls.

Baseline on `p5.1.a`, HEAD `7522f90`: all existing unstaged notification changes
preserved. Task snapshots and471 source/test/script identities are under
`/tmp/opencode/notifications-tester-removal/`. Narrow controller/test/documentation
batch assigned to explicitly resolved `openai/gpt-6-luna#medium`, session
`ses_e6b1092a3ffeg5hKEcUKTCuxX0`, without helpers or Git writes. Coordinator retains
scoped independent Sol review. Checklist: [x] normal-launch absence RED→GREEN;
[x] explicit tester fixture/lifecycle proof; [x] focused/public regressions;
[x] scoped diff/identity review and updated current guide/backlog.

Electron command remains `timeout --kill-after=5s 120s bash scripts/headless-run.sh
node_modules/.bin/electron test/electron/notifications-harness.js`, authenticated
isolated Xvfb, profile-v1 and pinned software rendering;115-second child watchdog
unchanged. The harness must first verify no tester button/panel at normal startup,
then explicitly construct its test fixture and preserve modal/focus/Close checks.
Catalogue stays in production because real feedback explanations depend on it.

Completed: controller no longer requires or constructs the tester; notification
view disposal remains on initial-render rejection, stale startup, successful Close
and unload. Tests assert both tester elements are absent on real startup before
explicitly constructing their fixture, which disposes on unload. Canceled Close
retains it. No new production hooks, configuration or launch flags. Dormant focus
selectors and tester styles/module remain for explicit tests only.

Observed RED (`red.log`) failed on the normal-startup button-absence assertion.
Production GREEN (`production.log`) and coordinator independent rerun
(`coordinator-production.log`) passed actual30-second expiry, pause, real modal
exclusion, concurrent diagnostics, scroll anchoring, resize, resource replacement,
canceled Close and genuine Close under the unchanged headless bounds. Focused
tests6/6 passed twice; public suite1079 passed/one optional skip/zero failures.
Only task-relative source/test changes are `controller.js` and
`notifications-tests.js`; guide/backlog now describe accepted notifications and
test-only tester access. All other471-baseline identities, including catalogue,
store/view, CSS, harness, session and resources, are unchanged. Scoped Sol review
confirmed this minimal delta and idempotent view cleanup. `git diff --check` passes.
Evidence/log hashes: `/tmp/opencode/notifications-tester-removal/verification.json`.
All work remains unstaged; no commits or other Git writes. Restart normally to see
the button removed. This cleanup does not authorize unrelated P5 work or release.

## P5.1.B — original Moebius menus and shortcuts

### Approved bounded slice — compact bottom status and selection graphic

User requested removing long cyan tool-guidance blocks and normal “Big5 ·
Unsaved/Clean · selected half…” text. Retain compact Saved/Unsaved/Saving… state
on the bottom strip, without calling a never-saved project Saved. Preserve actual
errors, source warnings and persistent blocked-resource status.

User requested and approved a browser mockup of **Selection:** two gray cells
with a cyan outline on the left, right or whole glyph. Mockup accepted (“looks
perfect”); clarification accepted (“yes”): Whole means both cells of a double-cell
character selected, not ASCII. Indicator follows actual canvas selection and is
read-only; no new selection mode or editing semantics. Single-cell and larger
region/preview contexts must not misleadingly show a double-character half.
Prototype lives under untracked `.superpowers/brainstorm/891746-1793539955/` and
is not production code or saved artwork. User was reminded to exclude prototypes
from commits; no ignore/configuration changes authorized or made.

Starting HEAD `3c3634b`, branch `p5.1.a`, only prototype files untracked. Baseline473
source/test/script identities and text snapshots: `/tmp/opencode/compact-status-strip/`.
Mapping selection geometry and save/lifecycle truthfully is assigned upfront to
explicitly resolved `openai/gpt-6.1-sol#medium`, session
`ses_e689810aaffef5dwtAY22RLl9N`, no helpers or Git writes. Coordinator owns docs,
independent review and final matrix. Existing22px bottom strip/artwork geometry,
preview Place/Cancel, notification behavior and source/resource integrity remain.
Checklist: [x] real UI absence/status RED→GREEN; [x] selection/save state mapping;
[x] lifecycle/error/blocker and affected regressions; [x] independent review/final
matrix; [ ] user desktop acceptance. Existing headless wrapper, pinned resources,
software rendering and deadlines apply. No core/model/history/storage changes.

Implementation handoff: new window-owned `status-view.js`, controller lifecycle
updates, panel guidance removal and scoped Big5 status CSS. `big5-info` now has no
ordinary legacy status text and is hidden when empty, but still exposes genuine
persistent Blocked reasons. Source warnings/notifications and Place/Cancel remain.
Save state uses Saving priority, then Saved only with projectPath and !dirty;
otherwise Unsaved (including initial/ANSI-only/PNG-only documents).

Selection view reads the actual occupied rectangle footprint rather than the old
unit cursor: one two-cell glyph => Whole; one single-cell glyph => one tile;
mixed/larger/shaped regions => neutral range with dimensions; previews => neutral
compact kind plus no-fit warning when necessary. No input handlers or new editing
mode. Accessible title/ARIA describes states and the full no-fit message even when
constrained width ellipsizes detail. Existing22px statusbar height retained.

Important baseline interaction caveat surfaced and was reported to user: existing
trusted Select/Text pointer clicks call moveCursor(point), owner-snapping even a
right-cell click to half0. This task does not change it. Right display is tested
through existing production select(physical-right-cell) command, not falsely
claimed as native right-half pointer selection. Native owner snapping, ASCII and
Whole selection are separately tested. Human desktop acceptance remains pending.

Observed implementer RED: missing production strip (`red-production.log`), missing
no-fit warning (`red-preview-warning.log`), narrow/zoom overflow
(`red-preview-layout.log`). Final focused proof passed on both profile-v1 and full
shipped profile, including real Chromium cyan-pixel assertions, all nine tools,
800px/light/dark/zoom bounds, read-only state, exact geometry/history/pixels,
save/Undo/Redo/failure/cancel/native pending-save/PNG/reopen, panel replacement and
canceled/genuine Close. Public Node1085 passed/one optional skip/zero failures;
production30-second notifications, UI, toolbox and authentic/selection workflows
also passed. Legacy Fill run retains the known BG-fill expectation failure at
`fill-tests.js:25`; its state/pixel oracle was not changed or claimed green.
Detailed commands/exits/timings/resource hashes and limits:
`/tmp/opencode/compact-status-strip/implementation-results.md`.

Independent Sol/medium review dispatched as `ses_e6889a76fffe9Ij3lB2Zt7topZ`,
read-only, no helpers/Electron concurrency. Fresh coordinator compact-both-profile,
aggregate, notification, accepted-Fill and full-bank matrix running via
`/tmp/opencode/compact-status-matrix.py`; no product completion claim yet.
Dedicated startup-render-failure injection asserting strip removal remains a
coverage gap; explicit disposal branches and existing startup regressions exist.

Independent review found one P2: fixed bottom-field widths require about724 CSS
pixels, exceeding the roughly667 available at800px/120% zoom, clipping Insert and
eventually cursor fields. Coordinator confirmed those fixed-width constraints in
CSS and will extend the focused layout test to120%/150%, then adjust allocation
so font/detail may truncate while required indicators stay visible. Current matrix
finishes on its original frozen state before source edits; its results will not
be passed off as verification of a later corrected CSS/test state. No other review
findings; reviewer independently checked473 identities and four classifier probes.

The original-state six-stage coordinator matrix passed (compact both profiles,
aggregate, notifications, accepted Fill, banks). It is retained as
`before-zoom-matrix.json` and `before-zoom-coordinator-*.log`, not reused as proof
of the correction. Coordinator then extended real layout checks to every zoom
step110–150% at800px in light/dark, with Insert active and explicit required-field
text visibility. Observed RED `review-zoom-red.log` at `right_info horizontal bounds`.
Minimal Big5-only CSS correction permits right-side/font shrinkage, reduces unused
selection minimum space, sizes cursor/Insert by their text and protects dimensions'
intrinsic width. No height, geometry, selection/save semantics or resources changed.
Focused correction GREEN `review-zoom-green.log` passes the full expanded proof.
A fresh full six-stage matrix is now running on this corrected CSS/test state;
no assertion/resource/time-bound relaxation and no second review helper.

Final corrected-state coordinator matrix: all six stages exit0. Compact status
profile-v1 4.093s; explicit full shipped profile6.659s; aggregate245.131s (configured
Node1086/1086,zero skips/failures plus all aggregate Electron/authentic workflows);
real30-second notification proof95.429s; accepted-Fill30-native-check proof15.888s;
full-profile six-stage bank matrix57.110s. Every log/source/test/config/profile/font
hash was checked against current files, with source identities unchanged during
the final matrix. Exact commands, hashes, independent review/correction and limits:
`/tmp/opencode/compact-status-strip/verification.json`; logs `coordinator-*.log`.

Changed product files: `controller.js`, `panel.js`, `big5.css`, new `status-view.js`.
New compact-status harness/tests; migrated Fill/routing/toolbox fixtures preserve
actual block/error/status oracles. Backlog/workflow bookkeeping updated. No core
selection/history/storage, mapping/resource, dependencies, Gitignore or Git writes.
`git diff --check` passes. Changes remain unstaged; prototype `.superpowers/` stays
untracked and should not be included accidentally in commits.

Ready for scoped user desktop acceptance: restart, confirm old instructions/status
are gone, inspect save state and selection graphic, select a complete two-cell
character, and try a narrow/high-zoom window. Existing right-cell click owner-snap
and startup injection/platform coverage limits remain as documented; do not imply
new half-selection behavior or broader P5/release acceptance.

#### Approved visual refinement — palette, text and separators

User requested unselected graphic cells contrast with the strip; approved dark
charcoal `#16181c` for unselected, medium gray `#62676d` for selected, retaining
the cyan outline. User also requested save-state text match the other status text
and muted vertical dividers between information groups, Moebius-style. Approved
with “proceed”; preserve current spacing and22px height. This supersedes earlier
two-gray-half palette only, not save/selection semantics or the documented pointer
limitation. No new editor behavior, tooltips, preferences or input targets.

Current earlier compact-status work remains unstaged and preserved, HEAD `3c3634b`.
Task-relative476 source/test/script identities and CSS/test snapshots:
`/tmp/opencode/status-strip-styling/`. Settled CSS/pixel-test batch assigned to
explicitly resolved latest `openai/gpt-6-luna#medium`, session
`ses_e681adf63ffe9ZBeyET7uESlbx`, only CSS and compact-status tests, no helpers/Git
writes. Coordinator retains scoped Sol review and documentation. Checklist:
[x] visual RED→GREEN; [x] both-profile/light-dark/800px150% proof;
[x] public/affected regressions; [x] scoped diff/identity review; [ ] user acceptance.

Completed styling-only refinement: CSS state-dependent left/right fills, solid
selected Whole/ASCII fill; existing cyan outline and neutral range/preview pattern
unchanged. Save/selection captions match ordinary status text in both themes.
Muted inset1px vertical group dividers occupy no extra width/height; empty font/
Insert fields have no divider. No JS, layout allocation or input/state changes.

Observed RED `red.log` on missing logical-group divider before CSS edit; then
both-profile real production proof passed (`green.log`, `full.log`). Coordinator
independently reran both profiles (`coordinator-green.log`, `coordinator-full.log`),
including exact RGB interior pixels, unchanged cyan pixel counts, save-state colour
matching, separators, light/dark, 800px and110–150% zoom, lifecycle/save/history and
existing warning/blocker assertions. Public suite1085 passed/one optional skip/zero
failures (`public.log`). Only task-relative changes: `app/css/big5.css` and
`test/electron/compact-status-tests.js`; all474 other baseline identities unchanged.
Scoped Sol review and `git diff --check` pass. Exact source/resource/log hashes:
`/tmp/opencode/status-strip-styling/verification.json`.

Earlier broader compact-status matrix remains historical evidence; the palette-only
refinement has fresh focused both-profile and public proof, not a claim of rerunning
the complete aggregate. Existing uncommitted compact-status work and untracked
prototype preserved. All changes remain unstaged; user desktop acceptance pending.

#### Approved correction — selected width and text-leading separators

User clarified that the graphic represents **selected character width**, not the
internal half-focus value: one physical-cell character/block shows a selected
half with a dark unused neighbor; a two-cell character/block shows a solid wide
selected block with no unused half. Region displays remain and count physical
cells (“half-blocks”), so two Big5 characters across one row count4×1. No input or
selection semantics change. This supersedes the earlier half-focus graphic rule.

User also requested each divider immediately to the **left of its text**, with
equal clearance for every information group; Selection has no leading divider.
Move the dimensions divider close to “80 Columns”, not the edge of its centered
flex container; put the cursor divider before “Ln…, Col…”. Use8px uniform text
clearance, preserve22px height, palette, save wording/colour and responsive bounds.

Usage-limit recovery: visible transcript stopped after TDD was loaded, before any
implementation of this correction. Coordinator rechecked Git (`p5.1.a`, HEAD
`3c3634b`), current `status-view.js` and CSS, plus previous styling evidence; old
half-focus mapping and right-edge shadows were still present. Earlier unstaged
work/mockups are preserved; no restart or repeated earlier feature implementation.
No full-session diagnostic/bug-report work requested or performed.

Task-relative476 source/test/script hashes and three snapshots:
`/tmp/opencode/status-width-separators/`. Narrow settled display/CSS/test batch
assigned to explicitly resolved latest `openai/gpt-6-luna#medium`, session
`ses_e680d5475ffetUvJznciCXlsqn`, no helpers/Git writes. Sol retains scoped review
and final verification. Checklist: [x] width/separator RED→GREEN;
[x] pixels/physical-cell counts/equal actual text gaps;
[x] both-profile/light-dark/800px150% and public regressions;
[x] scoped final review/evidence; [ ] user acceptance. Keep all prior independent
artwork/history/save/PNG/no-fit/blocker oracles and headless/resource/deadline rules.

Completed: unit width2 now always maps to a solid selected double-width indicator,
regardless of internal half focus; one-cell units and exact one-cell selections
show the selected half plus dark neighbor. Existing rectangle footprint/mixed-range
logic remains; two adjacent Big5 glyphs assert4×1 physical cells. No input changes.
Separators now attach to text-leading edges, including intrinsic-width dimensions
instead of its centered flex parent. Equal8px padding after the leading border;
no leading/trailing divider on Selection and no orphan separators on empty fields.
No strip-height change, no stale half-focus label, dead Whole CSS removed.

Observed RED `red.log` at the missing leading dimensions border; implementer
corrected a two-glyph test setup that needed deselection before adding its fixture.
Coordinator expanded leading-clearance checks through every110–150% zoom step,
including active Insert, and confirmed no separator on either side of Selection.
An initial coordinator assertion expected computed border width exactly1px at zoom;
Chromium resolves that border to0.909091px at110%. The corrected oracle checks the
actual8px clearance from the resolved border's inner edge, not a box-edge offset;
it does not relax text visibility, layout, pixel or resource assertions.

Final focused production proof passed on profile-v1 (`coordinator-green-2.log`)
and the explicitly selected shipped profile (`coordinator-full.log`, command
`timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron
test/electron/compact-status-harness.js --config app/big5/data/default-config.json`).
Coordinator verified the actual config/resource hashes in each log. Implementer's
`full.log` had selected the local profile via an overridden environment setting,
so it is **not** counted as shipped-profile proof; the explicit argument corrects
that invocation without changing the wrapper. Both proofs include actual pixel
fills/outlines, trusted width selection, range/copy/paste/move/Undo/Redo, saved-state
lifecycle/PNG, source/blockers, light/dark and800px150% text/geometry assertions.

Fresh coordinator public suite1085 passed/one optional skip/zero failures
(`coordinator-public.log`). Sol scoped review verified only `status-view.js`,
`big5.css` and compact-status tests changed relative to this task's baseline;
all473 other source/test/script identities and earlier work remained intact.
`git diff --check` passes. Exact source/resource/log hashes and verification scope:
`/tmp/opencode/status-width-separators/verification.json`. Earlier broader matrix
remains historical evidence, not falsely claimed rerun for this bounded correction.
All work remains unstaged, no Git writes; user desktop acceptance pending.

#### Approved visual refinement — real cell aspect ratio

User requested the status graphic match real block proportions; approved9×18px
per half-cell and18×18px per double-cell square, preserving current18px graphic
height,22px strip, palette, separators and width/region classification. Single-cell
view retains its9×18 dark unused neighbor. This scales the indicator only; actual
artwork remains10×20 per physical cell with unchanged editing/layout geometry.

Earlier unstaged work remains protected, HEAD `3c3634b`. Task-relative476 identities
and two snapshots: `/tmp/opencode/status-aspect-ratio/`. Narrow settled CSS/pixel-
test batch assigned to explicitly resolved latest `openai/gpt-6-luna#medium`,
session `ses_e672db948ffea1pzZ6arRLPlp7`, no helpers or Git writes. Coordinator owns
scoped Sol review and docs. Checklist: [x] dimension/pixel RED→GREEN;
[x] both actual profiles/light-dark/800px150% and public proof;
[x] scoped diff/identity review; [ ] user acceptance. Preserve every existing
history/save/PNG/physical-region/separator/error oracle and headless resource bounds.

Completed: only CSS graphic/outline widths changed (18px total,9px half), and
test capture width/row stride/probes/expected cyan counts updated accordingly.
Observed RED `red.log` on32≠18 before CSS edits. Exact cyan pixels now128 for the
18×18 full outline and92 for9×18 half, with selected/unselected interior RGB checked.
Colours,8px separator clearance,18px height,22px strip and neutral previews/ranges
unchanged. No app JS, actual artwork geometry or editing changes.

Implementer focused local (`baseline.log`, despite its name a GREEN log), explicit
shipped profile (`full.log`) and public suite1085 pass/one optional skip/zero failures
(`public.log`) passed. Coordinator scoped Sol review and independent reruns passed
with actual resource hashes: `coordinator-local.log`4.013s, `coordinator-full.log`
6.198s. Both include live pixel tests, light/dark/800px110–150% layout and text-gap
checks, selection ranges, save/history/PNG/blocker/lifecycle oracles. Task-relative
delta is only CSS and compact-status tests; all474 other baseline identities match.
Source identities stayed unchanged during verification; `git diff --check` passes.
Manifest: `/tmp/opencode/status-aspect-ratio/verification.json`. Earlier broad matrix
is historical, not rerun for this width-only refinement. Everything remains unstaged;
no Git writes, pending user desktop acceptance.

#### Approved visual refinement — growing area graphic, five-cell maximum

User requested the area indicator grow as selection expands. Approved maximum
**five narrow physical-cell slots**, growing2→3→4→5 horizontally at9px per slot
(18→27→36→45px), capped thereafter. Numeric physical-cell dimensions remain exact
and uncapped. Existing character indicators, height, palette, text colours and8px
leading separators stay unchanged; no selection/editing changes. Range pictogram
uses horizontal footprint width with minimum2 slots; vertical selection dimensions
still report actual rows. Preview remains its current compact graphic.

User also asked to add half-block drawing to final polish, noting they found an
approach; the short backlog idea was recorded directly. This does not authorize
implementing half-block drawing or change release requirements.

Current earlier unstaged work preserved, HEAD `3c3634b`. Task-relative476 identities
and three snapshots: `/tmp/opencode/status-five-cell-range/`. Settled display/CSS/
test batch assigned to explicitly resolved latest `openai/gpt-6-luna#medium`,
session `ses_e6723d240ffegywktZy4ObQ6OU`, no helpers or Git writes. Coordinator
retains scoped Sol review and docs. Checklist: [x] held-drag growth/shrink/cap RED→GREEN;
[x] actual uncapped dimensions/mixed-width/reset/pixels;
[x] both-profile/light-dark/800px150% and public proof;
[x] scoped diff/identity review; [ ] user acceptance. Existing authentic/resource/
history/save/PNG/error/geometry oracles and headless bounds remain mandatory.

Completed: range display width clamps horizontal footprint columns to2–5 slots,
each9px; labels/details use original physical dimensions. Every update resets
unit/preview width to18px, preventing stale wide graphics. Neutral range/preview
stripe period matches9px slots without changing colours or adding a selection mode.
Observed RED `red.log` for3-cell width remaining18 instead of27 before app edits.
Held trusted-pointer checks cover2/3/4/5/8 ASCII columns, cap45px with8×1 label,
reverse shrinking and four physical cells for two Big5 glyphs.

Coordinator Sol review confirmed the three-file display-only delta; added actual
five-segment RGB pixel checks and maximum45px containment/light-dark800px110–150%
layout assertions. Both actual profiles passed independently:
`coordinator-pixels.log` and explicit shipped `coordinator-full.log`; full-profile
invocation includes `--config app/big5/data/default-config.json` after the harness.
All previous save/history/PNG/error/blocker/Close assertions remain. Fresh public
suite1085 passed/one optional skip/zero failures (`coordinator-public.log`).
Source/resource/log identities and scoped evidence sealed at
`/tmp/opencode/status-five-cell-range/verification.json`; all473 non-owned baseline
paths match. `git diff --check` passes. No broad aggregate rerun claimed for this
bounded view change. Everything remains unstaged, no Git writes; user acceptance
pending. Half-block drawing remains a separately recorded backlog idea only.

User subsequently accepted the compact-status UI and its palette, leading-divider,
width/aspect-ratio and five-cell range refinements: “all is well, we are moving on”.
This supersedes pending user-acceptance entries for this slice above. Acceptance
is user-reported, separate from automated evidence; existing platform/startup/test
limitations remain. Close this UI slice without reopening its settled design.
No broader P5 completion, half-block implementation or publication is authorized.

### Approved bounded slice — Ctrl+Y Redo (2026-11-01)

User approved the short chat design after clarifying Mac and PC conventions:
Windows/Linux **Ctrl+Y** becomes the displayed Redo binding, **Ctrl+Z** remains
Undo, and **Ctrl+Shift+Z** remains an alternate Redo. macOS remains **Cmd+Z** /
**Cmd+Shift+Z**, with no new Cmd+Y binding. Use the existing main-owned shortcut
route plus guarded renderer fallback; exactly one dispatch, ordinary form/dialog
ownership and existing disabled/composition/repeat rules must remain intact.
No history changes, extra menu items or unrelated shortcut expansion.

Starting clean checkout `p5.1.a`, user commit `f877a55`, previous `abfec04`.
Baseline473 source/test/script identities and scoped product snapshots:
`/tmp/opencode/ctrl-y-redo/`. Settled alias/menu/test batch assigned to explicitly
resolved latest `openai/gpt-6-luna#medium`, session `ses_e68d8dd95ffevlU3GWD0p94hD5`,
without helpers or Git writes. Sol owns scoped independent review/final checks.
Checklist: [x] menu/platform RED→GREEN and route sensitivity proof;
[x] main-handler/fallback exactly-once and focus guards; [x] public/affected matrix;
[x] scoped Sol review; [ ] user acceptance. Current Electron docs confirm main
`before-input-event.preventDefault()` suppresses page events and menu accelerators;
do not create a second dispatch owner. All Electron proof remains isolated Xvfb
via the tracked headless wrapper with existing pinned software/resources/bounds.

Implementer changed only menu accelerator display and existing main/renderer
shortcut maps. Initial platform-menu RED was observed before production edits;
native-route RED was not. Initial Electron additions covered basic Redo/Undo
only, not the requested fallback/focus/repeat cases, and task-local logs were not
saved by the implementer. Coordinator checked these gaps rather than treating the
handoff as complete. Original public output remains in the harness-managed shell
log; final runs below create explicit task-local evidence.

Coordinator added fallback exactly-once, repeat/unrelated modifiers, ordinary
textarea, Settings, composition/quarantine, plain-y and disabled-Redo checks.
An observer probe demonstrated CDP injection emits no `before-input-event` in
pinned Electron28. A sendInputEvent boundary-ack probe also timed out under the
existing bound, without increasing it. Thus the final tests explicitly simulate
the real registered main handler for its policy/dispatch assertions, separately
from trusted CDP renderer input and direct synthetic fallback. This is **not** an
OS/native accelerator proof. Disabled-menu dispatch is asserted only on the main
route; bypassing it with CDP cannot establish its behavior. Test-local cursor state
is restored before continuing existing C/M typing tests.

Expanded focused proof passed (`focused-final.log`). Current tests overlaid on an
isolated starting-commit `f877a55` copy fail both platform-menu policy
(`baseline-menu-red.log`) and real registered main-handler Ctrl+Y dispatch
(`baseline-main-route-red.log`, skipping only the separate display assertion in
that isolated routing probe). This is post-change regression sensitivity evidence,
not a retroactive claim that native-route TDD RED occurred before implementation.
Sol scoped review confirms Ctrl+Z/Shift+Z routes and core/history/storage remain
unchanged, and new Y routing excludes Mac/Meta/Alt/Shift/repeat as specified.
Fresh policy/focused/full aggregate verification is running via
`/tmp/opencode/ctrl-y-redo-matrix.py`; no Git writes or broader fixes.

Final coordinator matrix:6/6 menu-policy tests exit0 (0.073s), expanded real-page
shortcut proof exit0 (3.336s), `npm run test:big5-all` exit0 (239.512s), configured
Node1086/1086 with zero skips/failures plus all aggregate Electron/authentic workflow
stages. All source/test/config/profile/font identities and log hashes were checked
against final files; evidence sealed in `/tmp/opencode/ctrl-y-redo/verification.json`.
Logs: `menu-policy-final.log`, `shortcuts-final.log`, `aggregate-final.log`.
Production files: `app/menu.js`, `app/moebius.js`, `app/big5/input.js`; three scoped
existing test files and current backlog/workflow updated. Core/history/storage and
other input semantics untouched; `git diff --check` clean, no Git writes, unstaged.

User should restart, edit, Undo twice, then Ctrl+Y once (restore one edit), and
try Ctrl+Shift+Z as the alternate. macOS Cmd bindings remain unchanged in policy;
native desktop/platform acceptance is still pending. This does not resolve the
separate known Settings/personal-view/legacy Fill baseline issues or complete P5.

### Approved bounded slice — remove brush-favourites button

User approved removing **Add brush to favourites** everywhere in production,
including its **Remove brush from favourites** state, while keeping the favourites
bank and character-chooser ★/☆ controls unchanged. Removal means no construction
or hidden button handler, not disabling favourites or deleting saved data.

Starting clean checkout: `p5.1.a`, user commit `abfec04` (accepted Selection menu
cleanup), previous `fc4d49c`. Baseline473 source/test/script identities and text
snapshots: `/tmp/opencode/brush-favourite-removal/`. Narrow settled panel removal
and UI-fixture migration assigned to explicitly resolved latest
`openai/gpt-6-luna#medium`, session `ses_e6ae31fb9ffehJRGzuVe62ljlx`, no helpers or
Git writes. Coordinator retains Sol integration review and final verification.
Checklist: [x] absent across tools RED→GREEN; [x] retained chooser favourites;
[x] equivalent persistence/failure/conflict/restart regression coverage;
[x] public/final matrix and scoped review; [x] scoped user acceptance (“looks good”).

Existing tests that used the brush button must use surviving real chooser star
controls with explicit encoded identities, preserving durable-write failure/Retry,
peer conflict, acknowledgement reconciliation, Close drain and exact artwork/history
oracles. This does not authorize personal-bank storage, IPC or lifecycle changes.
Electron uses existing authenticated isolated Xvfb/pinned software resources through
`timeout --kill-after=5s 120s bash scripts/headless-run.sh …`, unchanged bounds.
Known unrelated Settings swatch and legacy artist-new Fill baseline failures remain
out of scope; record them rather than silently claiming green or changing Fill.

Implementer removed only panel button construction, click handler and dead update
calls. Four fixture files now use a shared test-only live-chooser toggle helper
with explicit byte keys; the stale-peer test uses the same key in both windows.
Real durable failure/Retry, acknowledgement reconciliation without replay, exact
saved aliases/navigation and Close-drains checks remain. Tool-by-tool absence RED
was observed before the panel edit (`red-interaction.log`); production interaction,
persistence/restart and authentic B5-0021/B5-0012 workflows passed. Public Node1082
passed/one optional skip/zero failures (`public-big5.log`). Coordinator corrected
the new absence test's label pattern to cover both “to” and “from” states.

Extra standalone personal-view test failed at `personal-bank-view-tests.js:53`,
“Source switches do not change the brush”. Coordinator reproduced the identical
failure from starting commit `abfec04` in an external `git archive` copy, with the
same profile-v1 configuration: `personal-view-baseline.log` versus
`personal-view.log`. That unchanged fixture asserts zero selections after a glyph
activation; this cleanup changes neither the view nor that fixture. Leave this
pre-existing mismatch untouched; it is not passing view coverage. The historical
test-only personal-bank prototype retains its own brush-favourite demonstrator;
it is not constructed in production and is outside this requested cleanup.

Scoped Sol review confirms the production delta is only dead brush-button code;
chooser/personal-bank/IPC/session/model/storage are unchanged. Fixture migrations
keep actual chooser operations and preserve artwork, split attributes, history,
durable exact-state and injected-failure assertions rather than bypassing UI.
Final fresh matrix is running via `/tmp/opencode/brush-favourite-matrix.py`:
production interaction, real write/restart, authentic workflow, full aggregate and
full-profile six-stage character-bank matrix. No timeout increases or Git writes.

Final fresh coordinator matrix completed, all five stages exit0:
production interaction7.051s; genuine write/restart3.696s; authentic B5-0021/B5-0012
workflow10.125s; full configured aggregate238.892s (Node1083/1083,zero skips/failures,
all aggregate Electron/authentic workflows); full-profile six-stage bank matrix
57.536s. Exact commands/log hashes/config/profile/font and final source identities:
`/tmp/opencode/brush-favourite-removal/verification.json`. Logs are named
`personal-{interaction,persistence,authentic}-final.log`, `aggregate-final.log` and
`banks-final.log`. Coordinator rechecked every final source/resource/log identity,
the panel-only production delta, preserved chooser/IPC/storage files, and
`git diff --check`. No product changes after that tested state.

The extra standalone personal-view failure remains baseline-proven, not fixed or
claimed passing; known separate Settings/legacy Fill limitations are also not
resolved by this task. Changed product file: `app/big5/panel.js`; four existing
test fixtures migrated plus backlog/workflow bookkeeping. All changes remain
unstaged. User can restart normally and confirm the brush button is absent while
chooser stars/favourites still work. Scoped desktop acceptance pending; no broader
platform/P5 completion or publication approval.

User subsequently accepted the scoped brush-favourites button cleanup: “looks
good”. This supersedes the pending user-acceptance status above, separately from
automated verification. Baseline test failures and platform limits remain recorded;
no broader favourites removal, P5 completion or release approval is implied.

### Approved bounded slice — Selection menu and C/M

User approved removing the panel's Copy block/Move block buttons and adding
**Selection** immediately after **Edit**, with **Move selection — M** and
**Copy selection — C**. Plain letters act only with an existing selection;
normal text entry without a selection and Ctrl/Cmd+C clipboard copy stay intact.
Actions remain unavailable in ordinary forms/dialogs and other invalid editing
contexts. Existing placement previews, arrows, Enter/Escape and Undo/Redo remain.
Only these two Selection menu entries are approved; no automatic upstream parity.

Clean starting checkout: `p5.1.a`, user commit `fc4d49c` (notifications/tester
cleanup), previous `7522f90`. Task baseline471 source/test/script identities and
text snapshots: `/tmp/opencode/selection-menu/`. Because native-menu/renderer
ownership is a cross-layer input boundary, assigned upfront to explicitly resolved
`openai/gpt-6.1-sol#medium`, session `ses_e6b006f34ffeQfc4h0lqp9sFFK`, no helpers.
Coordinator owns documentation, final verification and independent scoped review.
No staging/commits/pushes. Checklist: [x] menu/button/plain-key RED→GREEN;
[x] context and text/clipboard guards; [x] affected regressions (baseline exception below);
[x] independent review and final evidence; [x] scoped user acceptance (“perfect”).

Original upstream menu inspected read-only: `app/menu.js:186–200` has Selection
and Move Block M / Copy Block C. Current Electron documentation consulted for
non-registering accelerator display: `registerAccelerator: false` is Linux/Windows
only, so shortcut display must not accidentally register single letters on macOS
and steal text/form input. Renderer and native routes must not double-dispatch.
Automated Electron checks use authenticated isolated Xvfb via
`timeout --kill-after=5s 120s bash scripts/headless-run.sh …`, pinned software
rendering and existing profile-v1/full-profile configurations, unchanged bounds.
Core selection/clipboard/history/storage semantics are outside this UI-only delta.

Implementation: removed the two panel buttons, retained Place/Cancel, updated
selection guidance, and added the two menu entries with non-registering `(M)` /
`(C)` label hints on every platform. Plain case-insensitive letters exclude
Shift/Ctrl/Meta/Alt; no native single-letter accelerators. Controller admission
checks selection, pending preview, live focus/modal/native-dialog/gesture/epoch
state before dispatch. Existing native clipboard routing is unchanged.

Implementer observed UI/menu/key RED (`red-ui-key.log`), repeat-preview RED
(`red-preview-repeat.log`) and disabled-native-click RED (`red-disabled-native.log`).
Focused trusted-CDP menu, interaction/authentic selection, UI and editing checks
passed; public Node1082 passed/one optional skip/zero failures. An earlier
unacknowledged `sendInputEvent` typing probe intermittently failed; the acknowledged
CDP helper subsequently passed four runs. The earlier cause is not established.
No assertions, deadlines or resource rules were weakened to obtain those passes.

Independent Sol/medium review `ses_e6af326f2ffeInI918B9wiSuE6` found no P0–P3
issues. Reviewer independently ran three platform-policy Node tests successfully;
coordinator also reran those3/3. Reviewer confirmed the eight intended existing
implementation/test files changed and core/session/model/clipboard/storage files
are unchanged. No native desktop/platform compatibility claim follows from Node
policy checks. Residual coverage: no dedicated deterministic focus/rectangle
change during `finishFreehand()` await; live checks exist before and after it,
with additional queued receipt/epoch tests. Final coordinator matrix is running
via `/tmp/opencode/selection-menu-matrix.py`; completion evidence still pending.

Final coordinator verification (Linux isolated Xvfb, unchanged source state):

- New trusted production Selection menu proof exit0,3.076s:
  `selection-menu-final.log`. Menu order/two hints, button absence, plain typing,
  actual preview actions, focus/modifiers/composition/quarantine, held gesture,
  pending native chooser/preview, disabled callbacks, exact split bytes/attributes,
  placement/Undo/Redo, Settings/personal modal and stale epoch covered.
- `npm run test:big5-all` exit0,254.877s: configured Node1083/1083,zero skips/failures,
  plus complete aggregate Electron and authentic workflows (`aggregate-final.log`).
- Separate real30-second notification regression proof exit0:
  `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron
  test/electron/notifications-harness.js` (`notifications-final.log`).
- Extra Settings harness exit1 at `settings-tests.js:143`, “Fill colour swatch guide
  is independent.” Investigated before any fix: unchanged CSS explicitly uses a
  transparent Fill swatch border, while this old fixture expects blue. Reproduced
  the identical failure at starting commit `fc4d49c` in an external `git archive`
  copy with the same configuration hash
  `182228fc0dbaaaaf6fb5647c08f9470002c381abbcc42bba9ecaf169167ccd5a`.
  Current `settings-final.log` and baseline `settings-baseline.log` retain evidence.
  This is a pre-existing Settings fixture/CSS mismatch, not a passing Settings
  suite or a selection regression. No assertion weakened, no unrelated Fill/CSS
  change. Broader historical BG-only Fill failures remain separate too.

Coordinator sealed exact commands, source/test/config/profile/font identities,
log hashes, review and baseline exception in
`/tmp/opencode/selection-menu/verification.json`. All source/test identities
remained unchanged during/after those checks; `git diff --check` passes. Product
changes: `app/menu.js`, `app/big5/{controller,input,panel}.js`; four existing
Electron fixtures migrated, two new tests; workflow/backlog updated. No core
selection/model/session/clipboard/storage changes, dependency changes, resource
modifications or Git writes. All changes remain unstaged.

Next action: restart normally, select artwork and try C/M and both Selection menu
items; reposition, place/cancel and Undo/Redo. Without a selection c/m should still
type normally. User desktop acceptance is pending; Linux automation does not
establish Windows/macOS native behavior. This slice does not complete all P5.1.B.

User subsequently accepted this scoped Selection menu/C/M cleanup: “perfect”.
This is user-reported acceptance, separate from the automated evidence above;
it supersedes the pending-acceptance status, not the documented baseline Settings
failure or native Windows/macOS validation limits. No broader P5 or release approval.

Read the original source read-only at `/home/me/repo/moebius`. Compare actual
menus and non-menu keyboard actions. Record findings in a table with columns:
`action | current menu/binding | original menu/binding | current functionality
status | recommendation`, supported by source evidence.

Distinguish a missing menu/binding from a missing feature, intentionally retired
CP437/legacy behavior, and a Big5 adaptation. For each action, the user decides
whether to retain, restore, adapt, omit or defer it. This is not an upstream
parity mandate. Decide actions before final menu organization and bindings;
account for shortcut conflicts, context, text-field focus, and Windows/Linux/macOS
conventions. Keep Ctrl+Y for Redo and Ctrl+Z for Undo. Do not assume every menu
action needs a one-to-one shortcut or that contextual actions should be removed;
resolve exceptions with the user. Missing features become separate tasks, not
automatic implementation work. B may identify dependencies relevant to A without
blocking all A work.

## Shared constraints and evidence

Preserve byte aliases, split attributes, history and Undo/Redo, editable
save/reopen, PNG output, and fixed-grid behavior. UI layout changes must not
silently change artwork geometry or canvas pointer-coordinate mapping. This
workflow makes no font or storage architecture decisions. Screen rights and
editable-project portability proportionally and early; any new assets require
provenance and rights review.

For each actual delta, run focused checks and the affected verification matrix.
Electron checks use `scripts/headless-run.sh` on isolated Xvfb with pinned
resources; native user acceptance is distinct, and Linux evidence does not
establish Windows/macOS readiness. Documentation checks are not product RED/GREEN
evidence.

P4.5 is closed. The sequence remains P5 → P6 → P7 → P8; public release requires
the user's separate explicit decision. For a fresh session, recheck status,
branch and log, and read `AGENTS.md`, the current handoff, project specification,
relevant design and backlog; inspect original Moebius read-only. Close out each
slice with changed files, tests/configuration/evidence, user acceptance, and
pending work. P5.1.A is not complete until the user agrees its banks are finished
or deferred. The first action is only the inventory and a question asking which
bank the user wants first; make no UI edits yet.
