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
