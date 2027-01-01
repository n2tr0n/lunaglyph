# Offline ptt-term replay on Linux

Use the pinned `ptt-term` parser, Big5-UAO mapping and Canvas renderer to
capture terminal cells and images, verify edited ANSI and compare glyphs.
Keep upstream files, private artwork and generated evidence out of Git.

## Prepare the pinned inputs

Use the [headless setup](headless-testing.md), project dependencies and
`fc-match`. The wrapper defaults to the bundled profile. Standalone replay
uses the client’s fonts; `fc-match` lists candidate files and face indices
but cannot identify Canvas’s actual choice. Editor comparisons use packaged
LunaGlyph resources.

Run the examples in one Bash session from the repository root. In a linked
worktree, point `REPO` at the original checkout with dependencies and intake.

```bash
REPO="$PWD"
CORPUS="$REPO/.local-corpus"
ELECTRON="$REPO/node_modules/.bin/electron"
PIN=c782dff8a88449a6402e63a21b28c2db2b0e00d2
UPSTREAM="$CORPUS/ptt-term-$PIN"
mkdir -p /tmp/opencode
OUT=$(mktemp -d /tmp/opencode/ptt-term-replay.XXXXXX)
```

Use the full snapshot. `ptt-term-probe/upstream` contains only the parser
subset. If the snapshot is missing, fetch it once:

```bash
mkdir -p "$UPSTREAM"
git init "$UPSTREAM"
git -C "$UPSTREAM" fetch --depth=1 https://github.com/ptt/ptt-term.git "$PIN"
git -C "$UPSTREAM" switch --detach "$PIN"
git -C "$UPSTREAM" rev-parse HEAD
```

Confirm `HEAD` matches `PIN`. No upstream install or build is needed.
Replay checks modules, mapping patch, styles, web font and licence against
the [SHA-256 manifest](../../test/ptt-term/upstream-sha256.json).

## Run selected captures and tests

Choose one mode per run: `--controls`, `--sample`, `--file`, `--collection`,
`--sweep` or `--audit`. Each `--out` must be a new directory. Define
`capture` once; it defaults to 120 seconds with a five-second kill delay.

```bash
capture() {
    timeout --kill-after=5s "${LIMIT:-120s}" bash scripts/headless-run.sh \
        "$ELECTRON" test/ptt-term/replay-harness.cjs --upstream "$UPSTREAM" "$@"
}
```

Run twice and compare. Samples require `$CORPUS/intake-manifest.json` and
the original files under `intake/ANS/`. The harness verifies size and hash
before replaying raw bytes.

```bash
(
    set -e
    samples=(B5-0021 B5-0012 B5-0022 B5-0027)
    for run in 1 2; do
        capture --controls --out "$OUT/controls-$run"
        for sample in "${samples[@]}"; do
            capture --sample "$sample" --corpus "$CORPUS" --out "$OUT/$sample-$run"
        done
    done
    for item in controls "${samples[@]}"; do
        diff -qr "$OUT/$item-1" "$OUT/$item-2"
    done
)
```

The first sample checkpoint precedes the line ending of physical row 10
(row 15 for B5-0027). Later input can scroll rows off the 80×24 terminal.
At every checkpoint, including EOF, grid and parser state must match a
fresh, uninterrupted replay of the same byte prefix.

Run focused tests separately. Allow for the audit subprocess’s 240-second
timeout when setting any overall deadline.

```bash
PTT_REPLAY_CORPUS="$CORPUS" PTT_REPLAY_UPSTREAM="$UPSTREAM" \
PTT_REPLAY_ELECTRON="$ELECTRON" \
    bash scripts/headless-run.sh node --test test/ptt-term/*.test.mjs
```

Electron checks skip if `PTT_REPLAY_ELECTRON` is unset. Configured checks
fail on missing prerequisites.

## Read the evidence

- `<checkpoint>.cells.json`: 80×24 grid, attributes and DBCS flags.
- `<checkpoint>.visible.png`: Canvas rendering. With blink,
  `<checkpoint>.hidden.png` captures the other phase. Timing is untested.
- `report.json`: byte offsets, zero-based cell and cursor positions,
  changed blink cells, ink counts, decoded RGBA hashes and identities of
  the client, assets, mapping, runtime and font environment.

Ink counts compare each cell with a render of spaces using identical
attributes. This excludes background fill. Neighbouring ink can spill into
a cell. Use the isolated sweep to check for placeholders.

## Verify an edited ANSI round trip

The save harness needs B5-0022, B5-0021 and B5-0018. Reserve fresh paths
for `edited.ans` and its neighbours `wide.ans`, `small.ans` and `tall.ans`.
Only B5-0022 accepts `--edited` for paired cell and PNG captures.

```bash
timeout --kill-after=5s 120s bash scripts/headless-run.sh "$ELECTRON" \
    test/electron/ansi-save-harness.cjs "$CORPUS" "$OUT/edited.ans"
capture --sample B5-0022 --corpus "$CORPUS" --edited "$OUT/edited.ans" \
    --out "$OUT/round-trip"
capture --file "$OUT/edited.ans" --out "$OUT/saved-replay"
```

`--file` and `--edited` validate and strip SAUCE footers before replay.
The raw parser would display them as artwork. Compare cells and images
within the same client and settings. ANSI omits fonts, renderer settings
and history. Identical mappings can yield different shapes. Check other
clients and live posting separately.

### What Save preserves

- Big5-UAO `.ans` is the only editable format. Input limit: 5 MiB. Without
  dimensions, files open at least 80×23 and expand to fit physical rows.
  The limit is 300×1,000 (300,000 cells). Widths over 80 save intact with
  a wrapping warning.
- Save requires default resources, valid dimensions and verifiable source
  diagnostics. It writes ASCII and Big5 bytes with foreground, background
  and blink per cell, including split halves. It regenerates SGR and CRLF
  and retains verified incomplete escape tails.
- The final row drops unused default padding but keeps imported and
  intentional spaces and non-default attributes. Wide or diagnostic-bearing
  imports can retain individual row widths when dimensions match.
  [SAUCE dimensions](https://www.acid.org/info/sauce/sauce.htm) preserve
  narrow, short or otherwise ambiguous wide canvases on reopen.
- **Save** stages a replacement beside the active file. **Save As…** makes
  a new file active without copying external metadata such as author or
  comments. New destinations require hard links and unused names. Use a
  new path for recovered Big5 pairs, changed files, symbolic links or
  external SAUCE metadata. Failed writes preserve the active path and edits.

## Validate the supplied collection

The runner checks all 5,172 paths in `full-set-ptt-ansi-7k`, including
one duplicate and three excluded binaries (5,168 included). Even `--only`
requires the full inventory. Keep output outside that directory. The
50-file pilot also needs `$CORPUS/intake-manifest.json`. For the full run,
choose an output location with room for private copies and PNGs:

```bash
OUT=$(mktemp -d "$CORPUS/p511-roundtrip.XXXXXX")
run_collection() {
    local limit=$1
    shift
    LIMIT="$limit" capture --collection "$CORPUS/full-set-ptt-ansi-7k" "$@"
}
run_collection 120s --pilot --out "$OUT/pilot-1" &&
    run_collection 120s --pilot --out "$OUT/pilot-2" &&
    diff -qr "$OUT/pilot-1" "$OUT/pilot-2"
```

Check both pilots for 50 originals, completed saves and zero `failed`
results. Then run `run_collection 1200s --out "$OUT/full"`. Reproduce an
entry from `files.jsonl` with `run_collection 120s --only NAME --out "$OUT/example"`.

Exit zero confirms accounting and unchanged source hashes. Check
`report.json` for stage counts, patterns and `strictMatch` (all selected
files exact). A missing report means the run was incomplete.

- `complete` includes `exact` and `discrepant`. Review changed footers,
  blank-row padding and cursor differences separately.
- `refused` identifies known unsupported inputs.
- `failed` covers unexpected errors, including capture of more than
  2,048 scrolled rows per stream.

## Sweep the mapped Big5-UAO repertoire

```bash
capture --sweep --out "$OUT/sweep-1" &&
    capture --sweep --out "$OUT/sweep-2" &&
    diff -qr "$OUT/sweep-1" "$OUT/sweep-2"
```

Generated sheets separate glyphs horizontally and vertically to isolate
ink in each two-cell tile. Every populated two-byte mapping gets a record,
including aliases. Each page has raw `.ans`, final `.cells.json` and Canvas
`.png`. `report.json` indexes pages, byte offsets, positions, identities,
pixel observations, settings and asset hashes.

A *suspected placeholder* exactly matches a nonblank two-cell U+FFFD or
U+FFFF reference image. Other fallback shapes can escape detection.
Visible ink alone cannot establish correct shape.

## Compare every character with LunaGlyph

```bash
LIMIT=240s capture --audit --corpus "$CORPUS" --out "$OUT/audit-1" &&
    LIMIT=240s capture --audit --corpus "$CORPUS" --out "$OUT/audit-2" &&
    diff -qr "$OUT/audit-1" "$OUT/audit-2"
```

Use `capture --audit --fixtures-only --corpus "$CORPUS" --out "$OUT/joins"`
to check the fixed block-join samples and capture real artwork without
sweeping every glyph. Omit `--corpus` to leave out the original works.
Both renderers receive identical ANSI. Each byte sequence appears alone
and repeated horizontally and vertically. Captures retain aliases, cell
attributes, native PNGs and placement offsets.

`report.json` records ink, cell-relative bounds and full-grey pixel contacts
across joins. Inspect flagged PNGs: weight, deliberate slopes or different
edge coverage can flag connected strokes. Unsupported editor glyphs may
lack a PNG. A `ptt-term` placeholder match requires visible substitution ink.

Fixture captures show smoothing on and off in both clients, with both blink
phases where present. The report distinguishes terminal scroll
and editor refusals from pixel mismatches between comparable views.

**Pinned Linux reference:** Decoded identities agree for all 19,877 byte
sequences. The 129 retired mappings are blank in both clients. LunaGlyph’s
audited light box lines and corner contacts of triangles and `╳` remain solid.

`ptt-drawing-v1` fills measured square and fractional blocks, draws solid
heavy vertical, double-box and selected mixed junction strokes, and keeps
double rails separate. `A15A` uses U+2574 (left half-line); pinned `ptt-term`
draws a bottom line. Light box lines and diagonals retain their masks.
Ordinary text uses the font.
