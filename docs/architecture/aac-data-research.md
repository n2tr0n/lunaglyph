# AAC Client Data — Research Intake

Date: 2026-10-05

Status: Static data/configuration and font-metadata inspection. No AAC runtime,
Windows rendering, BBS compatibility, or approved implementation profile is claimed.

## Summary and role

The uploaded AAC data is useful supplementary evidence for MoeB5ius: unlike the
[web-drawer screenshots](web-drawer-research.md), its symbol definitions include
machine-readable Unicode values and explicit Big5 declarations. Its mappings can
be compared with our existing corpus, and its palettes/font metadata make rendering
questions more concrete.

The subsequent [FileFormat.Info Big5 intake](fileformat-big5-research.md) adds
Java-labelled list/grid comparisons and documents further identity/alias differences.

The strongest results are:

- The configured primary decoding table agrees with the prior Ruby Big5-UAO probe
  on all **393 observed corpus byte pairs**, including the 47 CP950 discrepancy pairs.
- Three default-picker byte declarations disagree with that primary table; encoding
  and decoding tables are not interchangeable or universally round-trip-safe.
- The default symbol build excludes a separate CP437 tab. Do not import that tab
  as a Big5 repertoire just because some entries have Big5 alternatives.
- The supplied font metadata declares SIL OFL 1.1, a useful licensing lead—not
  completed package/provenance review or approval to bundle it.
- One palette mode numerically matches the converter's declared supported colours;
  that does not establish AAC's selected mode or matching glyph appearance.

Use these observations to inform the narrow PNG-first design and focused tests.
The [converter](converter-research.md) remains the initial visual comparison target;
the [living specification](project-spec.md) retains authority over scope and gates.
This report does not select mappings, rendering geometry, model APIs or editable storage.

## Scope, provenance and local storage

The user supplied twelve files under `.local-corpus/aac-client-datafolder/`.
All were inventoried with baseline hashes; text/XML files were parsed and the OTF
name metadata inspected. No executable, DLL, resource export, license file or
acquisition notes was uploaded. Exact AAC version, download URLs/date, original
package and collector method remain unknown; installation origin is user-reported.

The other AI's claims about a C#/.NET WPF executable, 324 resource entries and an
unofficial English translation cannot be verified from this data-only collection.
Editable configuration suggests customization opportunities, but actual loading,
precedence and customization behavior were not exercised.

No AAC code was run or decompiled; no font installed/rendered; no dependency
installed or external material fetched. Existing corpus JSON was read for pair
comparisons, without reparsing/reacquiring raw artwork. A narrow read-only source
check of the already-documented sibling converter supplied numeric palette evidence.

### Evidence index

Paths are relative to `.local-corpus/aac-client-datafolder/`. Citations use these
supplied files' 1-based lines, not authenticated upstream versions.

| ID | Original path | Role |
| --- | --- | --- |
| AAC-001 | `Colors/16_colors.config` | Named traditional-colour palettes |
| AAC-002 | `Colors/256_colors.config` | Indexed 256-colour palette |
| AAC-003 | `Fonts/NotoSansMonoCJKtc-Regular.otf` | Font metadata |
| AAC-004 | `Fonts/font.config` | Named-family offset adjustments |
| AAC-005 | `Glyphs/Builds.default` | Default tab references |
| AAC-006 | `Glyphs/Glyphs.default` | Symbol categories and identities |
| AAC-007 | `Mapping/EastAsianWidth.txt` | Unicode width-property data |
| AAC-008 | `Mapping/big5-uao240a3.txt` | Byte-first mapping data |
| AAC-009 | `Mapping/big5e.txt` | Byte-first mapping data and special records |
| AAC-010 | `Mapping/mapping.config` | Declared mapping/width sources |
| AAC-011 | `Mapping/moz18-b2u.txt` | Declared decoding primary |
| AAC-012 | `Mapping/moz18-u2b.txt` | Declared encoding primary |

Ignored `analysis/` contains `manifest.json`, `provenance.md`, `notes.md`,
`symbol-inventory.json`, `mapping-comparison.json`, `rendering-inventory.json`,
`rendering-notes.md` and tested local inspection scripts. Originals, full tables,
font, hashes and detailed working outputs remain local-only and absent from clones.
Another machine needs a separate permitted copy to reproduce the analysis; the
findings here remain useful without it.

## Symbol/build coverage

**File observations:** AAC-006 contains 1,094 entries across five tabs and 36 groups:

| Tab | Groups | Entries | Entries with Big5 declarations | Referenced by default build |
| --- | ---: | ---: | ---: | --- |
| Basic / 基本 | 8 | 255 | 241 | Yes |
| Text / 文字 | 10 | 537 | 537 | Yes |
| Numbers / 數字 | 8 | 159 | 159 | Yes |
| Special symbols / 特殊符號 | 3 | 33 | 16 | Yes |
| CP437 | 7 | 110 | 78 | No |

All four default references resolve (AAC-005:3–7), giving **984 default-build entries**,
953 with Big5 declarations. This is configured build membership, not observed UI.

Across all tabs, the 1,094 entries contain 1,009 distinct Unicode values; some
entries repeat. All values are single Unicode scalars. All 1,031 Big5-tagged entries
have parseable hex values; 63 entries lack that field. Absent tags do not by
themselves prove characters cannot be encoded or reveal AAC's input policy.

The Basic tab groups blocks, single/double frames, punctuation, line segments,
graphical symbols, brackets and mathematics. Text/numeric families resemble many
web-drawer categories; AAC adds categories including accented letters and special
symbols. This supplies explicit candidate identities, but similar screenshot
shapes are not verified one-to-one AAC/web-drawer character correspondences.

AAC-006:7–30 declares the block progressions and four triangles with explicit bytes;
AAC-006:33–81 supplies frame choices. Those are useful starting candidates for the
narrow proof. Validate profile and geometry before adopting them. The tab named
CP437 contains Unicode values and some Big5 alternatives, not a complete one-byte
CP437 codec contract (AAC-006:1172 onward).

## Mapping formats and lookup hypothesis

AAC-010:3–7 declares:

- Decode: `moz18-b2u.txt`, with `big5e.txt` fallback.
- Encode: `moz18-u2b.txt`, with `big5-uao240a3.txt` fallback.
- Width: `EastAsianWidth.txt`.

**Important format observation:** all four mapping files store encoded bytes in
the first column and Unicode in the second—even `moz18-u2b.txt`. Encoding lookup
must reverse those fields rather than infer column order from the filename.
For example AAC-012:389 contains the full-block byte/Unicode pair in byte-first
order. AAC-009 mixes `0x` and `U+` Unicode notation.

The analysis models **source-first, fallback-only-for-absent-key** lookup. This is
a provisional interpretation of the config, not inspected AAC loader logic.
Duplicate same-table values/conflicts are retained, not arbitrarily resolved.
Single-scalar statistics exclude AAC-009's **127 reserved records and five
two-Unicode records**, while preserving their complete source lines locally
(examples AAC-009:1100, 4473–4475, 10029, 13313). Whether the latter are alternatives,
special normalization instructions or something else requires loader evidence;
they are not labeled malformed artwork or silently collapsed.

| Table / lookup role | Single-scalar rows | Distinct lookup keys | Identity issue |
| --- | ---: | ---: | --- |
| `moz18-b2u`, byte→Unicode | 19,910 | 19,910 | 453 Unicode values have multiple byte identities |
| `big5e`, byte→Unicode | 17,579 | 17,579 | 132 special records outside singleton lookup |
| `moz18-u2b`, Unicode→byte | 20,332 | 20,332 | 392 byte values encode more than one Unicode identity |
| `big5-uao240a3`, Unicode→byte | 19,582 | 19,576 | Six Unicode keys have multiple byte candidates |

The decoder tables overlap on all 17,579 singleton fallback keys, with **3,955
disagreements**; this fallback adds no new singleton byte keys under source-first
lookup. The encoder has 14,241 overlapping Unicode keys, 26 overlapping-key
disagreements and 5,335 fallback-only keys. Its primary covers the fallback's six
ambiguous Unicode keys under the constructed hypothesis; do not infer AAC's choice.

Parsed mapping byte values classify as ASCII/control entries or structurally
legal pairs under a broad 0x81–0xFE lead grammar. Structural acceptance is not
profile approval; mappings include extension and private-use content. No parsed
singleton row maps to U+FFFD. File names do not authenticate mapping provenance.

### Round-trip warning

Across the constructed decoder's 19,910 keys, decode→encode does not preserve
**709 byte identities**: 496 encode to different bytes and 213 have no encoding
in the constructed encoder. Across its 25,667 singleton Unicode keys,
encode→decode changes **6,466 identities**, including 5,956 private-use identities.
Alias/canonicalization choices may be intentional; these are lookup diagnostics,
**not observed AAC file roundtrips or a claim that AAC corrupts documents**.

The consequence for MoeB5ius is concrete: Unicode alone cannot preserve these
encoded identities. Keep original bytes, validate new input against an explicit
profile, and avoid adopting a seemingly comprehensive mapping set without tests.

## Declared symbols versus mappings

Every Big5-tagged symbol was compared with supplied tables and strict Python CP950.
Five declarations differ from the source-first decoder; three are in the default
Numbers tab and two are CP437 look-alikes:

| Symbol declaration | Declared bytes | Primary decoding identity | Matching `big5e` declaration | Symbol-file line |
| --- | --- | --- | --- | ---: |
| 〇 / U+3007 | `87 5C` | U+8D75 | U+3007 | 980 |
| 弍 / U+5F0D | `8E CB` | U+8BF9 | U+5F0D | 995 |
| 叁 / U+53C1 | `90 E7` | U+6805 | U+53C1 | 997 |
| • / U+2022, CP437 tab | `A1 45` | U+2027 | U+2027 | 1181 |
| µ / U+00B5, CP437 tab | `A3 67` | U+03BC | U+03BC | 1280 |

The numeral differences are directly supported by AAC-011:1099/2275/2617 and
AAC-009:1099/1332/1674. The CP437 rows highlight visual resemblance versus identity,
not permission to normalize characters silently.

For the default build, **106 entries** do not encode to their declared bytes under
the hypothesis: 71 have no encoding and 35 select other bytes. AAC might use the
explicit `Big5` field directly or apply other logic; its runtime behavior is unknown.

CP950 rejects 315 tagged entries across all tabs and accepts 196 with different
Unicode identities than declared. These are entry counts, including repeats and
CP437 alternatives, not counts of unique characters or evidence of malformed input.
Of the 196 disagreements, 194 are in the default build and two in CP437.

## Existing corpus comparison

The existing intake manifest/probe already records 393 distinct observed pairs.
Of these, 19 were rejected by CP950 and 28 accepted with different identities from
Ruby Big5-UAO—**47 discrepancy pairs**, not 47 malformed sequences.

AAC's supplied `moz18-b2u` matches the prior Ruby identities on **all 393 pairs**,
including all 47 discrepancies. This is a useful candidate decoder for further
profile investigation, not approval to support its entire repertoire or vendor it.

The supplied UAO-named file alone matches only 391 of those pairs: it assigns
`A2 CD` to U+3039 instead of the prior probe's U+5344, and lacks `C8 7D`, which the
probe maps to U+5202. Thus “UAO” in a filename does not establish equivalence to the
converter's Ruby codec. Full comparisons remain local; no raw artwork was reparsed
or published. The [intake report](test-corpus.md) remains the corpus authority.

## Unicode width is not encoded occupancy

AAC-007 identifies itself as Unicode **8.0.0** East Asian Width data; 2,129 ranges
were parsed. Sample properties are `Na` for ASCII A, `A` for full block, horizontal
box line and filled lower-right triangle, `F` for fullwidth zero and `W` for 一.

The block/frame/triangle samples have two-byte declarations in AAC's symbol XML
despite an ambiguous Unicode width property. We cannot determine AAC's ambiguity
policy or actual cell geometry from these files. MoeB5ius must retain byte/profile
and grid-owned occupancy rather than inherit a Unicode-width heuristic.

## Palettes and font configuration

AAC-001 contains 11 named modes, each with 40 distinct valid ANSI/RGB declarations:
normal foreground/background, bright foreground in both `1;30` and `90` forms,
and `100`-series bright backgrounds. AAC-002 has all 256 indices, unique and valid.
No missing/extra expected keys or invalid RGB values were found.

The modes differ materially. For the converter-supported 24 colour keys
(30–37, 40–47 and 1;30–1;37), **Windows XP Console matches its declared RGBs**;
VGA differs on 21 keys. This was compared with the sibling converter's
`png_converter.rb:40–43`, whose fingerprint still matches the existing research.
It does not verify actual supplied PNG generation options, AAC's selected mode,
brightness/blink behavior, or pixel equality. Do not change the converter baseline
to VGA by assuming all “16-colour ANSI” palettes are equivalent.

AAC-004 lists five named families with offsets; Noto Sans Mono CJK TC has Y=-0.5
and the others have zero offsets (AAC-004:4–9). It supplies no selected font,
font size, cell dimensions, offset units or rendering implementation.

AAC-003's name metadata identifies Noto Sans Mono CJK TC Regular, **Version 2.002**,
Adobe copyright 2014–2020 and a **SIL Open Font License 1.1 declaration**.
Existing `fc-scan` independently confirms the family/style and CFF format. These
are useful provenance leads, not a rendered comparison, authenticated upstream
package or completed distribution review. No full license file was supplied;
the font remains local-only pending exact-asset/notice review.

The converter uses UMing and some geometric symbols. This Noto font and offset
configuration cannot silently replace that rendering baseline. The data provides
no proof of dual-colour clipping, editable storage, PNG export, IME, undo/redo or
historical terminal behavior.

## Rights boundary and next use

Unicode width data includes a copyright/terms link; font metadata includes an OFL
declaration/link. Mapping, symbol and other configuration files supply no explicit
license notices found in this pass. Review each independently; neither a font
license nor a recognizable mapping filename licenses the entire collection.
No executable, table, symbol-definition asset or font is copied into tracked source.

Recommended next tasks:

1. **Mapping/profile experiment (Agent; user review):** test a narrow candidate
   decode profile against the existing discrepancy pairs and selected artist glyphs;
   retain byte identities and define new-input encoding separately. Resolve the three
   numeral conflicts and absent encodings before exposing those picker entries.
2. **Character picker design (Joint):** prioritize independently verified blocks,
   triangles and frames. Use categories as evidence, not a requirement to reproduce
   all 984 default entries or enable CP437.
3. **Rendering/rights probe (Joint):** review exact font provenance/license notices
   and compare a small glyph set under explicit geometry/palette. Numeric palette
   agreement and font metadata do not finish rendering validation.
4. **Optional AAC loader research (separate approval):** if those questions require
   binaries, inspect loading precedence and explicit-byte symbol behavior under a
   separately agreed scope. Translation/324-resource investigation is not part of
   this task and must not block the PNG-first integration proof.

## Verification and limits

Sixteen local helper tests passed after observed failing tests for the initial
scaffold and subsequent format corrections. Generated symbol/mapping/rendering
outputs reproduce in read-only `--verify` mode; representative records were checked
against source lines. A fresh read-only reviewer reproduced the key findings,
helper/output checks and original-file preservation checks, with no findings.
Final preservation, ignore/tracking, Markdown-link and
whitespace checks are recorded in the local ledger. These are research checks,
not application, Windows, rendering, or BBS tests. Detailed execution is tracked in
the [AAC research plan](../superpowers/plans/2026-10-05-aac-data-research.md).
