# Big5 rendering checkpoint — baseline review required

## Outcome

The renderer is testable in Electron through temporary Xvfb. The user approved
Canvas rendering with strict cell clipping and the measured font-edge differences.
The baseline gate now requires **exact pixels against frozen investigated Canvas
snapshots**, not a tolerance against the original converter PNGs. No UI integration,
project storage or BBS compatibility is claimed at this checkpoint.

## Font and environment

- Electron 28 / Chromium 120, Linux; hardware acceleration disabled for the
  reproducible test harness. This does not establish desktop/GPU/platform parity.
- Pinned local UMing TTC face 0: **AR PL UMing CN**. Not a claim that the supplied
  PNGs historically used this face, nor a decision to distribute the font.
- The browser rejects the TTC directly. User approved standalone-face extraction.
  The extractor preserves outlines/metrics/cmap, adds a name-table modification
  notice, removes DSIG and rebuilds directory offsets/checksums.
- Local-only derived TTF, unaltered package copyright/license and provenance are
  under `.local-corpus/moebius-experiment/font-face-v1/`. The source TTC is unchanged.
  Runtime uses the original pinned TTC and deterministic in-memory extraction;
  the persisted rendering identity remains source hash plus explicit face index.

## Verification

- **33 Node tests pass, zero skips**, with authentic corpus enabled.
- Real Electron assertions pass for font identity/coverage, missing/wrong resources,
  rejected font load, four independent split colours, all 16 foreground colours,
  eight backgrounds, fixed-cell clipping, 100-row canvas chunks, exact decoded PNG
  equality, stale rendering and isolation from mutable input during async rendering.
- Geometry tests pin exact integer coverage for blocks, triangles and FFE3. These
  synthetic masks are checked separately from the converter-image comparisons.
- No system packages/services/configuration were changed; Xvfb is unpacked under
  `/tmp/opencode/moeb5-xvfb/` and runs temporarily with authenticated X access and
  TCP disabled. The root password was not used or stored.

## Authentic comparison

Both images are 800×460. Baselines 14–20 were compared without tolerance; **17**
gives the fewest differing pixels in both. This is a diagnostic result, not an
approved tolerance or proof of exact historical options.

| Fixture | Total differing pixels | Glyph-region differences | Geometric-region differences | Blank-cell differences |
| --- | ---: | ---: | ---: | ---: |
| B5-0021 ordinary | 8,836 | 8,753 | 33 | 50 |
| B5-0012 split tiling | 14,167 | 13,657 | 507 | 3 |

**Every geometric-region difference is on pixel row 19 within its cell.** Initially
this suggested neighbouring-row font overhang. The controlled investigation below
now explains the discrepancies exactly; acceptance of a different working baseline
still requires a user decision.

Local report (with per-baseline counts, split-boundary/interior diagnostics and
font/runtime/converter fingerprints):
`.local-corpus/moebius-experiment/render-comparison-1791332105995/report.json`.
The same folder holds `<fixture>-baseline-17.png` and the other candidate images.
Original PNGs are unchanged at `.local-corpus/intake/PNG/{503,376}.png`.

## Follow-up: controlled cell-edge investigation

Checkpoint committed by the user as `b9ddc9f`. No renderer/model edits were made
to imitate the converter's font bleed or to relax comparison tolerances.

Using the already-installed GD/FreeType libraries, explicit 72 DPI, Unicode charmap,
UMing face 0 and baseline 17:

- `▔` paints one scanline **above** its cell, at grey intensity 114 on black/white.
  The converter's ordinary/right-side font draw is not clipped to the cell; its
  split left-side redraw is clipped. Our renderer clips both halves to their cells.
- Applying only those native preceding-scanline contributions to a diagnostic
  Canvas image eliminates **all 540 geometric and 53 blank-cell discrepancies**.
  This is an explanatory experiment, not a production rendering change.
- Individual native glyph patches match the supplied reference images exactly on
  cell rows 0–18: **49,400 ordinary + 126,540 split-fixture pixels**, zero differences.
  Replacing only each font cell's bottom scanline with its native patch and then
  applying the next row's overhang matches **all 36,800 final-scanline pixels**,
  also with zero differences. Together these checks explain the original pixel
  discrepancies without byte, layout, palette or split-attribute changes.
- Controlled white-on-black probes of **74 distinct glyphs** find 7,192 alpha
  differences between GD and Canvas. Every changed pixel is fractionally covered
  in at least one rasterizer. Nonzero support bounds differ for 26 glyphs; the
  largest nearest-support distance is two pixels. This is **not** a blanket
  two-pixel tolerance or permission to move characters.
- An independent face-equivalence check caught a real extractor defect: locale
  sorting emitted an invalid SFNT tag order, causing native readers to miss some
  tables. Byte-order sorting fixes it; a native-style binary-table-lookup regression
  failed then passed. Corrected source-TTC and standalone-face GD pixels agree for
  all 74 glyphs. Canvas comparison counts are unchanged after this fix.

Corrected local face/license/provenance: `.local-corpus/moebius-experiment/font-face-v2/`.
Probe scripts, raw diagnostic inputs, complete alpha masks, reports and fingerprints:
`.local-corpus/moebius-experiment/cell-edge-probe-v1/`. Read
`native-overhang-report.json`, `glyph-edge-report.json` and `diagnostic-provenance.json`.
The Python/GD probes are local research tools, not product/runtime dependencies.
No original PNG was regenerated or modified. Source TTC and all corpus assets
remain unchanged. These experiments support the chosen local visual profile only,
not historical settings or BBS compatibility.

## Approved working-baseline checks

**Recommendation:** retain Canvas rendering and strict cell clipping, explicitly
accepting the measured font-alpha differences and absence of converter cross-row
font bleed for this experiment. Keep exact byte/layout/per-half colour and geometric
coverage checks. The alternative is a revised native/GD-compatible glyph path, not
speculative parser changes or a global percentage tolerance.

The user approved this tradeoff. Baseline 17, source/derived font identities, face,
mapping fingerprint, dimensions, original raw/reference hashes and software runtime
are pinned in `.local-corpus/moebius-experiment/accepted-baseline-v1/manifest.json`.
It records decoded RGBA hashes of the two investigated candidates; their pixels were
checked equal to the independently investigated probe inputs before freezing.
Comparison runs **never regenerate or update** the accepted manifest/snapshots.

Every output pixel must match the accepted snapshot exactly, including backgrounds,
glyph edges, half boundaries and cell placement. A one-channel change anywhere is
a failure; changed source/resource/runtime identity is also a failure. This avoids
an arbitrary percentage, distance or intensity allowance and catches subsequent
visual regressions in the supported fixtures. Original converter differences remain
explicit diagnostics rather than silently disappearing. Native patches establish
the snapshot's evidence baseline; they are not a product dependency.

The baseline is Linux/runtime/font/profile-specific, not proof of historical
converter options or Windows/macOS rendering. New profiles/runtimes/fixtures require
separate review, not automatic snapshot regeneration. Clones without local assets
cannot run local acceptance and receive a failure, not an unearned pass.
