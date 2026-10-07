# Big5 rendering checkpoint — baseline review required

## Outcome

The renderer is testable in Electron through temporary Xvfb. **Task 4 is not
complete:** the authentic-image baseline gate remains open. No UI integration,
project storage or BBS compatibility is claimed.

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

- **32 Node tests pass, zero skips**, with authentic corpus enabled.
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

**Every geometric-region difference is on pixel row 19 within its cell.** The
observed differences include antialiased pixels absent from our binary masks,
consistent with neighbouring-row font overhang in the reference. This is evidence
to investigate, not a proven cause or permission to exclude those pixels. Most
remaining differences are in font regions; region counts alone do not prove all
errors are harmless antialiasing. Interior/placement/split criteria have not passed.

Local report (with per-baseline counts, split-boundary/interior diagnostics and
font/runtime/converter fingerprints):
`.local-corpus/moebius-experiment/render-comparison-1791321905814/report.json`.
The same folder holds `<fixture>-baseline-17.png` and the other candidate images.
Original PNGs are unchanged at `.local-corpus/intake/PNG/{503,376}.png`.

## Decision needed before integration

Review the candidate images and decide whether to investigate converter edge
behaviour further or explicitly adopt a Canvas/fixed-cell-clipped working baseline
with documented visual differences. Do not approve the current baseline merely
because images look similar at normal scale, and do not hide these differences
with a global percentage threshold. Any accepted criterion needs a measured,
localised definition and corresponding comparison checks before Task 4 closes.
