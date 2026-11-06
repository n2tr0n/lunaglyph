# P5.1.A upper-bars rollout checklist

Status: lightweight rollout proposal for user review. This is not authorization
to change production code or implement every deferred feature. Work remains one
separately approved bar/control-group slice at a time, with tests and user
acceptance between slices. No staging, commits or pushes by the agent.

## Baseline and references

- Visual reference: `.superpowers/brainstorm/984298-1793567124/content/upper-bars-v51.html`.
- Decisions, limitations and closeout details:
  [upper-bars design notes](2026-11-01-upper-bars-design-notes.md).
- Follow `AGENTS.md`, the [P5.1 workflow](2026-10-19-p5-1-ui-refinement-workflow.md),
  [project specification](../../architecture/project-spec.md) and
  [P5 backlog](../../final-polish.md). Original Moebius remains a read-only guide.
- Last checked: branch `p5.1.a`, HEAD `aa1585a` (user-created mockup commit).
  There are later unstaged documentation/mockup changes, including the recorded
  deletion/iteration rename of tracked v22 and current untracked v51. Recheck Git
  status/log before implementation; preserve user work and earlier snapshots.

## Shared visual contract

- Keep the accepted bottom status bar unchanged.
- Reuse existing app glyph rendering, original bank arrows and Roboto bank
  numerals; no system-text substitutes for actual glyph previews.
- Muted typography, neutral borders, restrained pressed-state fills, centred
  groups and evenly spaced external separators. No yellow-filled buttons.
- Short yellow underlines mean **development/integration pending**, not on/off.
  Keep normal pressed-state styling separate. This convention does not require
  blanket disabling of unfinished controls; harmless illustrative toggles may be
  shown, but must not dispatch unsupported artwork operations or imply a feature
  has changed artwork. Existing modal/document/selection safety guards remain.
- Single-cell glyphs retain their actual width inside a two-cell black surround.
  Flat 22px square colour/glyph wells; preserve fixed-cell geometry.
- Draw/Line/Rectangle/Ellipse share the proposed control arrangement:
  **[Half Block | glyph | Blink | Replace] │ [Colorize | fg. | bg.] │
  [Split color | Right: fg. swatch bg. swatch]**.
- fg./bg. remain visible but greyed/disabled when Colorize is off; right-colour
  controls do the same when Split color is off. Retain values across toggles.
  Right-half controls remain unavailable for one-cell characters.
- Right-colour palettes use the sidebar's two-column/eight-row Moebius/EGA order;
  current 16-FG / 8-BG limits remain. No bright-background feature is implied.
- Select/Text retains its quick bank, F-key labels left of glyphs and actual bank
  paging. Superseding approved unified-picker follow-up removes the toolbar
  dropdown, moves its choices into the picker and centres F-key glyphs plus paging.
- Fill/Eyedropper readouts use **Code: value**, **Foreground: value** and
  **Background: value**, matching label/value font, size and colour. Code means
  hexadecimal encoded bytes, without a displayed `0x` prefix.
- Eyedropper's proposed split sample is shown in the glyph and two-tone left/right
  colour wells, not a separate Split badge. Two-half readout/sampling is still
  later feature work; never simulate real sample data as though it were acquired.
- Current unwrapped mockup heights: Select/Text and the four drawing bars 58px;
  Fill/Eyedropper 48px. Preserve this provisional reference unless the user changes
  it during slice review. Narrow layouts may wrap and grow rather than clip.

## Proposed order — confirm before starting

The user selected Select/Text as the first production slice and approved working
in the existing checkout. Its [execution record](2026-11-01-select-text-rollout-execution.md)
tracks implementation, verification and acceptance. Select/Text and its bottom
bank-error follow-up were explicitly accepted on 2026-11-02; the user directed
moving to the next bar, Draw. Remaining order stays proposed:

Subsequent user steering pauses Draw for the separately approved unified picker
collection menu and re-centred Select/Text glyph/paging group. The toolbar
dropdown is removed, not resized; its choices join the existing picker script
selector. Picker aesthetics are deferred. See the
[functional follow-up](2026-11-01-upper-bars-design-notes.md#approved-functional-follow-up--unified-picker-collection-menu-2026-11-02).

| Order | Slice | Boundary |
| --- | --- | --- |
| 1 | Select/Text and its necessary chooser-entry cleanup | Bank layout/paging; coordinate Choose character removal and Manage banks relocation without losing empty-bank chooser access. Do not restyle all tools incidentally. |
| 2 | Draw | Shared-bar presentation; wire only scoped, understood existing behaviour. Track pending glyph/mode/colour integration honestly. Remove the Stamp toggle only with an approved no-loss routing decision. |
| 3 | Line | Apply the established presentation to Line alone; preserve working character/colour line behaviour. Do not infer new line algorithms from shared buttons. |
| 4 | Rectangle | Same presentation; retain sidebar right-click Outline/Filled state, visual indication and corner-based geometry. |
| 5 | Ellipse | Same presentation; retain sidebar right-click style state and accepted centre-out geometry. |
| 6 | Fill | Readout typography, square colour wells and hex display only; accepted Fill algorithm stays closed. |
| 7 | Eyedropper | Compact readout/layout using truthful available samples; mark two-half expansion pending until its later functional slice. |
| 8 | UI-pass closeout | Resolve the five required items below and final cross-bar presentation checks. |

For every row:

- [ ] Inspect the exact current production flow and pin the smallest change in a
  short chat design. Get scoped approval before editing production.
- [ ] Identify existing behaviour, deferred controls and any missing replacement
  access; surface conflicts instead of silently removing working functions.
- [ ] Pin exact focused tests/resources for that slice, add failing coverage for
  changed behaviour, implement minimally, and rerun affected checks.
- [ ] Review shared-state, focus/modal, selection, pointer-coordinate, history,
  save/reopen and PNG effects. Run a scoped independent review for meaningful
  product/integration changes, following project delegation rules.
- [ ] Get user acceptance for that slice. Record files, commands/results,
  limitations and acceptance separately; do not advance on automated proof alone.

## Source and verification map

Read before each relevant slice; this is a map, not permission for broad edits:

- `app/big5/panel.js`: toolbar construction, visibility, tool transitions and
  colour-state ownership; `app/css/big5.css`: shared/current tool styling.
- `app/big5/character-bank-view.js` and `personal-bank-manager.js`: bank navigation,
  chooser access, personal-bank management and modal/focus behaviour.
- `app/big5/toolbox-view.js`, `tool-state.js`, `input.js`: sidebar state and actual
  tool/input routing. Behaviour changes here require scoped design/testing.
- `app/html/document.html`: host structure; do not revive hidden legacy panels.
- Pure/public baseline: `env -u MOEB5_LOCAL_CONFIG npm run test:big5`.
- Configured core: `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5`.
- Existing broad core/Electron/workflow entry point: `npm run test:big5-all`.
  Add the relevant focused bank/colour/tool checks; that aggregate does not cover
  every subsystem. Verify actual scripts and stage arguments before pinning a slice.
- Relevant existing scripts include `test:big5-banks`, `test:big5-freehand`,
  `test:big5-freehand-input`, `test:big5-freehand-authentic`, `test:big5-colorize`,
  `test:big5-colorize-authentic` and `test:big5-selection`. Electron commands use
  `scripts/headless-run.sh` with pinned software rendering, never the desktop.
- Carry the known baseline exceptions from the handoff; diagnose new failures,
  never relax assertions or describe an unchanged failing aggregate as green.
- At slice acceptance, cover dark/light, 1200/800/533 effective-width examples,
  high zoom, keyboard focus, disabled/modal states and clipping as relevant.
  Linux headless proof is not native desktop or Windows/macOS acceptance.

## Required sprint closeout

These items must be explicitly resolved and reviewed before closing the UI pass;
mockup presence alone is not completion. If production work remains, report it
open rather than claiming sprint completion or silently deferring it.

Closeout implementation is verified and independently reviewed; see the
[2026-11-05 execution record](2026-11-05-upper-bars-closeout-execution.md) for the
15-command final matrix, scoped evidence reuse and acceptance records. Checked
rows resolve implementation/review, with scoped whole-pass user acceptance now
recorded: on 2026-11-05 the user replied “looks good; accepted” after the final
closeout summary. Deferred features remain separately gated.

- [x] Manage banks lives in the chooser; empty-bank access is retained.
- [x] Choose character buttons removed; F-key-label chooser access retained.
- [x] Move/Copy retains the previous tool's upper bar without placement buttons;
  artwork preview and placement/cancel interactions remain intact.
- [x] Eyedropper has the agreed compact, bank-free readout; distinguish the UI
  delivery from pending two-half sampling/readout functionality.
- [x] Code labels omit `0x`; hexadecimal byte meaning is documented.
- [x] Cross-bar layout/state review and scoped user acceptance recorded.
- [x] Deferred feature notes and later-P5 tasks match what remains yellow.

Cross-bar automated layout/state review and independent review are complete;
existing individual-bar acceptance remains intact. The user accepted the Move/Copy
closeout and whole coordinated UI pass. This is not per-case desktop attestation,
broader P5 completion, platform/BBS proof, or authorization to wire deferred
controls or retire Colorize.

## Later functional work — not part of cosmetic rollout

Keep separate designs/tasks for Half Block, Blink, Replace and each tool's pending
mode integration. Reuse existing Colorize/FG/BG and chooser code where valid,
without equating reuse with completed integration. Shared buttons do not establish
half-block/blink/replacement/split algorithms for shapes.

Already scheduled later P5, after this UI pass: split-colour Colorize, two-half
Eyedropper sampling, then full retirement of standalone Colorize (sidebar entry,
old bar, redundant Apply colours workflow and obsolete tool-specific code).
Do not retire the working tool before replacements are implemented and verified;
keep shared painting and shape functionality. Its absence in the mockup is not
authorization for premature production deletion.

## Immediate next action

Finish verification and scoped acceptance of the unified picker follow-up, then
agree Draw's short production integration brief and implement Draw alone.
The user subsequently committed the unified picker as `6fbb07b`, directed Draw,
and approved sidebar-left Split color; the [Draw execution record](2026-11-02-draw-bar-execution.md)
tracks this active bounded slice. Do not migrate the other drawing bars with it.
Select/Text acceptance is recorded in its execution record. The user explicitly
approved dropping Select/Text's sampled-colour/Apply controls without preserving
or relocating them until retirement. No wholesale upper-bar rewrite.
