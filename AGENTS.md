# MoeB5ius — Agent Guide

## Project Overview

MoeB5ius is an experimental fork of Moebius focused specifically on creating, editing, loading, rendering, and saving **Taiwanese Big5 ANSI/BBS artwork**.

The primary historical environment of interest is Taiwanese BBS culture, particularly artwork associated with systems and clients such as PTT, PCMan, and related Big5-capable terminal software.

MoeB5ius is currently pre-alpha.

This is **not** intended to become a generic Unicode terminal editor with Chinese font support. The goal is preservation and creation of artwork that behaves correctly under the byte-oriented terminal conventions used by traditional Big5 BBS systems.

Before making architectural changes, read:

- `docs/architecture/big5-design.md`
- Future: `docs/architecture/big5-compatibility.md`
- Future: `docs/architecture/test-corpus.md`

---

# Five Required Foundations

Before the Big5 architecture should be considered settled, the project needs five foundations.

Do not assume these questions have already been answered simply because implementation code exists.

## 1. Authentic Compatibility Corpus

Collect authentic raw Big5/PTT ANSI files together with trusted reference renders or screenshots.

The corpus should eventually include:

- ordinary Traditional Chinese text,
- mixed ASCII and Big5,
- graphical Big5 characters,
- colour-heavy artwork,
- cursor/control-sequence examples,
- line-boundary cases,
- malformed or unusual files,
- real historical PTT artwork,
- dual-colour / 雙色字 examples.

Raw original files are substantially more useful than screenshots alone.

## 2. Defined Compatibility Profile

Define exactly what "correct" means for the first release.

The current intended direction is:

**PTT/PCMan-style Taiwanese ANSI, approximately 80-column terminal semantics, using a Big5/CP950-compatible encoding profile.**

The exact encoding variant, font behavior, wrapping rules, ANSI semantics, and client-specific behavior still require validation.

## 3. DBCS-Aware Document Model

Define how the editor represents:

- one-cell SBCS characters,
- two-cell Big5 characters,
- continuation cells,
- cursor positions,
- selections,
- character attributes,
- insert/delete behavior,
- boundary conditions.

This model must be correct before large amounts of UI code are built around it.

## 4. Big5/CP950 Codec and I/O Rules

Implement and validate:

- Big5/CP950 decoding,
- Big5/CP950 encoding,
- raw-byte preservation,
- malformed-sequence handling,
- ANSI parser interaction,
- ANSI serialization,
- Traditional Chinese IME input.

Encoding is not merely a Unicode conversion problem.

## 5. Reference Rendering and Font Baseline

Determine:

- the reference font or fonts,
- terminal cell geometry,
- glyph positioning,
- rendering behavior of trusted clients,
- licensing and redistribution status of candidate fonts.

MoeB5ius rendering should be compared against actual PTT/PCMan-compatible output rather than judged only by whether Chinese glyphs appear.

These five foundations are prerequisites for reliable implementation.

---

# Critical Concept

## One terminal cell is not always one character, and one character is not always one byte.

Existing Moebius is fundamentally designed around traditional SBCS textmode:

```text
1 byte
=
1 character
=
1 terminal cell
=
1 rendered glyph
```

That assumption is not valid for the environment MoeB5ius targets.

Typical Taiwanese Big5 terminal content mixes:

```text
ASCII / SBCS character:
    1 byte
    1 terminal cell

Big5 / CP950 DBCS character:
    2 bytes
    2 terminal cells
```

For example:

```text
A       -> 41       -> 1 terminal cell

中      -> A4 A4    -> 2 terminal cells
```

The exact byte sequence depends on the encoding profile, but the important architectural fact is the variable terminal-cell width.

Do not redesign MoeB5ius in a way that assumes all displayed characters occupy one cell.

---

# Big5 Is Not Simply "Unicode Chinese"

Do not implement Big5 support by:

1. decoding the entire document into Unicode,
2. rendering Unicode text using a browser font,
3. exporting it again later.

Unicode is useful internally for character identity and user input, but the original **byte representation and terminal behavior can matter**.

MoeB5ius should preserve raw encoding information whenever practical.

Reasons include:

- Big5 is a byte-oriented DBCS encoding.
- Big5 has multiple historical variants and extensions.
- CP950 is related to, but not identical to, every historical definition of Big5.
- Taiwanese ANSI art uses graphical and punctuation characters in addition to ordinary Han characters.
- Some PTT ANSI techniques may depend on ANSI state changes occurring between or around the bytes/cells associated with a double-width glyph.
- Round-trip fidelity matters.

Never silently normalize an input file merely because two byte sequences render to the same Unicode character.

---

# Initial Compatibility Target

Unless the architecture or compatibility documentation says otherwise, assume the intended first target is:

**Traditional Taiwanese BBS ANSI compatible with the PTT / PCMan ecosystem, using Big5/CP950-style encoding and 80-column terminal semantics.**

This is intentionally narrower than "all Big5 implementations."

Possible future targets may include:

- ETEN variants
- HKSCS
- Big5-2003
- Unicode ANSI
- other regional Big5 extensions

Do not broaden the encoding target casually.

---

# Terminal Geometry

MoeB5ius should continue thinking in terms of terminal columns.

An 80-column document has exactly 80 terminal cells per row.

A single-width character consumes one cell.

A valid double-width Big5 character normally consumes two adjacent cells.

Conceptually:

```text
columns:

0 1 2 3 4 5 6 7 8 9
H E L L O   中   文
| | | | | |-----|-----|
1 1 1 1 1 1  2    2
```

Cursor movement, selections, insert/delete operations, rendering, line wrapping, clipboard operations, and serialization must respect this distinction.

---

# Important Unresolved Behavior

Some historically significant Taiwanese ANSI techniques, particularly **dual-colour / 雙色字 rendering**, may manipulate colour or terminal state in ways that interact with a two-byte Big5 character.

Do not assume that a double-width character can always be represented simply as:

```text
character + one foreground colour + one background colour
```

The raw byte stream may contain information that requires more granular representation.

This behavior must be researched using real PTT/PCMan-compatible files before the internal format is considered final.

If implementation work encounters behavior not explained by the current architecture document, preserve the original bytes and document the case rather than inventing a normalization rule.

---

# Existing Moebius Assumptions to Treat Carefully

Several important parts of upstream Moebius are based on 256-character SBCS fonts and one-cell characters.

Particularly important areas include:

```text
app/libtextmode/ansi.js
app/libtextmode/encodings.js
app/libtextmode/font.js
app/libtextmode/textmode.js

app/document/doc.js
app/document/input/keyboard.js
app/document/tools/cursor.js
app/document/tools/select.js
app/document/tools/clipboard.js
```

Current upstream behavior includes concepts such as:

```text
block.code = one 8-bit character code

Font.length = 256

font width = 8 or 9 pixels

keyboard Unicode input -> CP437 code

ANSI serialization -> block.code written as one byte
```

These assumptions are expected to change for MoeB5ius.

Do not work around them with ad-hoc special cases if the underlying abstraction is wrong.

---

# Rendering Rules

Rendering should reproduce terminal behavior rather than generic browser typography.

Do not depend on browser text layout to decide:

- glyph width,
- character advance,
- terminal column occupancy,
- line wrapping.

The terminal grid owns layout.

Fonts render **into** that grid.

Likely geometry for initial compatibility will resemble:

```text
single-width cell: W x H
double-width glyph: 2W x H
```

Exact pixel geometry and font choices remain compatibility questions and should be tested against reference clients.

---

# Fonts

The project has research material relating to fonts historically used for Taiwanese BBS display, including MingLiU / 細明體-style rendering and PTT-related font resources.

Do not assume that an available WOFF or system font is legally redistributable.

Before committing a third-party font:

1. determine its provenance,
2. determine its license,
3. determine whether redistribution is permitted.

A technically accurate font with unclear redistribution rights should not simply be bundled into releases.

Possible strategies include:

- openly licensed compatible fonts,
- user-selectable external fonts,
- rasterized project-owned terminal fonts,
- properly licensed bundled fonts.

---

# Encoding Rules

Encoding and rendering are separate concerns.

A future encoding layer should be responsible for:

```text
raw bytes
    ↓
ANSI control parsing
    ↓
SBCS / DBCS recognition
    ↓
logical terminal units
```

and the reverse:

```text
document model
    ↓
ANSI state optimization
    ↓
Big5 / CP950 byte encoding
    ↓
raw .ans file
```

Do not interpret an arbitrary high byte independently when it may be a valid Big5 lead byte.

Do not allow ANSI parsing to accidentally consume bytes belonging to a valid DBCS character.

---

# Input / IME

Traditional Chinese typing will commonly arrive through an operating-system IME.

IME composition must be treated differently from ordinary single-key input.

The expected high-level path is:

```text
IME composition
    ↓
Unicode character committed
    ↓
check representability in target Big5 profile
    ↓
encode
    ↓
insert 1-cell or 2-cell terminal unit
```

Do not convert individual keyboard events to CP437 in Big5 editing mode.

---

# Byte Fidelity

Prefer round-trip fidelity.

The ideal behavior is:

```text
original .ans
    ↓
MoeB5ius import
    ↓
no meaningful edits
    ↓
MoeB5ius export
```

with terminal behavior remaining equivalent to the original.

Exact byte-for-byte reproduction may not always be possible when ANSI sequences are optimized, but visual and terminal semantics should remain intact.

Where exact preservation is practical, prefer it.

---

# ANSI Serialization

Output should eventually support a PTT-oriented optimization mode.

Avoid unnecessary:

- SGR resets,
- repeated foreground codes,
- repeated background codes,
- redundant cursor operations.

Line byte length matters more in legacy BBS environments than it does in ordinary modern text files.

Optimization must never alter rendering semantics.

---

# Testing Philosophy

Do not validate Big5 support using only synthetic strings.

Use authentic raw Big5 ANSI files.

The project should maintain a compatibility corpus covering at least:

- ASCII-only ANSI
- ordinary Traditional Chinese text
- mixed ASCII and Big5
- graphical Big5 symbols
- colour-heavy ANSI artwork
- line boundaries
- double-width characters at column boundaries
- cursor movement
- insert/delete behavior
- erase operations
- background colours
- blinking / iCE behaviour where relevant
- copy/paste
- malformed byte sequences
- unsupported characters
- dual-colour / 雙色字 examples
- real historical PTT art

Whenever practical, fixtures should have reference renders from known compatible software.

The ultimate regression test is:

```text
known .ans
    ↓
MoeB5ius
    ↓
render
    ↓
compare with trusted reference rendering
```

and:

```text
known .ans
    ↓
MoeB5ius import
    ↓
MoeB5ius export
    ↓
trusted Big5 terminal/client
    ↓
same intended result
```

---

# Preserve Upstream Functionality Carefully

MoeB5ius is a fork, not a rewrite.

Reuse upstream Moebius functionality when its assumptions remain valid, including where appropriate:

- canvas UI
- tools
- brush logic
- selection UI
- undo/redo infrastructure
- palette handling
- ANSI state-machine concepts
- export infrastructure
- collaboration/networking infrastructure

However:

**Upstream behavior is not automatically authoritative for Big5 mode.**

When CP437/SBCS assumptions conflict with the Big5 architecture, the Big5 architecture wins.

---

# Development Priorities

Before substantial feature work, prefer work in roughly this order:

1. Complete the five required foundations.
2. Define the Big5 compatibility profile.
3. Build authentic test fixtures.
4. Implement the Big5/CP950 codec layer.
5. Establish the variable-width terminal document model.
6. Implement correct rendering.
7. Implement cursor/editing semantics.
8. Implement IME input.
9. Implement ANSI serialization.
10. Add PTT-oriented optimization and validation.
11. Expand tools and user-facing conveniences.

Avoid spending significant time polishing UI that rests on an incorrect document model.

---

# When Unsure

Do not guess about historical terminal behavior.

Instead:

1. preserve the raw bytes,
2. find an authentic example,
3. compare known clients,
4. document the observed behavior,
5. add the case to the compatibility corpus,
6. then implement it.

Accuracy is more valuable than premature abstraction.

---

# Project Principle

The goal is not merely:

> display Traditional Chinese characters inside Moebius.

The goal is:

> build a modern ANSI editor that understands the byte-level, cell-level, font-level, and ANSI-control conventions of Taiwanese Big5 BBS art well enough that artists can create authentic files without needing to think about the implementation details.