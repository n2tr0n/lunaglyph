# P5.1b — Pinned Noto supplement

Status: design for review. The user agreed to proceed with Noto as a
missing-glyph supplement; the production resource contract below is proposed.
Evidence and residual review are tracked in the
[P5.1b coverage tracker](../../architecture/p5-1b-glyph-coverage-research.md).

## Goal and scope

Draw the intended Big5 characters where the current profile lacks a glyph,
without repainting existing glyphs or changing original bytes, Unicode
identities, aliases, cell occupancy, or split colours. Treat AAC agreement as
evidence of usable fallback, not historical PTT fidelity. The converter
reference shows a missing-glyph box for `戦`, not a competing glyph shape.

Start with an opt-in Linux development configuration for `93 49` → `戦`
and `C8 BE` → `ｦ`. The sample supports a 20 px Noto font and baseline 18 for
those entries; the existing UMing baseline stays at 17. Do not make Noto the
default, bundle fonts, migrate projects, add Katakana toolbar paging, or enable
private-use shapes in this slice.

## Approaches

- **Selected direction: pin an explicit secondary face.** Use the existing
  masks and UMing wherever they already work, then use Noto only for verified
  missing pairs. This preserves existing appearance and makes the result
  reproducible.
- **Replace UMing or let the OS select a fallback.** Replacing UMing changes
  covered glyphs and can lose coverage; system fallback varies with installed
  fonts and can silently draw a placeholder. Neither meets the goal.
- **Ship a converted font or bitmap atlas.** This adds a derived asset and
  another provenance, licensing, and rasterization decision without evidence
  that it improves the sample. Not selected.

## Rendering and resource contract

- Keep the current Ruby Big5-UAO mapping. Resolve geometric masks first,
  pinned UMing second, then pinned Noto only for approved exact byte pairs
  absent from the first two sources. An allowlisted pair must map to the
  expected Unicode identity and have verified glyph coverage in the selected
  face. No system fallback, look-alike substitution, or character
  normalization counts as coverage.
- Load the unmodified CFF/OpenType resource through an explicit bounded
  supplement path. Validate its exact hash, outline format, and cmap coverage
  with format-appropriate checks; do not broaden the existing TrueType/TTC
  loader or weaken its bounds. Identify both exact fonts/faces, the fallback
  allowlist and baseline, and the runtime in the saved rendering contract.
  Resolve that contract explicitly rather than treating the same base UMing
  hash as proof the supplement is present.
- Keep legacy `.mb5` projects on their exact saved rendering resources and
  support opening them unchanged even when the opt-in resource is configured.
  A supplemented project with a missing or mismatched requirement takes the
  existing blocked-resource recovery route; no silent downgrade. Do not
  embed fonts or local paths in projects.
- A two-byte `ｦ` still occupies two 10×20 cells even when its ink is confined
  to the left cell. `戦` uses one 20×20 mask with independent colours on both
  halves. Picker, canvas, and PNG must use the same resolved glyph; approved
  adds do not affect other glyphs or layouts.

## Verification and later decisions

- Pin exact resource provenance and screen the matched upstream notice before
  selecting the font for use. If the retained candidate cannot be matched,
  remeasure a pinned upstream alternative instead. Distribution, final
  attribution, and multi-platform validation stay separate; no asset is
  added to the repository for this design.
- Require exact unchanged pixels for established UMing/geometry controls and
  unchanged old-project open/render. Test both new glyphs in picker and
  artwork, the cell and split-colour boundaries, production PNG agreement,
  editable save/reopen with original bytes and continued editing, and the
  missing/mismatched supplement recovery route. Use the isolated Linux
  wrapper and the authentic sample, plus synthetic split-colour input.
- Audit fit and compare references before enabling further pairs. The 406
  font-table matches are candidates, not an approval to expose them all.
  Bring the remaining defined and private-use gaps to the user. Keep
  unresolved private-use slots unsupported even if a face has a glyph there.
