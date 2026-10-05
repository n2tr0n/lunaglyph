# Big5 Compatibility Corpus — First Intake

Date: 2026-10-04

Status: First-batch inspection complete; compatibility foundation **not complete**.

Direction update: PNG-first development is now the user-agreed priority. The
converter images are the initial visual comparison target; independent BBS
validation remains deferred. This changes the next task, not the intake findings
or evidence gaps. See the [PNG-first handoff](../superpowers/plans/2026-10-04-png-first-handoff.md).

## Scope, evidence, and storage

The user selected 31 examples from a collection of 5,000+ ANS/raw examples.
This intake inspected **31 raw files and 31 converter-generated PNGs**; no larger
collection was accessed. All 62 originals remain in their supplied locations and
have local baseline/final SHA-256 records. Every numeric raw/image name matched
one-to-one; there are no exact-content duplicates, unreadable entries, symlinks,
or unaccounted supplied files in this batch.

All artwork/image redistribution statuses remain **unknown**. Raw publication
sources, authorship, and permissions have not been independently established.
PNG generation is user-reported to use
[albb0920/big5-ansiart](https://github.com/albb0920/big5-ansiart), via a local
converter adaptation. See [converter research](converter-research.md) for its
source fingerprints, default settings, licensing, and limitations. That software
license does not grant artwork/image redistribution rights.

| Location | Policy |
| --- | --- |
| `.local-corpus/intake/ANS/` | Unchanged raw files; root-local corpus directory is ignored |
| `.local-corpus/intake/PNG/` | Unchanged converter images; ignored, not golden terminal captures |
| `.local-corpus/intake-baseline.json` | Local pre-inspection path list, byte sizes, and hashes |
| `.local-corpus/intake-manifest.json` | One record per original, stable IDs, before/after hashes, pairing, rights, diagnostics, and visual notes |
| `.local-corpus/uao-probe.json` | Local strict Ruby Big5-UAO lookups for observed byte pairs |
| `.local-corpus/visual-notes.json` | Local qualitative notes from reviewing all 31 images |
| `.local-corpus/inspect_intake.py`, `.local-corpus/test_intake_inspection.py` | Local-only research helper and synthetic checks; not a production parser |
| `.local-corpus/progress.md` | Local execution ledger and verification record |
| This document | Safe inventory and research gaps, without original names, artwork text, hashes, or private provenance |

No artwork, image, font, or converter source is added to public fixtures. Public
fixture copies require verified rights for each asset. Public hashes/source details
also require permission to publish those identifiers; they are withheld here.
Keep local records when handing this batch to a new session: the repository alone
does not contain the assets or private mapping from filenames to sample IDs.

## What was inspected

- Originals were read as bytes, not opened/saved as decoded text. No copies,
  conversions, normalization, repairs, or image regeneration were performed.
- ANSI inspection identifies CSI sequences and physical line endings. A broad
  Big5 lead/trail grammar permits pending bytes across SGR for candidate-pair
  diagnostics; it is **not terminal emulation or an approved codec**.
- Python 3.14.4 `cp950` and Ruby 3.3.8 `Big5-UAO` were used for strict pair lookup.
  Mapping success does not prove the file's original encoding. No replacement
  decoding or encoding round trip was used to alter the originals.
- Each PNG's chunk CRCs, compressed scanline length, and filter reconstruction
  were checked; all are 8-bit RGB, non-interlaced PNGs. RGB colour statistics are
  not ANSI palette identity. All images were visually reviewed at overview scale;
  fine glyph metrics, especially in scaled tall images, remain unvalidated.
- All PNGs carry a `pHYs` marker of 3,780 pixels/metre on each axis (approximately
  96 DPI). This export metadata does not establish the font rasterization DPI;
  the converter's source default of 72 DPI is a separate setting.
- Physical-line byte-slot counts exclude recognized CSI/control bytes and include
  printable character bytes. They are **not measured terminal columns**; the
  actual wrapping, occupancy, and control behavior require a reference client.

## Main findings

1. **Dual-colour investigation has substantial source evidence.** Thirty raw files
   contain a total of 12,609 candidate pairs with intervening SGR. Pattern panels
   are particularly dense. These are byte observations and visible converter
   effects, not validation of PTT/PCMan semantics or an editing model.
2. **CP950 alone is not a demonstrated fit for the whole batch.** Seven files
   contain 69 occurrences of 19 distinct pairs rejected by Python's CP950 codec.
   Ruby's Big5-UAO probe maps all 393 distinct observed structural pairs. In
   addition, 28 CP950-accepted pairs have different Unicode mappings under the two
   codecs: 58 occurrences across nine files. Ten files are affected by either
   issue. Successful CP950 decoding therefore does not establish glyph identity.
   This is evidence for profile research, not approval to support all UAO.
3. **Preservation needs complete control-stream retention.** Two raw files end
   in an incomplete escape sequence: one final ESC, one final ESC-[. Their PNGs
   do not establish tail preservation. No invalid/truncated DBCS pair was found
   under the inspection grammar; CP950-unmapped pairs are not labeled malformed.
4. **The set is SGR-heavy, not terminal-control-complete.** All 36,179 complete
   CSI sequences found are SGR (`m`). No complete cursor/erase sequences were
   observed. One file contains SGR 5, which a static converter PNG cannot validate
   as terminal blink or iCE-style behavior.
5. **Vertical size and horizontal boundary cases matter.** Raw physical line
   counts range from 22 to 266. PNGs are all 800 pixels wide; 16 are 460 pixels
   high and 15 are taller, up to 5,320 pixels. One raw physical row has 90 byte
   slots against the fixed-width image: clipping/wrapping is an investigation,
   not an established bug. Twenty-eight raw files use CRLF and three use LF only.
6. **Images are useful comparisons, not independent oracles.** All PNGs are
   structurally valid and show recognizable figures, patterned panels, objects,
   or text/graphics combinations. A small hollow glyph-like rectangle in one
   caption and fine low-contrast strokes need closer font/client comparison.
   Visible output is not proof of byte, mapping, or terminal fidelity.

## Safe inventory

Each row is a raw record and its separately retained PNG record. Rights are
**unknown for both assets in every row**. Source is user-supplied; references are
converter-generated only. All rows are byte-inspected and PNG-structure/overview
reviewed, **none reference-client validated**. Original names/hashes remain local.

`I` = candidate interbyte-SGR pairs; `R` = CP950-rejected pair occurrences;
`D` = occurrences with different mappings despite acceptance by CP950 and UAO.
Zero values are not universal compatibility passes. Visual labels are neutral.

| Raw / PNG IDs | Overview label | I | R / D | Specific follow-up |
| --- | --- | ---: | ---: | --- |
| B5-0001 / B5-0032 | Small coloured figure | 123 | 0 / 8 | Mapping identity and dual-colour |
| B5-0002 / B5-0033 | Sparse portrait outline | 72 | 0 / 0 | Thin strokes and cell edges |
| B5-0003 / B5-0034 | Colour portrait and patterned border | 243 | 0 / 0 | Dense colour joins |
| B5-0004 / B5-0035 | Greyscale portrait | 132 | 0 / 0 | Diagonal geometry |
| B5-0005 / B5-0036 | Tall portrait and caption | 278 | 14 / 2 | Unmapped pairs, caption glyph, final ESC |
| B5-0006 / B5-0037 | Symmetric figure with text columns | 269 | 0 / 0 | Chinese placement and colour joins |
| B5-0007 / B5-0038 | Tall cartoon figure | 56 | 0 / 0 | Diagonal colour joins |
| B5-0008 / B5-0039 | Labelled object illustration | 95 | 0 / 0 | ASCII/symbol alignment |
| B5-0009 / B5-0040 | Figures with vertical text banners | 133 | 0 / 0 | Text/background attributes |
| B5-0010 / B5-0041 | Greyscale scene | 164 | 3 / 2 | Mapping identity and fine texture |
| B5-0011 / B5-0042 | Dark animal portrait | 160 | 5 / 9 | Mapping identity and fine texture |
| B5-0012 / B5-0043 | Greyscale repeated tiling | 546 | 0 / 0 | Dense dual-colour geometry |
| B5-0013 / B5-0044 | Coloured grid pattern A | 660 | 0 / 0 | Related-layout palette comparison |
| B5-0014 / B5-0045 | Coloured grid pattern B | 660 | 0 / 0 | Related-layout palette comparison |
| B5-0015 / B5-0046 | Coloured grid pattern C | 660 | 0 / 0 | Related-layout palette comparison |
| B5-0016 / B5-0047 | Five stacked pattern panels | 2,484 | 0 / 0 | Long document and dense dual-colour |
| B5-0017 / B5-0048 | Three stacked grid panels | 1,980 | 0 / 0 | Long document and palette variants |
| B5-0018 / B5-0049 | Very tall mechanical scene | 471 | 0 / 0 | 266 physical lines; 5,320px PNG |
| B5-0019 / B5-0050 | Two portrait palette variants | 378 | 36 / 22 | Largest mapping discrepancy count |
| B5-0020 / B5-0051 | Triangular emblem | 205 | 0 / 0 | Symmetry and cell-edge geometry |
| B5-0021 / B5-0052 | Greyscale portrait and prose | 0 | 0 / 0 | Ordinary-attribute baseline candidate |
| B5-0022 / B5-0053 | Portrait, stars, and text banner | 42 | 0 / 0 | SGR 5 requires temporal/client evidence |
| B5-0023 / B5-0054 | Text-labelled creature illustration | 178 | 0 / 3 | Accepted-pair mapping disagreement |
| B5-0024 / B5-0055 | Tall figure | 177 | 0 / 0 | Long contours and colour joins |
| B5-0025 / B5-0056 | Tall dense figure | 166 | 0 / 0 | Long document and glyph texture |
| B5-0026 / B5-0057 | Portrait and vertical text | 77 | 0 / 0 | Text placement and backgrounds |
| B5-0027 / B5-0058 | Dark portrait and mixed-script caption | 103 | 4 / 1 | 90-byte-slot physical row; image boundary |
| B5-0028 / B5-0059 | Three portrait/background variants | 510 | 3 / 0 | Mapping and background behavior |
| B5-0029 / B5-0060 | Tall textured figure | 567 | 4 / 9 | Mapping identity and texture |
| B5-0030 / B5-0061 | Tall figure with vertical caption | 588 | 0 / 2 | Accepted-pair mapping disagreement; final ESC-[ |
| B5-0031 / B5-0062 | Tall figure with small markings | 432 | 0 / 0 | Fine text/graphics coexistence |

Related tiling patterns are not exact duplicates; every file has its own record.
Filename matching has not been confirmed by regenerating the PNGs from the raws.

## Coverage and limitations

Counts are candidate-file counts from this inspection, not validated behavior.
No category has independent reference-client evidence yet.

| Required area | Candidate evidence | Gap |
| --- | --- | --- |
| ASCII-only ANSI | 0 files | Acquire authentic ASCII-only control/art example |
| Ordinary Chinese | 19 files with CP950-mapped Han candidates; visible Chinese text also reviewed | Confirm intended mapping, glyphs, and source profile |
| Mixed ASCII/DBCS | 31 files | Confirm occupancy with named reference setup |
| Graphical characters | 31 files | Separate font glyphs from converter geometric substitutions |
| Punctuation/fullwidth symbols | 24 files under CP950 lookup | Verify mapping/width, including UAO disagreements |
| Colour-heavy art | 31 files with multiple SGR states | Verify palette, brightness, and per-cell attributes |
| Cursor/erase controls | 0 complete sequences | Acquire examples with authentic intended output |
| Backgrounds | 31 files with nonblack-background SGR candidates | Verify reset and per-half background behavior |
| Line boundaries | 10 files with near-edge pair or over-80-slot candidates | Actual final-column/wrap semantics remain untested |
| Malformed/incomplete bytes | 2 incomplete ANSI tails; 7 CP950-unmapped-pair files | Authentic invalid/truncated DBCS evidence still missing |
| Historical artwork | User-supplied artwork; dates/origin unverified | Establish lawful source and historical provenance |
| Dual-colour | 30 interbyte-SGR candidates, including dense patterns | Compare reference-client captures; no editing rules settled |
| Blink/brightness | Brightness SGR present; one SGR-5 candidate | Temporal captures and reference settings needed |

## Contributions and owned follow-ups

Contribution status is separate from foundation completion:

- **F1.1:** selected raw material received and inspected; original source/permission
  notes remain unknown. Do not equate receipt with verified provenance.
- **F1.2:** dual-colour candidates supplied incidentally; intended appearance and
  reference-client evidence remain outstanding.
- **F1.3:** 31 converter PNGs supplied and locally linked; generator provenance is
  known at user-report level. Actual settings and independent terminal captures
  remain outstanding. This is not a reference-rendering pass.
- **F5.1:** converter/font research is recorded separately; no independently
  validated rendering/font baseline or release-font decision is complete.

| Task | Owner | Evidence needed / completion gate |
| --- | --- | --- |
| IN-01: original sources and rights | User | Source/author/licensing notes for this batch, separately for raws and PNGs; explicit unknowns allowed, publication remains blocked where unresolved |
| IN-02: independent client access (F2.1) | User | Available PTT/PCMan-family clients, versions, OS/access constraints, or explicit lack of access |
| IN-03: initial reference comparison (F2.2–F2.3, CR-3) | Joint | Choose/document a reference configuration and capture B5-0021, B5-0001, B5-0012, and a dense long-pattern case; record disagreements and pixel/cell interpretation |
| IN-04: ASCII-only acquisition | Joint | Search the reserve collection or a lawful source for an authentic ASCII-only ANSI example; retain bytes/provenance and obtain intended/reference output |
| IN-05: cursor/erase acquisition | Joint | Obtain authentic cursor-positioning and erase cases individually; document controls, provenance, and reference output rather than converter screenshots alone |
| IN-06: invalid/truncated DBCS acquisition | Joint | Obtain authentic invalid-trail, orphan-lead, or incomplete-pair material with provenance; add synthetic probes separately, without manufacturing authentic coverage |
| IN-07: encoding/profile comparison (CR-4) | Agent | Compare observed CP950/UAO discrepancies, especially B5-0019 and B5-0023, against reference mappings/clients; document support/exclusions and preserve original pairs |
| IN-08: boundary and incomplete-control behavior | Agent | Reference-test B5-0027's long row and B5-0005/B5-0030 tails; add separately labeled probes for final-column DBCS behavior; do not normalize the authentic files |
| IN-09: blink/brightness behavior | Joint | Capture B5-0022 over time under documented blink/iCE/brightness settings; static PNG agreement is insufficient |
| IN-10: generation/font identity (CR-1, CR-5) | Joint | Record actual PNG-generation options, renderer/library versions, font file/face identity, licensing, and geometry; resolve the caption rectangle and thin-stroke questions |
| IN-11: historical provenance | User | Supply source/date evidence for selected historical examples, or record it as unavailable and open a lawful replacement search |

The reserve collection is available, but random bulk expansion is not the next
task. Design the converter-baseline mapping/model/rendering and narrow Moebius
integration proof, including editable save/reopen and PNG export. IN-01 and
mapping/font evidence remain relevant; independent client work is deferred, not a
blocker to that design. Missing cases limit later support claims and retain their
owned follow-ups. No client, mapping extension, model API, or editing semantics
is approved merely by intake; the converter's role as initial visual target is
the subsequent user-agreed direction, not a discovered compatibility fact.

## Repeating or extending intake safely

1. Verify `/.local-corpus/` is ignored and no corpus paths are already tracked.
2. Supply an individually identified batch under `ANS/` and `PNG/`, retaining names
   and directory structure. Never overwrite or rename an existing supplied asset.
3. Record every entry deterministically by relative path. Preserve existing IDs;
   duplicates retain separate path/provenance records. Do not follow symlinks beyond
   the authorized scope. Missing/unreadable material receives an explicit issue.
4. Hash bytes with Python `hashlib.sha256(Path(...).read_bytes()).hexdigest()` before
   analysis, separately for raw/image assets. Verify any authorized copy immediately.
5. Record observations as candidates, generator output as generator output, and
   unknown encoding/rights/reference settings explicitly. New cases do not inherit
   this batch's naming or encoding hypotheses without inspection.
6. Reconcile every supplied entry and recalculate hashes at handoff. Any mismatch
   blocks preservation completion; never restore or overwrite user originals.
7. Publish only reviewed safe metadata; verify rights before any public asset copy.

Tooling limitation (deferred): the local inspector is an initial-batch helper,
not an extension workflow. Do not reuse its baseline-order ID assignment for a
subsequent batch; preserve existing IDs and reconcile all entries as described
above before any extension. Its manifest output is exclusive-create, not overwrite.

## Verification and completion boundary

Local helper checks: **10/10 synthetic tests pass**, including ASCII-range Big5
trails, interbyte SGR, malformed/truncated probes, control exclusion, boundary-slot
candidates, PNG CRC/truncation checks, and all five PNG scanline filters. Synthetic
cases do not fill missing authentic coverage. Application source/dependencies were
not changed; `package.json` has no test script, and no Electron/build run is claimed.

All 62 final SHA-256 values match their baseline values; the supplied path list and
manifest reconcile exactly. All 31 PNG structural checks pass, all 31 images were
visually reviewed, and no raw/image asset is tracked. This completes first-batch
intake, **not F1–F5 compatibility acceptance**. Independent rendering, true terminal
boundaries, editing, codecs/I/O contracts, and cross-platform behavior remain untested.

An independent read-only review reproduced the inventory, mapping/control totals,
PNG structure checks, preservation checks, and report-table correspondence without
critical/important findings. It did not independently revalidate visual judgments.

See [the intake plan](../superpowers/plans/2026-10-04-corpus-intake.md) and
[the project specification](project-spec.md) for task status and milestone authority.
