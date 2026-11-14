# Draw colour Replace — approved scoped design

> Historical first draft. Its always-dark BG policy is superseded by the
> [approved conversion/bright-selection design](2026-11-14-replace-bright-bg-revised-design.md).
> See the [revised execution record](2026-11-14-replace-bright-bg-execution.md) for
> current implementation, verification and separate user-acceptance status.
> The text below preserves the original decisions, not current Replace semantics.

Status: approved in chat on 2026-11-14; implemented and automatically verified.
Normal-launch Linux desktop acceptance remains pending; see the
[execution record](2026-11-14-draw-replace-execution.md).

## Intent and approaches

Bring Moebius-style local colour substitution to Draw without replacing characters.
The user chose the recommended Draw-first scope over implementing Draw, Line,
Rectangle and Ellipse together. This establishes the substitution interaction
without coupling it to endpoint-shape previews. Shapes remain a separate follow-up.

The user explicitly chose silent background darkening instead of the proposed
eight-colour replacement restriction. That choice is intentional, not an error
recovery policy or permission to darken colours in other tools.

## Approved behavior

- Select Replace; sidebar BG is the colour to find, FG is its replacement.
  Click/drag with the primary mouse button.
- Target crossed physical terminal cells, independently of selected brush width.
  Either half of a Big5 character can be recoloured; its partner is untouched.
- Match exact colour indices in either channel. Matching foregrounds receive the
  selected FG unchanged. Matching backgrounds receive `FG % 8`: bright indices
  8–15 silently use 0–7, without warning or confirmation. Unmatched channels stay
  unchanged. No hue-based equivalence or visible-pixel matching.
- Preserve character bytes, ownership, Blink, unmatched colours and document
  context. Spaces are not excluded, and this operation never converts glyphs.
- Replace is exclusive with Character, Half Block, Blink and Colorize. Split/Right
  and Colorize channel controls are disabled while active; retain their settings.
  Toggling Replace off returns to Character. Existing glyph chooser access remains.
- Reuse Draw's stroke/history lifecycle: one Undo step per changed stroke, exact
  Redo, no dirty/history change for no-ops. Retirement finishes the already admitted
  Draw prefix rather than rolling it back like an uncommitted shape candidate.
  Later input cannot revive a retired stroke. Capture the colour pair at press.
- Verify half-only changes, silent background darkening, mode retirement, Undo/Redo,
  authentic artwork, editable save/reopen/continued editing and PNG agreement.

Example: with BG1 and FG12, a targeted FG1/BG1 cell becomes FG12/BG4.
An existing FG9 is not a match for BG1. Blink does not change.

## Exclusions and constraints

No shape Replace, global/flood replacement, selection-restricted editing,
reverse/right-button replacement or Shift erase. Shift adds no erase operation;
retain ordinary Draw admission rather than introducing a new modifier workflow.
No standalone Colorize retirement, renderer/profile/palette/storage migration,
ANSI export, new dependencies or BBS/platform/release claims.

Use the existing fixed grid, independently testable Big5 operations, strict command
capture, session queue and render-before-publication infrastructure. Preserve all
existing work. No staging, commits, pushes or unrelated cleanup.

## Evidence and approval boundaries

Source research: `app/document/tools/brushes.js:115–132` implements BG→FG matching
in either channel without changing character codes. The historical intent and
unapproved Big5 questions are in `2026-11-01-upper-bars-design-notes.md:186–194`.
At research time all Replace buttons were deferred in `app/big5/draw-bar-view.js`;
this approved slice enables Draw only, leaving all shape Replace buttons deferred.

The approved design is an artist-facing working-profile operation, not proof of
historical terminal behavior. Automated checks and later user desktop acceptance
must be reported separately. The preceding Fill/split maintenance is complete;
its test counts are historical evidence, not new Replace results.
