# P5.1b — Six glyphs observed in the screened ANSI collection

Status: proposed opt-in design for review. The
[coverage tracker](../../architecture/p5-1b-glyph-coverage-research.md#screened-corpus-and-artwork-review--supersedes-the-counts-above)
records corpus counts, exact source identities, and the artwork comparison.

## First batch

| Exact Big5 pair | Character | Supplement |
|---|---|---|
| `9D DE` | `♥` | Noto Serif CJK TC Regular |
| `C8 E8` | `ﾉ` | Noto Serif CJK TC Regular |
| `9D 77` | `❏` | DejaVu Sans Book |
| `9D BA` | `☁` | Noto Serif CJK TC Regular |
| `9D BC` | `☂` | Noto Serif CJK TC Regular |
| `93 49` | `戦` | Noto Serif CJK TC Regular |

Start at the measured 20 px size and baseline 18 for the supplement faces.
Keep geometry and UMing first, with their existing placement and pixels;
route only these exact pairs to the designated supplement. All pairs keep
their original bytes, Unicode identities, two-cell allocation and independent
half colours. No operating-system fallback.

## Approaches and compatibility

Prefer a separate opt-in for the six observed pairs. Replacing the existing
Sans test would risk changing its saved projects; enabling every shape with
a font match would outrun the corpus and placement evidence. Keep normal
launch and the original two-glyph Sans test (including `ｦ`) unchanged.
Save the new rendering as an exact resource contract identifying both faces
and the pair-selection policy. Reopen with the original resources or use
the existing blocked-resource recovery path, never substitute silently.
No bundling, default change, or mapping change.

## Verification before adoption

Pin and screen both exact binaries and notices. Check every target for
unclipped ink, correct cell layout, picker placement, and exact PNG/artwork
agreement. Include real split-colour examples of `ﾉ`, `❏`, and `☂`, and
confirm unchanged pixels outside eligible tiles. Verify editable save/reopen
and missing-resource recovery, including compatibility with legacy and
existing Sans saves, on the isolated Linux display. Then offer a desktop
review. No private-use glyphs or circled-digit mapping conflicts in this batch.
