# Offline ptt-term replay on Linux

This opt-in harness captures the terminal cells and Canvas output of the pinned
`ptt-term` parser, Big5-UAO mapping, and Canvas renderer. The first input is
the existing `uming-hk-129-review.ans`: 129 pairs in both ordinary and
split-colour form. Keep the `.ANS` file, upstream source and fonts, and
generated evidence outside tracked files.

## Prepare the pinned inputs

Use the project's [headless test setup](headless-testing.md), the existing
project dependencies, and `fc-match`. The wrapper expects the normal local
profile in the checkout where it runs. In a linked worktree, the profile
directory can be linked from the original checkout; replay does not load the
LunaGlyph profile or override the client's fonts. The `fc-match` inventory
describes candidate files and face indices, not the actual Canvas choice.

If the full pinned source is not available locally, restore it once in a
new local directory. This is the only step that needs network access:

```bash
PIN=c782dff8a88449a6402e63a21b28c2db2b0e00d2
OUT=$(mktemp -d /tmp/opencode/ptt-term-replay.XXXXXX)
UPSTREAM="$OUT/upstream"
git init "$UPSTREAM"
git -C "$UPSTREAM" fetch --depth=1 https://github.com/ptt/ptt-term.git "$PIN"
git -C "$UPSTREAM" switch --detach "$PIN"
git -C "$UPSTREAM" rev-parse HEAD
```

Check that `rev-parse` prints the exact pin. No upstream build or dependency
install is required. The replay preflight checks the tracked SHA-256 manifest
against the upstream modules, bundled mapping patch, styles, web font, and
license before loading anything. The original parser and 151-glyph probes are
the basis for this harness; their files and reports stay local.

## Run and check

From the worktree containing the harness, set `REPO` to the original checkout
with the existing fixture and dependencies, and use the `UPSTREAM` and `OUT`
paths above or existing equivalents. Each run requires a new output directory.

```bash
REPO=/home/me/repo/moeB5ius
CORPUS="$REPO/.local-corpus"
FIXTURE="$CORPUS/glyph-investigation 2026-11-22/uming-hk-129-review.ans"
ELECTRON="$REPO/node_modules/.bin/electron"

capture() {
    timeout --kill-after=5s 120s bash scripts/headless-run.sh \
        "$ELECTRON" test/ptt-term/replay-harness.cjs \
        --upstream "$UPSTREAM" --fixture "$FIXTURE" --out "$OUT/$1"
}
capture run-1 &&
    capture run-2 &&
    cmp "$OUT/run-1/cells.json" "$OUT/run-2/cells.json" &&
    cmp "$OUT/run-1/report.json" "$OUT/run-2/report.json"
```

The report comparison checks the decoded RGBA SHA-256 for both PNGs, the
recorded environment, and the byte/cell observations. Run the focused tests
under Xvfb to exercise invalid inputs, source and cell positions, split
attributes, controls, repeatability, and output collisions:

```bash
PTT_REPLAY_CORPUS="$CORPUS" PTT_REPLAY_UPSTREAM="$UPSTREAM" \
PTT_REPLAY_ELECTRON="$ELECTRON" \
    timeout --kill-after=5s 120s bash scripts/headless-run.sh \
    node --test test/ptt-term/*.test.mjs
```

Without local inputs, the configured fixture and Electron checks are skipped.
Once their environment variables are set, missing prerequisites cause errors.

## Read the evidence

- `cells.json`: final 80×24 grid, including attributes and DBCS flags.
- `screen.png`: the same grid rendered by the pinned Canvas renderer.
- `controls.png`: blank, literal `?`, and `中` controls, ordinary on the first
  row and split-colour on the second row.
- `report.json`: zero-based source byte offsets and grid coordinates; expected
  versus observed identities, positions and attributes; two-cell ink
  measurements; controls; asset, runtime, and font-environment identities.

Ink counts compare each half against a Canvas render with the same cell
attributes and the glyph replaced by a space. The split background therefore
does not count as glyph ink. Pixel equality with the literal `?` control is
reported separately; it cannot identify every possible fallback glyph.

### First capture

With Linux/Xvfb, Electron 28.0.0 and Chromium 120.0.6099.56, the two runs
produced identical reports and cell grids. All 258 cases matched the expected
byte pair, decoded identity, placement and cell colours. All rendered without
glyph ink; none matched the literal `?` control. The `中` and `?` controls drew
ink and the split backgrounds remained visible. This is a finding about the
recorded client and fonts. Full ANSI features and corpus replay, a desktop
client cross-check, and live posting are separate P5.11 follow-ups.

Screen RGBA SHA-256:
`e0dbad3892ccbeb78f5a30231ad745d599f17db60be905ae8b4b4c5e6cd03580`.

## Sweep the mapped Big5-UAO repertoire

Use the same pinned setup as above. `--sweep` and `--fixture` are mutually
exclusive. The sweep generates its own raw `.ans` sheets; the existing
artwork and the HK fixture remain separate inputs.

```bash
sweep() {
    timeout --kill-after=5s 120s bash scripts/headless-run.sh \
        "$ELECTRON" test/ptt-term/replay-harness.cjs \
        --upstream "$UPSTREAM" --sweep --out "$OUT/$1"
}
sweep sweep-1 &&
    sweep sweep-2 &&
    diff -qr "$OUT/sweep-1" "$OUT/sweep-2"
```

Every populated two-byte mapping gets a record, including different raw pairs
that map to the same Unicode value. Each sheet has horizontal and vertical
space between glyphs: the renderer can draw outside a cell, and without
separator rows adjacent ink can make a blank glyph appear visible. The report
measures ink inside each glyph's two-cell tile.

Each page has a raw `.ans`, final `.cells.json`, and Canvas `.png`. The final
`report.json` indexes them and records byte offsets, positions, identities,
pixel observations, and the settings and asset hashes. A *suspected
placeholder* is an exact nonblank pixel match to a two-cell reference drawn
with U+FFFD or U+FFFF. No match does not rule out a fallback with a different
shape. Visible ink does not establish that the glyph shape is correct.

### First full sweep

Two runs produced byte-identical artifacts. The pinned Linux configuration
(Electron 28.0.0 / Chromium 120.0.6099.56) rendered **19,782 byte pairs**
(19,316 distinct mapped Unicode values) across 87 pages:

- **19,490** contained visible ink.
- **292** were blank: all **290 private-use mappings**, the ideographic
  space (`A1 40` → U+3000), and the spacing macron (`A3 BC` → U+02C9).
- **0** decode discrepancies; **0** exact nonblank placeholder-reference
  matches.

The ordinary/split UMing HK fixture remains a separate regression test. The
full sweep measures ordinary glyph visibility in one environment. Full ANSI
features, authentic artwork/export comparisons, desktop clients, and live
posting are separate checks.
