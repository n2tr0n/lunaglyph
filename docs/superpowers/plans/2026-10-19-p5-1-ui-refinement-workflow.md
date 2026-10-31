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
[ ] user desktop acceptance.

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

**Removal implementation verified; user desktop acceptance pending.** Final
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

## P5.1.B — original Moebius menus and shortcuts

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
