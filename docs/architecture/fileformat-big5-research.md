# FileFormat.Info Big5 — Research Intake

Date: 2026-10-05

Status: Static inspection of supplied HTML snapshots, not a universal Big5 mapping,
terminal compatibility profile, runtime codec test or rendering validation.

## Role and strongest findings

The [FileFormat.Info list](https://www.fileformat.info/info/charset/Big5/list.htm)
provides an additional character/byte reference alongside [AAC research](aac-data-research.md).
It is useful for identifying variant disagreements, not replacing the
[converter visual target](converter-research.md) or choosing a production codec.

- The fourteen supplied list pages form a complete linked pagination chain with
  **13,831 distinct Unicode/byte entries**.
- The grid agrees with every two-byte list entry, but displays extra decoding
  addresses, aliases and ASCII/control combinations. It cannot be inverted
  indiscriminately into an encoder or treated as a glyph-occupancy chart.
- Strict Python CP950 accepts every listed byte value, but **11 Unicode identities
  differ**. Successful decoding is still not proof of the intended character.
- Of our 393 existing corpus pairs, the grid matches the recorded Ruby UAO identity
  for **326**, differs for **38**, and has no displayed result for **29**. This
  reference is therefore not an adequate drop-in profile for our corpus.

No working-profile, document-model, rendering, editable-storage or application
behavior changes are made by this research.

## Acquisition, evidence and rights

The user downloaded and supplied `page1.html` through `page14.html` and `grid.html`
under `.local-corpus/fileformat.info-intake/`. Original bytes are unchanged.
The ignored `analysis/manifest.json` records fifteen IDs, sizes and SHA-256 hashes:
**FFI-001** is the grid; **FFI-002–FFI-015** correspond to pages 1–14.
Source URLs are inferred from the supplied URL, titles and pagination, not verified
download logs. Exact retrieval dates, response headers and server generation date
are unknown. The inspection date is not asserted as the download date.

The user reports owner permission to download the pages with wget. The original
permission message and its exact terms were not supplied; redistribution and
production reuse rights are not established. Keep originals and complete derived
tables local-only. This report contains independently written observations and
small factual examples, not copies of the site's table/assets.

A previously fetched [charset index](https://www.fileformat.info/info/charset/Big5/index.htm)
identified Java `java.nio.charset.Charset`, name `Big5`, class `sun.nio.cs.Big5`,
alias `csBig5`. That index is not in this uploaded collection; the Java/JDK version
and table-generation implementation remain unknown. This is a Java-labelled
reference, **not Big5/CP950/UAO historical authority**. No further pages were fetched,
HTML scripts executed, fonts rendered or dependencies installed in this pass.

Local `analysis/` contains the manifest, provenance/decision ledger (`notes.md`),
tested extractor, comparison driver and full `comparisons.json`. These are absent
from clones; reproduction requires separately permitted copies of this and the
prior AAC/corpus evidence. No third-party tables or assets are vendored.

## Pagination and extraction

Pages 1–13 each contain 1,024 character rows; page 14 has 519. The next links advance
through offsets 1,024 to 13,312; the final page has no next link. Titles, closing
HTML and row counts reconcile. Entries are ordered by Unicode with no duplicated
Unicode values or encoded sequences. Completeness means **this saved list chain**,
not all possible Big5-family bytes/variants.

The list contains 128 one-byte values and 13,703 two-byte values. Unicode identity
was taken from each character's explicit Unicode link, not its browser glyph.
For example, page1:59–62 identifies NUL even though generic HTML entity conversion
may produce a replacement character. The extractor preserves that identity.

The list's character→encoded-byte direction is distinct from the grid's described
byte→displayed-result direction (grid:64). Comparing them does not establish
the site's exact generator or Java runtime behavior.

## Grid agreement and its traps

`grid.html` has a **Two Bytes** section (grid:72) and explicitly says it omits ISO
controls U+0000–001F and U+007F–009F from display (grid:66). All displayed addresses
retain both bytes, including leading zero. It is not an editor's terminal grid.

There are **29,010 nonempty cells**:

- **9,025** contain two numeric entities: the 95×95 printable ASCII combinations.
  They are two decoded characters, not single DBCS glyph identities.
- **19,985** display one scalar. Of these, 6,270 low-byte addresses show ASCII with
  controls hidden; e.g. `00 20` displays space. These are not valid two-byte glyph
  aliases merely because the rendered cell has one character.
- **13,715** high-byte addresses display singleton identities. All 13,703 two-byte
  list entries agree exactly at matching addresses. The list's 128 one-byte entries
  have no equal-length grid addresses; that is a section/byte-length distinction,
  not missing list data.

Twelve high-byte grid addresses are absent from the list. Five are alternate
addresses for identities listed elsewhere:

| Identity | Additional grid address | Listed address |
| --- | --- | --- |
| U+FF3F | `A1 5A` | `A1 C4` |
| U+2571 | `A1 FE` | `A2 AC` |
| U+2572 | `A2 40` | `A2 AD` |
| U+5341 | `A2 CC` | `A4 51` |
| U+5345 | `A2 CE` | `A4 CA` |

The remaining seven, `F9 D6`–`F9 DC`, display U+7881, U+92B9, U+88CF, U+58BB,
U+6052, U+7CA7 and U+5AFA; those Unicode identities are absent from the list.
These differences are real snapshot observations, not a proven explanation of
encoder eligibility or runtime asymmetry. Do not invent mappings for blank cells
or silently canonicalize an alternate address to the listed encoding.

## Mapping comparisons

For each listed Unicode/byte entry, the analysis checked membership in AAC's
single-scalar rows. These comparisons do **not** run AAC's loader or decide encoding
precedence. The encoding-primary file stores byte-first rows but multiple Unicode
identities may share bytes; matching membership does not mean preferred encoding.
AAC's 127 reserved and five two-Unicode `big5e` records retain their prior exclusions.

| Supplied AAC table | Matching listed identities | Different identity at present byte key | Absent byte keys |
| --- | ---: | ---: | ---: |
| `moz18-b2u.txt` | 13,571 | 260 | 0 |
| `moz18-u2b.txt` | 13,574 | 254 | 3 |
| `big5e.txt` | 13,567 | 12 | 252 |
| `big5-uao240a3.txt` | 13,437 | 254 | 140 |

Strict Python CP950 decoding matches **13,820** of the 13,831 list entries, rejects
none and differs on 11. Those differences include currency width variants,
punctuation, bullet versus hyphenation point, circled astronomical/math symbols,
slash/backslash forms and halfwidth punctuation. They are not malformed input.

Representative source anchors (1-based lines in local originals):

| Bytes | FileFormat identity | CP950 / AAC primary decode | List anchor |
| --- | --- | --- | --- |
| `A1 45` | U+2022 | U+2027 / U+2027 | page1:1319–1322 |
| `A1 E3` | U+223C | U+FF5E / U+FF5E | page1:1519–1522 |
| `A2 41` | U+FF0F | U+2215 / U+2215 | page14:2274–2277 |
| `C6 F6` | U+3092 | U+3092 / U+3050 | page1:2509–2512 |
| `C7 69` | U+30D1 | U+30D1 / U+3082 | page1:2769–2772 |
| `A2 69` | U+2588 | U+2588 / U+2588 | page1:1804–1807 |

The last row is a useful ordinary drawing candidate; matching identity still
does not establish font geometry, occupied cells or split-colour appearance.

### Corpus evidence

Existing records already contain 393 observed structural pairs and prior Ruby UAO
identities. This pass reads those records without reparsing raw artwork.

| Reference view | Matches Ruby UAO | Present with different identity | Absent |
| --- | ---: | ---: | ---: |
| Character list | 326 | 36 | 31 |
| Displayed grid singleton | 326 | 38 | 29 |

The grid additionally exposes `A1 FE` and `A2 40`; its diagonal-line identities
disagree with the prior UAO fullwidth slash/backslash identities. The 47 known
CP950 discrepancy pairs split into **28 differing identities and 19 absent grid
results**. None match UAO in this reference. Absence does not prove malformed
bytes, unsupported content in every Java version or terminal rejection.

AAC's primary decode previously matched all 393 Ruby probe identities. This
contrast illustrates why selecting mappings by the label “Big5” alone would lose
corpus character identity. See [corpus intake](test-corpus.md) for the underlying
byte observations and [AAC research](aac-data-research.md) for its provisional
lookup/rights limitations.

## Implications and next use

1. Add these small conflicts and five alternate-byte cases to future profile
   experiments. Keep decode identity, input encoding choice and original-byte
   preservation separate; do not adopt this site's list as a decoder by inversion.
2. For the narrow proof, use corpus and drawing needs to choose a supported subset.
   Full block and verified frame/triangle identities are candidates, not approval
   to reproduce the entire site's repertoire.
3. Compare geometry/colours separately against the documented converter configuration.
   HTML tables, numeric entities and a Java charset class establish no font, terminal
   occupancy, ANSI control, split attributes, IME, save/reopen or PNG behavior.
4. Retain the user-reported permission boundary. Exact-message preservation and
   broader reuse licensing are follow-ups only if redistribution/vendoring is pursued.

## Checks and remaining limits

Nine synthetic helper tests cover identity versus display, byte length,
pagination, blanks, raw numeric entities, sequences, invalid cell content and
non-mutating absence-versus-conflict classification.
They passed after observed failing scaffolds/regressions. Generated comparison
outputs reproduce in `--verify` mode. Original-file hashes, ignore/tracking,
Markdown links and whitespace are checked at handoff; full local details are in
the ledger and the [research plan](../superpowers/plans/2026-10-05-fileformat-big5-research.md).
Independent review verified the key findings; two identified comparison/transcription
issues were corrected and cleared on follow-up review.

No application, Java runtime, browser rendering or independent BBS test was run.
The site's two views are related evidence, not two independent compatibility clients.
