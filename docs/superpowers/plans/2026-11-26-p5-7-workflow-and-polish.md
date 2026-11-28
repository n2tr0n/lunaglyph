# P5.7 — Workflow and polish

**Scope:** The user selected these nine workflow and polish items for P5.7.
This is the milestone checklist; individual changes still need agreed behavior
and verification. The order below does not set implementation priority.

1. [x] **Welcome screen:** **New** was accepted in the
   [P5.2 mockup](2026-11-24-p5-2-welcome-mockup.md), and
   [**Open…**](#welcome--open) was accepted in P5.7.
   [**Settings**](#welcome--settings) was accepted on desktop.
2. [ ] **Reset settings:** Add a way to restore application settings to defaults.
3. [ ] **Menus and keyboard shortcuts:** Review remaining menus and bindings
   under the [P5.1 workflow](2026-10-19-p5-1-ui-refinement-workflow.md).
   Ctrl+Y Redo is already accepted; keep Ctrl+Z Undo.
4. [ ] **Keyboard drawing:** Refine the controls for drawing from the keyboard.
5. [ ] **Original Moebius comparison:** Compare existing workflows with
   upstream, including canvas resizing, and review the findings before
   selecting changes.
6. [ ] **Choose Character tabs:** Replace the Collection dropdown with
   **Favorites** and **Built-ins** tabs.
7. [ ] **Glyph ordering:** Review the order in **All characters** and other
   **Choose Character** categories.
8. [ ] **Historical colour accuracy:** Check displayed and saved colours against
   documented reference palettes and behavior. Distinguish converter agreement
   from independently verified BBS fidelity.
9. [ ] **Obsolete shape controls:** Review whether any controls still need
   removal. Cleanup remains deferred unless a specific change is selected;
   accepted shape behavior stays closed.

Record each item's disposition in the [P5 backlog](../../final-polish.md)
as it is verified and accepted or explicitly deferred. Full PTT compatibility
validation is separate, and P7 remains collaboration in the
[project roadmap](../../architecture/project-spec.md#6-production-delivery-milestones).

## Welcome → Open

Approved 2026-11-27 and implemented on `p5.7`. The existing **Open…** button
uses the native picker for `.ans` sources and `.mb5` editable projects, with
multi-select and focus reuse for artwork already open. The first active
selection dismisses Welcome; further selections continue opening. Cancel or
an all-failed selection restores the chooser actions. An editor waiting for
setup keeps its file request until recovery or close.

Read-only Sol review found two gaps: quitting between launches could drop
remaining selections, and a renderer exit could leave both actions disabled.
Both reproduced in the startup harness and have regression coverage. The
existing routing harness also protects request ownership during logical close.

Final configured Linux/Xvfb checks passed on base `304839a` plus this change:

- Startup process suite: 28/28 (`/tmp/opencode/p57-welcome-open-final-startup.log`).
- Routing harness: exit 0 (`/tmp/opencode/p57-welcome-open-final-routing.log`).
- `npm run test:big5-all`: 1,424/1,424 core tests, zero skips, plus Electron
  and authentic workflows (`/tmp/opencode/p57-welcome-open-final-aggregate.log`).

Native GTK smoke checks under isolated Xvfb exercised Escape, ANSI selection,
and project selection with the actual picker. GTK emitted warnings during these
runs; all three interactions completed.

The user accepted the scoped Welcome → Open workflow on 2026-11-27
(“accepted”). This closes the acceptance item; no individual desktop scenarios
were reported. The user dropped **Recent files** from the Welcome scope.

## Welcome → Settings

Approved 2026-11-27. The splash **Settings** button opens the existing Settings
panel and border-color picker before a document is created. It uses the same
application-wide preferences as **Edit → Settings…**. The picker uses a
native-size cell from the bundled Welcome art, so the splash does not need to
load editor font resources. Close or Escape returns to Welcome; New and Open
wait while Settings is active. **Reset settings** remains a separate task.

Review covered native menu admission, OS file-open requests received while
Settings is open, and edits during panel close. Linux/Xvfb startup tests
exercise those paths using simulated menu and OS events; they are not macOS
desktop evidence.

Final configured Linux/Xvfb verification passed on `6aef27f` plus this change:
31/31 startup cases (`/tmp/opencode/p57-welcome-settings-final-startup.log`)
and `npm run test:big5-all` with 1,424/1,424 core tests, zero skips, plus
Electron and authentic workflows (`/tmp/opencode/p57-welcome-settings-final-aggregate.log`).

The user accepted the splash Settings workflow on 2026-11-27 (“looks good on
the desktop”). This is separate from the automated results.

The standalone editor Settings harness stopped at its toolbar-height assertion
(`58 !== 48`, `test/electron/settings-tests.js:140`) on both this work and the
unchanged `6aef27f` baseline, with identical configured resource identities.
