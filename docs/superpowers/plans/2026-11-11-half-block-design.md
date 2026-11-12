# Half Block — Draw-only design

Date: 2026-11-11.

Status: **User-approved written spec — 2026-11-11.** After this written draft was
linked, the user requested a summary, received its scope and explicit normal-release
correction, then replied “looks good.” This approves the summarized written design,
not an unwritten implementation plan or product coding. Implementation still
requires separate plan approval and execution-method/workspace selection. No staging
or commits. The earlier conversational approval only authorized drafting; this
subsequent approval completes the written-spec gate.

**Approved review change:** section7 drains already admitted work on
normal release to prevent losing quick clicks/final targets. The earlier chat
said to discard unpublished work on all termination. The subsequent written-design
summary and user approval explicitly include this exception. Interrupted gestures
still keep only the safely published prefix.

## 1. Artist intent and scope

Provide convenient half-block-style drawing using supported **two-cell Big5
block glyphs**, with independent left/right FG/BG attributes and intact byte
ownership. Preserve the artist's recorded approach in the
[original deferred notes](2026-11-10-half-block-deferred-design-notes.md): ordinary
unsplit horizontal/vertical halves, quarter-filled and three-quarter-filled
appearances are all useful. “Two quarters” originally meant an ordinary half,
not opposite diagonal corners. Additional analytical diagonal-pattern evidence
does not rewrite that intent.

The selected first slice is **Draw only**, direct painting with one 10×10 tip
(one physical cell's upper or lower half at native scale). Dragging builds the
desired shape; the artist does not select encoded glyphs or pattern stamps.
The resolver chooses an existing supported representation, or refuses a target
that cannot preserve protected artwork.

Keep the PNG-first product boundary: no CP437, raster-paint layer, iCE/bright
backgrounds, font/mapping/geometry/clipping change, arbitrary Unicode symbols,
colour Replace, ANSI exporter, shape Half Block, larger brushes or new release
requirement. Line/Rectangle/Ellipse Half Block remain disabled. Ordinary drawing,
Fill, Colorize, Draw/Shape Blink, Eyedropper and accepted storage/PNG are regression
scope, not permission to redesign them. No BBS or cross-platform fidelity claim.

### Approaches considered

| Approach | Outcome |
| --- | --- |
| Direct 10×10 painting with representation solving | Selected: natural continuous drawing, explicit preservation/refusal, no byte knowledge needed. |
| Explicit quarter/half/three-quarter pattern stamping | Not selected: simpler representation selection, but less convenient for building shapes by dragging. |
| Legacy CP437 half-block algorithm or a pixel/image layer | Rejected: wrong encoded repertoire or non-editable/non-Big5 representation. |

Success means the supported patterns are convenient to paint and revise without
losing protected pixels, encoded ownership, Blink or editable state. It does not
mean all arbitrary multicolour subcell arrangements are representable.

## 2. Authority and inspected evidence

Read `AGENTS.md`, the living project spec/architecture research, PNG-first
handoff, completed intake, converter/web-drawer research, accepted split-drawing
examples, Fill preservation correction, completed Draw Blink spec/execution and
Shape Blink execution. Draft historical architecture is not a settled API.

Current inspected production contracts include `model`, `geometry`, `renderer`,
`resource-bundle`, drawing attributes, stroke/Blink editing, freehand coordinator,
input, preview, controller, tool state and Draw controls under `app/big5/`.

- Canonical cells contain exact owner/bytes/FG/BG/Boolean Blink. FG0–15 and BG0–7
  are unchanged. Two-cell ownership is mandatory; Unicode does not replace bytes.
- Each blinking physical cell becomes its own BG in the hidden phase; its
  neighbour is independent. Clock phase never determines discovery or editing.
- Project v2, clipboard v3 and strict legacy migration preserve Blink. PNG uses
  static visible-phase artwork, excluding overlays.
- Existing Draw publishes safe prefixes; shapes use replaceable held candidates.
  Half Block deliberately chooses Draw-style publication, not shape rollback.
- Draw and Shape Blink have scoped user-reported Linux acceptance. Their records
  retain two baseline Fill fixture failures; those failures are not erased here.

The [probe report](2026-11-11-half-block-design-probe.md) records initial findings,
approved refinements and fresh refined evidence: 16,384 analytical classifications
across both existing profiles, plus 92 local/93 shipped native cases with exact
visible/hidden and decoded PNG checks. All three refined commands exit0. Probe
logic is throwaway, not product implementation, production input/history proof,
authentic workflow verification or artist acceptance of the entire sheet.

Initial Git inspection found clean `p5.1.a`, HEAD `b1dcf4f`; later checks preserve
that HEAD and only new unstaged design-research documents. Never infer commits
from historical handoffs. Probe code/images/logs remain local under
`/tmp/opencode/half-block-design-probe/`, with initial evidence in `initial-v1/`.

## 3. Repertoire and exact geometry

Retain production `converter-shapes-v1`, 10×20 terminal cells and the exact pinned
resource bundle, palette and software runtime. No renderer changes are needed.
Font/mapping/geometry changes would require separate approval and the full
task-scoped supplied-reference reading routed by the AAC/Azure handoff note.

Permitted source blocks and candidate replacements are active-profile entries
mapping to U+2581–U+258F, using their existing rectangular geometric masks.
ASCII space is the only one-cell source eligible for pairing. Text, triangles,
font-rendered symbols, unmapped/unsupported units and malformed content are
protected even when their colours happen to make them invisible.

- `▄` (`A2 65`) covers exactly the lower 10 rows of a 20×20 pair. Independent
  half FG/BG can express all 16 binary quarter patterns for BG-representable
  colours, including ordinary halves and quarter/three-quarter patterns.
- `█` (`A2 69`) covers all 400 pixels. Independent physical-cell foregrounds
  give exact 10/10 left/right colour divisions and foreground-only bright solids.
- Existing lower-block heights are 3,5,8,10,13,15,18,20 pixels. Existing left-block
  widths are 1,3,6,8,11,13,16 pixels. These dimensions must not be “corrected.”
- `▌` (`A2 6D`) is 8 pixels wide and absent from the original local subset;
  `▋` (`A2 6E`) is 11 pixels wide. Neither establishes a 10/10 vertical split.
- Mapped `▀`, `▐` and Unicode quadrant-block glyphs were absent from both
  inspected profiles. Do not invent bytes or treat a Unicode name as coverage.

Enumerate candidates from the active profile, never the shipped profile while
editing another resource identity. Keep original block byte aliases when their
result is equally accurate; no Unicode decode/reencode normalization of retained
units. If core half/full candidates are unavailable, disable Half Block with an
explicit resource/repertoire explanation, not a profile substitution.

## 4. Physical grid, pairing and protected content

Pointer coordinates select a physical column and a doubled row coordinate:
upper/lower half of each existing row. This gives at most 80×600 half-cell targets
over the existing maximum 80×300 document; it does not add document rows/cells.
Interpolate deterministically on this grid using the existing Draw integer-line
convention adapted to half-cell coordinates. The first tip and crossed targets
are visited once, in path order, including turns and reverse/diagonal movement.
Never interpolate across rows by treating the flattened array as a continuous line.

Pair ownership is determined from the stroke-start document, not from speculative
new pair boundaries:

1. Either half of an eligible existing two-cell block uses that owner's current
   pair, including an odd-origin pair. Its lead/trail relationship stays intact.
2. For a space, use fixed zero-based column pairs 0–1,2–3,etc. Both positions must
   be independently owned ASCII spaces in that same row. Different partner
   colours/Blink are allowed only if the resulting pixels can be preserved.
3. No re-pairing across existing block boundaries, borrowing text, wrapping or
   shifting an existing unit. A blank target whose fixed partner is text or an
   existing block is refused; so is an isolated final column of an odd-width row.
4. Never shift inward at an edge to find a convenient partner. Out-of-artwork
   pointer movement terminates admission; reentry requires a new gesture.

Creating a pair may change the untargeted **space partner's representation**, but
not its appearance in either phase or its physical Blink flag. This deliberately
approved helper-space conversion is not permission to consume text. Other units
retain exact bytes, ownership and attributes.

Active rectangular selection/floating paste blocks painting under existing
admission rules; Half Block never silently deselects or reshapes a selection.
Pair creation must normalize any cursor/unit-selection context that would become
a continuation: snap to that new owner's start, preserving applicable half
selection context. Undo restores the complete original cursor/selection snapshot.
No cursor or selection changes occur for a refused/no-op attempt.

## 5. Colour and representation contract

Left drag paints captured sidebar FG; right drag paints captured sidebar BG.
Right drag paints a colour, not a remembered previous value; Undo restores history.
Each stroke captures one requested colour, button, resource identity and geometry.
Split/Right colours and Colorize FG/BG masks do not control Half Block.

The user's localized bright-background rule applies **only to this mode**:

- Colours0–7 are BG-representable; paint exactly when preservation permits.
- For colours8–15, keep the requested bright wherever FG can express it.
  Only pixels that would require unavailable bright BG may use index minus8.
- Every newly painted 10×10 area must be uniform: entirely requested colour or,
  where unavoidable, entirely its permitted dark counterpart. Do not introduce
  narrow stripes within the tip to improve a pixel-count ranking.
- Untargeted pixels never receive that approximation. Existing partial block
  geometry is preserved exactly, not rounded into quarters.
- Gray8 follows the same rule: its dark counterpart is black0, so approximation
  can disappear on black. Feedback must still disclose it.

Palette names follow the actual pinned palette: cyan14/dark cyan6;
yellow11/dark yellow3. Earlier assistant wording “yellow14” was incorrect and
does not authorize a palette change.

For each attempted target, solve the candidate's actual per-half mask/attribute
constraints. Retain each physical-cell Blink flag. Outside the accepted targets
of this stroke, **both visible and hidden pixels must equal the stroke-start
document**. Inside accepted targets, the visible result follows the colour rule;
the hidden result follows retained Blink plus the chosen legal BG. A BG change
that alters an untargeted hidden pixel makes the candidate invalid.

Rank valid candidates deterministically:

1. Fewest approximated painted pixels, after enforcing uniform painted quarters
   and all preservation constraints; exact output wins.
2. Prefer original owner bytes when equally accurate.
3. Prefer fewer FG/BG attribute changes, preserving unconstrained original
   channels where possible; then ascending encoded bytes breaks remaining ties.

If there is no valid candidate, the **attempted pair stays unchanged**, including
any previously published safe painting there. Continue other safe targets. Never
flatten a partial, recolour an unrelated half or partially accept one pair's
conversion just to force a fit. Resource/validation/render failure is distinct
from an ordinary representability refusal.

### Concrete examples

| Action | Required result |
| --- | --- |
| Paint bottom-left red1 on two black spaces | Exact lower-left quarter; partner remains black. |
| Paint both bottom quarters green2 | Ordinary unsplit horizontal half, not disconnected fragments. |
| Paint both quarters in the left physical cell cyan14 | Exact bright vertical half using full-block per-half FG. |
| Paint top-left cyan14 alone on black | Whole targeted quarter dark cyan6; no bright BG, no unrelated darkening. |
| Paint bottom-left green2 over blue-top/red-bottom | Blue top and entire right half remain exact. |
| Paint a blinking lower block's BG while its untouched lower area would change hidden colour | Refuse unless another candidate preserves that hidden area. |
| A requested edit needs three independent colours within one physical cell and no mask fits | Refuse the attempted pair; do not flatten the colours. |
| Gray8 entirely approximates to existing black0 | Feedback and transient intent only; no document/history churn. |

## 6. Same-stroke intent, no-op and history

Keep transient accepted requested-colour intents per source pair for the held
stroke. Re-solve that pair from its stroke-start pixels plus the cumulative
accepted targets, not from earlier approximated pixels as though they were
unrelated artwork. This allows an earlier dark approximation to become exact
bright when a later target makes the pattern representable. It may choose a new
valid representation across already accepted areas; it never expands their set.

For a new target, tentatively add its intent. On refusal, discard only that new
intent and keep the previous successful pair result and intent set. Earlier safe
painting is not rolled back. First-visit deduplication includes refused targets:
repeated movement over the same target does not retry or accumulate changes in
that stroke. A new gesture permits a new attempt. Every target in one stroke has
the single captured requested colour.

If a candidate changes no visible or hidden pixels relative to the currently
published pair, retain that pair's exact bytes/attributes. Still accept its
transient request intent and show approximation feedback where applicable.
Example: gray top-left on black is invisible/no-op, but adding bottom-left in
the same stroke can produce an exact gray physical cell. Intent is discarded on
stroke end and never serialized, copied, logged as artwork or inserted into history.
Painting bottom-left in a **later** stroke protects the previous stroke's top
pixels; it does not retrospectively infer their original requested bright colour.

One changed stroke creates one full-context history transaction from the
stroke-start snapshot to its last safely published snapshot. Repeated visits,
entirely refused strokes and invisible no-op strokes preserve Redo, dirty state
and checkpoint state. Undo/Redo restore exact bytes, owners, FG/BG, Blink and
cursor/selection context—not a rerun of representation selection.

## 7. Publication, termination and failure behavior

Use a dedicated Half Block coordinator for cumulative intent and safe-prefix
publication. Do not graft this onto legacy brushes or assume the current
Freehand planner's new-glyph Blink clearing is appropriate. A candidate publishes
only after validation and successful paired rendering under current ownership.

The artist sees safe published painting while holding the pointer. Distinguish
normal completion from interruption (**approved release refinement**):

- Normal release admits the final valid pointer position/interpolation, then
  closes admission synchronously. Drain only already admitted work, preserving
  captured ownership, and finish one transaction. This must reliably paint a
  quick click whose first render has not finished at pointerup, and include the
  final admitted target. Expected automatic capture loss after release does not
  cancel that bounded completion. No later pointer event adds work.
- Escape, tool/mode/colour changes, chooser/modal entry, focus loss, unexpected
  capture loss, geometry change, leaving artwork or document-resource retirement
  interrupt admission. Keep the last safely published prefix, discard unpublished
  work and transient intent, and finish at most one history transaction. An
  interruption while normal completion is draining also invalidates any remaining
  unpublished work. This is not shape-style rollback to stroke start; Undo reverts
  the published stroke.

Capture document epoch, profile/rendering/renderer identity, mode, colour, button,
pointer identity and artwork geometry at admission. Invalidate synchronously on
interruption; check ownership again after asynchronous work. Queued admission,
pending render and a late release cannot publish extra targets after interruption,
even if the same tool/resources are later restored. Normal release's bounded
drain is the only completion exception above. No opposite button, chord or
modifier may reinterpret an active gesture. Support existing primary-pointer
admission, including the guarded held-mousemove fallback; do not weaken trusted
input or pointer-capture checks.

Undo, save/Save As, export, selection operations, Open/Revert, resource recovery
and close stop held admission and serialize the safe prefix. If a gesture was
already normally released, ordered non-destructive commands wait for that bounded
completion; document/resource replacement may instead retire it with no stale
publication. No command saves an unrendered candidate. Canceled file dialogs/close prompts do
not resume the old stroke. Failed saves retain the existing file/artwork/history
contract. Failed candidate rendering retains the last safe prefix with explicit
feedback; it does not commit a half-converted state or silently alter Blink.

Keep Blink view cadence independent of hover and prefix publication. Half Block
retains all physical flags, never starts/stops Blink by interpreting BG intensity,
and never derives the source image from whichever phase is currently displayed.

## 8. Controls, preview and feedback

Enable only Draw's Half Block button as a mutually exclusive mode, alongside
existing character/Colorize/Blink choices. Retain the existing bar layout and
wrapping. Glyph chooser, Split/Right and Colorize channel controls are inactive
in Half Block but keep their values. Sidebar FG/BG remain usable; changing colour
ends the current gesture before the next captured stroke. Returning to ordinary
drawing restores its existing settings. Preserve current Draw-entry memory
policy and Eyedropper's previous-tool return; no new persistent preferences.

The artwork pointer indicates the exact 10×10 target. While hovering, show the
left/FG candidate's actual visible-phase 20×20 pair result, with a target outline.
Right-drag planning uses captured BG. During a gesture, the footprint corresponds
to that stroke's cumulative accepted intents and current button, not a fresh
independent stroke. Pairing/refusal status must match the same resolver used to
edit; no optimistic ideal quarter preview that differs from output.

Use an amber outline/hatch on **approximated quarters** and a red target marker
for refusal. Accompany colour cues with readable/accessibility status text:
exact, approximated with requested→actual colour and quarter count, or skipped
with a safe reason (text/edge, preservation/Blink conflict or unavailable
representation/resources). Preserve enough contrast for approximation to black.
Do not rely on colour alone or flood notifications for every visited quarter;
summarize skips/approximations once per stroke while hover status can update.

Preview is view-only, static visible phase, and bounded to the affected pair.
Use glyph/preview rendering that cannot supersede an artwork renderer revision.
Version pending previews against pointer target, source revision, resources and
tool generation; hide stale overlays on movement/termination/blocking/disposal.
Overlays must not intercept painting events, change layout, mutate document
state, reset Blink cadence or enter PNG/project/clipboard data. A preview failure
shows unavailable feedback without inventing a safe edit result.

## 9. Architecture and delivery contracts

Three focused responsibilities:

1. **Pure pair resolver/planner:** active-profile candidate inventory, exact mask
   colour constraints, uniform-quarter/approximation ranking, pairing/eligibility,
   both-phase preservation, no-op/refusal results and context normalization.
   Independently testable without Electron; no canvas-based region discovery.
2. **Stroke coordinator:** bounded first-visit path admission, per-pair immutable
   bases/accepted intents, guarded render-before-publication, termination and one
   history transaction. Reuse existing session ordering without changing settled
   Draw/shape behavior. Keep strict data-only command capture; no retained
   caller-owned mutable objects or accessor/proxy traversal.
3. **Input/presentation integration:** half-grid hit testing/interpolation,
   captured gesture ownership, mode controls, resource-safe preview and feedback.
   Use the same core decisions for hover and edits; do not duplicate colour logic.

Keep command batches bounded at the existing maximum128 targets. Deduplication
storage is bounded by the derived maximum48,000 half-cell positions and document
state remains capped at24,000 physical cells. Hover never needs a whole-grid
candidate image. No dependency installation, resource-cap relaxation, unrelated
refactor or speculative performance budget is authorized by this design.

Reuse existing project v2 writes/strict legacy reads, clipboard v3 and shaped
whole-unit selection/clipping rules. Half Block produces ordinary canonical
Big5 units/attributes; it adds no storage version, embedded resources or persistent
stroke intents. Save/reopen restores editable pair identities, split colours,
Blink, source retention and rendering identity. Continued painting uses the
reopened state, not reconstruction from PNG. Copy/Paste/Move preserve retained
units under their existing contracts. PNG remains artwork-only visible phase,
including when export begins while the editor displays hidden Blink.

## 10. Required implementation verification and acceptance

The later implementation plan must name exact interfaces/files/tests, ownership,
commands and resources before execution. It must include:

- Core tests for all quarter subsets, both buttons' colours, both active profiles,
  actual candidate availability/aliases, uniform approximation including gray,
  unchanged unused attributes, visible/hidden preservation, text protection,
  odd-origin pairs/fixed blanks/edges and unsupported input atomicity.
- Same-stroke intent/no-op/refusal/repeat/order tests, full-context Undo/Redo,
  retained Redo/checkpoint for no-op/refusal, and bounded batches/maximum grid.
- Native pixels against the pinned production bundle, not ideal Unicode masks or
  newly generated frozen-corpus baselines. Verify preview/output equality and
  static visible PNG; original corpus assets remain local and unchanged.
- Trusted production input: quick click and final release target under delayed
  rendering, half-grid hit testing, zoom, diagonal/reverse drag,
  left/right admission, mouse fallback, context-menu suppression, control isolation,
  hover/refusal/approximation indications and no overlay leakage.
- Delayed production admission/render races for every termination path, no late
  publication, exact safe-prefix history, dialog/close cancellation, document
  replacement and resource recovery. Use real asynchronous renderer boundaries;
  idle-only helpers are insufficient to prove these cases.
- Authentic original ordinary/split fixtures plus authored Half Block examples:
  paint/revise, Undo/Redo, internal copy/paste/move, save, true Close/reopen,
  continue painting, export PNG beginning in either Blink phase. Preserve the
  documented configuration-specific exclusions and original source hashes.
- Public core, configured aggregate and affected focused Electron checks, including
  accepted Draw/Shape Blink, Fill, Colorize, shape Split, Eyedropper and bar layout.
  Keep the two baseline Fill fixture failures visible and compare them separately;
  do not claim all-tests-green by omitting them.
- Fresh source/test/config/resource identities and full logs locally. Electron
  automation uses isolated authenticated Xvfb through `scripts/headless-run.sh`,
  pinned software rendering, current120s focused bounds/240s aggregate per-stage
  bounds, and explicit shipped overrides after the wrapper. Never use the user's
  desktop for automation, relax assertions or silently increase timeouts.
- Independent Sol integration/review under the project model-resolution policy,
  plus a scoped Linux artist checklist for the final production gestures, preview,
  approximation/refusal, history and editable/PNG workflow. Probe approval is not
  production acceptance. Windows/macOS, rights/distribution and BBS remain separate.

## 11. Review and next gates

- [x] Preserve original artist approach and localized bright-background rule.
- [x] Inspect completed Blink/current masks and obtain interaction decisions.
- [x] Run approved throwaway probes; obtain the three semantic refinements.
- [x] Obtain conversational approval for remaining architecture/preview/delivery
  direction and permission to write this spec.
- [x] Draft and self-review for scope, contradictions and ambiguous approval claims.
- [x] User reviews and explicitly approves this written spec (including the precise
  first-visit, context-normalization, preview and proposed normal-release drain
  versus interruption rules above), after receiving its requested summary
  (2026-11-11: “looks good”).
- [x] Write and self-review the separate
  [implementation plan](2026-11-11-half-block-implementation.md) after that approval.
- [ ] Obtain implementation-plan approval and execution-method/workspace selection
  before product edits.
- [ ] Approved implementation, required verification/review, then separate scoped
  Linux artist acceptance. No automatic broader release or publication approval.
