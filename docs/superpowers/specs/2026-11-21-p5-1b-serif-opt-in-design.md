# P5.1b — Separate Noto Serif opt-in

Status: deferred; the user opted to skip this separate two-glyph trial and
advance the broader coverage review. The user preferred the Serif samples;
the [coverage tracker](../../architecture/p5-1b-glyph-coverage-research.md)
records the visual and headless evidence.

## Decision

Add a separate local Linux opt-in for the exact upstream standalone Noto
Serif CJK TC Regular 2.003 OTF (`234301038e76e7c35c43113785024700c4e4fe7bdce1d1fbbc42fca7e6683798`).
Use the same two approved byte pairs, 20 px size, and baseline 18. Keep
geometry and UMing first. No default change, additional pairs, or bundling.

## Alternatives

- **Separate opt-in (recommended):** reproducible Serif rendering without
  changing projects saved with Sans, or abandoning the Sans comparison.
- **Replace Sans in its existing configuration:** makes previously saved
  Sans work harder to reopen and invites silent changes in appearance.
- **Wait for a single font to fill all gaps:** delays the verified two-glyph
  improvement; does not address style, private-use identity, or provenance.

## Compatibility and checks

Use the existing bounded standalone CFF loader and two-pair rendering policy.
Permit only the two screened exact hashes in opt-in configurations. The
saved supplement hash already distinguishes Sans and Serif: keep the current
v3 descriptor and exact matching, with no migration. Provide separate local
configs that can resolve one another explicitly, plus the exact legacy base.
With only one supplement available, the other supplement's project must
remain safely blocked rather than substitute. Keep plain launch unchanged.

Verify authentic open, both sampled glyphs, two-cell placement, split-colour
pixels, picker/catalog availability, PNG, and editable save/reopen. Check
both directions of the Sans/Serif resource resolution, would-be silent
substitution, no-auxiliary old-project reopening, and unchanged pixels
outside the two eligible tiles. Then ask the user to inspect Serif on their
desktop. Remaining glyph coverage, attribution packaging, and release work
stay separate.
