# UI style conventions — incremental adoption

Status: agreed visual direction; compact Fill presentation implementation is
recorded in the [Fill presentation execution record](../superpowers/plans/2026-11-04-fill-presentation-execution.md).
Independent scoped review is complete; the user accepted the scoped Fill presentation.

Use the established character-bank/selector presentation as the starting point
for new tool contexts. These are reusable roles and conventions, not approval to
restyle every existing UI layer or apply one font size indiscriminately.

## Values and labels

- Prominent tool readout values use the existing bundled **Roboto Regular** face,
  regular weight, **14px** size, only slightly larger than the 12px captions.
  This historical general direction is explicitly superseded for Fill: its labels
  and values both use 12px and identical theme ink, as specified below.
  Original bank-number controls remain 20px outside the separately scoped
  Select/Text refinement below.
- Supporting labels use subdued **12px Roboto Regular**, enlarged from the
  original 10px treatment after user feedback.
- Align related values, labels and previews consistently; center the complete
  tool-context group within the toolbar area above artwork, excluding sidebar
  and right preview column.
- Keep read-only values visually distinct from editable controls. A preview must
  not imply a button or steal keyboard focus.
- In the compact inspector, each field is one inline group: **caption, value,
  preview**. Align captions and values on a shared text baseline, with previews
  vertically centered beside the text. Keep the complete row vertically centered
  and center its visible extent without asymmetric trailing spacing.
- Captions end in a colon. Fill's complete Code/value/glyph group has **48px**
  separation before Foreground; the two colour groups retain a **24px** gap.
  The glyph stays after the code value, not before the caption.

The existing `MoeB5ius Bank Numerals` CSS font face refers to the screened local
Roboto asset; reuse it without downloading, renaming or substituting a new face.
This changes UI text only, not the artwork rendering font or mapping profile.

## Character and colour previews

- Use native fixed-grid renderer output for glyphs: **10×20** for one-cell ASCII,
  **20×20** for two-cell Big5-family units. Never substitute browser text layout.
- Center previews inside **22×22** black surrounds, matching the bank style.
- Reuse the **1px glyph guide**, pale cyan by default and configurable through
  **Edit → Settings…**, using its checkbox and indented colour-button row. It is a geometry guide, not a selected or keyboard-focus
  indicator; these interactive states and colour-swatch borders remain separate.
  Glyph guides are hidden by default; valid saved visibility choices take precedence.
- Character previews reflect actual document attributes, including both halves
  of split-colour units. Foreground/background swatches reflect the physical half
  being inspected. Black swatches still need a visible boundary.
- Async previews must clear stale results and preserve exact encoded identities;
  visual styling must not normalize byte aliases or change artwork pixels.

## Compact tool contexts

- **48px** is the initial compact toolbar height, matching original Moebius.
- Apply it to **Fill only** in this slice. Other tools retain their current height
  until their controls are reorganized and individually reviewed.
- Height changes reclaim viewport space, not change zoom, grid dimensions,
  artwork occupancy or export geometry. Pointer mapping must use current bounds.
- Errors, diagnostics and modal recovery must remain reachable at compact sizes.
- Show bank-save errors and Retry/Discard in the bottom error area, not as extra
  upper-toolbar rows. Routine bank-navigation saving stays quiet. Unresolved
  bank changes must remain recoverable after transient errors are dismissed or
  expire; dismissing a notification is not discarding the pending change.
- Use shared style properties/roles for incremental reuse rather than copying
  independent magic values into each future tool. Do not force global adoption
  as part of a narrow tool refinement.

### Current shared style properties

`app/css/big5.css` declares the reusable tool-context roles below. They currently
style Fill only; declarations are not permission for blanket adoption elsewhere.

| Property | Initial value / role |
| --- | --- |
| `--big5-tool-value-font` | Existing `MoeB5ius Bank Numerals` Roboto face |
| `--big5-tool-value-size` | 12px in Fill's compact readout; future tool roles remain individually scoped |
| `--big5-tool-label-size` | 12px |
| `--big5-tool-label-color` | Theme-appropriate subdued ink for the Fill readout |
| `--big5-tool-guide-color` | Pale cyan `#b0e8ff` |
| `--big5-glyph-guide-color` | App-wide glyph-preview border colour; defaults to `#b0e8ff` |
| `--big5-glyph-guide-width` | Glyph-preview border width; defaults to `0px` (hidden), `1px` when enabled |
| `--big5-tool-preview-size` | 22px |
| `--big5-tool-compact-height` | 48px |
| `--big5-tool-group-gap` | 24px |
| `--big5-tool-code-group-gap` | 48px |
| `--big5-tool-value-gap` | 6px |

Cross-tab top-bar sameness is explicitly tracked in [P5 final polish](../final-polish.md).
Final global enforcement, including consistent typography, centering, spacing,
preview treatment and height, follows later tool migration. This document makes
no release, platform-readiness, asset-bundling or publication claim.

## Select/Text upper-bar refinement

The coordinated upper-bars mockup supersedes earlier presentation choices only
as each bar is migrated. The first production slice applies compact styling to
Select/Text, not globally:

- Minimum 58px toolbar, centred bank selector / twelve F-label-glyph pairs /
  paging. Wrap complete pairs/groups at narrow widths; toolbar height follows
  actual content without changing artwork cell dimensions or PNG geometry.
- F-key labels stay to the left of actual native-size glyph previews in 22px
  black surrounds. They open the chooser even for empty slots; an empty glyph
  itself remains unavailable for drawing/typing.
- Existing local Roboto page numerals use 18px here; other tool contexts retain
  their existing 20px paging. Original arrow assets and editable page entry stay.
- The toolbar has no collection dropdown: its choices are unified with the
  character picker's script menu. Keep the remaining quick glyph bank and paging
  centred together, without a reserved selector gap. Picker styling is deferred.
  Light-theme labels and paging use dark ink rather than translucent white.
  The unified menu uses one All characters option and retains Other characters,
  which is not redundant with the drawing/script collections. See the
  [approved follow-up](../superpowers/plans/2026-11-01-upper-bars-design-notes.md#approved-functional-follow-up--unified-picker-collection-menu-2026-11-02).
- Move/Copy retains the current tool's upper bar and state, without placement
  buttons. Existing artwork preview, click/Enter placement and Escape paths remain
  unchanged; Escape retains each active tool's existing return-tool precedence.
  See the [closeout execution record](../superpowers/plans/2026-11-05-upper-bars-closeout-execution.md)
  for verification and the separate whole-pass acceptance gate.
- Remove Choose character buttons; the shared chooser owns Manage banks. Opening
  management closes the browsing chooser first; assignment chooser hides that
  entry to avoid recursive management. Existing artwork/modal guards remain.
- At the user's direction, Select/Text no longer shows sampled colours or Apply
  colours; there is no temporary relocation. This does not remove shared colour
  operations. Standalone Colorize retirement is separately scoped below.
- Bottom status, Fill's compact rendering, other tool layouts and deferred
  drawing modes are outside this slice. The user accepted Select/Text and the
  bottom bank-error follow-up on 2026-11-02; Windows/macOS validation remains pending.

Details and evidence: [Select/Text execution record](../superpowers/plans/2026-11-01-select-text-rollout-execution.md).

## Approved character-selector and bank-manager refinement (2026-11-17)

Implementation/verification status lives in the
[execution record](../superpowers/plans/2026-11-17-character-selector-execution.md);
the accepted mockup is design approval, not final desktop acceptance.

- A compact selector and separate Manage banks screen, not an integrated slot editor.
- Bank and Type controls, existing catalogue/script access and 96-entry paging.
  Type filtering never renumbers sparse personal-bank F slots or normalizes aliases.
- Native 10×20 / 20×20 CSS-pixel glyphs, including the hover/focus preview pane.
  Fixed-size grid cells; no enlarged glyphs or browser text replacements.
- Right-click and keyboard-equivalent favourite toggling. Favourite tiles and preview
  use presentation-only inversion; blue selection remains independent. No star-button
  column, repetitive explanatory text or ubiquitous descriptive tooltips.
- Immediate left-click character choice; assignment clicks affect the captured target
  slot only. Keep exact-byte readout, accessible labels and real validation/errors.
- Manager bank navigation on the left, name/actions and twelve F slots on the right;
  Favourites is a visual collection. Keep immediate saving, confirmation, recovery
  feedback and existing nested modal/keyboard ownership safeguards.
- Scope styles to the two screens, supporting dark/light themes and reachable controls
  at narrow widths/150% zoom. Do not change the accepted upper-bar glyph strip.

These scoped rules supersede the earlier single combined collection-menu presentation
for this approved slice only. No curated set, font/profile, renderer-baseline, artwork
operation, editable format, BBS or platform guarantee is added.

## Draw upper-bar refinement

Draw adopts the coordinated three-group bar at 58px minimum, centred in the
actual toolbar with narrow wrapping. It replaces the visible F-bank/paging and
Freehand/Stamp selector in Draw only. The real renderer-backed glyph button opens
the unified picker, including Cancel and bank management. Other bars retain
their current layouts until individually migrated.

The user explicitly chose always-overwrite clicks and drags. Split color uses
sidebar foreground/background for the left half and independent right swatches;
ASCII disables the unused right controls. Right indexed palettes retain the
sidebar order and 16-foreground/8-background limits. Flat 22px swatches and a
22px black glyph surround retain native one-/two-cell preview widths.

Replace remains pending, with a short yellow underline and explanatory tooltip,
not a yellow pressed fill or unsupported artwork operation. Draw Half Block is
enabled as described below; its later shape follow-up is described separately below.
Draw Blink is enabled as a mutually exclusive mode with `aria-pressed` and a
left-apply/right-remove tooltip. It retains the same compact bar/wrapping. Split
and Right controls are inactive without changing their stored values; FG/BG
channel controls remain inactive outside Colorize. Shape Blink uses the same
mode presentation, with separate verification/acceptance tracked below.
Scoped Draw-only Blink has automated verification, independent review and
user-reported Linux desktop acceptance (2026-11-10); see the
[execution ledger](../superpowers/plans/2026-11-10-draw-blink-execution.md) for
evidence limits and unchanged baseline failures. This does not approve shape
Blink or cross-platform/BBS behavior.
Draw Colorize now uses the existing connected Colorize / fg. / bg. controls:
Split off paints crossed physical cells with sidebar colours; Split on recolours
the existing character from either half, sidebar-left and independent Right.
One-cell characters use sidebar colours only. Right controls in split Colorize
remain available regardless of selected drawing-glyph width. Unchecked channels
stay untouched; both unchecked means no edit or history entry. Turning Colorize
off restores the remembered character-drawing mode, retaining colour settings.
Standalone Colorize is removed in the separately approved retirement slice below.
Line, Rectangle and Ellipse now share
Draw's transient Split/Right FG/BG settings in Character and Colorize modes.
Character mode uses uniform sidebar colours when Split is off and physical
left/sidebar, right/Right colours when on; ASCII uses sidebar colours. Shape
Colorize with Split off applies enabled channels uniformly to each touched
character; with Split on it uses physical left/sidebar and right/Right colours,
even if the outline touches only one half. Disabled channels are preserved; both
disabled means no edit/history. It retains the physical-cell shape path, expanding
touched owners to full characters (including a partner outside the outline), with
unchanged geometry. Setting changes cancel pending shape previews. Draw's
Split-off physical-cell Colorize, accepted Eyedropper readout/
Fill-plus cursor/two-half sampling, and the existing layout remain unchanged.
Replace remains pending in Draw and the three shape bars. Half Block's later
shape integration is documented separately below; it was not part of shape Split.
Implementation, independent review and scoped Linux automated verification are
complete; the user accepted this scoped workflow on 2026-11-10. Two separately run baseline Fill
failures remain documented. See the
[shape Split execution record](../superpowers/plans/2026-11-09-shape-split-execution.md).
See the
[Draw Colorize execution record](../superpowers/plans/2026-11-05-draw-colorize-execution.md)
for verification and separate desktop-acceptance status.
Preview errors belong in the bottom error area, with a truthful accessible
preview-failure state. Capture, stale-result and modal guards are functional
requirements, not cosmetic options. The upper-bars presentation is accepted;
the new Draw Colorize interaction has its own pending desktop acceptance.

Evidence: [Draw execution record](../superpowers/plans/2026-11-02-draw-bar-execution.md).

## Line upper-bar refinement

Line uses the same centred three-group presentation and 58px minimum height,
wrapping whole groups at narrow widths. The rendered glyph button opens the
unified chooser instead of showing Line's full bank. Its Colorize toggle and
fg./bg. buttons are functional: a click recolours the whole character under the
mouse; a drag recolours whole characters touched by the existing physical-cell
line path. Channel choices persist when Colorize is
off, while its channel buttons are disabled. Neither mode changes encoded bytes
through colour painting. Replace remains disabled with a pending-integration marker;
Line Half Block and Blink are described below. Line Split/Right controls are implemented as
described above; scoped automated verification is complete and the user accepted
the shape Split workflow on 2026-11-10.
The old Line selected-unit Apply controls are intentionally removed
with user approval; this does not restore a selected-unit Apply operation.

Draw's described Colorize behaviour remains unchanged.
Line verification and acceptance are tracked separately in the
[Line execution record](../superpowers/plans/2026-11-03-line-bar-execution.md).

## Ellipse upper-bar refinement

Ellipse reuses the centred three-group drawing bar at 58px minimum height, with
whole-group narrow wrapping and the renderer-backed exact-byte chooser. Colorize
and fg./bg. use the existing physical-cell path with whole-owner recolouring;
channel choices persist
while Colorize is off, and neither channel means no edit. Replace stays disabled
and marked pending. Ellipse Half Block and Blink are described below. Ellipse Split/Right controls are
implemented and automatically verified as described above; the user accepted
the shape Split workflow on 2026-11-10.

The full bank and upper mode/style dropdowns are no longer shown. Sidebar
right-click Outline/Filled, its style indication/tooltip and **centre-out geometry**
remain unchanged. The user explicitly approved retiring Ellipse's sampled
selected-character Apply controls, including independent two-half Apply; this
gesture-based Colorize does not restore selected-character Apply. Shared colour operations
remain. Preview errors stay at the bottom, with stale-result and lifecycle
guards preserved. Verification and desktop acceptance are recorded separately in
the [Ellipse execution record](../superpowers/plans/2026-11-03-ellipse-bar-execution.md).

## Standalone Colorize and Apply colours retirement

The standalone sidebar Colorize entry and its old channel controls/routes are
removed. Use Draw → Colorize or a shape's Colorize toggle. All four bars retain
one shared FG/BG mask, initially FG on / BG off, retained across tool switches
and reset on successful document activation. Control changes retain the existing
stroke-drain and stale-intent guards. Targeting, Split/Right colours, bright-BG/
Blink rules, Eyedropper return, history and rendering are not redesigned.

Slice 2 removes the independent Apply colours form/handler, selected-unit refresh
state and exclusive CSS, not the core `colors` operation. Use retained Draw/shape
Colorize with sidebar colours and Split/Right settings; there is no replacement
Apply alias. See the [slice-2 execution record](../superpowers/plans/2026-11-15-apply-colours-retirement-execution.md)
for completed automation/independent review and separately reported scoped Linux
desktop acceptance on 2026-11-15 (“accepted”). The
[slice-1 record](../superpowers/plans/2026-11-14-standalone-colorize-retirement-execution.md)
retains its automated evidence and user-reported scoped Linux acceptance. Earlier
per-bar statements about retaining standalone Colorize describe their original
scope, not its availability after this retirement.

## Draw Half Block mode

Half Block is a mutually exclusive Draw mode with `aria-pressed`, the existing
compact/wrapped bar and a left-FG/right-BG tooltip. Glyph, Split/Right and Colorize
channel controls become inactive without changing remembered values. Sidebar
colours stay active. Missing active-profile half/full blocks disable this mode;
no substitute profile or CP437 brush is used.

The view-only footprint uses actual visible-phase glyph previews for at most one
20×20 pair, never artwork-render request revisions. Mark the physical10×10 target;
amber hatching identifies each approximated quarter and red identifies refusal.
A readable live status explains exact/no-op, requested→actual approximation and
safe skip reasons, including gray8→black0. All overlays have `pointer-events:none`,
stay out of layout and I/O, retire stale async work, and do not restart Blink.
See the [execution ledger](../superpowers/plans/2026-11-11-half-block-execution.md)
for automated/review progress, baseline failures and separate artist acceptance.

## Shape Half Block mode

Line, Rectangle and Ellipse enable Half Block as an exclusive `aria-pressed` mode,
using the existing compact groups and wrapping. Its tooltip identifies left-FG/
right-BG painting on10×10 halves. Active Half Block toggles back to Character.
Glyph, Split/Right and Colorize channel controls are inactive without losing values;
Outline/Filled styles and sidebar colours remain available. Missing half/full
repertoire disables the control with an active-profile explanation.

The render-only shape slot presents a complete actual-result candidate in static
visible phase, including visually unchanged candidates, without restarting Blink
cadence. Candidate pixels and feedback share a version; one bounded overlay canvas
marks approximated/skipped quarters, with a fixed readable live status that never
intercepts input or changes layout. Idle hover uses the bounded singleton pair
preview, not artwork rendering. Final combined approximation/skip counts describe
the completed shape, not obsolete intermediate candidates. Nothing enters saved
state, clipboard, PNG or history diagnostics. Whole-candidate cancellation and
one-step release history remain distinct from Draw's safe-prefix behavior.

Automated verification and independent correction review are complete. Early Linux
artist feedback was “works great”; the user subsequently reported “all test ok” for
the final normal-launch Linux checklist (including real Ctrl+S/Z). This is scoped
user-reported acceptance. Status and known Fill failures are recorded in the
[shape Half Block ledger](../superpowers/plans/2026-11-12-half-block-shapes-execution.md),
not inferred from early feedback or headless automation.

## Shape Blink mode

Line/Rectangle/Ellipse Blink buttons use `aria-pressed` and a left-apply/right-remove
physical-cell tooltip, without pending styling. Blink, Character and Colorize are
exclusive; toggling Blink off returns to Character. Keep the existing compact
bar, glyph preview, sidebar shape style and narrow wrapping. Split/Right and
FG/BG-mask values persist but their controls are inactive during Blink.

Blink uses width-one shape paths without whole-owner expansion, preserving bytes
and colours. Held candidates replace the preceding endpoint preview; cancellation
discards all candidate work, and one completed changed shape is one Undo. Both
artwork phases use the existing renderer/clock; no timer or background-intensity
model is added. The glyph button remains available for the existing chooser;
opening it cancels pending input rather than applying a different brush to Blink.

See the [Shape Blink execution ledger](../superpowers/plans/2026-11-10-shape-blink-execution.md)
for automated/review evidence and separately recorded user-reported Linux desktop
acceptance (2026-11-10: “confirmed all good”). Draw's prior scoped acceptance was
not used as evidence for these gestures; platform/BBS/release approval remains separate.

## Fill readout presentation

Fill retains its read-only hover fields and native glyph preview. Its captions
and values use the existing Roboto Regular face at **12px** and exactly the same
subdued, theme-appropriate ink. Code displays the exact encoded bytes
as uppercase hexadecimal with no `0x` prefix (for example `41`, `A262`, `A2CC`);
its accessible title explains that these are encoded bytes, not a Unicode code
point. Foreground/background continue to report the physical cell under the
pointer. Native 10×20/20×20 glyph rendering, split-half attributes, the flat
square 22px wells, 48px Code-to-Foreground group spacing, 24px colour-group
spacing and 6px internal gaps remain unchanged. Whole fields wrap when constrained;
the existing panel resize observer propagates Fill's measured height to viewport
sizing, retaining a 58px minimum and restoring compact height when widened.
The dedicated wrapped-layout check covers the minimum window at 150% zoom,
including toolbar/viewport/status-strip boundaries. The scoped implementation and test limits are recorded
in the [Fill presentation execution record](../superpowers/plans/2026-11-04-fill-presentation-execution.md).

## Eyedropper presentation

The approved readout uses the existing three groups, **12px** typography, **58px**
minimum toolbar height and whole-group wrapping. Hovering either half reports the
whole character's original uppercase encoded hex bytes without a prefix, native
glyph with both halves' actual attributes, and physical left/right FG/BG values.
Unequal channels show `left / right` with a flat, vertically divided **22px** well;
equal channels show one number and one colour. There is no Split badge. With no
valid hover, values are em dashes and wells empty. Preview failure preserves exact
values and colour wells, clears the glyph, and uses the existing bottom warning.
Integration-pending yellow markers and descriptions retire when wiring is present.

Clear hover on leave, blur, tool/blocker/chooser changes, invalid cells, and document
or resource replacement; refresh a stationary hover after edits and Undo/Redo.
Hover does not change session/focus, settings, artwork, history or cursor state, and
does not add an overlay. Eyedropper reuses the existing Fill plus cursor, including
its 1x/2x assets and 15,15 hotspot; there is no custom eyedropper pointer. It remains
the same plus in blocked contexts and outside the active tool, matching Fill.
Preserve the already accepted two-half click-sampling semantics in the
[two-half execution record](../superpowers/plans/2026-11-07-two-half-eyedropper-execution.md);
this hover readout is additive and does not change click sampling or Fill.

The approved contract is implemented, independently reviewed and automatically
verified on Linux; the user accepted this scoped readout/Fill-plus cursor slice
on 2026-11-09, as recorded in the
[readout/cursor execution record](../superpowers/plans/2026-11-09-eyedropper-readout-cursor-execution.md).

## Shared compact readout height follow-up

Fill and Eyedropper now use a **58px** compact minimum, matching Line and
Rectangle so switching among these visible toolbars does not shift the artwork.
Readout contents remain vertically centred; whole groups still wrap at narrow
widths, and the toolbar continues to follow wrapped content. This changes only
the toolbar's vertical allocation, not artwork dimensions or editable state.
