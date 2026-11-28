# P5.7 — Workflow and polish

**Scope:** The user selected these workflow and polish items for P5.7.
This is the milestone checklist; individual changes still need agreed behavior
and verification. The order below does not set implementation priority.

1. [x] **Welcome screen:** **New** was accepted in the
   [P5.2 mockup](2026-11-24-p5-2-welcome-mockup.md), and
   [**Open…**](#welcome--open) was accepted in P5.7.
   [**Settings**](#welcome--settings) was accepted on desktop.
2. [x] **Reset settings:** Restore the shared [Settings panel](#reset-settings) to defaults.
3. [ ] **Menus and keyboard shortcuts:** Review remaining menus and bindings
   under the [P5.1 workflow](2026-10-19-p5-1-ui-refinement-workflow.md).
   Ctrl+Y Redo is already accepted; keep Ctrl+Z Undo.
4. [ ] **Keyboard drawing:** Refine the controls for drawing from the keyboard.
5. [ ] **Original Moebius comparison:** Compare existing workflows with
   upstream, including canvas resizing, and review the findings before
   selecting changes.
6. [x] **Choose Character tabs — closed without implementation:** Keep the
   Collection dropdown.
7. [ ] **Glyph ordering:** Review the order in **All characters** and other
   **Choose Character** categories.
8. [ ] **Historical colour accuracy:** Check displayed and saved colours against
   documented reference palettes and behavior. Distinguish converter agreement
   from independently verified BBS fidelity.
9. [ ] **Obsolete shape controls:** Review whether any controls still need
   removal. Cleanup remains deferred unless a specific change is selected;
   accepted shape behavior stays closed.
10. [ ] **Favorites manager polish:** Give the manager an aesthetic pass so
    opening, canceling, or confirming Delete doesn't resize the dialog, and
    check for similar layout shifts. Match empty favorite slots to the
    window background. In **Choose Character**, when **Favorites** or a
    named favorite is selected, show all its characters and grey out the
    dropdown at **All characters**. Confirm which control should be disabled
    before implementation: **Collection** switches sources today; **Type**
    filters the selected source.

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

## Reset settings

Approved scope: **Reset to defaults** in the shared Welcome and editor Settings
panel turns glyph preview borders off and restores light blue (`#b0e8ff`).
The action is disabled when both settings already match their defaults.
Confirmation defaults to **Cancel**; Escape cancels without leaving Settings.
The confirmation says **Restore default settings?** and replaces the visible
contents of the panel without resizing it. The action covers preferences
offered in the shared Settings panel, including future additions as they are
integrated into Reset.
Saving uses the existing glyph-border preference path and updates open Big5
editors and Welcome after persistence. A failed save keeps the last committed
values and reports the error in Settings.

A wider reset was considered. The preference file also holds legacy options,
profile selection, and character-bank data, while the shared panel exposes
only glyph border settings. The approved reset preserves those other settings
and data, including personal banks and favorites, navigation, Big5 resources,
artwork, undo history, and backups.

The configured Linux/Xvfb Settings regression passed for a confirmed reset,
Escape cancellation, failed persistence, preserved preference records and open
artwork, and a stale confirmation after another editor saved new settings.
The broadcast regression reproduced disabled confirmation controls before the
fix. Logs: `/tmp/opencode/p5-7-reset-concurrent-red.log` and
`/tmp/opencode/p57-reset-final-focused.log`.

Final configured Linux/Xvfb verification passed on `dcd5d5a` plus this change:
31/31 production startup cases, including resetting from Welcome and opening
an editor with the persisted defaults (`/tmp/opencode/p57-reset-final-startup.log`);
`npm run test:big5-all` passed 1,424/1,424 core tests with zero skips, plus
Electron and authentic workflows (`/tmp/opencode/p57-reset-final-matrix.log`).
After the layout polish, the focused reset checks and all three Welcome
Settings startup cases passed again (`/tmp/opencode/p57-reset-polish-focused.log`,
`/tmp/opencode/p57-reset-polish-welcome.log`). The user accepted the final
appearance (“looks perfect”); this records visual acceptance.
