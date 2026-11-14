# Replace conversion and Moebius-style bright BG selection — revised design

Date: 2026-11-14

Status: user-approved written design, 2026-11-14. The user approved the linked
proposal after its scoped summary, including the Colorize policy. Earlier “proposed”
labels identify coordinator defaults presented for that approval; they are now part
of this approved scope. This supersedes first-draft Replace semantics for the revised
slice, not its historical verification evidence. Implementation planning follows;
no product files changed during design preparation.

## 1. Intent and confirmed decisions

The first Draw Replace implementation substitutes exact stored colour indices,
preserves every character and always darkens a bright replacement written to BG.
The user found this unsuitable: dark fills must be able to become visibly bright.
Automated agreement with the first design is not acceptance of the revised workflow.

The user explicitly clarified:

- Replace may convert spaces/block characters as necessary.
- Use the same **best-fit rule as Draw Half Block**: try conversion to keep the
  requested colour bright; use its dark counterpart only where necessary to avoid
  damaging other artwork. Do not always darken or promise that every result stays bright.
- Replace must not introduce Blink. This differs from drawing ordinary characters.
- Bright colours must be selectable as BG. For ordinary character drawing the
  intended convention is **Moebius-style**: bright BG selection means the dark
  counterpart background plus blinking foreground, not an actual bright background.
- iCE support is later, separate work. There is no real bright document BG in this slice.

The policies below fill in consumer/boundary cases for review. They are proposed
engineering/product decisions, not additional behavior the user has already accepted.

## 2. Approaches and size

Considered approaches:

1. Keep exact stored-attribute Replace and always darken BG: already implemented,
   but rejected by the user's dark-fill-to-bright feedback.
2. Introduce real sixteen-colour document backgrounds/iCE now: broader model,
   storage/render/profile/export implications, and not the requested convention.
3. **Recommended/selected direction:** retain the existing document model; let the
   palette select all sixteen colours; interpret that selection according to the
   tool; add safe block conversion and localized darkening to Replace.

This is a shared colour-input integration change plus a coupled Replace planner,
not a one-line fix. Deliver in two implementation tasks/slices under one approved
spec: (A) palette intent and its consumer adapters, (B) Draw Replace conversion.
Keep a separate implementation plan after design approval. No prototype/build is
authorized merely by selecting the direction.

## 3. Palette selection is not a document attribute

### Selection and storage

- Sidebar BG and the existing drawing-bar Right BG selectors accept 0–15, retaining
  their current visual arrangement and input gestures. Bright choices no longer
  fail or show “background unavailable.” Selection alone edits no artwork.
- Keep the actual chosen index in transient colour-selection state, including a
  bright BG used as Replace's source. Do not globally mask it to0–7 when chosen.
- Document cells remain `{owner, bytes, fg:0–15, bg:0–7, blink:boolean}`.
  Normalize at the consumer's operation boundary, not in the document validator.
- `.mb5` v2, shaped clipboard transport, mapping/font/geometry, actual Blink timing
  and static visible-phase PNG behavior remain unchanged. Palette choices are not
  new editable-project metadata; no persistence schema/migration is proposed.
- Continue capturing selected values before queues/rasterization and retire active
  gestures on settings changes. Late callbacks must not reinterpret a new selection.

### Proposed consumer table

| Consumer | Meaning of BG selection8–15 | Meaning of BG selection0–7 / preservation |
| --- | --- | --- |
| Draw Character, Line/Rectangle/Ellipse Character, bank placement/stamping, direct text and external plain-text paste | Write `bg = selectedBG - 8`, `blink = true`; FG unchanged. Split character halves resolve their own left/sidebar or Right BG independently. | Newly authored characters use selected BG with Blink false, as ordinary character creation does today. |
| Draw/shape/standalone Colorize with BG channel enabled | Paint the corresponding dark BG and set Blink true on the same existing target cells/halves. Do not replace their characters. | **Proposed compatibility policy:** retain existing Blink when painting normal BG, as current Colorize does. Use the existing Blink removal action to clear it. |
| Colorize with BG channel disabled | BG choice is unused; do not change BG or Blink. FG-only is never a covert Blink edit. | Same. Both channels off remains a no-op. |
| Half Block Draw/shapes, BG/right-button paint action | This is a requested paint colour, not a Blink flag. Use the existing conversion/darkening rules without introducing Blink. | Existing behavior unchanged. |
| Draw Replace | This is exact colour-to-find8–15, not “dark colour plus Blink.” Find it in the addressed artwork; never synthesize Blink from source/destination selection. | Exact source0–7, likewise not a Blink instruction. |
| Fill | Uses selected FG; BG selection is irrelevant. | Existing Fill behavior unchanged. |
| Blink apply/remove tool | Palette BG does not alter its explicit apply/remove action. | Existing behavior unchanged. |
| Existing independent Apply colours selectors | Stay0–7 in this slice, with their current independent workflow. They are not the shared sidebar or drawing-bar Right selectors. | Existing behavior unchanged; no hidden bright value passed into them. |

Text insertion/paste must resolve the new character attributes consistently, while
internal artwork clipboard paste preserves transported attributes instead of
applying the palette. Cleanup spaces created by Delete, overlap cleanup, row shifts
or paste padding retain their existing non-Blink policies; a bright selection must
not make a clear/cleanup operation start blinking. Untouched cells retain their flags.

### Sampling and previews (proposed)

- Eyedropper continues to preserve the actual separate per-cell Blink metadata; it
  must not reinterpret every existing blinking dark-BG cell as a bright source colour.
- Preserve the existing colour-only Eyedropper behavior: sample actual FG/BG and
  physical left/right pairs, leaving BG selections in0–7. It does not copy Blink into
  the palette in this slice. A source bright fill is sampled as its actual bright FG;
  the artist may select that colour as BG for Replace through the now-enabled palette.
- Glyph previews resolve a selected bright BG to its actual dark background for
  static rendering; no bright-background preview or new preview animation is promised.
  Tooltips/hints describe the per-tool meaning so a bright swatch is not mistaken
  for an implemented iCE background. Keep artwork Blink animation unchanged.

## 4. Draw Replace — revised operation

### Target and match

- Sidebar BG is the source0–15; FG is destination0–15. Primary click/drag and
  existing physical-cell stroke geometry remain. No shape Replace, flood/global
  replacement or selection-restricted mode is introduced.
- Source colour is exact: source1 never means bright9, and source9 never means
  dark1 plus Blink. Split/Right/channel switches remain inactive/remembered in Replace.
- Determine matches from the gesture-start artwork and accumulated physical targets.
  Never discover new matches from converted intermediate output or a helper cell.
- For ordinary text/non-convertible glyphs, retain character bytes/owners and exact
  FG/BG channel substitution. Matching FG may become bright. A matching BG with a
  bright destination uses its dark counterpart if conversion is not permitted.
  Do not turn letters, Han, punctuation, triangles or arbitrary symbols into blocks.
- **Proposed match policy:** retain Moebius-style exact attribute matching, including
  matching attributes currently unused by a glyph. An unused matched FG on a space
  can therefore be changed by direct substitution and create history, even though
  its present pixels do not change. Selecting source/destination is an explicit
  attribute-substitution intent; conversion adds a better visual representation,
  not a new pixel-eyedropper/flood matching rule. A Blink flag never supplies a match.

### Convertible content and pairing

- Candidate block repertoire is exactly the active profile's existing Half Block
  rectangular repertoire (U+2581–U+258F), not all vaguely block-like glyphs.
  No new geometric identity, font asset, mapping or alias normalization is approved.
- An existing supported two-cell block is solved as its whole encoded owner, even
  when only one physical half is touched. The untouched half's visible appearance
  and its hidden Blink phase must be preserved, though the shared block code may change.
- For ordinary ASCII spaces, use Half Block's existing even-column two-space pairing
  as the bounded first policy. Both original positions must be independent spaces,
  and the pair must fit the row. Do not consume neighboring text or cross rows.
- An unbrushed helper space may participate in a converted Big5 pair only if it
  retains exactly its original colours/appearance in both Blink phases. Its encoded
  representation may change; this is a deliberate conversion exception, not lost input.
- If a safe block/space pair is unavailable, use the non-converting substitution
  fallback on the addressed cell. This may darken the requested destination BG, but
  may not corrupt a character or recolour an unaddressed neighbor.

### Best fit, not always-dark substitution

For each convertible pair, build a replacement intent on its source colours in
the addressed physical cells. Evaluate possible supported block shapes plus the
unchanged original representation. This is inspired by the Half Block solver, but
**not a direct call with a quarter mask**: Replace may select irregular foreground/
background fragments inside one quarter, unlike a uniform Half Block paint target.

**Phase-mask rule (engineering proposal):** compute visible and hidden replacement
masks independently from the corresponding original phase's colour indices in each
addressed cell. The visible mask is not reused as a hidden-phase stencil. In a
blinking cell with unmatched FG and matching BG, visible FG pixels stay unchanged;
matching visible BG pixels and the whole matching hidden BG may be replaced. This
is how direct channel substitution already behaves. Candidate conversion must
obey the same two original-phase masks; otherwise it is rejected in favor of a
safe candidate/direct fallback. Never match newly generated pixels.

Every accepted candidate must:

1. Preserve every pixel whose source colour is not selected for replacement, in
   both visible/hidden Blink phases, and preserve every unaddressed cell's pixels.
2. Preserve each original physical cell's Blink flag, whether true or false.
   Replace never adds or removes Blink to obtain a colour.
3. On selected pixels, use the requested destination, or its corresponding dark
   counterpart only where a background representation is necessary. Never choose
   another hue, dim an unmatched colour or introduce arbitrary pixel approximations.
4. Remain valid encoded content with supported mappings and fixed-cell occupancy.

Prefer the candidate that keeps the most requested visible pixels bright. Among
equally accurate candidates, preserve existing byte identity if possible, then
minimize attribute changes, using a deterministic encoded-byte tie break. Conversion
must improve requested visible brightness over direct substitution, not merely
rewrite an equivalent block/space encoding. Prefer preserving unrelated unused
attributes; alter them only if the chosen representation requires it. Hidden
phase constraints may require a dark fallback even when the visible phase can
retain brightness. Ordinary direct substitution remains a safe fallback; no broad
“close enough” renderer tolerance is introduced.

Re-solve each affected pair from its immutable stroke-start cells plus accumulated
targets. This avoids path/order/chunk-dependent conversion or accidental repeated
replacement. A published prefix remains undoable when a gesture retires or raster
fails, following Draw's existing lifecycle; no shape-like all-or-nothing rollback.

### Context, history and feedback

- Conversion may change space/block bytes and owners only inside its bounded pair.
  Update cursor/selection owner references if necessary without shifting the physical
  target. Preserve raw imported source, diagnostics, profile/rendering configuration,
  rows/columns and all unrelated context.
- One changed stroke is one complete Undo/Redo operation, including helper encoding
  changes and intentional matching latent-attribute edits described above. A truly
  unchanged snapshot must not consume Redo or mark the document dirty. Do not make
  equivalent-encoding-only conversions into edits when direct substitution is a no-op.
- **Proposed feedback:** no dialog for darkening. Use one compact per-stroke status
  summary when a requested bright replacement had to darken, following Half Block's
  informative feedback rather than falsely implying exact bright output. Report
  genuine failures separately; never announce approximation for ordinary source/dest
  no-ops or untouched matches. Preview-marker UI is not added in this slice.

## 5. Concrete acceptance examples

| Action | Expected result |
| --- | --- |
| Replace dark-blue space with bright blue, safe space pair available | Convert to supported block representation with visibly bright blue; helper looks unchanged; no new Blink. |
| Replace a block fragment with bright colour that can be represented using another supported shape | Change the block representation, retain requested brightness and every other colour. |
| Replace a fragment whose bright result would need an unavailable bright BG | Use its dark counterpart only on the necessary selected fragment(s), not all matches. |
| Replace dark BG behind ordinary letter A with bright blue | Preserve A; use dark-blue BG fallback; never turn A into a block or set Blink. |
| Select bright blue as BG and draw A in Character mode | A blinks on dark blue; selecting the swatch alone changes no artwork. |
| Select bright blue as BG and Replace it with green | Match actual bright-blue source colour; do not match merely blinking dark-blue cells. |
| Replace source and destination are the same | Exact no-op, no converted bytes, new history or dirty state. |
| Colorize FG-only with a bright BG selected | Only FG changes; original BG/Blink retained. |

Unfamiliar conversion interactions require early user feedback on a small concrete
tested slice before full integration, not another full feature build before seeing
the problematic dark-fill-to-bright example. Prototype feedback is not final acceptance.

## 6. Verification and boundaries

Pure tests must independently author expected colour tiles/snapshots for exact,
localized darkening, protected text, both physical halves, helper spaces, odd-origin
existing blocks, row edges, aliases, different Blink flags and both phases. Exercise
deterministic replay across target order/batch boundaries, no-op Redo, strict command
capture and all new palette-to-consumer boundaries.

Trusted Electron checks use isolated authenticated Xvfb/software rendering through
`scripts/headless-run.sh`, existing pinned resources/timeouts, local and shipped
profiles, and explicit completion evidence. Cover bright selections in sidebar/Right,
ordinary typing/bank/Draw/shapes/Colorize, inert selection, captured values, modal/tool/
resource retirement and affected existing tools. Authentic originals remain local;
test full-context history, actual editable save/Close/reopen/continued editing,
internal/external clipboard behavior and PNG against the displayed artwork path.
Do not weaken old assertions merely to accommodate new behavior: identify which
contract is deliberately revised and retain unrelated invariants.

The earlier1270public/1273configured/24native results validate only first-draft code,
not this proposal. No new product RED/GREEN, prototype or desktop acceptance is
claimed here. No iCE, schema/profile/renderer change, real bright document BG,
shape Replace, standalone Colorize retirement, ANSI export, optional IME, new assets,
Windows/macOS/BBS compatibility or release authorization. No staging/commits/pushes.

## 7. Research and current checkout

Read-only inspection: clean `p5.1.a`, HEAD `6724b92` (`'replace' function first draft`),
which the user committed since the earlier execution. Preserve that work; no agent
Git action is inferred or performed.

Relevant source:

- `replace-edit.js`: current exact matching and unconditional `to % 8` BG fallback.
- `half-block-pair.js`: bounded space/block pairing, actual rectangular repertoire,
  source visible/hidden pixels, conditional darkening and deterministic candidate rank.
- `fill-edit.js` / `fill-conversion.js`: existing bright fill uses foreground blocks;
  raw background-attribute substitution alone cannot produce that result.
- `typing-palette.js`, `panel.js`, `drawing-attributes.js`, `session.js`, `line-command.js`,
  `colorize-command.js`, `colorize-edit.js`, `text-edit.js`, `row-edit.js`,
  `stroke-edit.js`, `stamp-input.js`, `session-selection.js`, `clipboard-codec.js`:
  current0–7 assumptions and locations that currently force Blink false.
- Retained Moebius `app/document/palette.js` and `app/libtextmode/libtextmode.js`:
  selectable16 BG values; non-iCE rendering interprets high BG values as dark BG
  plus blinking foreground. These are workflow evidence, not Big5 terminal authority.

The approved Blink specification makes Blink independent of BG intensity and did
not permit Half Block darkening for ordinary colour tools. This proposal deliberately
extends the user-selected conditional fallback **only to Draw Replace**. It does not
silently change Fill or reinterpret imported cell BG/Blink. Moebius-style palette
input resolves to the existing independent fields rather than overloading stored BG.

## 8. Approval gate

Independent read-only builder check completed with explicitly resolved
`openai/gpt-6.1-sol#medium`, session `ses_e252b7368ffe1L9OC4j0Rf57dy`. It asked for
two clarifications: phase masks and whether unused-attribute substitutions are real
edits. The proposed phase-mask and exact-attribute policies above settle these
explicitly; they are coordinator proposals subject to the same user approval,
not pre-approved new semantics. The reviewer found the cumulative stroke and shared
consumer tables sufficiently specified to plan if approved. No tests or implementation
were performed by that review.

Written proposal approved in chat after the linked scope summary. Next: prepare and
review a separate implementation plan and verification matrix. No staging/commits.
