# P4a — Overwriting freehand character drawing

Date: 2026-10-11
Status: User approved design and implementation plan; execution authorized on 2026-10-11.

Authoritative repository design, moved from the temporary Plan-mode location.
Do not stage, commit, or push.

## 1. Intent, authority, and current state

Deliver useful raw drawing function before interaction polish: select an exact
Big5-bank character and colours, then hold and drag to draw over existing artwork.
The user accepted the earlier Linux click-Stamp slice as functional. That tool
remains unchanged; accepting it did not complete P4a.

The user agreed that freehand should overwrite, use one Undo per drag, and keep
the drawn stroke when interrupted. The user specifically approved removing whole
characters touched by a partial overwrite and clearing uncovered leftovers to
spaces while retaining their previous colours. This document consolidates those
decisions and proposes the remaining technical contracts for review.

Read-only baseline: clean `P4a` at `366f758`, with click-Stamp at `b973fda`.
Recheck Git before execution. No new application tests have been run for this design.

Authority and evidence:

- `AGENTS.md`: product invariants, delegation, no Git writes, isolated headless tests.
- `docs/architecture/project-spec.md`: P4a scope and later P4 slices.
- `docs/superpowers/plans/2026-10-11-p4a-fresh-session-handoff.md`: historical gap
  audit and accepted click-Stamp status.
- `docs/superpowers/plans/2026-10-11-p4a-click-stamp-execution.md`: prior automation
  and user-reported acceptance, not fresh freehand evidence.
- Existing character-bank designs/refinement, Big5 architecture research,
  PNG-first handoff, corpus/converter research, web-drawer research, and P3 Linux
  closeout were read in this session. Research is not blanket implementation or
  asset-reuse authority; completed acquisition will not be repeated.

## 2. Artist-facing interaction

Add **Freehand** to Artwork tool alongside Select/Text and Stamp. Select/Text stays
the default; Stamp stays spaces-only and click-once. No brush size, eraser gesture,
shape shortcut, custom-bank storage, or new palette is introduced.

Freehand uses the visible stamp-character choice supplied by the existing chooser.
Existing bank glyph clicks and F-keys still type at the cursor; they do not become
brush-selection shortcuts. At primary-button down, capture the exact character
bytes, profile/document identity, character width, and current Typing foreground
and background. Both halves receive those colours. Existing sampled split-colour
controls remain separate. Changes to character, colours, or tool finish the current
stroke before taking effect; a stroke never changes its brush midway.

The initial point draws, and subsequent held movements draw a connected grid path.
Holding still does not repeatedly paint. The cursor does not advance with drawing;
if an overwrite removes its previous character boundary, repair cursor/selection
using the accepted whole-character rules without arbitrary movement.

Release, first observed departure from the artwork, window/input blur, pointer
cancel, or capture loss ends the stroke and keeps it. Do not clamp an outside
pointer to the edge or extrapolate an outside movement into extra edge paint.
Re-entry while the same button remains held does not resume or start another
stroke: a fresh press is required. Escape finishes and keeps the stroke as well;
Undo is how the artist removes it. Forced process termination/crash recovery is not
promised.

## 3. Placement, spacing, and overwrite semantics

The terminal grid owns placement; browser glyph metrics do not.

- ASCII uses a one-column brush grid.
- A two-cell character uses a two-column brush grid anchored at the physical
  starting column. For example, a stroke starting at column 3 has possible starts
  at 1, 3, 5, 7, etc. on every row. This is brush spacing, not snapping to existing
  character owners. A press on a continuation cell still starts at that physical
  cell.
- For width `w`, map an in-bounds physical cell to brush column
  `floor((x - startX) / w)` and its physical row. Interpolate between successive
  brush-grid points with a deterministic, tested grid-line algorithm; map back to
  physical starts `startX + brushColumn * w`.
- Use the audited legacy line algorithm only as a geometry reference. Do not load
  legacy tool singletons, `block.code`, `doc.change_data`, shading, half-block, or
  blink mutations.
- Visit each brush-grid anchor at most once per stroke. This avoids repeat work
  and self-overlap without dropping bends in the path. A fresh stroke may revisit
  and overwrite the same area.
- Never wrap a new character across a row. A mapped footprint outside the grid or
  lacking room for both cells is skipped with visible, bounded feedback. This also
  applies to a two-column slot straddling the left edge when its origin is odd.
  In-bounds occupied artwork is overwritten, not skipped.

For each fitting footprint, identify every existing logical unit it intersects.
Remove those units in full. Place the selected encoded character at the physical
target, with captured Typing colours. Any cells of removed units outside the new
footprint become independent ASCII spaces, retaining each cell's previous fg/bg.
Do not shift unaffected row content.

Examples:

1. ASCII over the right half of a Big5 unit: its left cell becomes a space with
   the old left colours; its right cell becomes the painted ASCII.
2. A new two-cell character overlapping halves of two existing Big5 units:
   remove both old units, paint the new pair, and clear both outer leftovers to
   spaces retaining their old colours.
3. Identical encoded identity and attributes: no document change. A byte alias
   with the same Unicode glyph but different bytes is a real replacement.

Retain original imported source bytes/hash, diagnostics, interpretation profile,
and rendering configuration. Drawing changes editable cells deliberately; it does
not rewrite the retained ANSI source or normalize aliases through Unicode.

## 4. Recommended architecture and alternatives

**Recommended: a session-owned staged stroke, committed once.** Keep the committed
pre-stroke editor snapshot and a separate validated working snapshot. Render each
accepted batch before publishing its working snapshot. The renderer/controller
displays that live working state; finishing commits one before/after transaction
through existing complete-context history. No history entries are rewritten or
merged after the fact.

Alternatives considered:

- Commit every stamp, then squash history: exposes intermediate Undo/saved-state
  races and requires changes to accepted history internals. Not recommended.
- Draw only after release: simpler history but not usable live freehand feedback.
  Not recommended.

Responsibility boundaries:

- A pure overwrite planner handles arbitrary physical targets, whole-unit cleanup,
  captured attributes, exact bytes, and immutable validated results. Share the
  accepted overwrite policy with row editing where practical, without changing
  typing's owner-boundary or Insert behavior.
- Pure stroke geometry owns anchored spacing, interpolation, unique anchors and
  bounds. It never mutates document cells.
- A narrow session stroke coordinator owns working snapshots, rendering, admission,
  finalization, and the single history commit. It has no independent Undo stack,
  project format, or resource registry.
- Input captures pointer events and termination; controller/panel expose the mode,
  working display, status and feedback through existing Big5 boundaries.

Exact command names and file division belong in the reviewed implementation plan.
The behavioral boundaries here must not be weakened to fit legacy tools.

## 5. Transaction, queue, and lifecycle contract

One changed stroke is one complete-context Undo entry, including collateral
clearing and previous split attributes. Undo/Redo restores exact bytes and editor
context. An unchanged stroke creates no history entry, changes no clean checkpoint,
and preserves existing Redo.

While drawing, the published effective artwork and dirty status reflect the last
successfully rendered working snapshot. History still holds the committed base;
its internal snapshot must not be confused with the effective artwork. Menu Undo
availability includes a changed active stroke. All other artwork/history/I/O
commands finalize that stroke before executing against the effective state.

In particular:

- Undo finishes the stroke, then undoes it. If the stroke was unchanged, ordinary
  Undo behavior remains. Redo finishes first and follows existing Redo semantics.
- Save/Save As and PNG export finish first, including samples already admitted
  before their receipt. No stale committed-only save or preview-only export.
- Open/Revert/Close finish before candidate preparation and dirty confirmation.
  Cancelled replacement keeps the finished stroke. Successful activation discards
  old stroke identity and resets ephemeral tool state as existing activation does.
- Direct public candidate preparation/activation must not bypass the stroke barrier;
  a direct activation that could discard an active stroke is refused.
- Tool/brush/colour changes, typing, selections and clipboard commands finish first;
  they cannot interleave their edits with the stroke's working state.
- A late release/cancel from an already finished stroke is harmless and cannot
  finalize a new stroke or edit a replacement document.

Commands and nested arrays/points must be strict, bounded own-data records captured
immutably at ingress. Carry a stroke identity and exact document epoch/profile
association; check receipt-time authorization and execution-time validity.
Beginning is unavailable during a chooser, rectangular selection, floating preview,
composition/quarantine, blocked/closed session, or pending document replacement.
It must not gain authorization from a later queued deselection or focus change.

Termination is control work: once a stroke is admitted, a later focus/block guard
must not drop the command required to finish it. Stop admitting new samples when
termination is received. Process already admitted work in order, then finalize.

Bound pending work by unique anchors within the current document, not an unbounded
event list. The existing maximum is 24,000 cells, 80 columns and 300 rows. Use
bounded pending batches and preserve the path, including bends; do not replace
unprocessed moves with a latest endpoint that loses intermediate geometry. Pointer
and guarded mousemove fallback may report the same motion; anchor deduplication
must prevent double painting. Do not increase model dimensions or test deadlines.

## 6. Rendering and failure policy

Use the pinned artwork renderer, geometry, palette and resources. Glyph previews
remain isolated from artwork request revisions. Publish working state only after
successful validation/rendering; no invalid or unrendered edit becomes visible or
enters history.

If a step fails validation or rendering, terminate drawing, visibly report the
failure, and keep the last successfully rendered working prefix as one undoable
stroke. Discard the failed step and later pending samples. If no step changed the
document, retain the exact pre-stroke context/history/dirty/Redo state. Finalization
uses the already validated/rendered prefix; it must not depend on a redundant
render that can strand or discard that prefix.

Unavailable glyphs, stale resources, or malformed admission reject before drawing;
no font substitution or unsupported-character replacement is introduced. Feedback
must be actually visible within the toolbar and must not scroll artwork or take
focus. Summarize repeated no-fit skips rather than creating one warning per point.

## 7. Verification and early human feedback

Build tests alongside this slice with genuine behavioral RED/GREEN, independent
literal/full-state expectations, and independent Sol review.

Pure checks cover physical continuation targets, both overlap examples, per-cell
leftover colours, unchanged neighbors/source/resources, aliases, one/two-column
spacing, all drag directions, diagonal/tie cases, skipped edges, repeated anchors,
no-ops/Redo, and immutable state/command captures.

Session checks cover live effective state versus committed history, one-step
Undo/Redo, frozen brush/colours, interrupted strokes, failure prefixes, duplicate
end commands, pending movement boundedness, stale epochs/stroke IDs, and receipt-
time guards. Gate renderer/I/O promises to test Save, export, Undo, Open, cancelled
replacement, Close, direct activation, and exactly-once finalization races.

Sequential isolated-Xvfb Electron checks use `scripts/headless-run.sh`, existing
exact original and expanded configurations, pinned software rendering, and the
established 120-second focused / 240-second aggregate bounds. Test trusted primary
input, held drawing before release, accepted mouse fallback, no edge clamping,
blur/cancel/capture loss, focus/chooser guards, real production controls, visible
feedback, and unaffected Select/Text, click-Stamp, banks and split controls.

Authentic ordinary/split fixtures supplement synthetic overlap cases. Verify exact
full-state Undo/Redo, unchanged originals and source metadata, genuine Close/reopen,
continued freehand editing, and artwork-only PNG against displayed artwork. Keep
original converter/corpus acceptance manifests unchanged. Prior results are not
automatically fresh evidence; record current source/test/config/resource identities.

Get early Linux feedback on drawing over ASCII and split Big5 content, left/right
and diagonal strokes, the two-column spacing, interruption, and one-stroke Undo.
User acceptance of raw function is separate from automation; interaction polish
does not block an otherwise accepted functional slice.

## 8. Scope and next gate

Excluded: colour painting, eyedropper, shapes, flood fill, split-colour convenience,
custom banks, IME, half-block research, ANSI serialization/BBS fidelity,
full-collection validation, resource/font changes, project-format migration,
portability and public release. No change to the accepted click-Stamp behavior.

The user approved this design, the separate implementation plan, mixed ownership,
and Build execution. Current outcomes, verification and manual-acceptance limits
are recorded in `2026-10-11-p4a-freehand-execution.md`; no further approval is
inferred for colour painting, eyedropper or other later tools.
