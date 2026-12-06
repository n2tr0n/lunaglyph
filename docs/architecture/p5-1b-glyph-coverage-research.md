# P5.1b — Big5 repertoire and glyph coverage evidence

Status: research and follow-up tracker for F5.6. The user approved a two-pair,
opt-in Linux supplement; the default repertoire and rendering remain unchanged.
The remaining gaps are for joint review. This is not a PTT compatibility claim.

## Pinned baseline and coverage counts

- The approved Ruby 3.3.8 Big5-UAO table maps all 19,782 structural two-byte
  pairs, plus the profile's 95 printable ASCII entries. The retained AAC
  primary decoder agrees on all structural pairs. Keep the licensed Ruby
  source, exact bytes, Unicode identities, and aliases; ANSI policy and
  out-of-profile input are separate from glyph coverage.
- A read-only probe with the app's font lookup and geometry reproduced 741
  disabled byte entries (738 distinct Unicode values) on pinned AR PL UMing
  CN, face 0. Of these, 280 entries map to private-use Unicode slots. These
  741 are mapped entries without a glyph or existing geometric rendering, not
  gaps in the byte table.
- Fontconfig's character map for the locally retained AAC Noto Sans Mono CJK
  TC 2.002 candidate covers 406 of the 741, including all 58 disabled entries
  in the app's Katakana filter and `93 49` → `戦`. The filter includes the
  halfwidth prolonged sound mark and voicing marks, not just characters with
  Unicode Script=Katakana. Estimated residual: 335 entries (280 private-use,
  55 with Unicode-defined identities). These are coverage estimates, not
  verified Electron pixels or newly enabled entries. The retained Noto
  candidate is CFF/OpenType (`OTTO`); a direct probe confirmed that the
  production loader rejects it (`INVALID_FONT`, TrueType outlines only).
  Test the unmodified font in an isolated render probe first; production
  support requires a separate reviewed loader/resource design, not a casual
  font conversion.
- As a supplement, UMing HK has cmap entries for 129 of the 280 missing
  private-use values; TW and TW MBE each have 15 of them. A slot match does
  not prove the intended shape. Swapping fonts would change existing artwork
  and lose some current coverage, so do not replace CN with another face.

## Supplied evidence and independent checks

Original AI-authored handoffs are local-only under `.local-corpus/font-recon/`
(`aac/` and `ansi.azure/`). The two follow-up folders below have stronger
case-specific evidence, not redistribution permission. Keep original captures,
exports, proprietary assets, and supporting dumps out of tracked files.

| Follow-up | Evidence supplied | Independently checked here | Limit |
|---|---|---|---|
| `.local-corpus/font-recon/aac-research1/` | `glyph-coverage-findings.md`, native screenshots, source/export binaries, and parser/drawing JSON. Native AAC Store package 1.8.1.0 on Windows 11; separate shipped-renderer run records the WPF drawing face and glyph index. | All nine raw pairs match in the source and all three unedited exports. The three 211-byte exports are identical to one another, not to the source file. Reviewed screenshots and the HK drawing record. | Native Windows AAC and its external probe were not rerun here. Live-window drawing objects were not instrumented; the separate run identifies the drawing face. |
| `.local-corpus/font-recon/ansi.azure-research1/` | `ORIGINAL-BIG5-GAPS.md` and `big5-gaps-webfonts/`: crops, report manifest, and raw exports. Headless Chrome on Windows ran the original custom input, renderer and managed exporter in loopback replay, with local seeded state and a captured file sink. | All ten full export files match the reported hex. The three private-use crops are byte-identical within each canvas path; the contact sheet shows the common boxed `?`. | No original raw-byte import or actual Canvas drawing face verified. No public writes, live server behavior, or OS file picker tested. |

### Cases to carry into the residual review

| MoeB5ius bytes / identity | Native AAC | Original Azure replay | Status |
|---|---|---|---|
| `A4 A4` → `中` (U+4E2D) | Draws and preserves pair | Draws and exports pair | Control |
| `93 49` → `戦` (U+6226) | Default Noto draws it and preserves pair | Draws and exports pair | Verify Noto against authentic case B5-0005; do not change frozen acceptance |
| `C8 BE` → `ｦ` (U+FF66) | Default Noto draws in one cell and preserves pair | Draws in one cell, exports literal `3F` | Verify visual ink in MoeB5ius's existing **two-cell** allocation; do not copy width or substitution behavior |
| `91 F1` → `◘`, `91 F5` → `◄`, `9B CF` → `ə` | MS Gothic draws each; default Noto shows `?`; bytes survive | Draws and exports each matching pair; actual face unverified | Defined-character backlog: find a licensed, verified face. LXGW WenKai Mono TC is a lead, not an attribution. |
| `92 65` → U+E5AA | HK draws an ideograph; separate WPF record ties it to TTC face 1, glyph 25499. Default Noto and MS Gothic show `?`; bytes survive. | Boxed `?`, exports `92 65` | Reference shape found for this exact AAC/font combination. Intended historical shape and redistribution are not established. |
| `82 64` → U+EF79 | All three fonts show `?`; bytes survive | Boxed `?`, exports `82 64` | Still unresolved; retain bytes and identity |
| `82 43` → `葛` (U+845B) | Draws `葛`, preserves `82 43` | `葛` exports `B8 AF`; separate U+EF58 input draws a boxed `?` and exports `82 43` | Encode-direction disagreement, not an Azure decode result. Keep pinned mapping. |

AAC's ordinary `?` for the mapped-but-uncovered cases is a rendering choice:
the supplied separate renderer run retained the decoded character and used
the configured font's U+003F glyph. Azure's placeholder likewise does not
prove that its input slot has a usable glyph. Conversely, Azure's visible
`ｦ` did not round-trip to the expected bytes. Treat byte identity, cell
occupancy, visible shape, and font attribution as independent checks.

## Next gates

- [x] Screen exact upstream Noto provenance and OFL 1.1 terms. The local OTF
  matches the [upstream Noto Sans CJK v2.002 release file](https://github.com/notofonts/noto-cjk/blob/725d8b52a151939e8c5eb8a24c0bdb50a39df553/NotoSansMonoCJKtc-Regular.otf)
  byte for byte (16,888,656 bytes, SHA-256
  `76da3fd1f7bf0ab29fa36b8bb934a5e96c811f4370005e00a75630271287be58`).
  The [matching upstream license](https://github.com/notofonts/noto-cjk/blob/725d8b52a151939e8c5eb8a24c0bdb50a39df553/LICENSE)
  is SIL OFL 1.1 (SHA-256
  `6a73f9541c2de74158c0e7cf6b0a58ef774f5a780bf191f2d7ec9cc53efe2bf2`).
  This is provenance screening, not packaging approval.
  The installed UMing bundle has Arphic Public License terms; any distributed
  copy needs the unaltered license, and distributing extracted or converted
  faces requires review under the modification terms. Do not use MS Gothic or
  the recovered mapping tables as redistributable assets.
- [x] Verify a small, isolated rendering sample on the Linux headless display:
  `戦`, `C8 BE` halfwidth Katakana, and independent colours on both halves
  of a supplemented glyph. See the sample result below.
- [ ] Review sample and remaining exclusions with the user before adoption.
  Track residual entries by exact pair and identity, prioritizing occurrences
  in authentic artwork. Split defined-character font candidates from
  private-use reference shapes and unresolved private-use slots. Neither an
  identical-looking glyph nor a successful export is sufficient on its own.
- [ ] Revisit Katakana toolbar paging only after coverage is verified; keep
  P6 redistribution and cross-platform validation separate.

## First side-by-side sample — pending user review

The hash-verified B5-0005 source places `93 49` → `戦` at row 2, columns
19–20 (one-based). Its supplied converter reference, B5-0036, shows a red
outline box in that location, not a reference shape for `戦`. Noto and the
locally installed Droid Sans Fallback both draw `戦` in the same 20×20 tile;
either provides a readable glyph but neither can be judged more authentic
from this reference. A similarity score against the placeholder would reward
omitting the glyph. Native AAC and Azure captures are secondary shape
references, not evidence of what the converter or a historical client drew.

In a scratch-only Electron 28 software-rendering probe, both candidates
changed pixels only inside the target tile compared with a same-renderer
blank-ink control. Noto's `C8 BE` drew ink in the left half but retained the
full two-cell allocation. The synthetic split `戦` had ink in both halves;
all 400 output pixels matched the expected per-half blending from the neutral
glyph mask. The isolated probe used the original Noto OTF and a local Droid
comparison font (SHA-256
`acb6440a713d880a13a21b468ba7cd43f5a2b2934972e51be791c880730777b8`),
not a production fallback or a recommendation to distribute Droid.

Local review sheet and reproducibility files: `/tmp/opencode/p51b-glyph-sample.UHS8S5/`
(`comparison.png`, `report.json`, `probe.js`). Sheet SHA-256:
`ab996811d6e68d61b37494e98ebe36dd00510ed8f46902df3ceaeeb38447389c`.
The image is local-only because it includes a private reference crop. PNG
export through the app, editable save/reopen and production resource behavior
were not tested; existing exact-project resources and frozen corpus acceptance
remain unchanged.

### Noto shape and placement follow-up — 2026-11-21

The [native AAC evidence above](#supplied-evidence-and-independent-checks)
identifies Noto glyph indices 18549 (`戦`) and 59147 (`ｦ`) in the separate
renderer capture. Side-by-side, the adjusted Linux probe is visually
consistent with AAC for these two shapes; Azure shows the same recognizable
characters but has no verified drawing-face attribution. This is evidence
for usable fallback, not a claim of historical appearance or exact pixels.

An oversized-canvas ink check detected 12 nontransparent `戦` pixels above
the tile at the inherited baseline 17. Baseline 18 eliminates overflow for
both sampled glyphs at 20px. A second isolated run with baseline 18 for
Noto only again found changes only inside the target tile, preserved the
two-cell Katakana allocation, and independently checked all 400 split-colour
pixels. Do not generalize the fit to all 406 estimated candidates or change
UMing's baseline. Review sheet:
`/tmp/opencode/p51b-glyph-sample.UHS8S5/baseline18/aac-shape-comparison.png`
(SHA-256 `09d7973cb5345428105a1ed2df19b45705eb767d46f01c39c4c42a1163817ecd`).
The raw ink checks and adjusted probe report are in the same scratch tree.

### Opt-in workflow verification

The implementation uses Noto only for `93 49` and `C8 BE` in the explicit
Linux supplement configuration. The other 404 Noto cmap candidates are not
enabled. A supplemented save identifies the supplement; older saves keep
their existing rendering resources and format. If the supplement is missing,
the project retains its state and blocks save and export instead of substituting
glyphs. The opt-in policy accepts only the reviewed Noto digest and provides
an exact base-only companion for older projects using the same mapping and
UMing resource, even without a separate base config. No fonts are bundled.

The focused Xvfb check opened B5-0005 via the editing session, used the
production character catalog and stamp command for both pairs, changed a
split colour, saved/closed/reopened a real `.mb5`, continued editing, and
compared PNG pixels with artwork pixels. It checked that base-only rendering
still rejects the sample glyph and base-only reopen retains the supplemented
project in the blocked state. This tests the catalog-to-stamp path, not desktop
picker clicks; the remaining gaps still need user review.

Final regression evidence: public core 1,407 passed / 3 skipped; configured
core 1,410/1,410 plus Linux Electron and authentic workflows; unchanged-base
character-bank matrix passed. Logs are `/tmp/opencode/p51b-review-public.log`,
`p51b-review-aggregate.log`, `p51b-review-banks.log`, and
`p51b-review-focused.log` in the same directory. An earlier aggregate failed at
native `一` insertion on B5-0030; both the isolated authentic rerun and final
aggregate passed without an input workaround. The cause was not established.

To try it locally with the verified configuration:
`MOEB5_LOCAL_CONFIG="$PWD/.local-corpus/font-recon/p51b-supplement/config.json" npm start`.
Quit other app instances first. Normal launch without this override keeps the
existing resource selection. A supplemented `.mb5` needs the opt-in resources
to reopen for editing.

The ignored local `residual-coverage.json` beside that config records exact
byte pairs and identities: 404 additional Noto cmap candidates, 55
Unicode-defined entries not covered by Noto, and 280 uncovered private-use
entries. With only two enabled, 739 entries are still unavailable in the opt-in
configuration. The 335 figure is the residual **if** all other Noto candidates
are eventually approved; it is not the current unavailable count.

### Desktop feedback

The user confirmed that the authentic artwork opens and that `戦` is
available in the picker and looks fine at a glance. On close inspection its
strokes are slightly heavier than the surrounding UMing glyphs. The user
also found `ｦ` in the picker but could not confidently judge its weight
without surrounding characters. This supports readable fallback, not a
matching font style. The user did not manually verify save/reopen or PNG
export; those results remain automated only.

### Residual comparison for review

Local-only sheet: `/tmp/opencode/p51b-residual.7UrZ2H/coverage-comparison.png`.
The top compares seven exact pairs at 1× and 4× with UMing neighbours:
the two opt-in glyphs and five still-disabled Noto candidates (`81 7C`,
`81 AA`, `C8 C9`, `91 F0`, `91 F4`). A headless 20 px/baseline 18 ink
check found no overflow for these samples only. Both halfwidth samples
confine ink to the left cell without changing their two-cell allocation.
The lower panels reproduce local AAC/Azure evidence for three known
characters Noto still lacks and identify the single AAC/HK reference
shape for `92 65`. None of these illustrations enables additional entries.

A read-only scan of the 31 starter raw samples using the production parser
found only `93 49` among the unavailable baseline pairs in the 30 files
that parsed; one file stopped at row overflow. The five new comparison
pairs are representative probes, not evidence of use in that starter
corpus or an audit of the larger collection. Sheet SHA-256:
`36f575f16e90d9789c7a45c25ae148bbaa069eb68624841f88726ba076c05b5e`.

Ming-style comparison for user review:
`/tmp/opencode/p51b-ming.kHqvzl/ming-vs-noto.png`. The same UMing neighbours
frame Noto Sans Mono CJK TC and the locally installed Noto Serif CJK TC
Regular (TTC face 3). Both used 20 px and baseline 18 in the same isolated
Electron runtime. Six covered samples had no ink outside their 20×20 tiles.
Serif looks closer on `戦` and `呑` in this sample, but not consistently
lighter across all pairs. Neither face covers the tested `◘`, `◄`, or `ə`.
The TTC face was unpacked in memory for this diagnostic only; no asset was
adopted or written to the repository. The scratch report contains the
source font hashes and per-tile results. Sheet SHA-256:
`ca23dfcbf0ae362030cfe7c500b7bbde3405d64a2c3aa03b26a1b6ef658fc4da`.

The user preferred the right-hand Noto Serif samples in this comparison.
Treat Serif as the leading visual candidate for the next checks, not as
approved production coverage or proof of historical fidelity.

The follow-up artwork probe uses the hash-verified B5-0005 source and the
production renderer with each face injected locally for the same two pairs.
The two renders differ at 361 pixels, all inside the two target tiles.
The split edit has visible ink on both halves of `戦` and changes only the
right half as requested; `ｦ` keeps two cells and draws ink only on the left.
The probe preserved original source metadata and the two encoded identities.
Local-only sheet: `/tmp/opencode/p51b-ming.kHqvzl/serif-artwork.png`
(SHA-256 `df12375355314bb7c77c038e0fe1711581af562b90e1fc431c7849a4d9e742ac`).
This does not test Serif as a registered project resource or approve replacing
the pinned Sans opt-in.

The tested TTC SHA-256 matches the
[upstream Serif 2.003 collection](https://github.com/notofonts/noto-cjk/blob/9b0f1436e455d902de067a2501422e5dc71ad16b/Serif/OTC/NotoSerifCJK-Regular.ttc).
The release's [standalone TC Regular OTF](https://github.com/notofonts/noto-cjk/blob/9b0f1436e455d902de067a2501422e5dc71ad16b/Serif/OTF/TraditionalChinese/NotoSerifCJKtc-Regular.otf)
has SHA-256 `234301038e76e7c35c43113785024700c4e4fe7bdce1d1fbbc42fca7e6683798`.
Its [OFL 1.1 notice](https://github.com/notofonts/noto-cjk/blob/9b0f1436e455d902de067a2501422e5dc71ad16b/Serif/LICENSE)
has SHA-256 `6a73f9541c2de74158c0e7cf6b0a58ef774f5a780bf191f2d7ec9cc53efe2bf2`.
In the same Xvfb probe the two files agreed on coverage for all nine comparison
pairs and on exact padded ink pixels for the six covered ones. Using the
unmodified OTF also reproduced the artwork sheet byte for byte. Prefer the
standalone upstream file for a possible Serif opt-in; no TTC extraction is
required. OTF and probe report are local-only scratch material, not bundled
assets.

The user chose to skip the separate two-glyph Serif desktop trial and
advance the broader review. Keep the proposed app opt-in unimplemented.
A read-only scan of the 741 baseline gaps shows that the exact upstream
Serif OTF covers the same 406 byte entries as Sans and adds none of the
55 Unicode-defined or 280 private-use residuals. A padded-canvas Xvfb
probe at 20 px and baseline 18 produced visible ink for all 406; 404
fit the 20×20 tile, while `96 52` → `Å` clips 10 pixels at the top and
`A0 FE` → `ƒ` clips two at the left. These are fit results, not review
of all glyph shapes or approval to enable them. Keep the two clipping
cases out of any simple expansion pending placement review. The local
pair-level results are `serif-coverage.json` and `serif-fit.json` in
`/tmp/opencode/p51b-ming.kHqvzl/`.

### Research: fonts for the 55 defined gaps

These are symbols, phonetic letters, trigrams and fractions with known
Unicode identities, not private-use slots. An installed-font inventory and
an isolated Electron raster probe checked these exact 55 pairs. Fit means
visible ink with no spill outside the 20×20 tile at 20 px, testing baselines
16, 17 and 18; it does not imply a style match or a single common baseline.

| Exact candidate | Cmap coverage | Fits at a tested baseline |
|---|---:|---:|
| DejaVu Sans 2.37 Book | 55 | 52 |
| DejaVu Sans Mono 2.37 Book | 46 | 43 |
| DejaVu Serif 2.37 Book | 34 | 32 |
| LXGW WenKai Mono TC 1.530 Light | 37 | 37 |

DejaVu Sans is the practical coverage baseline. Across the four faces,
54 fit at 20 px using one of the tested baselines. The remaining `91 F2`
→ `◙` fit in a second DejaVu Sans probe at 19 px and baseline 15. That
is a placement candidate, not a decision to alter global metrics. Prefer
direct visual comparison against AAC and Azure for recognizable shapes
before choosing between fonts. Azure's drawing face remains unverified;
the tested WenKai Light is not the captured Azure subset and lacks `◘`
and `◄`. It is a lighter style candidate for entries such as `ə` and
the trigrams. Keep MS Gothic as a reference, not a shipping candidate.

The installed DejaVu package identifies Bitstream Vera and DejaVu notices;
consult the [upstream 2.37 license](https://github.com/dejavu-fonts/dejavu-fonts/blob/version_2_37/LICENSE)
and exact package notices before any redistribution. WenKai Light was
checked against its [v1.530 release](https://github.com/lxgw/LxgwWenkaiTC/releases/tag/v1.530)
digest and [OFL 1.1 notice](https://github.com/lxgw/LxgwWenkaiTC/blob/v1.530/OFL.txt).
The font files were not adopted. Per-face hashes, per-pair results, and
the local comparison sheet are in `/tmp/opencode/p51b-defined.RvtpjV/`
(`report.json`, `inverse-bullet-fit.json`, `defined-comparison.png`).
The sheet includes locally supplied reference crops and is not a release
asset. This research does not enable glyphs or establish PTT fidelity.

The user agreed with the candidate recommendations and asked to give
priority to glyphs that fit the frame. For the next selection pass, require
visible, unclipped ink in the existing 20×20 two-cell tile without changing
grid dimensions or neighbouring glyphs. Prefer a natural fit at the tested
size and placement; among fitting candidates, compare alignment, stroke
weight and known reference shapes. Do not select a clipped glyph simply
because it looks closer in a larger crop. For line or frame symbols, also
check whether intended strokes join at tile boundaries. Keep manual
placement exceptions explicit; `91 F2` remains a separate 19 px placement
candidate rather than a reason to resize the other glyphs. This approves
the review preference, not enabling or bundling the 55 entries.

The provisional fit-first shortlist is in
`/tmp/opencode/p51b-defined.RvtpjV/fit-first-shortlist.png` and its adjacent
JSON. A fresh padded-canvas run verified visible, unclipped ink for all 55
selected placements: 43 DejaVu Sans, one DejaVu Sans Mono (`91 F5` → `◄`),
and 11 WenKai Mono TC Light. Forty-eight use 20 px at baseline 18. Six
use another baseline at 20 px; `91 F2` uses 19 px at baseline 15. The
yellow highlights flag placement exceptions and cases needing a closer
visual or boundary check; no continuous frame joins were validated by
the individual tiles. The shortlist is diagnostic, not approved product
coverage. Sheet SHA-256:
`34409246dc847c5e47d4fd9aaefe3f02e78f8b4687d9dc283162615c8de262c0`.

### Larger raw-corpus replay — initial unscreened result

Pinned `ptt/ptt-term` commit `c782dff8a88449a6402e63a21b28c2db2b0e00d2`
ran offline in Big5 mode using the upstream parser and terminal buffer.
The supplied folder held 5,172 `.ans` files, 5,171 distinct by SHA-256.
No files were skipped; 198 distinct files had incomplete escape tails
and nine had unresolved lead bytes. Parsed hits in those files are
included. All 5,172 input hashes and 722 reported sample offsets were
rechecked against the source bytes. The folder name is not proof of
per-file provenance, and this was not a browser-font or live PTT test.
Source snapshots, script, and detailed report stay ignored under
`.local-corpus/ptt-term-probe/`.

| Group | Baseline gaps | Pairs observed | Occurrences |
|---|---:|---:|---:|
| Two-glyph Sans opt-in | 2 | 1 | 10 |
| Additional Noto candidates | 404 | 242 | 653 |
| Defined gaps outside both Noto faces | 55 | 32 | 90 |
| Private-use gaps | 280 | 143 | 223 |

Highest distinct-file counts include `9D DE` → `♥` (41), `C8 E8` →
`ﾉ` (23), and `9D 77` → `❏` (14); the known `93 49` → `戦` appeared
in 10 files. In the 55-entry defined set, `9D 77` leads, followed by
`9D 5C` → `✡` (4) and `91 F1` → `◘` and `9B E9` → `ˏ` (3 each).
Seven observed circled-digit pairs (`98 43`–`98 49`, 14 occurrences
combined) disagree between the pinned Ruby and PTT mappings. Preserve
their original bytes and keep them out of ordinary fallback selection
until the discrepancy is reviewed. Private-use hits establish usage,
not intended shapes or permission to enable a glyph.

### Screened corpus and artwork review — supersedes the counts above

The user expects the collection to be from PTT; individual provenance was
not independently established. `3490.ans` is a progressive JPEG,
`3491.ans` a GIF, and `1181.ans` a NUL-heavy binary of unconfirmed format
(12,163 NUL bytes in 22,102 bytes). These may have been distributed with
the collection but are not evidence of glyphs in a raw ANSI stream.
The three originals are unchanged. Two other files lack ANSI escapes
but appear text-like, so the scan did not exclude them on that basis.

The screened replay retained 5,168 distinct text inputs (5,172 files
minus the three exclusions and one exact duplicate), with no read/parse
exceptions. Six retained files had unresolved or pending leads and 198
had incomplete escape tails; their parsed portions are counted. Verified
all 5,172 source/exclusion hashes and all 144 stored sample offsets.
The corrected result is **59 of 741 pairs, 386 occurrences**:

| Group | Pairs | Occurrences |
|---|---:|---:|
| Already in the two-glyph Sans opt-in | 1 (`戦`) | 9 |
| Additional Noto candidates | 48 | 330 |
| Defined gaps outside both Noto faces | 10 | 47 |
| Private-use gaps | 0 | 0 |

All earlier private-use hits came from the three excluded binaries.
The remaining four observed mapping disagreements are `98 44`, `98 45`,
`98 48`, and `98 49` (five occurrences), not seven. Keep them separate
from glyph work. Of the 59 observed pairs, 54 fit the existing Serif
or the defined-gaps shortlist policies at measured placements and agree
with PTT, one is the existing `戦` opt-in, and four require mapping review.
The other pairs were not observed in this screened corpus, not proven
unused on PTT.

Real artwork review used ten exact byte offsets with `ptt-term` cell
positions and attributes. An isolated Electron preview compared pinned
local faces, including authentic split SGR in `C8 E8` (`ﾉ`), `9D 77`
(`❏`), `9D BC` (`☂`), and `91 F1` (`◘`). All 17 rendered targets fit
without clipping. The preview is not PTT's browser font output; the
circled-digit variants use different target faces to display the different
identities and are not a controlled font-style comparison.

Recommended first review batch: keep Serif as the lead for the observed
Noto candidates (`♥` in 40 distinct files, `ﾉ` in 23, `☁` and `☂` in 11
each, `戦` in nine); use DejaVu Sans for `❏` (14), `✡` (three), and `◘`
(two). Then review the other observed entries by frequency and keep the
unseen and private-use entries out of the first expansion. Do not change
byte mappings or accept a new resource profile from this research alone.

Local report: `.local-corpus/ptt-term-probe/full-set-screened.json`.
Local artwork sheet and metrics: `/tmp/opencode/p51b-artwork.GwNkZV/`
(`artwork-priority.png`, `artwork-report.json`). Sheet SHA-256:
`d661de9d28ffa389ed9495b19c1b1c3e94d07b3a88b5bfadf1359b1647438f29`.

### First six observed pairs — opt-in implementation

The [design](../superpowers/specs/2026-11-21-p5-1b-observed-glyph-batch-design.md)
and [plan](../superpowers/plans/2026-11-21-p5-1b-observed-glyph-batch.md)
cover a separate fixed policy: Serif for `♥`, `ﾉ`, `☁`, `☂`, and `戦`;
DejaVu Sans for `❏`. Keep UMing and geometry first. The font selection
doesn't change byte identities or occupancy. New v4 `.mb5` files identify
both exact faces and the policy; prior base and Sans contracts are unchanged.

The specific DejaVu Sans Book file used is from the local Ubuntu
`fonts-dejavu-core` `2.37-8build1` (`all`) package (`dpkg -V` reported no
mismatch), SHA-256
`b4c632e3cdf9acc7f28758fb5a323c8524d7fc6660d46904d9b6cbe2809c419c`.
Its `/usr/share/doc/fonts-dejavu-core/copyright` notice SHA-256 is
`63d3ba759d12804c5b31a9d5940d855c1820d1f5999e6b0872eb1c7ff045fbc9`;
retain applicable package and upstream notices for any future distribution
review. The unmodified upstream Serif OTF is pinned as recorded above.
Neither face is bundled or added to tracked files.

Local launch, after closing other instances:
`MOEB5_LOCAL_CONFIG="$PWD/.local-corpus/font-recon/p51b-observed/config.json" npm start`.
No changes to normal launch or the prior Sans launch command.

Linux verification passed: public core 1,408 passed / three skipped;
configured core 1,411/1,411 plus Electron and authentic workflows; and
the unchanged-UAO character-bank matrix. The focused run checked all six
picker activations, fit, independently calculated split colours in three
authentic byte-and-SGR crops, PNG parity, exact v1/v2/v3 reopen, and v4
save/reopen and recovery. These crops are not full-file acceptance.
Logs: `/tmp/opencode/p51b-observed-matrix.log` and
`/tmp/opencode/p51b-observed-final-focused.log`. Desktop acceptance is pending.

Desktop comparison feedback: the user reported the six-glyph test file
looked fine overall, but noticed that `❏` sits lower than the neighbouring
plain squares. It is a lower-right drop-shadowed square, not a box-drawing
tile. Preserve the tested placement unless exact-pair artwork or a
reference-client comparison shows that aligning it would improve an
intended visual join. No placement change was approved.

### Desktop review of the remaining 49 observed pairs

After the user said the initial six looked good, they chose to skip separate
PNG mockups and review the other 49 directly as ANSI. The opt-in policy
`observed-screened-55-v1` keeps the original six and adds exactly the
other observed pairs on which the pinned MoeB5ius and PTT mappings agree.
The four mapping disagreements remain disabled. The earlier six-glyph
and Sans configurations, bare launch, grid, and Big5 mapping are unchanged.
The policy pins Serif TC, DejaVu Sans, DejaVu Sans Mono and WenKai Mono TC
Light to exact hashes; the WenKai `ˏ` uses measured baseline 16 and the
other supplements use baseline 18. This is not distribution approval.

Use `review-config.json` in `.local-corpus/font-recon/p51b-observed/`
and open `review-01.ans`, `review-02.ans`, `review-03.ans` from the same
directory. Each shows the target between existing glyphs and has a
split-colour sample. The files partition the 49 in usage order into
17/16/16. The focused headless harness verified unclipped ink for all
55, split-colour pixels for all 49 new pairs, PNG parity, and exact
editable save/reopen for all three files. The separate six-glyph focused
regression also passed. The broad matrix is logged at
`/tmp/opencode/p51b-expanded-matrix.log`: 1,409 public core passes and
three skips, 1,412/1,412 configured core passes, plus Linux Electron,
authentic workflows, and the character-bank matrix (exit 0).

Desktop visual acceptance: the user reported that all three review files
look great. Together with the earlier six-glyph review, this accepts the
appearance of all 55 observed, mapping-agreed pairs in the Linux opt-in.
It does not imply default enablement, distribution approval, or resolution
of the four observed circled-digit mapping disagreements.

The user preferred the right-hand circled digits in the same-font comparison
(`❹`, `❺`, `❽`, `❾`). Those are the character identities emitted by the
pinned PTT terminal in Big5 mode, not proof of the original artists' font
or historical client behaviour. This is a visual preference and reference
choice, not approval to change the existing Ruby mapping or saved profiles.

The all-ten probe confirmed a contiguous disagreement: `98 41`–`98 4A`
decode to `➊`–`➓` (U+278A–U+2793) in the pinned Ruby map and `❶`–`❿`
(U+2776–U+277F) in the pinned PTT parser. PTT's encoder maps each of its
ten identities back to the same original pair. The PTT parser retained
two cells and independent inter-byte SGR for each synthetic case. No
other Ruby byte pair already maps to those ten PTT identities. Only four
pairs occurred in the screened corpus. The local evidence is
`.local-corpus/font-recon/p51b-observed/circled-digit-all-ten.json`.

Product direction agreed: work toward one artist-facing default, with the
verified font supplements selected behind the scenes. The current opt-ins
are test configurations, not a proposed profile menu. The next candidate
combines the 55 desktop-reviewed glyphs with one coherent mapping rule for
all ten PTT circled digits. Preserve the encoded pairs and keep exact
legacy resource resolution for existing projects. The candidate still
needs verification before any change to normal launch.

Preflight: the pinned DejaVu Sans Book already used by the 55-pair test
draws all ten PTT digit identities at 20 px/baseline 18. The isolated
Electron padded-canvas check found visible ink in both halves and zero
pixels outside the 20×20 tile for each digit. No additional font or
placement exception is needed for this candidate. Local result:
`.local-corpus/font-recon/p51b-observed/circled-fit.json` (SHA-256
`6eb300b7dbd29ca7e8edfadcc3725424f6ee68c2d3cf415ff6240a0f423b4edb`).

### 65-glyph candidate for desktop review

The local candidate combines the approved 55 with the ten remapped
digits using the same four pinned supplement faces. Candidate mapping
ID `converter-ruby-uao-ptt-digits-v1`, SHA-256
`0ad4749b9b77e4ebd65ab3dc0ee32f31b51774890e591b15ea7f8516e8652df8`;
normal launch does not select it. Because the base mapping differs,
the candidate relies on explicit direct auxiliary configurations for
old projects rather than synthesizing a base companion using its own
mapping. Existing configurations are unchanged.

Local launch from the repository root:
`MOEB5_LOCAL_CONFIG="$PWD/.local-corpus/font-recon/p51b-observed/candidate-config.json" npm start`.
Open `candidate-circled-digits.ans` in that folder, displaying all ten
pairs in ordinary and split colours. The focused Linux harness checked
all 55 prior glyphs' exact pixels, all ten digit fits and split colours,
PNG parity, retained bytes, old project reopen, and candidate resource
recovery. The broad verification log is `/tmp/opencode/p51b-candidate-matrix.log`.

Independent review confirmed the ten-pair delta and exact legacy resolution.
It found that the candidate identity still admitted a different base face.
The candidate now requires the reviewed UMing collection hash and face 0
in configuration, renderer admission, and saved-state validation. Two
focused Node suites passed 13/13 after the fix. Post-review matrix:
`/tmp/opencode/p51b-candidate-final-matrix.log`.

The earlier aggregate stopped on an existing Stamp/ASCII `A` assertion
in the P2b panel. The unchanged isolated `editing-harness.js --panel`
rerun passed all eight assertion groups
(`/tmp/opencode/p51b-candidate-stamp-isolated.log`). The failure did not
reproduce in isolation; its cause is unconfirmed.

The post-review matrix exited 0: focused candidate workflow, public core
1,411 passed / three skipped, configured core 1,414/1,414, Linux Electron
and authentic workflows, and the unchanged-base character-bank matrix.
The Stamp failure did not recur in this aggregate. Desktop acceptance of
the ten digits and any decision to change normal launch are still separate.

The user opened the candidate test file and said it looks great. This is
desktop visual acceptance of the ten circled digits in the local candidate,
not approval to switch normal launch, bundle fonts, or claim full PTT fidelity.

### Normal Linux development launch

The separately approved default switch selects `ptt-digits-default-config.json`
for plain launch, New, and raw ANSI imports. It uses the same pinned mapping and
five local font files as the reviewed candidate. The legacy root remains usable
as an explicit launch override, and saved projects keep their exact resource
contracts. See the [normal-launch guide](../development/character-banks.md#normal-launch-development-default)
and [switch plan](../superpowers/plans/2026-11-21-p5-1b-normal-default.md).
No fonts are bundled; cross-platform packaging and project portability are
[P6 work](../platform-readiness.md). The prior desktop acceptance was for the
opt-in candidate, not a post-switch desktop run.

### Residual grid: AAC and ansi.azure full batches (2026-11-22)

The normal-launch picker produced 676 unavailable exact pairs (258 Han,
55 Katakana, 363 Other); 396 are Unicode-defined and 280 are private-use.
The manifest SHA-256 is
`f1934b79d08965ba2a8b0c3e3f274ec905b97c7a6e37dfe32febcecd3d717775`.
The original and both reports are under the ignored local directory
`.local-corpus/glyph-investigation 2026-11-22/`; see
`full-grid-analysis-both-apps/{aac,ansi.azure}/SUMMARY.md` and `pair-report.json`.
The manifest hashes and all report keys were checked against the original,
and the reported payloads were checked at their recorded offsets across
119 local fixture/export files.

- **AAC 1.8.1:** isolated execution of the shipped parser, WPF renderer,
  and writer, not native UI automation for the full grid. Raw decoding agreed
  at all 676 pairs, and both setups preserved each pair on export (not entire
  files: AAC added resets and padding). Default Noto Sans Mono CJK TC drew
  351 Unicode-defined entries (258 Han, 55 Katakana, 38 Other) and no
  private-use entries. UMing HK (`uming.ttc#1`, not our base face #0) drew
  129 private-use outlines; this does not establish their intended shapes.
- **ansi.azure 1.0.0.25102:** original client on loopback using Unicode-seeded
  Drawing/IndexedDB, not raw ANSI import; actual Canvas faces are unknown.
  Drew all 396 Unicode-defined seeds, including 45 AAC Noto placeholders.
  Of 280 private-use seeds, 278 drew repeated placeholders and two drew
  distinct, uncertain shapes. Export matched 576 pair keys and differed
  for 100 (58 `3F`, 39 `3F 3F`, three different pairs). This is export
  evidence, not a raw decode or byte-preservation claim.
- **Private-use leads:** `FA 43` (U+E003) and `FB 61` (U+E0BE) are the two
  uncertain Azure shapes and both have a visible AAC/UMing HK glyph.
  Compare separately; do not infer same shape, historical identity, or
  redistribution rights. `92 65` has an AAC/HK glyph but Azure's boxed
  placeholder; `82 64` remains a placeholder in both references.

**MoeB5ius fit probe:** The exact normal-launch bundle and picker were
rechecked against the manifest. On Linux Electron software rendering, all
396 defined entries had a candidate with visible ink and zero pixels
outside the 20×20 two-cell tile, using only the four already pinned
supplement faces. Of these, 390 fit at 20 px / baseline 18 using at least
one face. Five need a different baseline at 20 px: `9B DA`, `9B DB`,
`9B DC`, `9B E2`, and `A0 FE`. `91 F2` (`◙`) fit at 19 px / baseline 15;
that needs separate review because the current supplement renderer uses
20 px. No private-use glyphs were included in this probe.

Local reproducibility: `probe-defined-fit.cjs` and `moeb5ius-defined-fit/`
in the ignored investigation directory. The pair-keyed `fit-report.json`
(SHA-256 `b48384d0a9907405faee0083c732026d1aa26cd3b10974b6c6c644ebbaf830b3`)
records all tried placements, ink bounds and left/right coverage; nine
contact sheets cover every pair exactly once. The probe uses the production
font loaders and current cell geometry, but draws candidates separately so
that the production allowlist is unchanged. It proves fit, not preferred
shape, split-colour acceptance, or cross-platform parity.

The user visually accepted all six placement exceptions in the local
contact sheets. This accepts those candidate appearances only, not the
remaining 390 shapes, live editor rendering, or a policy change.

**Representative shape comparison:** Local `moeb5ius-defined-fit/representative-comparison.png`
joins 13 standard-placement samples by exact pair: three each from Han,
Katakana, Other and AAC-placeholder rows, plus an Azure export alias.
The three Han samples have recognizable matching structures despite
stroke and raster differences. Halfwidth `ｦ`, `ﾁ`, `ﾝ`, and `･` retain
halfwidth ink in our two-cell allocation; the normalized crops do not
establish the reference apps' cell metrics. `↨`, `↲`, and `⅞` show
recognizable matching forms in MoeB5ius and Azure, while AAC default
shows `?`. `9D 45` and `9D 49` have the same mapped arrow shape; Azure
exported `9D 49` for both, which is not a reason to merge our byte
identities. No shape blocker was apparent in this sample; it is neither
exhaustive shape acceptance nor production split-colour evidence.

**Opt-in editor trial:** `observed-ptt-digits-defined-trial-v1` adds the
396 defined pairs with the same mapping and font files; plain launch and
older saved policies remain unchanged. The focused Electron trial checked
all 396 masks, split colours, exact v4 reopen/recovery and PNG output.
The [execution record](../superpowers/plans/2026-11-22-defined-glyph-trial.md#execution-evidence)
records the broader Linux matrix and review. For a desktop check from the
repository root:

```sh
MOEB5_LOCAL_CONFIG="$PWD/.local-corpus/glyph-investigation 2026-11-22/trial-config.json" npm start
```

Open `defined-glyph-trial.ans` in that same investigation directory. The
fixture contains ordinary and split examples for representative glyphs,
both arrow aliases, and all six placement exceptions. The user reported
the desktop trial glyphs looked fine. This is visual acceptance of the
trial examples, not a report that desktop save/reopen was exercised or
approval to switch the default.

### UMing HK expanded opt-in

Historical trial. The category, rendering policy and dedicated replay case
were later retired; the launch command below documents the trial setup.
See [P5.11](../final-polish.md#p511--big5-ansi-and-pttbbs-acceptance) for
current status.

The expanded trial retains the 396 defined additions and adds 129 exact
private-use pairs from the pinned UMing HK face (same TTC, face #1).
All 129 fit on Linux. The Type chooser offers **UMing HK glyphs** only
when the active rendering policy supports them. This is a drawing
resource, not a claim about rendering in PTT clients. See the
[implementation and verification record](../superpowers/plans/2026-11-22-uming-hk-opt-in-expansion.md#execution-evidence).

```sh
MOEB5_LOCAL_CONFIG="$PWD/.local-corpus/glyph-investigation 2026-11-22/uming-hk-trial-config.json" npm start
```

Open `uming-hk-129-review.ans` in the same local directory. It contains
ordinary and split-colour instances of every HK pair. The user reported that
the HK review glyphs looked great on desktop. This accepts their appearance
in the trial, not PTT rendering or a new desktop save/reopen check.

### Expanded normal Linux development launch

This describes the earlier expanded profile. See
[the current character-bank counts](../development/character-banks.md)
after retirement.

The user separately approved promoting the expanded policy to plain launch,
New, and raw ANSI import. It provides 19,726 available entries and leaves
151 unavailable. The old 65-glyph and 396-only rendering policies remain
exact `.mb5` resources, not migrations. No mapping, font binaries, or
override precedence changed. See the
[switch plan](../superpowers/plans/2026-11-22-expanded-glyph-default.md).
Font distribution, PTT validation, and the future `.ans` save safeguard
remain separate.

### PTT-term visual replay of the remaining 151 pairs

An isolated Linux Electron replay used the pinned
[`ptt-term` revision](https://github.com/ptt/ptt-term/tree/c782dff8a88449a6402e63a21b28c2db2b0e00d2)
and its upstream ANSI parser, terminal buffer and default Canvas renderer.
All 151 raw pairs became the expected two-cell private-use characters, and
instrumentation observed the original `fillText` call for each. Every
26×26 tile was nevertheless pixel-identical to an ASCII space; `中` and
literal `?` both produced visible ink. None showed a visible placeholder.
The stack was `MingLiu,SymMingLiu,'Noto Sans Mono CJK TC','PingFang TC',monospace`.
Actual per-glyph Canvas faces were not established. This tests one local
Linux font environment, not other platforms, a live PTT connection, or
the separate 129 HK pairs.

The ignored investigation folder `ptt-term-151-render-instrumented/`
contains the 154 PNG tiles, probe sources, and `report.json` (SHA-256
`6b53a0e07215c7307155f3b6e913363c5ee2594ac7dbfce049d088ca2eee5f70`).
This is one rendering check, not closure of the extensive PTT test backlog.
