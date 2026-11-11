# Half Block — preserved direction for later design

Date: 2026-11-10

Status: **Conversation record and deferred design input, not an approved spec or
implementation plan.** The user requested preservation so this can be picked up
later. The active approved implementation is Draw-only Blink. Do not implement
Half Block as part of Blink or silently turn this idea into a release requirement.

## Artist's proposed approach

Use supported **two-cell Big5 block characters**, combined with independent
left/right foreground/background colours, to provide half-block-style drawing
without importing CP437 character codes or adding an image-paint layer.

The user described:

- A horizontal half-filled double-width block can have a partial half on the
  left and a visually solid half on the right, or vice versa. The partial area
  can be above or below. These arrangements give quarter-filled or
  three-quarter-filled appearances across the whole double-width footprint.
- Vertical half-block characters also contribute useful shapes.
- Ordinary horizontal or vertical half-filled double-width blocks, **without
  split colouring**, remain part of the repertoire. The user's phrase “‘2’ half
  double block” referred to that ordinary half-filled shape (two quarters),
  **not** two disconnected parts or opposite diagonal quarters.
- Together these effects are intended to support a convenient Half Block drawing
  mode. The shared glyph and encoded pair remain intact even when its halves
  use different colours.

For illustration only, each diagram below subdivides an entire double-width
footprint into four conceptual quarters. `X` is the drawing colour, `.` the other
visible colour. These are shape intentions, not verified masks or byte fixtures:

```text
Quarter:       Three quarters:    Horizontal half:    Vertical half:
. .            . X                . .                 X .
X .            X X                X X                 X .
```

Changing per-half FG/BG can make a glyph half look uniform by assigning both
channels the same colour, or invert a partial area by exchanging colour roles.
That is a candidate representation technique, not proof that every orientation,
mixed-colour pattern or arbitrary subcell arrangement is representable. Verify
the exact supported glyph masks and available bytes before designing a brush.

## Colour rule clarified by the user

The user explicitly rejected a fixed foreground/dark-background pairing for
every stroke. Preserve this distinction:

1. **Dark colours:** the user described drawing with colours 1–7 in one drawing
   colour using these patterns without needing a bright-colour approximation.
   The existing working profile permits backgrounds 0–7; black remains part of
   that palette, not a new restriction or extension settled by this discussion.
2. **Bright colours:** keep the requested bright wherever foreground attributes
   can express it. Substitute the **corresponding dark colour only in places
   where the requested pattern would otherwise require an unavailable bright
   background**.
3. This is an intentional localized approximation. It is not permission to
   darken the entire glyph, force all stroke backgrounds to the dark counterpart,
   always use black BG, or recolour unrelated existing artwork.
4. Do not enable iCE/bright backgrounds to avoid this rule. Blink is a separate
   attribute/workstream. This substitution does not apply to Fill, Colorize,
   colour Replace or ordinary drawing unless separately designed and approved.

Which candidate glyph/orientation minimizes substitutions, the treatment of the
gray/black pair, and the UI indication of approximated areas still require design.
Do not replace those questions with an unconditional `FG/BG = bright/dark` rule.

## Questions to settle before implementation

- **Repertoire and geometry:** identify exact active-profile byte identities and
  masks for horizontal/vertical partial and full blocks; check all intended
  orientations with ordinary and split colours. Retain pinned font/geometry;
  a Unicode glyph name or ideal diagram does not establish rendered coverage.
- **Drawing grid:** agree brush resolution, horizontal versus vertical behavior,
  pointer/cursor feedback, brush size, interpolation and whether shape tools are
  deferred to another slice. No gesture or control design was agreed here.
- **Representation choice:** enumerate reachable patterns within one shared
  two-cell glyph, choose deterministic conversions, and distinguish exact output
  from the permitted bright-background approximation. Do not promise all
  arbitrary pixel patterns or infer the upstream CP437 algorithm is reusable.
- **Existing artwork and boundaries:** decide where pairing/re-pairing is allowed,
  how to preserve an untargeted neighbour, what happens over ordinary text or
  incompatible blocks, and how to handle an odd column/row edge or isolated cell.
  No permission was given to consume neighbouring text or split byte ownership.
- **Colour UX:** define selected/underlying colours, exact approximation locations,
  previews and feedback; preserve other visible colours rather than flattening
  a glyph to force a fit.
- **Blink integration:** inspect the actual completed Blink contracts, not just
  this session's proposed APIs. Decide how conversions preserve per-cell blink
  and both visible/hidden appearances. No timing-dependent region discovery.
- **History and I/O:** agree one-stroke Undo/Redo, no-op/refusal behavior, editable
  storage, copy/paste and clean PNG expectations. Reuse existing contracts rather
  than making PNG a substitute for editable state.

## Required evidence and future starting points

Before designing, read `AGENTS.md`, inspect current Git state and code, and read
the current living specification/architecture and relevant subsystem contracts.
Useful existing references are:

- [Living project specification](../../architecture/project-spec.md) and
  [Big5 architecture research](../../architecture/big5-design.md). Half-block
  research is not automatically a first-release requirement; historical proposals
  do not settle the current model or authorize legacy CP437 reuse.
- [Converter research](../../architecture/converter-research.md),
  [web-drawer research](../../architecture/web-drawer-research.md), and
  [AAC/Azure supplied-reference routing](../../architecture/aac-azure-handoff-references.md).
  Follow task-scoped full reading before glyph geometry/clipping changes. No new
  font, mapping, asset redistribution or universal BBS claim is approved here.
- [Accepted split drawing examples](2026-10-12-p4d-split-drawing-execution.md)
  include lower-half `▄` with independent colours. They are evidence of that
  accepted workflow, not an automated Half Block brush or all-pattern coverage.
- [Fill colour-preservation correction](2026-10-30-fill-colour-preservation-checkpoint.md):
  do not revive superseded partial-block flattening policies. Fill's existing
  conversions are reference context, not authorization for Half Block pairing.
- [Approved Draw Blink spec](2026-11-10-blink-design.md) and
  [implementation plan](2026-11-10-draw-blink-implementation.md): read their actual
  execution outcome when resuming, because implementation had not started when
  this note was written.

Source entry points to re-inspect: `app/big5/{geometry,drawing-attributes,
stroke-edit,fill-edit,fill-conversion,model,renderer}.js`, existing block/selection,
history and project/clipboard contracts, and the Draw/shape controls. Legacy
`app/document/tools/brushes.js` is only an algorithmic comparison, not the Big5
implementation contract. Existing geometry/Fill/split-drawing tests can guide
coverage, but no Half Block test was added or run in this session.

**Next action when Half Block is selected for execution:** start from these
preserved user intentions, inspect the then-current contracts and exact glyph
patterns, resolve the open artist interactions using concrete examples, and
obtain the appropriate written spec/plan approval before implementation. Do not
ask the user to repeat their already-recorded approach or colour clarification.
PNG-first visual/editing correctness and independently verified BBS/ANSI
compatibility remain distinct.
