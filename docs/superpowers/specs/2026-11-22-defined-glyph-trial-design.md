# Opt-in trial for the 396 Unicode-defined glyphs

Status: approved for the opt-in trial. The user approved trying the full defined set
and accepted the appearance of the six placement exceptions on contact
sheets. That is not approval to change normal launch or the project format.

## Approach

Extend the current 65-glyph renderer with a separate, versioned **opt-in
rendering policy**, using the same mapping and the same five pinned font
files. An exact-byte allowlist records the 396 reviewed fit candidates,
their expected identities, faces, sizes and baselines. The old 65 entries
and the UMing/geometric rendering priority are unchanged. Retain the
390 standard placements, five measured baseline exceptions, and 19 px /
baseline 15 for `91 F2` (`◙`). No system font fallback.

Reusing the current policy ID would silently change the meaning of older
saves. A generic “use any font that has the glyph” rule would not preserve
the measured placement and could admit aliases or private-use glyphs
unintentionally. A separate exact policy avoids both and keeps the trial
reversible without a mapping fork.

## Project and launch behavior

- Plain launch remains the 65-glyph default. The trial uses an explicit local
  config, with no new menu or remembered default.
- Use the existing `.mb5` rendering descriptor and its exact-policy check.
  Give the trial its own policy identity; do not change existing descriptors
  or migrate projects. The trial config directly registers the 65-glyph
  default and known legacy configs. A trial save opened without its exact
  resources must stay blocked for explicit recovery, not silently render
  with the normal default.
- Keep original imports and encoded identities, including distinct
  `9D 45` and `9D 49`; geometry and each half’s colour remain independent.
  Exclude all 280 private-use entries. No new fonts, bundling, publication,
  cross-platform portability changes, or full PTT compatibility claim.

## Trial evidence

Require exhaustive new picker availability (19,597 available total),
unchanged old coverage and pixels, and exact placement for the new entries
on Linux. Check independently composed split colours, original bytes,
editable save/reopen and continued editing, exact PNG output, legacy reopen,
blocked trial recovery, and unchanged normal startup. Supply a local ANSI
review fixture with representative Han/Katakana/Other, both arrow aliases,
and all six exceptions. Desktop review of that trial is a separate gate
before any default-switch proposal.

The [coverage tracker](../../architecture/p5-1b-glyph-coverage-research.md#residual-grid-aac-and-ansiazure-full-batches-2026-11-22)
records provenance, the fit report, user feedback, and evidence limits.
