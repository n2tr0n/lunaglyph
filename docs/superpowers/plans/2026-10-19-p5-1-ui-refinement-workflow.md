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
