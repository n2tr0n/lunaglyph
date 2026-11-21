# Draw upper-bar execution

## Approved scope and starting point

User directed moving from Select/Text to Draw and explicitly approved using
sidebar foreground/background for Split color's left half, retaining independent
right-half swatches. The coordinated v51 mockup remains the visual reference:
`[Half Block | glyph | Blink | Replace] │ [Colorize | fg. | bg.] │
[Split color | Right: fg. swatch bg. swatch]`.

Starting checkout: clean `p5.1.a`, user commit `6fbb07b` (unified picker), following
`eea8530` (Select/Text and bottom bank errors). The user owns staging and commits;
no Git writes are authorized. Preserve the unified picker and bottom error/status
work. Do not infer native desktop or cross-platform acceptance from a commit.

This is a bounded existing-flow integration, not a new document model or palette
feature. Working controls in this slice: exact rendered brush glyph/chooser,
Split color toggle, sidebar-left colours and indexed right-half swatches. The
Draw bank row and Freehand/Stamp selector are replaced by the compact bar with
existing click-once/drag-to-draw behaviour. Verify the route is no-loss against
current production, not obsolete historical Stamp descriptions. The subsequent
explicit overwrite decision below authorizes retiring the protective artist
Stamp mode; do not describe that approved loss as a no-loss replacement.

Half Block, Blink, Replace and Draw-specific Colorize integration remain pending,
clearly marked rather than dispatching unsupported artwork operations. Existing
standalone Colorize stays available. This does not implement split recolouring,
two-half Eyedropper sampling, bright backgrounds, new mappings or picker restyling.
Other bars and the later Move/Copy closeout remain separate slices.

## Contracts to preserve

- Native 10×20/20×20 glyph rendering in a 22px black surround, accurate per-cell
  preview, encoded identities, fixed-cell geometry, history and PNG output.
- Centred Draw groups, 58px minimum height, complete-group wrapping at narrow
  widths; existing non-Draw layouts unchanged.
- Split off uses uniform sidebar colours; Split on uses sidebar left and
  independently retained right. ASCII uses only left and disables right controls.
  Right palettes use existing two-column/eight-row order, 16 FG / 8 BG only.
- Capture immutable brush attributes before queued editing; later sidebar/right/
  glyph changes must not alter the captured stroke. Preserve stroke draining,
  one Undo, modal/selection/quarantine guards, epoch invalidation and disposal.
- Character shapes stay uniform. Selected-character Apply controls remain separate.
  Underlying strict Stamp commands are not an excuse for hidden old UI controls
  or production test hooks after the visible selector is removed.
- Reuse the real unified chooser, including Cancel, assignment and management;
  hiding Draw's bank strip must not hide or strand the chooser itself.

## Execution checklist

- [x] Read current panel/input/tool state, rollout and split-drawing contracts.
- [x] User approved the outstanding sidebar-left colour decision.
- [x] Assigned meaningful Draw integration to Sol/medium with exact scoped brief.
- [x] Focused regression RED before production changes.
- [x] Minimal production integration and real UI fixture migration.
- [x] Focused GREEN, independent review and relevant final matrix.
- [x] Record evidence and request scoped user desktop acceptance (acceptance pending).

Logs: `/tmp/opencode/draw-bar/`. Electron checks must use isolated authenticated
Xvfb through `scripts/headless-run.sh`, pinned software rendering and existing
local profile-v1/shipped resources. Do not use the user's desktop or acquire assets.
Focused invocation:
`timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/NAME.js`.
Coordinator owns the final aggregate and affected matrix. Existing separate
Fill/legacy-oracle, Settings swatch-border and standalone personal-view baseline
exclusions must be reported honestly, never weakened to make this slice green.

## Pre-implementation blocker — Stamp is not equivalent to Freehand

Sol's source trace found that current `stampEncoded` routes to `place`, whose
`app/big5/operations.js` occupied-cell and overflow checks refuse the edit.
`app/big5/stroke-edit.js` instead clears overlapping whole glyphs before painting
and skips no-fit targets. A Freehand single click is therefore not a no-loss
replacement for the artist-accessible protective Stamp mode. The historical
spaces-only distinction still applies despite removal of an older separate
Stamp-into-spaces control elsewhere in the UI.

No production/test edits or tests were performed by the implementer. The
sidebar-left Split color decision remains approved, but removing the Stamp
selector needs explicit user resolution of this discovered behaviour loss before
Draw implementation proceeds. Do not silently replace refusal with overwriting.

Resolved explicitly: after the behaviour difference was explained, the user said
**“yea, always overwrite.”** Both Draw clicks and drags may therefore use the
existing Freehand overwrite route; the separate protective Stamp selector is
removed intentionally. Preserve whole-character integrity, no-fit handling,
immutable stroke capture and complete-context Undo/Redo. Retaining strict Stamp
command-core tests is not a claim that the retired protective mode remains
artist-accessible. Implementation resumed with Sol/medium under this contract.

## Implementation and initial focused evidence (2026-11-03)

Production: new `app/big5/draw-bar-view.js`, integration in `panel.js`, guarded
chooser access in `character-bank-view.js`, and Draw-scoped CSS. The visible Stamp
selector and independent split-left selectors are removed; no hidden replacements
authorize a retired artist mode. Existing strict Stamp command/input tests remain
core coverage. Draw clicks and drags both use Freehand overwrite deliberately.

New production-process coverage and `test/electron/draw-controls.js` exercise the
visible glyph/chooser and indexed colour popups. Related fixtures now use the
visible Draw entry rather than hidden F labels or a retired mode selector. Layout
checks measured 58/58/90px heights at 1200/800/533px, complete-bar centring,
light/dark and 150% zoom. Preview pixels match placed split glyph pixels.

Implementer witnessed RED in `red.log`, `popup-red.log`, `blur-red.log` and
`bg-range-red.log`, then fourteen focused Electron checks exited 0. These cover
Draw, captured/gated controls, Freehand interaction/input/authentic, unified click
and strict Stamp input, personal interaction/authentic, Select/Text,
editing/toolbox and Eyedropper. Focused core: 34/34. Exact commands, source/test
hashes and per-run log hashes are in `/tmp/opencode/draw-bar/verification.json`.
These initial results precede the review correction below, not final evidence
for a later source state.

The split interaction harness still reaches the documented Fill oracle failure
`0 !== 4` (`split.log`); the assertion is retained. This does not mark the full
split suite green. A controlled-preview fixture initially gated its own tool
admission; it was corrected to establish the ordinary starting brush before the
gate. An Eyedropper invocation initially supplied an unsupported stage flag;
the corrected supported invocation passed. Both initial failures are disclosed
in the implementer's manifest, not concealed or solved by longer timeouts.

Coordinator independently ran the shipped Draw process test (`draw-coordinator.log`)
and public core (`public-coordinator.log`), both exit 0 before the correction pass.
Source/test/config identities matched the initial manifest. Both configured
resources validate through `loadLocalConfig`: profile fingerprints
`c7ae48e7…` (shipped) and `d56bae3c…` (local profile-v1), font SHA-256
`fe952e55…`. Mapping profile fingerprints are semantic identities, not raw JSON
file SHA-256; final manifests distinguish those identities.

## Independent review and scoped correction

Independent Sol/medium reviewed production and fixture migrations, including
popup/modal/controller ownership, resource disposal, capture/drain, and the
explicitly approved Stamp retirement. Findings:

- **Important:** Draw preview rejection was silently reduced to `?`, with no
  bottom warning or explanatory accessibility/tooltip state. An isolated panel
  fault probe confirmed it. Correct with current-generation/disposal-guarded
  bottom feedback and truthful preview-failure explanation, preserving the brush
  identity and drawing route. Do not treat a preview failure as unsupported input.
- **Minor:** the migrated no-fit Draw test retained the diagnostic and exact
  state/history assertions, but unnecessarily removed notification viewport and
  hit-test visibility checks. Restore those checks for `FREEHAND_NO_FIT`.

Coordinator verified both findings against the delta and assigned a narrow
correction pass to the original Sol/medium implementer. Aggregate and affected
matrix results on the initial state are intermediate; affected checks must be
rerun for the corrected source. User desktop acceptance is still pending.

The coordinator aggregate started before the correction pass exited 0
(`aggregate-coordinator.log`): configured core 1086/1086 plus all configured
Electron and authentic-workflow stages. It is intermediate evidence; the corrected
Draw preview path and restored no-fit assertions still require their focused
verification and final tested-state identity record.

Additional coordinator matrix also exited 0 for all nine commands: Lines,
Rectangles, Ellipses, standalone Colorize interaction/authentic, artist
ordinary/split/comparison and notifications. Exact invocations and results are
in `/tmp/opencode/draw-bar/affected-results.json`, with individual
`*-coordinator.log` files. This matrix ran alongside the correction work; retain
it as intermediate evidence and pin/rerun checks affected by the final delta.

## Review resolution and final tested state

Both findings are resolved. Current preview rejection now publishes a bottom
warning and gives the well a crossed unavailable marker with explanatory tooltip
and accessibility text. It preserves actual brush identity, editing and history;
new requests clear the failure presentation. Obsolete requests, tool/document
retirement and disposal suppress ghost warnings. This has explicit fault-injected
RED/GREEN (`review-preview-red.log`, `review-preview-green.log`). Restored no-fit
geometry/viewport/hit-test assertions pass against `FREEHAND_NO_FIT`.

The independent Sol reviewer inspected the correction delta and matched 17
source/resource/log hashes, resolving both findings with no new coupled issue.
This was scoped read-only correction review, not a separate full-suite rerun.
Coordinator inspected the changes and independently verified the corrected state:

| Check | Result / local log |
| --- | --- |
| `npm run test:big5-all` | Exit 0; configured core 1086/1086 plus complete Electron and authentic-workflow stages; `aggregate-final.log` |
| Draw preview feedback process test | Exit 0; current failure, unchanged brush/artwork, successful recovery and obsolete request/tool/document/disposal suppression; `preview-final.log` |
| Draw production process test (shipped resources) | Exit 0; exact preview/output, sidebar-left/right palettes, always-overwrite click/drag, modal ownership, Undo/Redo and 58/58/90px centred layouts; `draw-final-coordinator.log` |
| Split harness `--draw-controls` | Exit 0; gated immutable gestures, strict command ingress, stale preview and resource guards; `controls-final-coordinator.log` |
| Split harness `--authentic` | Exit 0; exact split state/history, genuine Close/reopen cycles, continued editing and PNG equality with source hashes preserved; `split-authentic-final-coordinator.log` |

The four focused commands use the documented 120-second headless invocation with
`draw-preview-feedback-process-tests.js`, `draw-bar-process-tests.js`, or
`split-drawing-harness.js --draw-controls|--authentic`. Exact commands and exits
are also in `/tmp/opencode/draw-bar/corrected-focused-results.json`.
`git diff --check` passes. Public core ran before the review correction:
1085 pass, one existing optional skip, zero failures (`public-coordinator.log`);
the final configured core above is fresh for corrected production.

Final production changes: `app/big5/{draw-bar-view,panel,character-bank-view}.js`
and `app/css/big5.css`. Added Draw process/control/preview-feedback fixtures and
migrated affected chooser/tool, click, split, personal, toolbox, Eyedropper and
artist fixtures. Full implementer command/source/log records remain in
`verification.json` and `review-verification.json`; coordinator final file,
resource and log identity snapshot is `final-verification.json` in the same local
log directory. No staging, commits or pushes were performed.

Known split-interaction Fill failure remains a separate explicit baseline
exclusion; it is not fixed or described as green by the independent passing
`--draw-controls` route. The other documented legacy Fill/Settings/personal-view
exclusions are not resolved by this Draw slice. No native desktop, Windows/macOS,
IME or BBS fidelity claim follows from Xvfb verification.

## Scoped desktop acceptance requested

Launch normally with the existing local configuration and try:

1. Draw's compact centred bar, glyph chooser/Cancel/Manage, and narrow wrapping.
2. A click over existing artwork, then a drag: both should overwrite; Undo/Redo
   should recover each complete gesture.
3. Split color with sidebar-left and independent right colours; ASCII should
   disable right controls. Change colours and confirm the preview matches output.
4. Save/reopen editable work, continue drawing and export PNG. Switch other tools
   and return; ensure their unmigrated bars and the bottom status/errors remain
   usable.

Half Block, Blink, Replace and Draw-specific Colorize remain visibly pending;
standalone Colorize still works. Do not begin Line or another bar before scoped
user acceptance and authorization for that next slice.

## User acceptance

The user subsequently said “accepted” and raised standalone Colorize removal as
a possible next step. Record scoped Draw acceptance separately from automated
verification; no detailed native test receipts or Windows/macOS acceptance are
inferred. Colorize removal is a proposal under discussion, not an authorized
deletion: the Draw Colorize controls are still deferred, and the existing backlog
conditions replacement/recolouring/sampling before full standalone retirement.
