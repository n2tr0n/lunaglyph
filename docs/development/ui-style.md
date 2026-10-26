# UI style conventions — incremental adoption

Status: agreed visual direction; implemented first in compact Fill, with native
visual acceptance pending.

Use the established character-bank/selector presentation as the starting point
for new tool contexts. These are reusable roles and conventions, not approval to
restyle every existing UI layer or apply one font size indiscriminately.

## Values and labels

- Prominent tool readout values use the existing bundled **Roboto Regular** face,
  regular weight, **20px** size, matching the character-bank number controls.
- Supporting labels use the existing subdued **10px** glyph-bar treatment.
- Align related values, labels and previews consistently; center the complete
  tool-context group within the toolbar area above artwork, excluding sidebar
  and right preview column.
- Keep read-only values visually distinct from editable controls. A preview must
  not imply a button or steal keyboard focus.

The existing `MoeB5ius Bank Numerals` CSS font face refers to the screened local
Roboto asset; reuse it without downloading, renaming or substituting a new face.
This changes UI text only, not the artwork rendering font or mapping profile.

## Character and colour previews

- Use native fixed-grid renderer output for glyphs: **10×20** for one-cell ASCII,
  **20×20** for two-cell Big5-family units. Never substitute browser text layout.
- Center previews inside **22×22** black surrounds, matching the bank style.
- Reuse the **1px pale-cyan glyph guide**; it is a geometry guide, not a selected
  or keyboard-focus indicator. Interactive states remain separately recognizable.
- Character previews reflect actual document attributes, including both halves
  of split-colour units. Foreground/background swatches reflect the physical half
  being inspected. Black swatches still need a visible boundary.
- Async previews must clear stale results and preserve exact encoded identities;
  visual styling must not normalize byte aliases or change artwork pixels.

## Compact tool contexts

- **48px** is the initial compact toolbar height, matching original Moebius.
- Apply it to **Fill only** in this slice. Other tools retain their current height
  until their controls are reorganized and individually reviewed.
- Height changes reclaim viewport space, not change zoom, grid dimensions,
  artwork occupancy or export geometry. Pointer mapping must use current bounds.
- Errors, diagnostics and modal recovery must remain reachable at compact sizes.
- Use shared style properties/roles for incremental reuse rather than copying
  independent magic values into each future tool. Do not force global adoption
  as part of a narrow tool refinement.

### Current shared style properties

`app/css/big5.css` declares the reusable tool-context roles below. They currently
style Fill only; declarations are not permission for blanket adoption elsewhere.

| Property | Initial value / role |
| --- | --- |
| `--big5-tool-value-font` | Existing `MoeB5ius Bank Numerals` Roboto face |
| `--big5-tool-value-size` | 20px |
| `--big5-tool-label-size` | 10px |
| `--big5-tool-label-color` | Subdued white at 30% opacity |
| `--big5-tool-guide-color` | Pale cyan `#b0e8ff` |
| `--big5-tool-preview-size` | 22px |
| `--big5-tool-compact-height` | 48px |
| `--big5-tool-group-gap` | 24px |
| `--big5-tool-value-gap` | 6px |

Cross-tab top-bar sameness is explicitly tracked in [P5 final polish](../final-polish.md).
Final global enforcement, including consistent typography, centering, spacing,
preview treatment and height, follows later tool migration. This document makes
no release, platform-readiness, asset-bundling or publication claim.
