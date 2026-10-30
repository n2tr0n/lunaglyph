# Bright Fill without iCE — representation amendment

**2026-10-30 precedence:** partial blocks must preserve every unselected visible
colour. FG-only bright edits retain their original glyph; unrepresentable BG
edits skip the whole unit while safe work continues. Full-block replacement is
permitted only for an exactly uniform desired colour in each physical half; this
is not authorization to overwrite another colour or re-pair protected partials.
See [the latest correction](2026-10-30-fill-colour-preservation-checkpoint.md).
Earlier whole-partial flattening clauses below are historical and superseded.

**Latest user-approved supersession (2026-10-29):** unmatched bright spaces or
hidden-nonspace BG no longer cancel representable work. Fill maximum safe selected
cells, leave impossible cells' writes unchanged, and report their count. Both
selected partial cells stay mandatory. Maximize coverage before minimum helpers
and lexicographic pair starts. All prior protections remain; only representability
refusal is relaxed, not atomic render/history publication or resource failures.
The [current design](2026-10-28-visible-colour-fill-design.md) takes precedence.

**Approved boundary extension (2026-10-29):** bright matching runs now admit both
cells of whole partials already selected for replacement, alongside ASCII spaces.
Both cells are mandatory, permitting cross-owner re-pairing without stranding old
continuations. This resolves odd-column blocks splitting blank rows into odd runs.
Unselected partials, existing full blocks and all other glyphs remain ineligible
as helpers. Original connectivity, atomic preflight, physical-cell hidden BGs,
visible helper equality and exact Undo/context restoration remain required.

**2026-10-29 supersession:** the user subsequently approved converting the entire
two-cell glyph of `▁ ▂ ▃ ▄ ▅ ▆ ▇ ▏ ▎ ▍ ▌ ▋ ▊ ▉` to `█` when a
changed Fill touches an original fragment, intentionally replacing its other
colour. The previous partial-conversion deferral/refusal below is superseded by
the [bounded implementation revision](2026-10-28-visible-colour-fill-implementation.md).
ASCII-space matching/helper rules remain unchanged; isolated bright spaces may
still refuse. This does not authorize glyph/font/geometry changes or iCE support.

Status: **Written amendment and implementation Task2a approved by the user
(“proceed”). Task2a pure conversion and production proof verified; updated early
artist feedback pending. Sol-led/current-checkout execution is preserved.**

Extends the [visible-colour Fill design](2026-10-28-visible-colour-fill-design.md).
The existing [implementation](2026-10-28-visible-colour-fill-implementation.md)
is paused at its artist checkpoint, with product changes preserved unstaged.
Alt sampling and the Escape chooser remain deferred.

## Intent and correction

The user reports that bright left-click Fill should work like Moebius without
enabling iCE/bright backgrounds. Moebius achieves this by rewriting block characters
and using bright foregrounds. The earlier claim that bright backgrounds were
necessary was incorrect: that dependency came from our chosen byte-preservation
constraint, not a universal colour requirement.

The user selected this direction: keep eight backgrounds, prefer attribute-only
edits, permit exact Big5 block conversions where necessary, preserve pixels outside
the selected region, and refuse an entire fill if it cannot be represented safely.
Start with spaces and solid blocks; partial-block conversion comes later.

This amendment changes the old **never change bytes/ownership** rule only for the
explicit ASCII-space conversions below. It does not permit arbitrary character
replacement, loss of original-source retention, or a generic image-paint layer.

## 1. First supported conversion

Retain the existing region discovery and source-pixel selection. Compute the desired
colours from the original document before changing any cells.

1. If all required writes already fit the model, use the existing attribute-only
   path. No gratuitous conversion or normalization, even on a normal-colour fill.
2. For a bright destination needing BG writes, identify selected **ASCII space**
   cells. A space's whole visible cell is its BG region; the existing graph cannot
   select only part of that space.
3. Cover those selected spaces with non-overlapping, horizontal two-cell spans of
   original ASCII spaces on the **same row**. A span may include an unselected
   ASCII-space helper only when necessary. It may not consume a cell belonging to
   an existing Big5 glyph, hidden nonspace character or ordinary visible text.
4. Replace each span with an exact-profile, two-cell `█`. Its left/right foregrounds
   independently encode each cell's desired visible colour: bright destination for
   selected cells, original BG for an unselected helper. BG values stay within0–7;
   retain each space's original BG as the new, unused BG rather than inventing
   bright backgrounds. Old unused space FGs are not promised to survive conversion.
5. Existing `█` glyphs only need their selected FG attributes changed. Preserve their
   exact bytes, owner relationships, unselected half colours and unused BGs.
6. Validate the complete candidate and prove that every converted span displays
   exactly the desired colours. Commit all changes together through existing
   render-before-commit/history guards. No partial result is published.

New `█` placement uses the active profile's `encodeExact('█')` result only after
checking that lookup gives a supported two-cell full block. This is explicit new
content, not canonicalization of imported identities. If absent/unavailable under
the exact active resources, refuse safely; do not insert CP437 code219 or change
the mapping/font/geometry profile.

## 2. Pair selection and boundaries

Choose pairs independently within each maximal run of original ASCII spaces:

- Every selected space requiring a bright BG must be covered exactly once.
- Unselected spaces may be left alone. Minimize the number of helper cells whose
  representation changes; break ties by lexicographically smallest sorted list
  of pair starting columns. This makes the result deterministic, not seed-order
  dependent. A bounded row-run matching/DP over at most80cells is sufficient.
- Pairing must consider both left and right candidates, not a greedy right-only
  choice. It may not cross a row edge, use an overlapping pair, move cells or
  change either half of an existing Big5 glyph's ownership.
- Keep unselected helper pixels exactly unchanged. Only its ASCII-space identity,
  ownership and unused attributes may change as explicitly allowed here.
- If no complete covering exists, refuse the entire click. Do not extend the
  region, erase text, steal a continuation cell, change layout or approximate.

One isolated selected space between visible characters may remain unrepresentable.
That is an honest Big5 one-cell-versus-two-cell limitation; it is not an iCE toggle
or a reason to mutate those characters.

## 3. Examples

| Before | Bright-red Fill result |
| --- | --- |
| Two adjacent green ASCII spaces | One two-cell Big5 `█`, both FG halves bright red; ordinary unused BGs. |
| One green space beside one blue space outside the region | If a helper is necessary, one `█` with bright-red FG in the selected half and blue FG in the helper half. Blue pixels remain identical. |
| Demo A's one green space followed by green `█`, with a black space to its left | Pair the selected space with that left black space. The new block has black left FG/red right FG; existing green `█` becomes red using FG edits. No black helper pixels change. |
| Three selected green spaces with a neighbouring blank helper | Two non-overlapping full-block pairs; one helper preserves its old colour. Pick the minimum-helper covering deterministically. |
| Single selected space trapped between visible text and an existing Big5 glyph | Refuse unless another legal adjacent ASCII-space partner exists. Never split or overwrite the existing glyph to force a fit. |
| Existing green `█` | Attribute-only bright FG edit; no byte conversion. |
| Supported partial block whose selected region already uses FG only | Existing attribute-only bright fill still works. |
| Partial block whose selected region requires bright BG | Refuse in this first slice; exact alternate-shape conversion is not implemented speculatively. |

## 4. Other participating content and atomic refusal

Normal destinations0–7 continue using the previously approved attribute-only rules.
Existing FG-only bright edits continue working on supported blocks.

If a connected region also requires bright BG on partial blocks or hidden nonspace
characters, this first conversion slice refuses the **whole** fill. Converting its
spaces while leaving the rest unchanged would be a partial-fill bug. A future
partial-block amendment must show exact representability using validated glyphs,
not assumed ideal half shapes or arbitrary font outlines.

Use a specific diagnostic such as `FILL_NOT_REPRESENTABLE`, with feedback:
“This fill cannot be represented with supported Big5 blocks without changing
other artwork. Nothing was changed.” This replaces the misleading bright-background
requirement for conversion refusal; it does not assert that iCE is necessary.
Missing required full-block resources should identify that prerequisite separately.

Refusal, no-op and failed/stale rendering preserve all artwork, source metadata,
history, Redo, checkpoint, dirty state and existing display. Same-colour clicks do
not re-encode spaces merely because a different representation would also fit.

## 5. Cursor, ownership and history

Combining two ASCII spaces changes valid owner boundaries. Preserve logical
character integrity rather than leaving a cursor or selection at an orphan owner:

- Resolve the previous cursor x/y against the candidate; snap x to its resulting
  owner if the cursor's space became a continuation. Preserve preferredX and row.
- Preserve the previously selected physical cell (`selection.x + selection.half`)
  by resolving its new owner and setting half to its offset0/1. No selection
  expansion; Fill still requires no active rectangle/clipboard preview.
- Keep unrelated character units/aliases and attributes exactly unchanged.
- One fill is one full-context transaction. Undo restores exact original bytes,
  unused attributes, owners, cursor and selected half; Redo restores the candidate.
  A visual helper's unchanged pixels do not make its metadata irrelevant to Undo.

Original ANSI source retention remains untouched. Existing `.mb5` can already store
valid space pairs or two-cell glyphs; no schema, migration or export guarantee is
added. Reopen and continued editing must validate the new owners normally.

## 6. Verification and implementation boundary

Extend the current pure Fill planner with an isolated space-pair conversion planner;
do not replace the tested visible-region graph or grow a generic glyph optimizer.
Strict captured point/colour requests and all session/input ownership guards remain.

Test-first coverage must pin:

- Literal two-space, odd-run/helper, left-helper/right-helper and deterministic
  matching cases; row0/last-row and col0/79; no overlap, wrap or existing-unit split.
- New byte identities and both FG/BG pairs, exact unchanged helper pixels, existing
  block aliases retained, and no old unused-FG preservation promise on converted spaces.
- Late unrepresentable partial/hidden-nonspace fragments cause whole-click refusal
  without a candidate publication or history change.
- Cursor/selected-half normalization inside either converted cell; exact context
  Undo/Redo, save/actual Close/reopen/continued editing and artwork-only PNG.
- Pure literal pixel/attribute oracles independent of the conversion algorithm;
  actual production bright-FG clicks on the existing demo and exact pinned renderer.
- Malformed/stale requests, queued palette changes, failed rendering and resource/
  tool/modal/document cancellation retain existing guarantees.

Use the existing persistent evidence root and isolated Xvfb setup; no desktop
launches, timeout relaxation, restricted asset copying, new font/profile choices,
bright-background/iCE implementation, Alt sampling or Escape chooser. Update the
existing bright-refusal test deliberately: ordinary spaces now convert, while
genuinely unrepresentable content still proves atomic refusal. Do not simply
delete that regression or claim full Moebius/BBS/Windows/macOS equivalence.

## Review gate

The user approved this written expansion, including helper metadata changes,
deterministic space pairing, contextual cursor snapping and deferred partial-block
conversions. The [existing implementation plan](2026-10-28-visible-colour-fill-implementation.md#task-2a-bright-space-conversion-without-ice)
contains the approved Task2a, now implemented to the automated proof checkpoint.
Preserve Sol-led execution/current checkout preference. Updated artist feedback
precedes the remaining controls/final integration checks; no Git actions are authorized.
