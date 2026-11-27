# Artist workflow and tested limits

**Status: scoped Linux P4/P4f accepted.** See the
[closeout inventory](../superpowers/plans/2026-10-17-p4-accepted-p5-handoff.md). This is scoped desktop
acceptance, not cross-platform readiness or exact web-drawer agreement.
Combined-workflow checks, sheet generation and the 31-command final matrix have
passed. The user reported **“all five passed”** for create/rearrange, revise,
Undo/Redo, save/close/reopen/continued editing and PNG checks on 2026-10-17.
Limited drawer feedback is recorded below; exact drawer equivalence remains
unverified. See the
[execution record](../superpowers/plans/2026-10-17-p4f-artist-workflow-execution.md)
and [P4f plan](../superpowers/plans/2026-10-17-p4f-artist-workflow-implementation.md)
and [project specification](../architecture/project-spec.md).

## Drawing workflow

### Contextual toolbox (P5.1 first slice)

The left sidebar now has **Select/Text** and **Draw** below the colour swatches.
New documents start in Select/Text. Draw initially uses **Freehand**; choose
**Stamp** in the top bar for the existing spaces-only click operation. Switching
to Select/Text and back remembers the Draw mode, chosen brush and split-drawing
settings within the current document. Successful document activation resets the
transient tool settings; they are not saved preferences.

The top bar shows Draw mode and Split drawing only in Draw. Select/Text restores
the existing-character colour controls and selection actions. Character banks
remain shared. **Colorize**, **Fill**, and **Eyedropper** are also sidebar tools:
Colorize shows Paint FG/BG controls, Fill shows its hover readout, and
Eyedropper samples once then returns to the previous tool (Escape cancels).
Shapes remain in **Other tools** until their separate migration. Warnings remain
available across contexts, and switching tools keeps the toolbar height stable.

Finish or cancel a floating block, or deselect a rectangle, before entering Draw.
Active strokes finish through the existing history path before a tool change;
tool-only changes do not edit artwork or add Undo steps. The Insert key, Edit
menu toggle and far-right `Ins` indicator remain independent of the drawing tool.

This slice has automated headless checks and user-reported scoped approval
(“looks good”), not per-case native-platform evidence. See the
[execution record](../superpowers/plans/2026-10-25-contextual-toolbox-execution.md).
The [utility-tool follow-up](../superpowers/plans/2026-10-25-toolbox-utilities-execution.md)
has separate verification and still awaits user-reported desktop acceptance.

### Fill hover readout

While Fill is active, its compact **48px** toolbar centers only **Code**,
**Foreground**, and **Background**, using the glyph-bank typography and preview
style. Each field is inline (caption with colon, value, preview), with 12px labels
and 14px Roboto values aligned on a shared text baseline, with centered previews.
The Code/value/glyph group has extra separation from the
two colour groups; the full visible row remains centered. Other tools retain their existing
toolbar height for now. Move over artwork to inspect it without
clicking. Code shows original encoded bytes in hexadecimal, such as `0x41` or
`0xA262`. Colours are numeric palette indices with swatches for the physical
cell under the pointer. The character preview shows the full glyph with both
halves' actual colours, using the editor renderer rather than browser text.
Both halves share the byte ID but may show different numeric colours and swatches.
Byte aliases retain their own IDs.

Hovering does not select, sample into the palette/brush, move the cursor or add
history. Leaving artwork or changing context clears the readout; same-document
edits/Undo/Redo update a still-valid stationary hover. Normal controls return
when leaving Fill; important diagnostics remain accessible. Filling behaviour
is unchanged: the current spaces/invisible-region colour bucket and its existing
colour source remain. Broader Fill fixes are separate later work. See the
[execution record](../superpowers/plans/2026-10-25-fill-hover-execution.md) for
automated evidence and pending desktop acceptance.
The [UI style conventions](ui-style.md) document reusable roles for future
tool-context refinement, not a global restyle or height change for other tools.

Create or open artwork, choose a character from the banks/chooser, choose a tool,
and draw on the fixed cell grid. Stamp places a character in eligible spaces;
Freehand overwrites along a stroke. Fill colours eligible spaces/invisible regions
and respects visible barriers; it is not general character-replacement flood fill.
Colorize paints a physical cell, so it can change one half of a two-cell unit.
Eyedropper samples the whole exact-byte character and both physical halves' colours,
regardless of which half is clicked. Lines, rectangles and ellipses share Draw's
transient Split/Right FG/BG settings in Character and Colorize modes. In Character
mode, Split off uses sidebar colours uniformly; Split on uses sidebar colours on
the physical left and Right colours on the physical right (ASCII uses sidebar
colours). In shape Colorize, Split off applies enabled channels uniformly to each
touched character; Split on uses physical left/sidebar and right/Right colours,
even when the outline touches only one half. Disabled channels are preserved, and
both disabled means no edit or history. Shape Colorize remains a physical-cell
path that expands each touched owner to its full character, so its partner may be
affected outside the outline; geometry is unchanged. A setting change cancels the
pending shape. Draw's Split-off physical-cell Colorize and standalone Colorize
remain unchanged. These shape controls are implemented, independently reviewed
and automatically verified on Linux, with scoped user acceptance on 2026-11-10. Two
separately run baseline Fill failures remain documented; see the
[shape Split execution record](../superpowers/plans/2026-11-09-shape-split-execution.md).
Selection, Copy/Paste
and Move operate on the grid. Undo/Redo applies to artwork edits, not preferences.

### Blink

Draw's **Blink** toggle is a separate painting mode: left click/drag applies
blink, right click/drag removes it, one physical cell at a time. Either half of
a Big5 character can blink independently. One changed stroke is one Undo.
Bytes, characters and colours are not replaced. Split/Right colours and FG/BG
channel settings are retained but inactive for Blink. Eyedropper can return to
Blink; it still samples colours, not a blink brush setting.

The editor alternates 500 ms visible / 500 ms hidden. Hidden marked cells show
their own background, not transparency or bright backgrounds. Animation pauses
while the window is inactive/hidden; resuming starts visible. PNG and glyph
previews always show the static visible phase.

Editable saves now write `.mb5` version 2; strict version-1 projects open with
blink false without becoming dirty from migration alone. Internal clipboard
version 3 preserves blink and continues reading strict old v1/v2 payloads.
New character placement and structural clearing start nonblinking; colour edits,
movement, Copy/Paste and Undo/Redo preserve retained flags. ANSI import accepts
SGR 5/25/reset; genuine ANSI output is still deferred.

Implementation, automated verification and independent review are recorded. The
user confirmed the scoped Linux Blink desktop checks passed on 2026-11-10;
this is user-reported acceptance, separate from automation. See the
[Blink execution ledger](../superpowers/plans/2026-11-10-draw-blink-execution.md)
for independent review, the earlier unreproduced native-key assertion and two
unchanged baseline Fill fixture failures. This is not an all-tests-green claim.
Draw acceptance does not establish Shape Blink acceptance. Half Block, colour
Replace, Windows/macOS and BBS/export compatibility remain separate.

Line, Rectangle and Ellipse now offer a separate **Blink** mode: left drag applies,
right drag removes, using the existing Line endpoints, Rectangle corners or
Ellipse centre-out geometry and Outline/Filled style. Unlike shape Colorize,
Blink touches only physical cells on the shape, never the other half just because
it belongs to the same character. The selected drawing character does not change
that footprint. Spaces can retain Blink too.

While held, the shape is a replaceable preview; changing the endpoint does not
leave a trail. Release commits one Undo step. Cancellation drops the entire
candidate, unlike Draw's already published stroke prefix. Tool/style/modal,
geometry or document/resource changes, capture loss and blur invalidate it.
Split/Right and channel settings remain stored but inactive. Clicking active
Blink returns to Character; Colorize is directly selectable. Eyedropper can
return to shape Blink without applying sampled Blink flags.

Shape Blink automated verification, independent review and the cancellation-cadence
correction are complete. The user confirmed the scoped Linux desktop checklist
passed on 2026-11-10; this is user-reported acceptance, separate from automation. See the
[Shape Blink execution ledger](../superpowers/plans/2026-11-10-shape-blink-execution.md).
No native desktop acceptance is inferred from the automated checks.

### Colour Replace

In Draw, Line, Rectangle or Ellipse, select **Replace**: sidebar **BG is the exact
colour to find**, and **FG is its replacement**. Primary click/drag targets
physical terminal cells, regardless of selected character width. Unlike shape
Colorize, shape Replace does not expand a touched half to a whole Big5 character.
Normal and bright source indices are distinct; blinking on a dark background is
not a bright-background source match.

Ordinary characters retain their bytes. Supported spaces/rectangular blocks can
convert to keep the replacement bright when safe. A converted partner outside
the shape must keep its appearance in both Blink phases. Where brightness cannot
be represented safely, only necessary fragments use the dark counterpart, with
one compact notice per committed changed gesture. Replace never adds/removes Blink.
Split/Right and Colorize channel settings are remembered but inactive.

Line retains its endpoints, Rectangle its opposite corners, Ellipse its
centre/radius, and Rectangle/Ellipse their Outline/Filled styles. Held previews
are rebuilt from the starting artwork using only the current shape; shrinking
or reversing does not leave a trail. Release commits one complete Undo/Redo step,
including converted helper encodings. Cancellation, tool/style/colour/chooser,
geometry or document changes discard the candidate rather than commit a Draw-like
stroke prefix. Clicking active shape Replace returns to that shape's Character mode.

The user reported “approved” for the five-part normal-launch Linux desktop
checklist on 2026-11-15; see the
[execution record](../superpowers/plans/2026-11-15-shape-replace-execution.md).
This is scoped user-reported acceptance, not new automated, per-fixture,
screenshot or compositor evidence. No iCE, BBS export/fidelity, Windows/macOS,
whole-P5 or release acceptance is implied.

### Draw Half Block

Draw's **Half Block** mode paints one physical 10×10 half-cell at a time. Left
click/drag uses sidebar FG; right uses sidebar BG. Drag to build quarters,
horizontal/vertical halves or three-quarter patterns. Click active Half Block
again to restore the remembered character mode. Glyph/Split/Right/channel choices
remain stored but inactive; Eyedropper can return to Half Block.

Only active-profile two-cell rectangular blocks (U+2581–U+258F) and independent
ASCII spaces are eligible. Existing pairs retain their boundaries; spaces pair
at columns0–1,2–3,etc. Text, triangles and unsupported marks remain protected even
when invisible. Odd final columns and unrepresentable targets are skipped; safe
painting continues. Both Blink phases and every physical Blink flag are preserved
outside the stroke's accepted targets. No font, clipping or geometry is adjusted.

Exact requested colour wins. If bright BG is unavailable, only affected painted
quarters use the corresponding dark index (14→6 cyan,11→3 yellow,8→0 gray/black).
Each painted quarter stays uniform, never striped. Earlier approximations can
become bright as more targets are accepted **in the same stroke**; later strokes
protect earlier pixels. Invisible results preserve bytes, Redo and dirty state.

Hover previews the actual visible pair result, with a10×10 marker, amber hatching
on approximated quarters, red refusal and readable status. These overlays never
enter clipboard, projects or PNG. One changed stroke is one exact Undo/Redo.
Normal release drains already captured targets, including quick clicks/final tips;
Escape, tool/colour/modal/focus/geometry/capture changes retain only the safely
published prefix. Interrupted gestures never resume through late events.

Editable project v2, shaped clipboard v3 and static visible-phase artwork-only
PNG remain unchanged. This Draw slice did not add shape Half Block (see its later
follow-up below), larger tips, Replace, iCE or ANSI export. Implementation, automated verification and independent review
corrections are recorded in the [Half Block ledger](../superpowers/plans/2026-11-11-half-block-execution.md).
On 2026-11-11 the user reported **“all six passed”** for the scoped Linux desktop
checklist. This is user-reported acceptance, separate from automation, not
cross-platform/BBS or broader release approval. The two historical automated Fill
fixture failures remain documented; desktop acceptance does not erase them.

### Line, Rectangle and Ellipse Half Block

The three shape bars now offer **Half Block** on the same 10×10 half-cell grid.
Left paints sidebar FG; right paints sidebar BG. Line is one half-cell thick;
Rectangle uses opposite corners; Ellipse remains centre-out, with equal radii
forming a circle. Rectangle/Ellipse retain sidebar right-click Outline/Filled.
There is no new Shift constraint. Click active Half Block to return to Character;
glyph, Split/Right and channel choices stay remembered but inactive in this mode.

Held movement replaces the whole actual-result preview from the original artwork,
so shrinking or reversing leaves no residue. Release commits one exact Undo/Redo;
Escape, leaving artwork or other interruption cancels the **entire shape**, unlike
Draw's retained painted prefix. Save/Undo after normal release waits for its final
candidate; held input is canceled before the command operates.

Each original Big5 pair is solved with all of the current shape's targets together.
If a pair cannot preserve untargeted pixels and Blink in both phases, it stays
unchanged rather than accepting a subset. Other safe pairs may still draw. Pairing,
protected text, active-profile resources and uniform bright-to-dark approximation
follow Draw's rules above. Actual static visible-phase previews show amber
approximation/red skip markers and readable counts; completion reports final
counts once. No-op shapes preserve bytes, Redo and dirty state. Editable project,
clipboard and artwork-only static PNG formats are unchanged.

Automated verification and independent review/corrections are complete for this
scoped implementation. The user reported “works great” at the early Linux interaction
checkpoint; the user subsequently reported “all test ok” for the final six-item
normal-launch Linux checklist, including real Ctrl+S/Z. This is scoped user-reported
acceptance, separate from automated evidence.
Evidence, known failures and final artist status are tracked
in the [shape Half Block ledger](../superpowers/plans/2026-11-12-half-block-shapes-execution.md).
The two known Fill fixture failures and platform/BBS/release limits remain separate.

### Eyedropper inspection

While Eyedropper is active, hovering either half is approved to show the whole
character's original uppercase encoded hex bytes (no prefix), native glyph with
both halves' real attributes, and physical left/right FG/BG values. Unequal channels
show `left / right` and a vertically divided 22px well; equal channels show one
value. No-hover shows em dashes and empty wells. Preview failure retains exact
values/wells, clears the glyph and uses the bottom warning. Hover clears on leave,
blur, context/blocker/chooser changes, invalid cells, or document/resource replacement;
stationary hover refreshes after edits and Undo/Redo. It does not alter focus,
session/settings, artwork, history or overlays. Eyedropper uses the existing Fill
plus cursor (including its 1x/2x assets and 15,15 hotspot), with no custom
eyedropper pointer. The plus remains visible in blocked contexts and outside the
active tool, matching Fill.
These additions preserve the already accepted two-half click-sampling semantics,
which still samples the whole exact-byte character and both physical halves. The
readout/cursor is implemented, independently reviewed and automatically
verified on Linux; the user accepted this scoped readout/Fill-plus cursor workflow
on 2026-11-09, as recorded in the
[readout/cursor execution record](../superpowers/plans/2026-11-09-eyedropper-readout-cursor-execution.md).

### Typing colours and Split drawing

Press **Escape** while an artwork tool is idle to open the colour picker. The
vertical swatches and **Up/Down** select foreground; the horizontal swatches
and **Left/Right** select background. Both axes wrap, and the intersection shows
the current pair. The sidebar updates as you change colours. Click a swatch to
choose it and close, or press **Escape** or **Enter** to close and keep the
current colours. Focus returns to the artwork with the same tool. If a selection,
floating preview or in-progress shape is active, Escape dismisses it first.

Typing FG/BG remain uniform sidebar colours. Draw and the three shape families
share independent left/right drawing pairs and the transient Split choice.
Eyedropper sends the physical left pair to sidebar typing colours and the right
pair to the shared Right colours; Split is on
only when the pairs differ. ASCII duplicates its pair and turns Split off. Sampling
returns to the previous tool, preserving Draw Colorize mode and FG/BG masks. It does
not change artwork, history, source, save/reopen state or PNG output. Existing artwork
stores each half's attributes independently. See the
[two-half Eyedropper execution record](../superpowers/plans/2026-11-07-two-half-eyedropper-execution.md)
for implementation and verification status.

### Personal preferences and artwork

Personal favourites, custom banks, F-key assignments and navigation are preferences,
not artwork. Changing them does not edit the canvas or add artwork history, and they
are not saved in `.mb5`. Artwork state and rendering identity are saved separately.
Undo history and transient brush/Split selections are not promised to survive reopen.

### Glyph preview borders

Open **Edit → Settings…**. In the Settings panel, check or uncheck **Show glyph
preview borders** to immediately show or hide
the thin borders around glyphs in the shared character-bank strip and Fill's Code
preview. This app-wide preference is saved automatically; it does not affect colour
swatches, chosen/focused entries, artwork, selection outlines or PNG output.
Borders default to off when no preference is saved; an existing saved choice is
preserved.

The indented **Border color** row shows the current colour. Click **Choose border
color…** to open the colour picker. Pick hue and saturation in the rectangular field and brightness
(HSL lightness) on the black-to-selected-to-white slider. Hue, Saturation and
Brightness controls are keyboard equivalents; the hex field accepts six digits,
with or without `#`. **Reset to default** restores `#b0e8ff` without changing
whether borders are shown. **Apply** saves; **Cancel** or Escape discards colour
edits. Both return to Settings. **Close** or Escape on Settings returns to artwork.
If another window changed settings while you were editing a draft, reload current
settings before applying. If glyph resources are unavailable, controls still work;
the preview may be unavailable rather than using a fallback font.

## Save, reopen and PNG

Save editable work as `.mb5`. Reopening with the exact saved resources restores
artwork and starts with fresh Undo/Redo history. Projects with an earlier setup
may need [explicit resource recovery](character-banks.md#normal-launch-development-default).
`.ans` is an import format here; this workflow does not provide editable ANSI
serialization.

PNG export is committed artwork through the editor's rendering path, without
selection, floating previews, guides or other UI overlays. PNG is not editable
storage. Canvas/PNG agreement verifies delivery consistency, not independent glyph
rendering correctness.

## Runtime and resources

The development baseline is Linux Electron 28 / Chromium 120 software rendering,
the pinned full-UAO profile and UMing font face 0. Cells are fixed at 10×20 pixels
(font size 20, baseline 17), with the traditional 16-colour palette and
`converter-shapes-v1` geometry. P4f pins runtime
`linux-electron-28.0.0-chrome-120.0.6099.56-software`, profile SHA-256
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`, and font
SHA-256 `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`.
See the [character-bank guide](character-banks.md) for local resource details.
These are development resources, not bundled assets or a portability promise.

An existing `.mb5` retains its saved exact profile; a full-UAO launch does not
upgrade it. If mapping/font/rendering resources are missing or differ, use the
explicit recovery path. Do not substitute resources or assume portability across
machines/runtime upgrades.

## Repertoire and import bounds

Full-UAO mapping contains 19,877 byte identities, including 95 printable ASCII.
Under the pinned font/geometry, 19,136 are available and 741 disabled. These are
mapping and glyph-availability counts, not exhaustive visual validation. **These
figures are recorded availability evidence, not a fresh exhaustive visual audit by P4f.**

Separately, the P1a corpus baseline covers 393 observed byte pairs under its own
corpus profile, with 28 accepted supported images and three accepted exclusions.
It is not a full-UAO availability count or visual acceptance of every available
glyph. Exclusions remain B5-0005 (font glyph), B5-0022 (SGR 5), and B5-0027
(physical-row overflow); B5-0030 is supported with its retained incomplete-final-
escape warning. See the [P1a profile](../architecture/p1a-working-profile.md).

Importer contract bounds, checked against `app/big5/import.js` and
`app/big5/model.js`: 80 physical cells per row, at most 300 rows, no automatic
wrapping, and overflow rejection rather than cropping. Short imports create at least
23 rows. These are importer limits, not universal ANSI limits.

## Character comparison checklist — pending

Every user comparison result is **PENDING**. Sheet generation verified availability,
identities, literal cells and PNG delivery for all twelve examples. Positions refer
to the local sheet (four examples per row, read left to right).
Do not substitute identities if unavailable; record a configuration blocker.

| Identity (bytes) | Character | Availability | User result | Evidence |
| --- | --- | --- | --- | --- |
| `a262` | ▁ | Available | PENDING | Sheet 1 |
| `a269` | █ | Available | PENDING | Sheet 2 |
| `a26a` | ▏ | Available | PENDING | Sheet 3 |
| `a279` | ▕ | Available | PENDING | Sheet 4 |
| `a2a8` | ◢ | Available | PENDING | Sheet 5 |
| `a2a9` | ◣ | Available | PENDING | Sheet 6 |
| `a2ab` | ◤ | Available | PENDING | Sheet 7 |
| `a2aa` | ◥ | Available | PENDING | Sheet 8 |
| `a27e` | ╭ | Available | PENDING | Sheet 9 |
| `a141` | ， | Available | PENDING | Sheet 10 |
| `a4a4` | 中 | Available | PENDING | Sheet 11 |
| `a262` split: L FG12/BG1; R FG3/BG6 | ▁ | Available | PENDING | Sheet 12 |

Sheet generation is automated evidence, not a user-reported visual result. See the
execution record for local artifact paths. Drawer comparison is user-assisted, not
encoding authority or BBS compatibility evidence. Windows/macOS, public resource
licensing, optional IME, broad corpus support and faithful BBS/ANSI export remain
separate gates.

### First comparison observation — 2026-10-17

The user reported that sheet entries 3/4 (▏/▕) looked equally thin in the inline
view but the right entry looked roughly twice as thick when viewing the PNG.
Inspection of the actual PNG confirms asymmetric coverage: `a26a` ▏ is one
solid pixel column; `a279` ▕ has two principal columns and a fainter third edge.
The left shape uses converter-aligned geometric drawing; the right uses the
pinned font with antialiasing. This is a current rendering limitation/observation,
not proof of a PNG-export discrepancy or a completed web-drawer comparison.
No geometry/profile change is authorized by this feedback. The subsequent feedback
below records tentative acceptance; exact external equivalence remains unverified.

The user subsequently inspected the Chinese-language web drawer but could not
reliably identify corresponding characters or its instructions. They observed
both thinner and thicker lines and reported **“I *think* we are ok here.”** Record
this as tentative approval of the current line appearance and a limited user-
assisted comparison, not verified identity-by-identity agreement. The precise
drawer equivalence of all twelve entries remains unverified; no code/asset reuse
or rendering-profile expansion follows from this observation.
