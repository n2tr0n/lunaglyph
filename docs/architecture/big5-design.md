# LunaGlyph Big5 Architecture Research

This research was written under the project's former name, MoeB5ius.

Status: Draft / Pre-alpha

## Direction update — 2026-10-04

### Subsequent user direction — Big5-only product

The user has accepted the narrow Linux integration proof and clarified that
MoeB5ius is a focused Big5 editor, not a hybrid CP437/Big5 editor. Dual-backend
integration is temporary scaffolding, not a production requirement. P1 planning
now includes Big5-only application consolidation: audit dependencies and review
retain/adapt/retire decisions before removing legacy-specific routes. Reuse useful
workspace/tool infrastructure, preserve upstream attribution and licence notices,
and retain ASCII within Big5 documents. The living specification owns this scope.
Genuine Big5 `.ans` saving is the eventual user goal; the experiment's `.mb5` JSON
is provisional editable storage, not ANSI. Serialization/preservation design and
later BBS fidelity validation remain separate gates. The dated research below is
not approval to keep a permanent legacy mode or to implement speculative removal.

The user has chosen PNG-first development: Moebius drawing, appropriate Big5-family
characters, split colours, editable save/reopen, and PNG export against the existing
converter's documented visual baseline. Real BBS compatibility and faithful ANSI
export are deferred, not prerequisites for the next integration experiment.

The [living specification](project-spec.md) owns the revised milestone order and
acceptance gates; the [PNG-first handoff](../superpowers/plans/2026-10-04-png-first-handoff.md)
records the next design task. The older BBS-first dependencies, release ordering,
and preferred representations below remain historical research, not instructions
to block PNG-first work or approved APIs. In particular, editable storage is now
required, but a specific native format is not selected. Byte identity, fixed-grid
placement, source retention, and per-cell/split-colour needs remain relevant.

This document describes the initial architecture for adding Taiwanese Big5 ANSI support to MoeB5ius.

It is intentionally a design document rather than a final specification.

Several historically important behaviors, especially PTT-specific dual-colour character techniques, still require empirical validation against authentic files and clients.

---

# 1. Purpose

MoeB5ius is a fork of Moebius intended specifically for editing Taiwanese Big5-style ANSI art.

Traditional Moebius is designed around single-byte textmode character sets such as CP437.

Its core abstraction is effectively:

```text
one document block
=
one character code
=
one terminal cell
=
one rendered glyph
```

That model is insufficient for Big5.

Typical Big5 BBS data combines:

```text
SBCS / ASCII:
    one byte
    one terminal column

Big5 DBCS:
    two bytes
    two terminal columns
```

MoeB5ius therefore requires a variable-width, byte-aware textmode architecture while preserving as much of Moebius's existing editing infrastructure as possible.

---

# 2. Required Foundations

Before major implementation work, the project needs five foundations.

These are not optional research tasks. They define the behavior that the implementation must reproduce.

Current status:

```text
[ ] 1. Authentic compatibility corpus
[ ] 2. Defined compatibility profile
[ ] 3. DBCS-aware document model
[ ] 4. Big5/CP950 codec and input/output rules
[ ] 5. Reference rendering/font baseline
```

A foundation should only be marked complete when it is documented and backed by tests or reference material where appropriate.

---

## 2.1 Authentic Compatibility Corpus

The project needs a collection of authentic raw Big5 ANSI/BBS files.

Screenshots alone are insufficient because much of the behavior being studied exists in the byte stream and ANSI control sequences.

The corpus should cover:

- ordinary Traditional Chinese text,
- ASCII-only ANSI,
- mixed ASCII and Big5,
- Big5 graphical characters,
- punctuation and unusual glyphs,
- colour-heavy artwork,
- cursor positioning,
- erase operations,
- background colours,
- line wrapping,
- characters near column boundaries,
- malformed or incomplete DBCS sequences,
- real PTT artwork,
- dual-colour / 雙色字 examples.

Where possible each fixture should include:

```text
original raw file
source/provenance
known encoding or suspected encoding
trusted rendering client
reference screenshot
notes about unusual behavior
```

Likely trusted comparison targets include historical or compatible PTT/PCMan-family clients.

Third-party artwork should not be committed to the repository unless redistribution is permitted.

For non-redistributable material, the project may record:

```text
filename
cryptographic hash
source URL
behavior notes
```

and use the original file locally.

A future corpus inventory should live in:

```text
docs/architecture/test-corpus.md
```

---

## 2.2 Defined Compatibility Profile

"Big5 ANSI" is too broad to be an implementation specification.

The project must explicitly define what environment MoeB5ius v1 is trying to reproduce.

The working target is currently:

```text
Taiwanese PTT/PCMan-style ANSI
80-column-oriented terminal behavior
Big5 / Microsoft CP950-compatible byte encoding
traditional ANSI colour semantics
```

This still leaves questions that must be settled:

- exact Big5 variant,
- CP950 extension behavior,
- ETEN characters,
- SBCS behavior,
- terminal wrapping,
- DBCS boundary behavior,
- ANSI sequence interpretation,
- blinking/iCE behavior,
- dual-colour characters,
- reference font,
- reference client.

The compatibility profile should eventually be documented separately in:

```text
docs/architecture/big5-compatibility.md
```

Implementation should target the documented profile rather than an abstract notion of "Big5."

---

## 2.3 DBCS-Aware Document Model

The project must formally define how the editor represents variable-width terminal content.

The model must account for:

```text
single-width SBCS unit -> 1 terminal cell
double-width Big5 unit -> 2 terminal cells
```

It must also define:

- continuation-cell representation,
- cursor placement,
- selections,
- insert/delete semantics,
- copy/paste,
- row and column operations,
- undo/redo,
- attribute storage,
- line-boundary cases,
- malformed input,
- dual-colour behavior if required.

This is the most important architectural dependency.

Large amounts of editor code should not be built around a temporary representation that still assumes one character equals one cell.

The current proposed model is described later in this document, but remains provisional until tested against authentic files.

---

## 2.4 Big5/CP950 Codec and Input/Output Rules

MoeB5ius needs an explicit encoding layer rather than treating Big5 as a Unicode font-selection problem.

This foundation includes:

```text
raw Big5/CP950 decoding
Unicode mapping
raw-byte preservation
Unicode -> Big5 encoding
invalid-sequence handling
ANSI-tokenizer interaction
serialization
IME input
clipboard conversion
round-trip behavior
```

The encoder and decoder must be unit tested independently from the UI.

Input files should not be blindly normalized through Unicode where doing so could destroy byte identity or historical behavior.

---

## 2.5 Reference Rendering and Font Baseline

The project needs a known rendering baseline.

This requires determining:

- which client or clients define expected appearance,
- which font most closely matches the target environment,
- exact terminal cell geometry,
- SBCS glyph dimensions,
- DBCS glyph dimensions,
- glyph positioning,
- fallback behavior,
- browser/platform rasterization differences,
- font licensing.

A file merely displaying recognizable Chinese text is not sufficient evidence of correct rendering.

The desired validation is:

```text
same ANSI file

trusted client        MoeB5ius
      ↓                   ↓
 reference image  <-> generated image
```

Candidate font files must also have verified redistribution rights before they are bundled with releases.

---

# 3. Design Goals

The initial design should achieve the following.

## 3.1 Primary goals

- Load real Big5/CP950 ANSI files.
- Preserve meaningful original byte semantics.
- Correctly recognize single-byte and double-byte character units.
- Render them on an 80-column-style terminal grid.
- Allow editing without creating orphaned DBCS halves.
- Support Traditional Chinese IME input.
- Save valid Big5 ANSI suitable for compatible Taiwanese BBS software.
- Maintain standard ANSI foreground/background behaviour.
- Preserve compatibility with useful existing Moebius tools.
- Permit high-quality image export.
- Provide a foundation for PTT-specific ANSI behavior.

## 3.2 Secondary goals

Big5-UAO is LunaGlyph's only supported encoding profile. The
[P6.1 scope decision](../platform-readiness.md#readiness-checklist) supersedes
earlier proposals for other encoding profiles.

Future versions may support:

- additional Taiwanese BBS compatibility profiles,
- configurable terminal fonts,
- compatibility diagnostics.

These must not complicate the initial implementation unnecessarily.

---

# 4. Initial Compatibility Profile

The intended initial profile is approximately:

```text
Environment:
    Taiwanese BBS / PTT-style ANSI

Character encoding:
    Big5 / Microsoft CP950-compatible profile

Terminal:
    fixed-column text terminal

Typical width:
    80 terminal columns

Colour:
    traditional ANSI 16-colour semantics

Single-width content:
    ASCII / compatible SBCS

Double-width content:
    valid Big5 DBCS character pairs
```

This profile needs to become more precise as the compatibility corpus grows.

The project should eventually document the profile separately in:

```text
docs/architecture/big5-compatibility.md
```

---

# 5. Terminology

To avoid ambiguity, this project should use consistent terminology.

## Byte

An 8-bit value in the source file.

Examples:

```text
41
A4
40
```

## ANSI sequence

A sequence of bytes interpreted by the terminal as a command rather than rendered text.

Example:

```text
ESC [ 31 m
```

## Terminal cell

One addressable character position in the terminal grid.

An 80-column line contains 80 terminal cells.

## Single-width character unit

A printable unit consuming one terminal cell.

Typically represented by one SBCS byte.

## Double-width character unit

A printable Big5 DBCS unit represented by two bytes and consuming two terminal cells.

## Continuation cell

The second terminal cell occupied by a double-width character.

A continuation cell is not an independently editable character.

---

# 6. Existing Moebius Architecture

Several existing components are directly affected.

Important files include:

```text
app/libtextmode/ansi.js
app/libtextmode/encodings.js
app/libtextmode/font.js
app/libtextmode/textmode.js
app/libtextmode/libtextmode.js

app/document/doc.js
app/document/input/keyboard.js
app/document/tools/cursor.js
app/document/tools/select.js
app/document/tools/clipboard.js
```

The current implementation contains several important SBCS assumptions.

---

# 7. Current SBCS Assumptions

## 7.1 Character storage

A block currently resembles:

```javascript
{
    code,
    fg,
    bg
}
```

where `code` represents one character byte.

The document contains:

```text
columns * rows
```

independent blocks.

## 7.2 ANSI parsing

The ANSI parser currently processes printable bytes individually.

A printable byte causes a single block to be written and the cursor advances one column.

## 7.3 Fonts

The current font implementation expects a bitmap containing exactly 256 glyphs.

Conceptually:

```text
font height = bytes.length / 256
glyph width = 8 pixels
optional VGA width = 9 pixels
```

Rendering retrieves a glyph using:

```text
glyph offset = block.code * font.width
```

This cannot represent a Big5 repertoire.

## 7.4 Keyboard input

Current keyboard handling converts browser Unicode key input through:

```text
unicode_to_cp437()
```

This path is unsuitable for Traditional Chinese IME input.

## 7.5 ANSI output

Current non-Unicode ANSI serialization eventually writes:

```text
output.push(code)
```

meaning one document block produces one character byte.

Big5 requires some logical characters to produce two bytes.

---

# 8. Architectural Principle

The most important architectural change is:

> The document grid remains terminal-cell based, but printable content becomes variable-width logical units.

The grid should not become a flowing Unicode text model.

Terminal columns remain authoritative.

---

# 9. Proposed Document Model

There are several possible representations.

The current preferred design is a terminal-cell array containing information about whether a cell begins or continues a logical character.

Conceptually:

```javascript
{
    kind: "single" | "double" | "continuation",

    bytes: Uint8Array | null,
    unicode: string | null,

    width: 1 | 2 | 0,

    fg: number,
    bg: number,

    fg_rgb: optional,
    bg_rgb: optional
}
```

This exact object shape is illustrative and should not be considered final API.

---

# 10. Single-Width Example

ASCII `A`:

```javascript
{
    kind: "single",
    bytes: [0x41],
    unicode: "A",
    width: 1,
    fg: 7,
    bg: 0
}
```

This occupies one terminal cell.

---

# 11. Double-Width Example

A Big5 character might conceptually occupy:

```text
cell 20
    kind: double
    bytes: [lead, trail]
    unicode: character
    width: 2

cell 21
    kind: continuation
    width: 0
```

The second cell exists because the document is still an addressable terminal grid.

The continuation cell cannot be independently edited as normal content.

---

# 12. Why Keep Continuation Cells?

The alternatives are:

## Option A

Store only logical characters and calculate terminal positions dynamically.

## Option B

Keep the underlying document indexed directly by terminal cells and mark occupied continuation cells.

For MoeB5ius, Option B is currently preferred.

Moebius's tools strongly assume:

```text
doc.data[y * columns + x]
```

maps directly to a terminal position.

Keeping one array position per terminal cell allows much of that infrastructure to survive.

It also makes:

- selections,
- rectangular drawing,
- overlays,
- cursor coordinates,
- canvas rendering,
- row operations,

much easier to adapt.

---

# 13. DBCS Integrity Rules

Editing operations must preserve valid character boundaries.

The following must never occur after a completed editing operation:

```text
[double start][normal unrelated cell]
```

or:

```text
[orphan continuation]
```

or:

```text
cursor positioned permanently inside a double-width character
```

Operations affecting one half of a double-width character should affect the logical character as a whole unless a documented PTT-specific ANSI technique explicitly requires otherwise.

Examples include:

- Delete
- Backspace
- cut
- paste
- selection
- overwrite
- insert column
- delete column
- horizontal scroll
- fill
- undo
- redo

---

# 14. Boundary Conditions

A two-cell glyph cannot normally begin in the final column of an 80-column row.

If the cursor is at:

```text
column 79
```

and a two-cell glyph is inserted, the compatibility profile must define what happens.

Possible behaviors include:

- wrap before insertion,
- reject insertion,
- terminal-specific behavior.

This must be determined empirically using target clients.

Do not choose behaviour based solely on modern Unicode terminal conventions.

---

# 15. Encoding Layer

Big5 support should be implemented as a distinct encoding layer.

Suggested location:

```text
app/libtextmode/encoding/
```

or equivalent.

Possible structure:

```text
encoding/
    cp437.js
    big5.js
    cp950.js
```

The exact directory structure is not important yet; separation of responsibilities is.

---

# 16. Big5 Decoder Responsibilities

The decoder must process raw bytes without blindly converting the complete stream to Unicode first.

It must recognize:

1. ANSI control sequences.
2. single-byte printable content.
3. legal Big5 lead bytes.
4. legal Big5 trail bytes.
5. invalid or incomplete sequences.

Conceptually:

```text
byte stream
    ↓
ANSI tokenizer
    ↓
printable byte handling
    ↓
DBCS recognition
    ↓
terminal character units
```

Care is required because ANSI parsing and DBCS recognition operate on the same byte stream.

---

# 17. ANSI Versus DBCS Parsing

The parser must distinguish control bytes from printable encoded content correctly.

Conceptually:

```text
1B 5B 33 31 6D
```

is an ANSI sequence.

While:

```text
A4 A4
```

may be a Big5 character.

High bytes must not automatically become independent document blocks.

When a valid Big5 lead byte is seen in printable context, the following byte must be tested as a possible trail byte.

Malformed pairs must follow an explicitly documented error policy.

---

# 18. Unicode Mapping

Unicode remains useful.

It provides:

- character identity,
- IME interoperability,
- searchable character palettes,
- clipboard interoperability,
- browser rendering compatibility.

However Unicode should be considered a **view or semantic representation**, not necessarily the canonical serialized representation.

Where possible a decoded character unit should retain:

```text
original encoded bytes
+
Unicode mapping
```

This allows correct rendering while improving round-trip fidelity.

---

# 19. Raw Byte Preservation

Consider:

```javascript
{
    bytes: [0xA4, 0x40],
    unicode: "..."
}
```

rather than storing only:

```javascript
{
    unicode: "..."
}
```

This becomes especially important if:

- different Big5 variants map differently,
- a byte pair maps through a compatibility character,
- a file uses private/user-defined areas,
- Unicode round-trip encoding selects a different representation.

Original bytes should be retained until the user makes an edit that logically replaces the character.

---

# 20. Invalid Byte Sequences

Real historical files may contain malformed or unusual sequences.

Do not discard them silently.

Potential future representation:

```javascript
{
    kind: "raw",
    bytes: [...],
    width: ...,
    warning: true
}
```

Exact handling remains an open design question.

The guiding rule is:

> lossless preservation is preferable to silent corruption.

---

# 21. ANSI Parser

The current ANSI state machine is valuable and should be reused.

Colour, movement, erase, save-position, restore-position and other ANSI behavior should remain conceptually independent from character encoding.

Instead of:

```text
print_byte(byte)
```

the parser should eventually operate more like:

```text
print_character_unit(unit)
```

where:

```text
unit.width = 1 or 2
unit.bytes = [...]
```

Cursor advancement becomes:

```text
x += unit.width
```

rather than:

```text
x += 1
```

---

# 22. ANSI Attribute State

The terminal state should continue tracking attributes such as:

```text
foreground
background
bold / bright
blink
true colour where supported
```

However, PTT dual-colour behavior may reveal cases where one logical Big5 character cannot be represented using one shared attribute object.

This remains unresolved.

Do not finalize the attribute model until real dual-colour samples have been examined.

---

# 23. Dual-Colour / 雙色字 Open Question

This is one of the most important compatibility research areas.

Some Taiwanese ANSI art appears to produce Big5 characters whose visual result involves more than one colour across the apparent glyph.

Possible explanations include:

- ANSI state changes between encoded bytes,
- rendering behavior tied to DBCS halves,
- client-specific terminal behavior,
- cursor manipulation,
- overwrite tricks,
- interaction between byte decoding and cell rendering.

Until raw examples have been analyzed, the architecture should not assume:

```text
one DBCS character = exactly one fg/bg pair
```

Possible future representation might need:

```javascript
{
    bytes: [lead, trail],

    leftCellAttributes: ...,
    rightCellAttributes: ...,

    unicode: ...,
    width: 2
}
```

This should not be implemented speculatively.

Collect authentic samples first.

---

# 24. Font Architecture

The existing Moebius font model assumes:

```text
256 glyphs
8 pixels wide
fixed bitmap font
```

Big5 cannot use this architecture directly.

A new rendering path is required.

---

# 25. Terminal Geometry Versus Font Metrics

Terminal geometry must be controlled by MoeB5ius.

The browser font renderer must not decide character width.

If the terminal geometry is:

```text
cell width = W
cell height = H
```

then:

```text
SBCS glyph
    renders into W × H

DBCS glyph
    renders into 2W × H
```

Font metrics may influence positioning within those rectangles but never terminal advance.

---

# 26. Candidate Rendering Approaches

## Approach A: Browser font rendering

Load an appropriate WOFF/TTF font and draw Unicode characters to canvas.

Advantages:

- simple implementation,
- huge glyph repertoire,
- works naturally with Unicode mappings.

Disadvantages:

- browser metrics may differ between platforms,
- rasterization can differ,
- glyph positioning may not match historical clients,
- fallback fonts may silently alter appearance.

## Approach B: Pre-rasterized terminal glyph atlas

Rasterize required glyphs into deterministic cells.

Advantages:

- deterministic rendering,
- exact geometry,
- potentially closer historical reproduction.

Disadvantages:

- large glyph repertoire,
- preprocessing complexity,
- font licensing concerns,
- memory usage.

## Approach C: Hybrid

Use controlled canvas font rendering into fixed glyph cells and cache the resulting glyph bitmaps.

This is currently the most promising approach.

---

# 27. Font Licensing

Font licensing must be treated independently from technical suitability.

Candidate fonts found during research may be proprietary.

Do not commit them to the repository without a verified redistribution license.

MoeB5ius may eventually support:

```text
bundled open font
+
optional user-installed compatibility fonts
```

This would allow historically accurate local setups without distributing restricted font files.

---

# 28. Character Palette

The traditional 256-glyph Moebius picker is inadequate.

Big5 contains thousands of characters.

The Big5 character UI should be organized for artists rather than presenting a single enormous grid.

Potential categories include:

```text
ANSI-art favourites
graphical characters
geometric characters
punctuation
line / block-like forms
full-width ASCII forms
Zhuyin
Greek
Japanese kana where supported
common Han characters
recently used characters
favourites
full searchable Big5 repertoire
```

The initial UI should prioritize art-useful characters.

---

# 29. Character Lookup

A useful character inspector should eventually show:

```text
glyph
Unicode code point
Big5 / CP950 bytes
terminal width
encoding availability
character category
```

Example:

```text
字

Unicode: U+5B57
CP950: xx xx
Width: 2 cells
```

This would also be valuable for debugging historical files.

---

# 30. Keyboard and IME Input

Modern Traditional Chinese input commonly uses OS-level composition.

Do not treat a Chinese character as a sequence of keyboard keydown events.

Use browser composition/input events.

Expected flow:

```text
compositionstart
    ↓
IME editing
    ↓
compositionend
    ↓
committed Unicode text
    ↓
target encoding lookup
    ↓
terminal units inserted
```

---

# 31. Unsupported Input

If a user enters a Unicode character that does not exist in the selected Big5 compatibility profile, MoeB5ius should not silently substitute another character.

Possible future responses:

```text
reject character
display warning
offer replacement
switch encoding profile
```

The initial implementation should favor explicit warnings.

---

# 32. Cursor Semantics

The user-facing cursor operates on terminal cells.

However it should normally snap to logical character boundaries.

For a double-width character occupying:

```text
columns 10 and 11
```

left/right movement should generally behave as:

```text
9 -> 10 -> 12
```

rather than:

```text
9 -> 10 -> 11 -> 12
```

unless a specialized byte/cell editing mode is deliberately introduced.

---

# 33. Selection Semantics

Rectangular selections remain terminal-cell based.

If a selection boundary cuts through a double-width character, MoeB5ius must choose deterministic behavior.

Preferred initial rule:

> expand the selection to include the whole logical character.

This must be verified against usability expectations.

Never create orphaned continuation cells through copy/paste.

---

# 34. Insert/Delete Semantics

Deleting either occupied cell of a normal DBCS character should delete the entire character.

Backspace from the cell immediately following a double-width character should remove both occupied cells.

Column insertion/deletion is more complicated because Moebius currently performs raw cell shifts.

These operations must normalize affected DBCS boundaries afterward or be rewritten to move logical units safely.

---

# 35. Brushes and Drawing Tools

Many Moebius drawing tools operate on individual terminal cells.

These tools can largely remain cell-based when drawing:

- background colour,
- spaces,
- ASCII art,
- half-block characters,
- single-cell symbols.

They require special handling when modifying character content underneath double-width units.

A brush must not accidentally repaint only the continuation half of a normal DBCS character without resolving the logical unit.

---

# 36. Half-Block Drawing

Moebius's half-block brush is a major reason to preserve its rendering and editing model.

Big5 support should not eliminate traditional single-cell ANSI drawing.

MoeB5ius must support mixed artwork containing:

```text
ordinary ANSI block characters
ASCII
Big5 graphical symbols
Chinese characters
```

within the same document.

---

# 37. Clipboard

The clipboard potentially has two representations.

## Internal clipboard

Should preserve complete MoeB5ius cell/unit metadata.

## System clipboard

Should support Unicode text where practical.

Pasting Unicode text requires conversion through the selected encoding profile.

Future support could also allow raw ANSI clipboard formats.

---

# 38. File Loading

Initial `.ans` loading pipeline:

```text
fs.readFile()
    ↓
raw bytes
    ↓
SAUCE detection
    ↓
ANSI parser
    ↓
Big5/SBCS decoder
    ↓
terminal document
```

SAUCE metadata handling should continue working.

Whether SAUCE provides enough encoding metadata for Big5 files remains an open compatibility question.

---

# 39. File Saving

Proposed output pipeline:

```text
terminal document
    ↓
logical row traversal
    ↓
ANSI attribute state changes
    ↓
encoded SBCS / Big5 bytes
    ↓
optional optimization
    ↓
optional SAUCE
    ↓
.ans file
```

Continuation cells must never independently emit character bytes.

---

# 40. ANSI Optimizer

The serializer should eventually minimize unnecessary terminal-control bytes.

For example, instead of repeatedly emitting identical colour states:

```text
ESC[31m A
ESC[31m B
ESC[31m C
```

emit:

```text
ESC[31m ABC
```

The optimizer should understand:

- foreground state,
- background state,
- reset semantics,
- line endings,
- spaces,
- cursor movement,
- Big5 units.

PTT-specific line-size constraints should eventually be incorporated into validation.

---

# 41. Internal Native File Format

It may eventually be useful for MoeB5ius to have a richer native project format separate from exported `.ans`.

Such a format could preserve:

```text
encoding profile
original bytes
Unicode mappings
logical character boundaries
cell attributes
font choice
editor metadata
compatibility warnings
```

This is not required for the first milestone.

ANSI remains the important interchange/export format.

---

# 42. Compatibility Corpus Layout

Recommended structure:

```text
test/
  fixtures/
    big5/
      basic/
      mixed/
      graphical/
      dual-colour/
      cursor/
      malformed/
      real-world/
```

Do not commit third-party artwork unless redistribution is permitted.

Files that cannot legally be distributed can still be documented by hash and tested locally.

---

# 43. Golden Rendering Tests

Each important fixture should ideally have:

```text
raw .ans
reference renderer/client
reference screenshot
expected dimensions
notes
```

Test process:

```text
fixture
    ↓
MoeB5ius render
    ↓
PNG
    ↓
reference image comparison
```

Pixel-perfect equality may not initially be possible because of font rasterization differences.

A defined tolerance may be required.

---

# 44. Round-Trip Tests

Also test:

```text
original .ans
    ↓
parse
    ↓
serialize
    ↓
reparse
```

and confirm equivalent:

```text
character placement
colours
cursor effects
dimensions
terminal appearance
```

When unchanged bytes can be preserved exactly, also test exact byte equivalence.

---

# 45. Codec Unit Tests

The Big5 codec itself should have tests for:

```text
valid lead/trail pairs
ASCII
mixed strings
invalid lead bytes
invalid trail bytes
truncated pairs
Big5 graphical characters
CP950 extension characters
round-trip encoding
```

---

# 46. Editing Invariant Tests

Automated tests should ensure:

```text
no orphan continuation cells
no double-width character crossing invalid boundaries
cursor does not remain inside a continuation cell
selection does not corrupt character boundaries
delete/backspace preserve document integrity
undo/redo restore valid states
```

These invariants should be centralized rather than independently reimplemented by every tool.

---

# 47. Recommended Internal Helpers

The document layer should eventually expose helpers resembling:

```text
unit_at(x, y)

unit_start(x, y)

unit_width(x, y)

is_continuation(x, y)

erase_unit(x, y)

insert_unit(x, y, unit)

next_unit_position(x, y)

previous_unit_position(x, y)

normalize_row(y)
```

Names are illustrative.

Tools should use these abstractions rather than manipulating DBCS-related cells directly.

---

# 48. Migration Strategy

Do not rewrite Moebius all at once.

A staged implementation is safer.

## Phase 1 — Complete the foundations

- build the initial compatibility corpus,
- define the initial compatibility profile,
- validate the proposed document model,
- validate codec behavior,
- establish the reference rendering/font baseline.

## Phase 2 — Codec

Implement Big5/CP950 decode/encode independently from UI.

## Phase 3 — Document model

Introduce width and continuation semantics.

Maintain CP437 behavior while validating regression risk.

## Phase 4 — Renderer

Implement double-width glyph rendering and font caching.

## Phase 5 — Parser

Connect Big5 decoding to ANSI parsing.

## Phase 6 — Editing

Update:

```text
cursor
selection
clipboard
insert/delete
undo/redo
drawing tools
```

## Phase 7 — Input

Implement composition/IME handling.

## Phase 8 — Serializer

Produce valid optimized Big5 ANSI.

## Phase 9 — Compatibility tooling

Add:

- warnings,
- byte inspection,
- PTT-safe validation,
- line-byte diagnostics.

---

# 49. Compatibility Mode Versus Legacy Mode

It may be useful to keep upstream-style SBCS support internally during development.

Possible document encoding property:

```javascript
doc.encoding = "cp437"
```

or:

```javascript
doc.encoding = "cp950"
```

However MoeB5ius's product direction is specifically Big5 ANSI.

Do not allow maintaining every historical Moebius format to prevent necessary architectural changes.

Compatibility with upstream is useful where inexpensive, not an overriding requirement.

---

# 50. Performance

Big5 rendering involves a much larger glyph repertoire than CP437.

Do not pre-render every possible glyph in every palette colour.

Instead prefer lazy caching.

Conceptually:

```text
glyph requested
    ↓
not cached
    ↓
render glyph
    ↓
store bitmap
    ↓
reuse
```

Cache keys could include:

```text
font
Unicode character / encoded pair
foreground colour
terminal geometry
```

Backgrounds can remain independently rendered where useful.

---

# 51. Debugging Tools

MoeB5ius would benefit from an optional developer inspector.

Selecting a cell could reveal:

```text
position: 27,14
kind: double
raw bytes: A4 A4
Unicode: U+....
width: 2
foreground: 14
background: 1
encoding: CP950
```

For a continuation cell:

```text
position: 28,14
kind: continuation
owner: 27,14
```

This would dramatically simplify compatibility debugging.

---

# 52. Open Questions

The following are intentionally unresolved.

## Encoding

- Is CP950 exactly the correct initial PTT compatibility profile?
- Which ETEN extensions must be included?
- Are PTT-specific mappings required?
- How should user-defined Big5 areas be handled?

## SBCS

- Is the single-byte half effectively ASCII for the intended target?
- Are any bytes above `0x7F` expected as independent SBCS characters in real PTT artwork?

## Fonts

- Which font best reproduces classic PTT/PCMan rendering?
- What exact cell dimensions should be authoritative?
- Which candidate fonts may legally be redistributed?

## ANSI

- How exactly are dual-colour Big5 characters constructed?
- Can ANSI attribute changes occur meaningfully between DBCS bytes?
- How do PCMan and PTT differ on edge cases?

## Line boundaries

- What happens when a DBCS lead byte appears in the final terminal column?
- What happens to incomplete pairs during wrapping?
- Do target clients agree?

## Metadata

- Is there established SAUCE metadata for the encoding profile we need?
- Should MoeB5ius use a private/native metadata extension?

These should be resolved using actual files and reference implementations rather than assumptions.

---

# 53. Non-Goals for the Initial Implementation

Do not initially attempt to solve:

- every Big5 vendor extension,
- every modern Unicode terminal behavior,
- arbitrary proportional CJK fonts,
- web-terminal compatibility,
- full terminal emulation,
- every East Asian width rule,
- automatic conversion of all Unicode text.

The initial goal is narrower:

**authentic Taiwanese Big5 ANSI artwork.**

---

# 54. Definition of Success

The project is succeeding when an artist can:

1. open a real PTT-era Big5 ANSI file,
2. see it rendered essentially as intended,
3. edit Chinese and ASCII content naturally,
4. use traditional ANSI drawing tools,
5. save the file,
6. open that saved file in a trusted Big5 BBS client,
7. see the intended artwork unchanged.

The artist should not have to understand:

- lead bytes,
- trail bytes,
- Unicode mapping,
- continuation cells,
- ANSI optimization.

Those are responsibilities of MoeB5ius.

---

# 55. Architectural North Star

MoeB5ius should remain a **terminal art editor**, not become a rich-text editor.

The terminal grid is authoritative.

The byte stream matters.

The font matters.

Encoding matters.

ANSI state matters.

Historical client behavior matters.

Everything above the architecture should make those complexities disappear for the artist.
