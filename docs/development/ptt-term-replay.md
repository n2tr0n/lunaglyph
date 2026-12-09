# Offline ptt-term replay on Linux

This opt-in harness captures the terminal cells and Canvas output of the pinned
`ptt-term` parser, Big5-UAO mapping, and Canvas renderer. It replays selected
originals and targeted controls, and can sweep the mapped repertoire separately.
Keep original `.ANS` files, upstream source and fonts, and generated evidence
outside tracked files.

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
with the local intake and dependencies, and use the `UPSTREAM` and `OUT`
paths above or existing equivalents. Each run requires a new output directory.

```bash
REPO=/home/me/repo/moeB5ius
CORPUS="$REPO/.local-corpus"
ELECTRON="$REPO/node_modules/.bin/electron"

capture() {
    timeout --kill-after=5s 120s bash scripts/headless-run.sh \
        "$ELECTRON" test/ptt-term/replay-harness.cjs \
        --upstream "$UPSTREAM" "$@"
}

for run in 1 2; do
    capture --controls --out "$OUT/controls-$run" || exit
    for sample in B5-0021 B5-0012 B5-0022 B5-0027; do
        capture --sample "$sample" --corpus "$CORPUS" --out "$OUT/$sample-$run" || exit
    done
done
for item in controls B5-0021 B5-0012 B5-0022 B5-0027; do
    diff -qr "$OUT/$item-1" "$OUT/$item-2" || exit
done
```

The selected samples are resolved through the local `intake-manifest.json`
and checked against its original size and hash. Input is not decoded or
rewritten before replay. The first checkpoint is at the end of a selected
physical source row, before its line ending. The terminal is always 80×24,
so later data can scroll an earlier row out of view. At every checkpoint,
including EOF, the grid and parser state must match a fresh replay of the
same byte prefix fed without checkpoint breaks.

Run the focused tests under Xvfb to exercise input checks, cell placement,
controls, split attributes, both blink phases, repeatability, and output collisions:

```bash
PTT_REPLAY_CORPUS="$CORPUS" PTT_REPLAY_UPSTREAM="$UPSTREAM" \
PTT_REPLAY_ELECTRON="$ELECTRON" \
    timeout --kill-after=5s 120s bash scripts/headless-run.sh \
    node --test test/ptt-term/*.test.mjs
```

The Electron tests skip when `PTT_REPLAY_ELECTRON` is unset. When set, missing
prerequisites for a configured check cause errors.

## Read the evidence

- `<checkpoint>.cells.json`: 80×24 grid, including attributes and DBCS flags.
- `<checkpoint>.visible.png`: the same grid rendered by the pinned Canvas
  renderer. When the grid contains blink attributes, `<checkpoint>.hidden.png`
  renders it again with the client's hidden phase selected. This checks
  rendering in both phases; it does not measure the browser timer cadence.
- `report.json`: checkpoint byte offsets (bytes fed), zero-based cell and cursor
  coordinates, changed blink cells, cell ink counts, decoded RGBA hashes,
  and client, asset, mapping, runtime, and font-environment identities.

Ink counts compare each cell against a Canvas render with text replaced by
spaces but cell attributes preserved. A background fill does not count as
ink. Ink can extend from a neighboring glyph in dense artwork, so these
counts are useful for locating visual evidence and cannot certify every
glyph's shape or rule out placeholders. Use the isolated sweep for its
explicit placeholder comparisons.

### Scoped originals and controls — 2026-12-06

Two fresh captures of each input produced byte-identical cell JSON, reports
and PNGs: 12 distinct checkpoints and 15 PNGs per pass. The controls checked
mixed ASCII/Big5 placement, a two-cell fit at columns 79–80, wrap from column
80, bottom-row scroll, CR/LF, cursor positioning and erase, SGR palette and
reset, brightness, and separate foreground, background and blink attributes
on the two halves. Only the two blinking control cells changed between
phases; the background colours and nonblinking ink stayed fixed.

| Sample | Selected physical row | Pinned client observation |
| --- | ---: | --- |
| B5-0021 | 10 | Ordinary baseline: 342 Big5 lead cells at EOF; none had split attributes. The PNG shows aligned text and grayscale drawing strokes. |
| B5-0012 | 10 | Dense split colours: 546 Big5 lead/trail pairs had different attributes at EOF. The repeating diagonal and curved joins are visible in the PNG. |
| B5-0022 | 10 | 10 cells changed between phases at this checkpoint, 24 at EOF; all had the blink flag. Stars fade from view while the background and nonblinking text stay in place. |
| B5-0027 | 15 | The 90-byte-slot source row continued on terminal row 16. The cursor was at offset 10 within that row (zero-based), and the PNG shows the wrapped end. |

Configuration: Linux x64/Xvfb, Electron 28.0.0, Chromium 120.0.6099.56,
software rendering, PTT mode, Big5-UAO, default palette, smooth ANSI art
enabled, minimum contrast 0, 13×26 pixel cells, 26px font and DPR 1. The
configured font stack was `MingLiu,SymMingLiu,'Noto Sans Mono CJK TC','PingFang TC',monospace`.
The pinned SymMingLiu web font loaded; the report records its verified asset
hash and the fontconfig candidate files, indices and hashes. The actual
Canvas fallback face for individual glyphs was not identified.

These are observations of the pinned client. The converter PNG baseline is a
separate reference. Full-corpus acceptance, a named desktop client cross-check,
and live PTT posting remain separate.

## Verify an edited ANSI round trip

**File → Save** uses `.ans` for new artwork and updates the active `.ans`
after you open it. **Save As…** writes to a new `.ans` path and makes it active.
Use **Save a Big5 ANSI Copy…** to write an independent copy without changing
the active file or saved checkpoint. Existing `.mb5` projects still save in
place; **Save As Editable Project…** keeps the project format available.

The writer supports LunaGlyph's current canvas limits: 200 columns, 800 rows,
and 160,000 cells, using the packaged default configuration and its resources.
It writes each cell's stored Big5/ASCII bytes, foreground, background and blink,
including both halves of a split character. It retains trailing blank cells and
rows. SGR plus CRLF describes the current artwork; the original control stream
is not copied. New `.ans` destinations cannot replace existing files and
require the filesystem to support hard links. In-place Save stages the full
replacement beside the active file. If the target changed on disk or contains
external SAUCE metadata the writer cannot preserve, use Save As to keep both
versions. A failed write leaves the active path and unsaved edits intact.

The configured replay tests open B5-0022 in the normal app, replace one Big5
character, recolour one half of a blinking star, cancel the first save dialog
and save through the second one. The original bytes stay exact. The copy opens
with exactly the edited grid in LunaGlyph. In pinned `ptt-term`, every cell
matches the original except the edited character and one half's colours. In
both blink PNGs the changes stay at the edit locations; the changed Han glyph
has a two-pixel overhang above its cell in this Canvas setup.

The user reported that the feature worked as expected in a manual check.
This accepts the earlier copy-only workflow. The ANSI-first Save harness also
edits a temporary copy of B5-0022, saves in place, closes and reopens the file,
compares the full grid, and edits and saves again. The harness checks that a
change made outside LunaGlyph prevents overwrite and that restoring the last
good file permits retry. File and session tests inject write, flush, close,
and rename failures, including Save on Close, to check file and history
retention. They also cover changes during the final file check, redirected
destination folders, and recovery to a new `.mb5` if the original ANSI is
missing. This is Linux automated editor evidence. Final PTT/BBS acceptance
remains open.

To retain the edited `.ans` and the original/edited cell and PNG captures in
the local evidence directory instead of the test's temporary directory:

```bash
timeout --kill-after=5s 120s bash scripts/headless-run.sh "$ELECTRON" \
    test/electron/ansi-save-harness.cjs "$CORPUS" "$OUT/edited.ans"
capture --sample B5-0022 --corpus "$CORPUS" --edited "$OUT/edited.ans" \
    --out "$OUT/round-trip"
```

Dimensions outside the editor limits, non-default resources and source import
diagnostics are rejected before writing. The ANSI input limit is 3 MiB,
including when the source is retained in an editable project. The
2,401,602-byte maximum-size colour test exceeds the former 2 MiB limit.

Metadata-free files open at a minimum of 80×23 and expand to fit their
physical rows within the editor limits. LunaGlyph adds a [SAUCE dimensions
record](https://www.acid.org/info/sauce/sauce.htm) when the canvas is narrower
than 80 columns or shorter than 23 rows, so it can reopen at exactly that size.
The saved source hash covers the whole input, including a footer if present;
Save As writes the current artwork and does not copy external metadata such
as author or comments. Widths over 80 save intact with a warning that they
may wrap in an 80-column BBS.

Configured tests also reopen and continue editing a 40×10 copy, a 120×23
copy, and an authentic 80×266 artwork. B5-0027 now opens at 90×23 in
LunaGlyph; the historical blocked result remains in the intake baseline.
Pinned `ptt-term` wraps the 120-cell
first row and scrolls the tall artwork. To replay a saved ANSI file at its
first row and at EOF, use `capture --file "$OUT/edited.ans" --out
"$OUT/saved-replay"`. Both `--file` and edited-copy replay validate and
remove any SAUCE footer before feeding the saved artwork to `ptt-term`:
the raw terminal parser would otherwise interpret the footer as artwork.

ANSI does not embed LunaGlyph's font, renderer settings, or project history.
All 19,782 two-byte entries in the packaged default mapping resolve to the
same characters in the pinned mapping table; matching identities do not
guarantee matching font shapes.
Compare cell behavior and appearance within the same client and settings;
cross-client font appearance, additional controls, the full corpus, and live
posting still need separate checks.

## Sweep the mapped Big5-UAO repertoire

Use the same pinned setup as above. `--sweep`, `--controls` and `--sample`
are mutually exclusive. The sweep generates its own raw `.ans` sheets.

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

The sweep measures ordinary glyph visibility in one environment. It is
separate from the controls, selected original artwork, export comparisons,
desktop clients, and live posting.
