# Fill acceptance sheet

This isolated 80×80-cell artwork is a hands-on companion to the authored Fill
acceptance cases. Its expected outcomes were authored independently of the Fill
planner. The sheet and this legend do not change Fill behavior.

**Status:** automated fixture checks pass (45 tests, including 40 primary normal/
bright outcomes, all14 individual foreground conversions, and full-document
expectations). The configured headless app passes 30 trusted-pointer checks,
including yellow14 on A08/A09/A12/A13, plus save/reopen, PNG and continued editing.
Public regression:1072 passed, one optional
skip, zero failures. **The user accepted the current Fill feature as done for now
on 2026-10-30.** This user-reported Linux acceptance is separate from the automated
checks and is not an attestation of every colour/test step. This remains a focused
acceptance sample, not coverage of every possible edge case. It does not establish
Windows, macOS, BBS compatibility or release approval. See the
[acceptance record](../superpowers/plans/2026-10-30-fill-colour-preservation-checkpoint.md).

## Open the sheet

The verified generated sheet for this checkout is:

```text
/home/me/repo/moeB5ius/.superpowers/sdd/2026-10-29-fill-colour-preservation/artifacts/fill-acceptance.mb5
```

`fill-acceptance.png` beside it is a full-sheet preview; the `.cases.json` file
contains exact seeds and complete authored cell changes for each primary outcome.
Keep this original pristine and use Save As for experiments.
The earlier pristine sheet has the same artwork and may still be used. Its old
cases manifest predates the colour-preservation correction; use this updated
legend and the current manifest for expected results.

The optional harness mode is:

```sh
MOEB5_FILL_ACCEPTANCE=1 MOEB5_FILL_ARTIFACTS=.superpowers/sdd/2026-10-29-fill-acceptance/artifacts \
  timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js --config app/big5/data/default-config.json
```

Use a fresh output directory: the harness refuses to overwrite existing
artifacts. Intended outputs are `fill-acceptance.mb5`,
`fill-acceptance.cases.json`, and `fill-acceptance.png` in that directory.
The fixture does not embed or copy a font; generated files use the active
pinned startup resources. The original `visible-fill-demo2.mb5` is untouched. This is a
headless harness invocation, not a native-desktop interaction test.

Open the `.mb5` in the app. The full artwork is 80 columns by 80 rows; scroll
and zoom to inspect it. The first 18 labeled panels are 38×8 cells each,
arranged in two columns: A01/A02 are the first row, then each successive pair
is one row lower. A19 and A20 are separate bands at the bottom of the sheet.
Labels such as `[A01]` are on protected panel borders, outside the editable
interiors; do not use them as Fill targets.

The builder's default seed is the interior cell at panel-relative zero-based
`(5,3)`, counted from the top-left border. Global column/row counts below are
1-based; the manifest stores zero-based coordinates.
Cases that need another seed say so below. Select the Fill tool's normal
destination **Typing foreground = 1 (normal red)** or bright destination
**Typing foreground = 10 (bright green)**. Use left click only. Missing
controls/modifiers are not tested; currently this sheet covers left-click
behavior only.

## How to check each case

For each case and destination color, start from the pristine sheet (reopen it)
or undo the previous operation until the case is pristine. Click the specified
seed. Compare changed, protected, and skipped cells against the description
and the case manifest. For a change, verify **Undo → Redo → Undo**; leave the
sheet pristine before the next check. Do not accumulate edits between cases.

`Changed` means the listed region changes to the selected foreground while
other colors and encoded content described as protected remain intact.
`Skipped` means no change because the region cannot safely be filled at that
destination. `Barrier` means clicking the listed barrier seed is refused
without changing artwork. `No-op` means the target already has that color and
there is no change. Check both normal and bright destinations unless noted.

## The 20 cases

| Case | Expected check |
|---|---|
| A01 | Single space trapped between letters: normal red changes the one space; bright green skips it. |
| A02 | Two spaces trapped between letters: both change to either destination color. |
| A03 | Three trapped spaces: normal red changes all three; bright green changes the first two and leaves the third unchanged. |
| A04 | Background around `ONE TWO`: click relative `(2,1)`. Both destinations fill the safe background and protect letters. Normal red also fills the single word separator; bright green leaves that separator unchanged. |
| A05 | Necessary blue blank helper: fill the trapped space; the adjacent color-4 helper blank retains its color. |
| A06 | Space joins an existing solid block: click the space at relative `(4,3)`; the space and both block cells change, while the encoded block identity is retained. |
| A07 | Split solid block: click relative `(4,3)`; the green space and green half change, while the blue half and neighboring color-4 space remain protected. |
| A08 | Grey partial starts at global column48 (even, 1-based): click relative `(2,1)` in the black background. Normal red changes the background and only the visible background of both partial cells, preserving their bytes and foregrounds. Bright green fills other safe row-3 spaces in pairs starting at relative columns1,3,7,9,…,35; it leaves the partial and relative columns5–6 unchanged. |
| A09 | Grey partial starts at global column7 (odd, 1-based): same background-only preservation check as A08 at the other column parity. Bright green pairs row-3 spaces from relative columns1,3,8,10,…,34, leaving columns5 and36 and the partial unchanged. |
| A10 | Hidden text: relative row3, columns3,7,11,…31 contain FG=BG letters in colours0–7; all are barriers. Row4 has genuine spaces beneath them, not barrier targets. Row5 also contains hidden Big5 units at columns3–4 and9–10. Coordinates are zero-based. |
| A11 | Relative row3 contains hidden full blocks and row4 hidden partials, starting at columns3,7,11,…31. Both halves are barriers in all eight colours. Hidden blocks are nonempty content, not empty cells. |
| A12 | All seven lower-height partial blocks: click black at relative `(2,1)`; normal red changes only their visible backgrounds, preserving partial bytes and both foregrounds. Bright green leaves every partial untouched and pairs the other row-3 spaces starting at relative columns1,5,9,13,17,21,25,29,31,33,35. Undo, then zoom in and click the green bottom-left portion of each individual glyph: only that first cell's foreground changes; bytes, backgrounds, and the other cell remain intact. Manifest `foregroundSeeds` gives exact native-pixel targets. |
| A13 | All seven left-width partial blocks: same preserving background check as A12. Normal red changes both visible-background halves in the first four blocks; in the last three, only the right half has visible background and changes. Bright green leaves every partial untouched and uses the same row-3 space pairs as A12. After Undo, click the green far-left portion of each glyph for individual conversion; only the selected first-cell foreground changes, and the narrowest needs zoom. |
| A14 | Visible line, triangle, and text: click relative `(2,1)`; background changes but visible glyphs and text stay protected. |
| A15 | Four-way L region and diagonal island: click relative `(4,2)`; the connected L changes and its diagonal island does not. |
| A16 | Ring and blue hole: click relative `(5,2)`; the ring changes and the color-4 hole remains blue. |
| A17 | Same-color no-op: click the normal-red space at relative `(5,3)` for normal, then the bright-green full block at `(12,3)` for bright. Both are distinct targets and neither should change. |
| A18 | One-cell vertical corridor: click relative `(5,2)`; normal red changes the corridor; bright green skips it. |
| A19 | Right edge / next-row left edge: click global column 80, row 76 (zero-based `(79,75)`); normal red changes that edge cell, bright green skips. The next row's column 1 remains protected. |
| A20 | Bottom-right pair and bottom-left island: click global column 80, row 80 (zero-based `(79,79)`); both cells of the bottom-right pair change to either color; the bottom-left island stays separate. |

## Known limits / interpretation

Partial blocks are preserved during these colour operations: only the originally
selected source-colour fragments change. Attribute-only edits retain other
colours, bytes and shape. A full-block fallback is permitted only if the exact
desired result is uniformly coloured within each physical half, with all other
visible colours preserved. Where a partial block cannot be safely represented, it is
skipped while safe spaces elsewhere in the same fill continue to be filled.
Individual foreground targets change only their selected first-cell foreground;
the other cell's colour and all encoded bytes remain intact. This is a focused
working rule, not evidence that every historical dual-colour behavior is settled.
Mixed visible partials follow the currently tested rule; they are not claimed
to match exact Moebius behavior. Single spaces, odd runs, and narrow corridors
may be skipped for bright green. Necessary helper blanks and enclosed holes
retain their colors. Ordinary colours0–7 can be written to a space's background;
bright8–15 require a legal two-cell full-block foreground representation in this
implementation. That distinction is a known limitation, not
a test failure. These outcomes do not establish every Fill edge case or broader
native/platform acceptance.
