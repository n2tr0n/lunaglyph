# P5.1.A — glyph outlines and Settings fresh-session handoff

## Current state

Read-only Git check on 2026-10-22: clean branch `p5.1.a`, tracking
`origin/p5.1.a`, HEAD `b7eb1d6` ("tweak acceptance"), preceded by `d8f188f`
("align bank select numbers win") and `c4f5f45` ("center text and arrows").
The user manages commits; recheck status/branch/log rather than assuming this
state persists. This handoff is a new unstaged document, not a product change.

The lower functional character bank has native-size glyphs in 22×22px black
boxes, inline `F1:`–`F12:` labels, a centered strip, and an editable digit-fitting
current/total bank selector with balanced arrows. The input and total now share
UI typography and baseline alignment. The user accepted the scoped Windows
ratio appearance ("looks good, nice job"). This is not acceptance of all banks,
P5.1.A completion, or broad Windows readiness. The upper standalone row remains
untouched for later discussion.

Latest automated evidence: all six full-profile bank stages plus the personal
view check exited 0. See the existing slice record for exact commands, resource
identities and hashes. Logs are local/ignored under
`.superpowers/sdd/2026-10-22-p5-1a-bank-baseline/`. These are prior-state results,
not evidence for the proposed features below.

## Requested next features and design status

The user wants two sequential features and requested a fresh-session prompt.
The approach below was proposed in chat; final slice approval is still pending.
Do not turn this handoff into approval to implement both immediately.

### Slice 1: extend the glyph-width outline

- Existing one-cell previews have a tight 1px pale cyan outline around the
  native 10×20px canvas.
- Add the same outline to native 20×20px two-cell previews, putting the outline
  at the outside edge of the 22×22px box. Preserve dimensions and spacing.
- Keep the guide separate from selected-glyph and keyboard-focus outlines.
- Define the guide colour once in CSS as preparation for later settings; no
  settings UI or persistence in this slice.
- Proposed scope is only the lower character-bank row, not chooser grids,
  personal-bank-manager previews, the upper row or artwork canvas.
- First confirm this short design/scope with the user. Implement and test only
  this slice after approval, then seek desktop feedback and acceptance.

### Slice 2: Settings controls, after slice 1 is tested

Proposed menu: **Settings → Character-bank outlines**, providing:

- **Show outlines** toggle;
- **Outline colour…** picker;
- **Reset colour** to pale cyan.

Recommended policy, not yet approved: application-level remembered preferences,
not document properties. They must not dirty artwork, enter Undo/Redo, change
editable files or affect exported PNG pixels. Keep focus/selection indicators
independent and visible when decorative guides are disabled. Before coding,
agree exact menu/dialog presentation, defaults, persistence, validation and
multi-window behavior. Inspect the existing preference/menu infrastructure;
do not resurrect legacy preferences wholesale. Escalate architecture or IPC
trust-boundary changes instead of silently expanding the slice.

## Reading and source entry points

- `AGENTS.md`
- `docs/superpowers/plans/2026-10-19-p5-1-ui-refinement-workflow.md`
- `docs/superpowers/plans/2026-10-20-p5-1a-compact-character-bank.md`
- Relevant P5 sections of `docs/architecture/project-spec.md`
- `docs/final-polish.md`
- `app/css/big5.css` (current guide applies only to bank canvases of width 10)
- `app/big5/character-bank-view.js`
- `test/electron/character-bank-view-tests.js`
- For slice 2: `app/menu.js`, `app/prefs.js` and their actual current consumers.

If slice 2 proves architectural, complete the additional required architectural
reading and spec/plan gates in `AGENTS.md`. P5.1.B menu/shortcut comparison is
separate and does not block this narrow Settings feature by itself.

## Verification and constraints

Use TDD and relevant final regression checks. Automated Electron runs must be
sequential on the isolated authenticated `scripts/headless-run.sh` display,
never the desktop. Focused view command:

`timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/character-banks-harness.js --view --config .local-corpus/moebius-experiment/default-uao-v1/config.json`

Six-stage bank matrix:

`npm run test:big5-banks -- --config .local-corpus/moebius-experiment/default-uao-v1/config.json`

The wrapper supplies the original small profile via `MOEB5_LOCAL_CONFIG`; bank
checks above deliberately use the explicit full UAO config. Keep existing local
resources; do not reacquire or redistribute ignored fonts/corpus. Verify actual
outline geometry/no clipping and unchanged glyph pixels, focus/selection and
interaction; settings later additionally require validation/persistence/window
and unchanged artwork/history/export checks. Xvfb evidence and native desktop
acceptance are distinct.

Preserve bytes/aliases, split colours, history/Undo/Redo, save/reopen, PNG,
fixed-cell geometry and accurate pointer coordinates. Respect active Plan mode.
No staging, commits, pushes or publication; preserve user work. One slice's
approval does not authorize the next or a whole-interface redesign.

**Next action:** read/recheck the above, inspect the current outline rule, and
confirm the short lower-row-only slice 1 design with the user before editing.
