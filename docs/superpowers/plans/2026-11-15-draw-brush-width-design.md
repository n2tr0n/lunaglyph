# Draw brush width — approved short design

## Intent and approval

Add a Moebius-style 1–9 brush-width selector at the right of Draw's top bar,
visually matching Select/Text's bank selector, for character drawing, Colorize,
Replace, Blink, and Half Block. Sidebar icons and contrast/shape-state refinements
are complete and user-accepted; do not reopen them.

The user accepted character-grid sizing, then the anchoring/boundary/gesture
rules, then the short design and two-checkpoint delivery with this correction:
“no direct number addition, rest sounds good.” There is **no direct number
entry**. This approval is design approval, not implementation/test evidence or
desktop acceptance.

## Control and scope

- Arrows and a read-only number: `‹ 3 ›`. Minimum 1, maximum 9, default 1;
  arrows stop at the limits. No editable input or new keyboard shortcuts.
- One size shared by the five Draw modes, retained within the window. Do not
  persist it in preferences or artwork; a new window starts at 1.
- Keep the selector after Draw's existing controls, using the bank selector's
  arrow assets, numeral font and theme treatment. Group all controls compactly
  and center the combined group like Select/Text; do not spread them across
  the toolbar. Retain centered responsive wrapping without overlap.
- Leave Select/Text, Line, Rectangle, Ellipse, Fill, legacy click-Stamp, storage
  and sidebar presentation/behavior unchanged. Character drawing here is Draw's
  freehand route, including its click-only gesture.

## Agreed semantics

- N×N complete-character placements for character drawing: size 3 is 3×3 ASCII
  placements (3 columns × 3 rows) or 3×3 Big5 placements (6 columns × 3 rows).
- Colorize, Replace and Blink use N×N physical terminal cells independently
  of the selected glyph. Half Block uses N×N 10×10 half-cells.
- Preserve the press-anchored character grid and movement interpolation.
  Offset range per axis is `-floor(N/2)` through `-floor(N/2) + N - 1`;
  character horizontal offsets are multiplied by the glyph's cell width.
- Odd sizes center; even sizes lean up/left. Clip without shifting inward,
  wrapping or splitting a newly placed two-cell character. Skip placements
  that cannot fit completely; retain the existing no-fit feedback behavior.
- Keep current overwrite/integrity, button and modifier semantics. Split
  Colorize may affect the whole touched character beyond the nominal footprint.
  Half Block and Replace keep existing safe pair conversion/refusal/helper rules.
- Deduplicate actual targets over the stroke, including overlapping footprints.
  Capture size at press; one stroke remains one Undo transaction. Existing
  departure, cancellation, queue and stale-input rules remain in force.

## Approaches

The user chose character-grid size over fixed physical-cell size or horizontal
width only: this retains non-overlapping complete Big5 placements and the
existing anchored grid.

The approved implementation direction is shared footprint expansion feeding
existing bounded stroke/planner routes. Duplicated size logic in five modes
would risk divergent boundaries; reactivating legacy brushes would reintroduce
single-byte assumptions. Existing tool-specific edit planners remain authoritative.

## Delivery and verification

1. Selector plus character drawing, automated verification and independent
   review, then early hands-on feedback from the user.
2. After that feedback, extend to Colorize, Replace, Blink and Half Block,
   with their focused safety, history and lifecycle checks.

Test sizes 1–9, literal footprints, even anchoring, both character widths, edge
clipping, overlapping/reversed movement, split/pair handling and exact history.
Use isolated headless Electron for UI/layout and authentic save/reopen/PNG checks.
Automation does not replace desktop acceptance or establish Windows/macOS/BBS
compatibility. Do not stage, commit, push or discard existing work.

## Checkpoint1 feedback — 2026-11-16

The user reports character brush behavior “works great” but rejects the
full-width arrangement with existing controls far left and size far right.
The requested compact, centered combined group above supersedes that spacing
choice. This feedback approves the narrow layout correction, not the unbuilt
checkpoint2 modes or corrected-layout desktop acceptance.
