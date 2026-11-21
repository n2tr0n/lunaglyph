# Shape Replace — approved short design

Date: 2026-11-15

Status: the user selected physical-cell targeting and approved the complete short
chat design. This records that approval; implementation requires the separate
[implementation plan](2026-11-15-shape-replace-implementation.md) and execution authorization.

## Intent and scope

Enable Replace in Line, Rectangle and Ellipse using Draw's accepted substitution
semantics, while retaining the existing shape geometry, styles and gesture history.
This is a bounded extension of existing flows, not a new rendering/storage design.

## Approved behavior

- Sidebar BG is the exact colour to find; FG is its replacement.
- Target physical cells only. Touching one Big5 half does not expand colour
  replacement to its partner.
- Reuse Draw's exact matching, safe space/block conversion and necessary-darkening
  fallback. Conversion may change a shared encoding, but must preserve the
  untargeted half's appearance in both Blink phases. Ordinary characters retain
  their bytes; Blink flags remain unchanged.
- Preserve existing shape geometry, clipping and Rectangle/Ellipse outline/filled
  styles. Replace ignores selected character width.
- Rebuild each preview from gesture-start artwork and the current shape only;
  moving or shrinking it leaves no replacement trail. Capture source/destination
  colours at press.
- Release commits one Undo step restoring all affected attributes and converted
  encodings. Cancellation discards the preview; stale renders cannot publish.
  No-ops preserve dirty state and Redo.
- Replace is exclusive with other drawing modes. Split/Right and Colorize channel
  controls are disabled but remembered. Toggling Replace off returns to that shape's
  Character mode. Report necessary darkening once per committed gesture, following Draw.
- Verify partial halves, conversion partners, geometry/styles, preview
  shrink/reversal, cancellation, history, authentic artwork, editable reopen and PNG.

## Approaches

1. **Physical-cell targeting — selected by the user.** Follows Draw and preserves
   shape boundaries; the conversion solver may involve a protected partner without
   recolouring it.
2. Whole-character expansion: resembles shape Colorize, but may recolour outside
   the shape. Not selected.
3. Skip partially covered characters: avoids partial targeting but leaves gaps and
   differs from Draw. Not selected.

Example: a vertical line crossing only a Big5 character's right half replaces
matching colours there, without recolouring its left half. Conversion is limited
to Draw's already accepted active-profile rectangular block/space repertoire and
safe partner rules, not arbitrary text-to-block transformation.

## Constraints and builder decisions

Preserve accepted Draw Replace, whole-owner shape Colorize, Blink, Half Block,
Character modes, raw sources, document context and editable/PNG contracts. No
unrelated cleanup, storage/rendering changes, new mappings/assets/dependencies,
iCE, flood/global replacement, selection-restricted replacement or broader
platform/BBS/release claims. Preserve existing work; do not stage, commit or push.

Implementation choices belong to the plan: extend existing shape command capture
and coordinator, reuse the existing replacement engine, retain shape input
admission/cancellation policy rather than importing Draw's prefix-commit policy.
No right-button reverse replacement or modifier-driven erase is added.

## Authorities and evidence boundaries

- [Accepted Draw conversion/bright selection design](2026-11-14-replace-bright-bg-revised-design.md)
  supplies exact matching, phase masks, conversion ranking, helper protection,
  latent-attribute substitution and fallback rules.
- [Draw execution and user acceptance](2026-11-14-replace-bright-bg-execution.md)
  remains historical evidence, not verification of this new shape feature.
- [Apply retirement execution and acceptance](2026-11-15-apply-colours-retirement-execution.md)
  is complete for scoped Linux use; do not reopen or undo it.

This design has chat approval, not implementation evidence. Automated checks and
later normal-launch Linux acceptance must be reported separately.
