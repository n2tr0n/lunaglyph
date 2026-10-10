# P2c acceptance revisions — live selection, shaped blocks and safe clipping

Date: 2026-10-09
Status: Corrected written design approved by the user (`approved, continue`). The
separate implementation plan was approved and execution authorized with `execute`
in Build. Revision integration and fresh product verification are recorded in the
[revision handoff](2026-10-09-p2c-selection-revision-handoff.md); all scoped reviews and
whole-change review and final-fix scoped re-review are complete, SPEC/QUALITY PASS.
Final-fix native RED/GREEN and fresh matrix pass; human acceptance remains pending.
This document records the
approved design, not independent review or desktop symptom-resolution evidence.

## Intent, evidence and approval

Make P2c's selection and block workflow predictable for the artist after desktop
testing of `.local-corpus/intake/ANS/503.ans` (B5-0021). The user completed the
manual checks but reported missing live drag feedback, awkward cascading selection
expansion, coloured patterns after clearing/moving, and unwanted rejection of
partially out-of-grid placement. Clipboard form-field check was not applicable
because no suitable textbox was available; save/reopen/PNG checks passed.

The user approved row-specific whole-character extensions without cascading global
expansion; omission of incomplete glyphs at clipped destinations; shaped blocks
whose unselected areas do not overwrite destination artwork. The user subsequently
corrected clipped Move: capture the selection, clear the entire selected source to
black, paste only what fits and drop the rest. This supersedes the earlier proposal
to retain unplaceable source characters and protect them during overlap. The user
also clarified that the existing preview is clear and needs no presentation redesign;
preservation means regression coverage, not additional features or acceptance scope.
The user specifically requires
seeing clipped Move in action during human acceptance. The assembled design was
then presented and the user said `proceed` after switching to Build.

This revision supersedes only the conflicting selection-expansion, selection/source
clearing, all-or-nothing placement and dense-only block rules in the
[original P2c design](2026-10-09-p2c-selection-clipboard-design.md). The original
implementation/evidence remain historical, not evidence for this revision. Ordinary
P2b edits, source retention, working profiles and document-only `.mb5` are unchanged.

Repository preflight: `p2c` tracking `origin/p2c`, HEAD b28ea04, with the existing
unstaged P2c implementation/tests/documents. No new branch, staging, commits, reset,
merge or push. Preserve all existing work. Read the living specification, relevant
Big5 design direction, original P2c design/handoff and current selection/block/
overlay/input contracts before selecting the design below.

## Workflow checklist

- [x] Inspect existing contracts and recheck Git state.
- [x] Clarify intended selection, clipping and partial Move behavior.
- [x] Obtain conversational approval of assembled revision.
- [x] Write and self-review this design in the usual repository location.
- [x] User reviews this corrected written design, including full-source clearing on Move and clipboard details.
- [x] Write and separately review the implementation plan and execution method.
- [ ] Execute test-first, independently review and run fresh verification.
- [ ] User sees clipped Move and explicitly accepts the revised Linux workflow.

## 1. Selection geometry and live feedback

Maintain the requested rectangle derived from physical anchor/focus cells. On each
selected row, include the entire character intersecting each vertical edge. A row
may extend one cell left/right of the requested box; one row's extension must not
alter another row's bounds. Recompute from raw endpoints on every change so the
box can shrink or reverse while dragging.

Show the requested rectangle during the drag, together with row-specific extensions
marking the actual character footprint. Copy/Cut/Delete/Move operate on that
footprint, not only the requested box and not its global bounding rectangle.
Selected spaces are real selected cells; unselected gaps are not blank artwork.
Shift+arrows, Select All, Escape and the existing whole-character cursor rules remain.

Pointer feedback must be visible before pointer release and track the latest
endpoint without waiting behind a queue of obsolete full artwork renders. Selection
feedback is display-only; it does not dirty artwork or create history entries.
Validate final selection commands and reject stale publication after activation.
Release/cancel/focus transitions must not leave a stuck outline or pointer capture.

The input already sends selection commands on pointer movement. The reported
desktop failure is therefore not diagnosed merely by noting the existence of that
handler. Implementation starts with a behavioral reproduction and investigation of
event delivery, rendering/publication and paint scheduling on the actual route.

## 2. Black clearing

Delete with a selection and Cut clear every selected whole character to independent
ASCII spaces with background 0 (black). Move clears the entire selected source
footprint, including characters omitted by destination clipping, using the same
rule. Canonical cleared cells use foreground 7, background 0 and byte
0x20; the foreground is visually irrelevant for a space and does not depend on
Typing or sampled colours. Clearing removes old split ownership/attributes.

This rule applies to these block operations only. Do not alter ordinary P2b
Delete/Backspace/typing, source ANSI interpretation or external-text padding.
Undo restores the original exact bytes, owners and independent attributes.

## 3. Shaped blocks and placement reference

Recommended representation: a bounded rectangular envelope containing encoded
cells plus an explicit occupancy mask (or null unselected entries), with the
requested rectangle's reference point stored relative to the envelope. Exact
field names are to be specified in the implementation plan. Two-cell owners and
continuations must always be occupied together and use block-relative indices.

The envelope covers the widest row extensions; it is not the placement footprint.
Unselected envelope cells are holes, never manufactured spaces or transparent
selected spaces. A selected black space still overwrites destination artwork.
Retain the reference offset so a left extension does not shift the apparent
placement anchor for every row. Preview positioning and arrow movement remain
physical cell operations, with no whole-block owner snapping.

Use one shared bounded validation/copy authority for model operations and clipboard
transport. Selection/history contexts retain requested geometry separately from
the exact footprint. Clear may retain the original footprint even after content
becomes spaces; post-placement context records the actual placed shape. A clipped
placement need not reconstruct its footprint from the changed destination glyphs.

## 4. Clipping and destination integrity

For Copy block and internal/external Paste, translate the captured shape to the
requested destination and keep only whole characters whose cells all fit within
the existing grid. Clip at every grid edge. Omit a two-cell character entirely if
only one half fits; do not substitute a space, wrap, shift rows or create rows.
Payload-size limits still reject oversized clipboard data before conversion;
clipping is a placement rule, not permission to truncate malformed/oversized input.

Only fitting occupied cells overwrite. Destination glyphs intersected by those
cells are removed as whole characters; any remaining half outside the footprint
becomes a space with its previous cell colours, as in the existing destination
overwrite rule. Preview shows these spill cells. Holes otherwise leave destination
artwork untouched; the necessary whole-destination-glyph cleanup is the exception.

Keep the existing preview presentation, adapting its rendered placement result to
clipping and shaped holes where needed. Do not add moved-versus-retained indicators,
new outlines or a preview redesign. Live selection feedback while dragging remains
a separate required fix.

For Copy/Paste, a completely off-grid placement has no artwork/history effect and
leaves the preview available for repositioning/cancellation, with no-fitting-content
feedback through the existing feedback mechanism. Move differs: explicit placement
still clears its entire selected source, even if no destination character fits.
An artwork-identical operation retains existing no-op history/redo behavior.

## 5. Clipped Move and overlap

Move is copy-and-paste with complete source clearing: capture the original selected
block, clear every occupied source cell to canonical black spaces, then paste only
the captured whole characters that fit at the destination. Drop the clipped content;
do not retain it at the source. Unselected holes in the source remain untouched.
Even a destination where nothing fits clears the selected source upon explicit
placement. Undo restores all original content, including the dropped characters.

Overlapping Move uses the detached original block: source clearing happens before
destination overwrite and placement in the candidate state, so it cannot erase
newly placed content. There are no protected/retained source characters and no
iterative exclusion rule. One atomic history entry covers clearing and placement.

Keep the existing preview presentation. Necessary rendering changes reflect the
revised operation, not new moved-versus-retained UI. Overlays never enter saved
documents or PNGs. Cancel restores complete pre-preview context without artwork/
history changes. Post-placement selection identifies the placed footprint; if none
fits, clear the selection and retain an in-grid, owner-valid cursor context.

## 6. Shaped clipboard integration and regression constraints

Use a new versioned internal envelope for shaped blocks/reference offsets. Recommended
compatibility: accept original version-1 dense payloads as fully occupied rectangles;
emit version 2 for the revised block contract. Old versions of the editor may reject
version 2 visibly; do not pretend they can preserve the shape. Recognized malformed,
unknown-version or incompatible metadata continues to fail without text fallback.

Keep the Electron 28 single text+HTML write and strict bounded semantic readback.
Plain Unicode text cannot represent holes, split attributes or byte aliases. Its
fallback uses the envelope's row positions with spaces for holes so external apps
retain alignment; only valid internal metadata preserves non-overwriting holes.
No HTML execution, arbitrary object merging, asset paths or source ANSI stream.

External text remains a dense rectangular block: LF/CRLF, preserved final empty
rows, exact-profile conversion, warned unsupported `?`, and Typing-colour padding.
Normal forms stay ordinary text; IME composition remains quarantined. Keep native
exactly-once shortcut/focus/loading/epoch gates and failed-position click guards.

The following are regression constraints, not additional requested features or new
manual acceptance requirements. They ensure these fixes do not break existing P2c
behavior.

Cut still plans/renders first, writes/verifies clipboard next, commits artwork last;
clipboard failure cannot clear artwork. Clipboard is not undoable. Preview capture,
history completeness, busy/blocked gates, render-before-commit and lifecycle failure
preservation stay intact. Save/PNG use committed artwork only; `.mb5` needs no
selection/block metadata migration because editor context remains transient.

## 7. Architecture and rejected alternatives

Adapt existing `selection.js`, `block.js`, `block-edit.js` and context validation
together; session-selection/history use their validated results. Extend clipboard
codec/envelope transport for the shape contract. Input and preview layers publish
live requested/row-specific bounds and planned clipped results through the existing
controller/renderer, with revision/epoch checks. No parallel history or UI-owned
artwork mutation; core must stay testable without Electron.

Rejected alternatives: global cascading bounds recreate the reported awkwardness;
splitting boundary characters loses encoded identity; padding internal holes damages
unselected destination artwork; retaining clipped source content or adding overlap
protection contradicts the user's corrected Move rule; only changing CSS leaves
block/history/clipboard contracts inconsistent. Dropping off-grid content on Move
is intentional and recoverable through Undo, not an implementation error.

## 8. Verification and explicit human acceptance

Implementation plan must provide test-first pure geometry/shape/alias/attribute,
black-clear, all-edge clipping, incomplete-unit omission, overlapping capture-before-
clear, fully off-grid Move source clearing and complete-context history cases.
Independently derived expected cells
are required. Malformed version-2 payloads and version-1 compatibility need bounded
parser/readback tests, plus real native cross-window round trips.

Native tests must observe an intermediate drag outline before pointer release,
including reversed/shrinking drags and scroll/zoom alignment. Exercise actual
production controller/input/clipboard routes, stale events, failure atomicity,
authentic partial-edge selections and clipped Move, not only full-width rectangles.
Retain prior save/genuine Close/reopen/continued edit/PNG and P2b tall/chunk coverage.
Run Electron sequentially through `scripts/headless-run.sh` on authenticated isolated
Xvfb with existing resources/software rendering. No desktop display, blind retry,
deadline increases, weakened assertions, resource acquisition or baseline rewrite.

Human acceptance, using normal `npm start` and new output paths:

1. On 503.ans, watch the outline while the mouse is held; confirm row extensions
   do not expand unrelated rows and shrink predictably when dragging back.
2. Delete/Cut/Move across coloured artwork; confirm affected source cells become
   black spaces, and Undo restores exact split colours and characters.
3. Copy/Paste shaped content partly beyond each grid edge; confirm whole fitting
   characters place, incomplete glyphs are omitted and holes preserve destination.
4. **Explicitly see clipped Move in action:** position a mixed one/two-cell block
   across an edge using the existing preview, place it, verify the entire selected
   source becomes black except where fitting destination content is placed back
   over it, and verify clipped content is dropped rather than retained. Undo must
   restore everything, including dropped content; Redo must repeat the clipped
   result. Include an overlapping placement. This check must be
   reported and approved by the user; automation is not a substitute.
Existing internal cross-window clipboard, external warned/padded text and
committed-only save/reopen/PNG remain automated regression coverage. They are not
additional problems reported by the user or new mandatory manual checks for this
revision. Ordinary textbox check stays not applicable unless a suitable field
exists; retain automated form-field coverage.

## Limits and next approval

No new IME/P2d, BBS/export, platform/release or unrelated drawing-tool scope. Carry
the prior rights/corpus/mapping/font/control/malformed-input gaps, CSP warning debt,
RED-provenance limitations, native alias-fixture limitation and P2b hardening notes.
Previous tests/review remain evidence for the original contracts only. P2c human
acceptance is not complete; revision automation and independent review are complete,
but desktop acceptance remains.

Next action: obtain the four
explicit human checks in the [revision handoff](2026-10-09-p2c-selection-revision-handoff.md).
The design and plan/execution are approved; the supplemental inventory gate is
accepted (original helper still exits1); verification does not grant acceptance.
