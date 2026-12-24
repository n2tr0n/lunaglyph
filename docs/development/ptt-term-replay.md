# Offline ptt-term replay on Linux

This opt-in harness captures terminal cells and Canvas output from the pinned
`ptt-term` parser, Big5-UAO mapping, and Canvas renderer. It replays selected
originals and controls, verifies edited ANSI round trips, and can sweep the
mapped repertoire. Keep source artwork, upstream files, and generated evidence
outside tracked files.

## Prepare the pinned inputs

Use the project's [headless test setup](headless-testing.md), existing project
dependencies, and `fc-match`. The wrapper expects the normal local profile in
the checkout where it runs. In a linked worktree, link the profile directory
from the original checkout. Replay does not load the LunaGlyph profile or
override client fonts. `fc-match` lists candidate files and face indices; it
does not identify the actual Canvas choice.

Keep the full pinned source in the original checkout's ignored `.local-corpus`
directory. The older `ptt-term-probe/upstream` directory is only a parser subset.
If the full copy is not available, restore it once:

```bash
REPO=/home/me/repo/moeB5ius
PIN=c782dff8a88449a6402e63a21b28c2db2b0e00d2
UPSTREAM="$REPO/.local-corpus/ptt-term-$PIN"
mkdir "$UPSTREAM"
git init "$UPSTREAM"
git -C "$UPSTREAM" fetch --depth=1 https://github.com/ptt/ptt-term.git "$PIN"
git -C "$UPSTREAM" switch --detach "$PIN"
git -C "$UPSTREAM" rev-parse HEAD
```

Confirm the exact pin. No upstream build or dependency install is required.
Replay preflight checks the tracked SHA-256 manifest before loading upstream
modules, mapping patch, styles, web font, and license.

## Run selected captures and tests

Set `REPO` to the original checkout with local intake and dependencies, and
`UPSTREAM` to the verified source directory. Each capture needs a new output
directory.

```bash
REPO=/home/me/repo/moeB5ius
CORPUS="$REPO/.local-corpus"
ELECTRON="$REPO/node_modules/.bin/electron"
OUT=$(mktemp -d /tmp/opencode/ptt-term-replay.XXXXXX)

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

Samples resolve through the local `intake-manifest.json` and are checked
against original size and hash. Input is replayed without decoding or rewriting.
The first checkpoint is at the end of the selected physical source row, before
its line ending. The terminal is 80×24; later data can scroll earlier rows out
of view. At each checkpoint, including EOF, grid and parser state must match a
fresh replay of the same byte prefix without checkpoint breaks.

Run focused checks under Xvfb:

```bash
PTT_REPLAY_CORPUS="$CORPUS" PTT_REPLAY_UPSTREAM="$UPSTREAM" \
PTT_REPLAY_ELECTRON="$ELECTRON" \
    timeout --kill-after=5s 120s bash scripts/headless-run.sh \
    node --test test/ptt-term/*.test.mjs
```

Electron tests skip when `PTT_REPLAY_ELECTRON` is unset. Missing prerequisites
for a configured check are errors.

## Read the evidence

- `<checkpoint>.cells.json`: 80×24 grid, including attributes and DBCS flags.
- `<checkpoint>.visible.png`: the same grid rendered by pinned Canvas. If blink
  attributes exist, `<checkpoint>.hidden.png` renders the hidden phase too.
  This checks both phases, not browser timer cadence.
- `report.json`: checkpoint byte offsets, zero-based cell/cursor coordinates,
  changed blink cells, ink counts, decoded RGBA hashes, and client, asset,
  mapping, runtime, and font-environment identities.

Ink counts compare each cell against a Canvas render with text replaced by
spaces while preserving attributes. Background fill does not count as ink.
Neighboring glyphs can extend into a cell, so counts cannot certify glyph shape
or rule out placeholders. Use the isolated sweep for explicit placeholder
comparisons.

## Verify an edited ANSI round trip

**File → Save** uses `.ans` for new artwork and updates the active `.ans` after
it opens. **Save As…** writes to a new `.ans` path and makes it active; it does
not change the original.

The writer supports the current canvas limits: 300 columns, 1,000 rows, and
300,000 cells, using packaged default resources. It writes each stored
Big5/ASCII byte, foreground, background, and blink, including both halves of a
split character. On the last canvas row, Save omits unused trailing blanks in
default colours but keeps literal imported spaces, deliberately added spaces,
and non-default attributes. Canvas dimensions persist on reopen. The source
control stream is not copied; SGR plus CRLF describes current artwork.

New `.ans` destinations cannot replace existing files and require hard-link
support. In-place Save stages a full replacement beside the active file. If
the target changed on disk or has external SAUCE metadata the writer cannot
preserve, use Save As. A failed write keeps the active path and unsaved edits.
Historical `.mb5` behavior is unsupported; Big5-UAO `.ans` is the editable
artwork format.

ANSI input is limited to 5 MiB. Editable project reads and writes share a
26 MiB limit. Dimensions outside editor limits, non-default resources, and
unverified source diagnostics are rejected before writing. Metadata-free files
open at least 80×23 and expand to fit physical rows within editor limits.
LunaGlyph adds a [SAUCE dimensions record](https://www.acid.org/info/sauce/sauce.htm)
when needed to preserve a narrow or short canvas. Save As does not copy
external metadata such as author or comments. Widths over 80 save intact with
a warning that they may wrap in an 80-column BBS.

To retain an edited `.ans` and original/edited cell and PNG captures:

```bash
timeout --kill-after=5s 120s bash scripts/headless-run.sh "$ELECTRON" \
    test/electron/ansi-save-harness.cjs "$CORPUS" "$OUT/edited.ans"
capture --sample B5-0022 --corpus "$CORPUS" --edited "$OUT/edited.ans" \
    --out "$OUT/round-trip"
```

To replay a saved ANSI file, use `capture --file "$OUT/edited.ans" --out
"$OUT/saved-replay"`. File and edited-copy replay validate and remove a SAUCE
footer before feeding artwork bytes to `ptt-term`; its raw parser would
otherwise interpret the footer as artwork. ANSI does not embed LunaGlyph font,
renderer settings, or project history. Matching mapping identities do not
guarantee matching font shapes. Compare cells and appearance within the same
client and settings. Cross-client appearance and live posting need separate
checks.

## Validate the supplied collection

Use the verified `UPSTREAM`, `CORPUS`, and `ELECTRON` paths. The runner checks
the screened collection of 5,172 `.ans` paths, known duplicate and binary
exclusions, and rehashes all paths. Run the same 50-file pilot twice first:

```bash
OUT=$(mktemp -d "$CORPUS/p511-roundtrip.XXXXXX")
run_collection() {
    limit=$1
    shift
    timeout --kill-after=5s "$limit" bash scripts/headless-run.sh \
        "$ELECTRON" test/ptt-term/replay-harness.cjs --upstream "$UPSTREAM" \
        --collection "$CORPUS/full-set-ptt-ansi-7k" "$@"
}
run_collection 120s --pilot --out "$OUT/pilot-1" &&
    run_collection 120s --pilot --out "$OUT/pilot-2" &&
    diff -qr "$OUT/pilot-1" "$OUT/pilot-2"
```

Confirm 50 originals, completed saves, and zero `failed` results. `refused`
means a known unsupported input; `failed` means an unexpected error or
round-trip mismatch. Then run `run_collection 1200s --out "$OUT/full"`.
Use `--only NAME --out "$OUT/example"` to reproduce a ledger entry.

Exit zero means accounting completed and original hashes match; inspect
`report.json` for `strictMatch`, stage counts, and discrepancies. No reported
discrepancy is an exact result. Missing `report.json` means the run did not
finish. The runner captures up to 2,048 pre-scroll rows per stream; reaching
that limit is failure, not an exact match. It separates changed footers,
blank-row padding, and cursor differences. Output includes private corpus
material; keep it local and ignored.

## Sweep the mapped Big5-UAO repertoire

Use the same pinned setup above. `--sweep`, `--controls`, and `--sample` are
mutually exclusive. The sweep generates its own raw `.ans` sheets.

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

Every populated two-byte mapping gets a record, including raw pairs that map
to the same Unicode value. Sheets separate glyphs horizontally and vertically
because renderer ink can extend outside a cell. The report measures ink inside
each glyph's two-cell tile. Each page has raw `.ans`, final `.cells.json`, and
Canvas `.png`; `report.json` indexes these and records byte offsets, positions,
identities, pixel observations, settings, and asset hashes.

A *suspected placeholder* is an exact nonblank pixel match to a two-cell
reference drawn with U+FFFD or U+FFFF. No match does not rule out a fallback
with a different shape. Visible ink does not establish that a glyph shape is
correct.

## Compare every character with LunaGlyph

Use `capture --audit --corpus "$CORPUS" --out "$OUT/audit-1"` with the
wrapper above. Repeat into `"$OUT/audit-2"` and run
`diff -qr "$OUT/audit-1" "$OUT/audit-2"` to check repeatability. Omit
`--corpus` to run only the generated sheets, welcome logo, and mixed drawing
fixture. With the current pins, the union is 19,877 byte sequences.

Each page sends the same raw ANSI to both renderers and tests each byte
sequence alone, repeated horizontally, and repeated vertically. It retains
aliases, cell attributes, native PNGs, and placement offsets. `report.json`
records ink and cell-relative bounds, and counts full-grey pixels that touch
across the join. A join flag calls for reviewing the PNG: it may show a
font-weight difference or a deliberate slope, rather than a broken line.
Some editor mappings have no supported glyph and cannot produce an editor
PNG. A `ptt-term` placeholder match records visible substitution ink; a blank
control does not qualify as a placeholder.

The mixed fixture and corpus captures include default smoothing and
smoothing-off diagnostic images, with both blink phases when present. Corpus
files may scroll in `ptt-term` or be refused by the editor; the report records
this instead of treating different viewports as a pixel mismatch.

The `ptt-drawing-v1` editor geometry uses solid cell fills for the measured
square and fractional blocks. It gives the heavy vertical line, double box,
and selected mixed junctions solid strokes, with two separate rails where
required. `A15A` uses its mapped U+2574 left half-line, even though the pinned
`ptt-term` renders a bottom line. Light box lines and diagonals retain their
existing masks; ordinary text still uses the font.

For the pinned Linux reference, the decoded identities agree across all
19,877 sequences. The 129 retired LunaGlyph mappings render blank in both
clients; they are not missing visible glyphs. A join flag can still mark
connected strokes with different edge coverage. The audited light box lines
and the corner contacts of triangles and `╳` remain solid in LunaGlyph.
