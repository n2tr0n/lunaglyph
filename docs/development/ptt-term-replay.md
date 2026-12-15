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

Keep the full pinned source in the original checkout's ignored `.local-corpus`
directory so worktree removal and temporary-directory cleanup do not remove
it. The older `ptt-term-probe/upstream` directory is a parser-only subset.
If the full copy is not available, restore it once. This is the only step
that needs network access:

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

Check that `rev-parse` prints the exact pin. No upstream build or dependency
install is required. The replay preflight checks the tracked SHA-256 manifest
against the upstream modules, bundled mapping patch, styles, web font, and
license before loading anything. The original parser and 151-glyph probes are
the basis for this harness; their files and reports stay local.

## Run and check

From the worktree containing the harness, set `REPO` to the original checkout
with the local intake and dependencies, and set `UPSTREAM` to the verified
source directory above. Each capture requires a new output directory.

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

The writer supports LunaGlyph's current canvas limits: 300 columns, 1,000 rows,
and 300,000 cells, using the packaged default configuration and its resources.
It writes each cell's stored Big5/ASCII bytes, foreground, background and blink,
including both halves of a split character. On the last canvas row, Save
omits unused trailing blanks in the default colours. It keeps literal spaces
from ANSI imports, spaces deliberately added on the last row, and non-default
colour or blink attributes. Earlier rows retain their existing save behavior:
for an imported wide canvas at its original dimensions, their physical widths
start at the original row lengths and grow to include new artwork. The canvas
dimensions are preserved on reopen. SGR plus CRLF describes the current artwork;
the original control stream is not copied. New `.ans` destinations cannot
replace existing files and require the filesystem to support hard links.
In-place Save stages the full
replacement beside the active file. If the target changed on disk or contains
external SAUCE metadata the writer cannot preserve, use Save As to keep both
versions. A failed write leaves the active path and unsaved edits intact.

New `.mb5` saves record the distinction between explicit spaces and unused
canvas blanks. Older `.mb5` files stored them identically and keep their
previous ANSI padding behavior on export.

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
diagnostics other than the verified incomplete escape ending are rejected
before writing. The ANSI input limit is 5 MiB,
including when the source is retained in an editable project. The
4,502,002-byte maximum-size colour test exceeds the former 4 MiB limit.
Editable project reads and writes share a 26 MiB limit so a maximum grid
can retain its ANSI source and diagnostics.

Metadata-free files open at a minimum of 80×23 and expand to fit their
physical rows within the editor limits. LunaGlyph adds a [SAUCE dimensions
record](https://www.acid.org/info/sauce/sauce.htm) when the canvas is narrower
than 80 columns or shorter than 23 rows, or a saved wide canvas would
otherwise reopen narrower than its declared width.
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
cross-client font appearance, additional controls, and live posting still
need separate checks.

## Validate the supplied collection

Use the verified `UPSTREAM`, `CORPUS`, and `ELECTRON` paths above. The runner
expects the screened collection of 5,172 `.ans` paths, checks the known
duplicate and three binary exclusions, and rehashes all paths after the run.
Select and run the same 50-file stratified pilot twice before the full batch:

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

Check that the pilot replays 50 originals, replays all completed saves,
and has zero `failed` results. `refused` means the editor rejected a known
unsupported input; `failed` means an unexpected error or an editor round-trip
mismatch. Then run the full batch with `run_collection 1200s --out "$OUT/full"`.
Use `--only NAME --out "$OUT/example"` to reproduce a ledger entry, including its
Canvas evidence.

The batch uses the production importer, file writer and importer again under
the packaged default profile. The edited-ANSI test above separately verifies
the normal window and command flow. The pinned terminal compares each cell's
identity, DBCS flags and attributes at EOF and before scroll removes rows.
Valid SAUCE footers are read for editor import and kept in the original;
the terminal receives the artwork bytes without the footer. If the editor
rejects a footer, the runner replays the raw input and marks that result as
raw, not an artwork-only comparison. The runner bounds pre-scroll capture
at 2,048 rows per stream; hitting that limit is a failed replay, not an
exact match. Changed footers, blank-row padding and cursor differences are
recorded separately.
An exact result has no reported discrepancy. Exit zero means the runner
finished accounting for the requested inputs and the original hashes match;
check `report.json` for `strictMatch`, stage counts and discrepancy patterns.
Missing `report.json` means the run did not finish.

The run keeps `inventory.json`, `selection.json`, `files.jsonl`, the saved
copies, and Canvas/cell captures for all pilot files and the first example
of each pattern. These contain private corpus material. Keep the entire
output directory local and ignored.

### Full collection evidence

The two 50-file pilot runs produced byte-identical artifacts. The final batch
replayed all **5,168** distinct text originals and all **4,937** saved copies
under Linux/Xvfb, Electron 28.0.0 and Chromium 120.0.6099.56 with software
rendering. All 4,937 copies reopened with exact editor dimensions, cell
ownership, stored character bytes, foreground, background and blink. The
editor refused 231 inputs; there were no runner failures. An independent
check reconciled the inventory, ledger, saved files, discrepancy counts and
captured examples, and rehashed all **5,172** original paths. `34.ans` duplicates
`33.ans`; the excluded binaries were `1181.ans`, `3490.ans` and `3491.ans`.

Strict `ptt-term` parity **did not pass**: 3,039 exact matches and 1,898
differences among the saved copies. The following groups are disjoint;
the per-field observations in `report.json` can overlap. Reproduce any example
with the `--only NAME` command above.

| Terminal difference | Files | Example and observation |
| --- | ---: | --- |
| Cursor only | 1,544 | `100.ans`: the saved row is padded from 78 to 80 cells, leaving the EOF cursor two columns farther right. Cells match. |
| Trailing blank-row padding | 1 | `4567.ans`: the combined scrolled and visible cells agree after removing trailing default blank rows; the raw viewport/cursor differs. |
| Cell difference, at most 80 columns | 202 | `1010.ans`: 44 LF-only separators become CRLF; the pinned terminal scrolls 65 rows before save and 21 after. In a separate diagnostic, changing only lone LF to CRLF in the original bytes removed every cell difference across these 202 files. Of those, 52 then matched exactly and 150 differed only in cursor position. |
| Cell difference, over 80 columns with no lone LF | 146 | `1172.ans`: padding physical rows to 94 columns changes the scrolled count from 2 to 22. Padding the original in a separate diagnostic produced the saved replay. |
| Cell difference, over 80 columns with lone LF | 5 | `1606.ans`: both the 80-column width boundary and line-ending conversion apply. The table identifies the conditions present; it does not allocate the difference to one cause. |

In side-by-side review of `1010.ans`, the user judged LunaGlyph's saved
rendering correct and the original's pinned-terminal rendering wrong for
this artwork. It remains a strict replay difference; the judgment does not
apply to the other LF-only files without review.

The user set aside `1172.ans` as possibly invalid artwork. Its original
contains suspicious text (`XXIIXXII` and `XXMCXXII`) beyond column 80.
Removing just those strings in memory left three overlong rows; removing
all content beyond column 80 stopped wrapping and scrolling. Keep this file
in the corpus totals and keep the measured save-padding difference. Do not
use it to decide what faithful playback of valid wide artwork should look like.

On revisit, the user accepted the full-width appearance of `1172.ans`.
With the row-width fix, the original and saved copy produce identical
94×23 LunaGlyph PNGs and exact pinned 80-column replay. Both letter
strings are outside the portrait and past column 80. The diagnostic
toggle masks only those strings at the same width; the review did not
establish whether they were intentional or approve removing them.
Local evidence: `.local-corpus/p511-1172-review.bZ0TuZ/`.

The user distinguishes wide artwork from 80-column PTT suitability:
artwork wider than 80 columns may be valid in a viewer that supports its
width. Keep these files in the corpus and preserve the full editor canvas.
Treat the pinned 80-column replay as evidence of what happens in PTT,
not as a verdict on whether the wide artwork is valid. Report changes
caused by LunaGlyph's save padding separately from the original's wrap.

A follow-up counted automatic wraps separately from explicit LF in the
pinned parser for all 159 successful saves wider than 80 columns. At 80
columns, 151 saved copies added wraps and scrolled more; 8 had unchanged
wrap and scroll counts. For the 146 affected CRLF-only files, adding
spaces to the original rows in memory, without changing their line endings,
reproduced the saved wrap count in every case. For example, `1180.ans`
(81 columns) went from 5 wraps to 23, both after real save and with padding
alone. Neither stream wrapped at 81 columns. At each artwork's full width,
154 of 159 original/saved pairs had no automatic wraps in either stream;
that diagnostic measures wrap counts, not full-render parity.

After the row-width fix, all 159 wide canvases reopened with exact editor
grids. None gained wraps in the pinned 80-column parser. Of the 154 originals
with no lone LF, 153 replayed exactly and `4377.ans` differed only in cursor
position (its 21 physical rows still save with the editor's minimum of 23).
The five wide lone-LF files still changed playback under the existing CRLF
save policy; they no longer gained wraps. The normal file-I/O pilot
`1180.ans` reopened as 81×23 and matched the original PTT replay and pixels
exactly. A separate edit beyond its last short row's original extent reopened
with the new `X`; only that cell and the cursor changed in PTT. Local evidence:
`.local-corpus/p511-wide-padding.SHEeRK/`.

The user accepted the appearance of `100.ans`. Its original and saved
PNG captures are byte-identical; the cursor stops two columns later after
save. This example passes visual review and retains its cursor-only result
in the strict replay report.

The user also accepted the appearance of the `1000.ans` diagnostic with
only its 23 LF line breaks changed to CRLF. Pinned replay then scrolled zero
rows instead of 23. The diagnostic left the unfinished final command
intact; LunaGlyph's save refusal and the original file are unchanged.

The 231 refusals are separate from the parity comparison:

| Editor refusal | Files | Example |
| --- | ---: | --- |
| Save blocked by a retained incomplete escape tail | 197 | `1000.ans` |
| Standalone CR | 11 | `1019.ans` |
| Physical row overflow | 9 | `1137.ans` |
| NUL byte | 6 | `1182.ans` |
| Incomplete Big5 pair | 4 | `1214.ans` |
| Physical row count over the editor limit | 2 | `4730.ans` |
| Incomplete escape during import | 1 | `693.ans` |
| Malformed Big5 pair | 1 | `5822.ans` |

All 11 standalone-CR refusals contain the extra CR only in `CR CR LF`
line endings. LunaGlyph now accepts that specific sequence as one line
break and keeps the exact source bytes. Other standalone CR sequences
remain unsupported. The follow-up production import/save/reopen checks
passed for all 11 originals, with exact reopened editor grids, unchanged
source hashes, and identical pinned PTT pixels and scroll counts. All 11
saved copies differed only in the final cursor position. The full
collection numbers above describe the baseline before this fix. Local
follow-up evidence: `.local-corpus/p511-crcrlf-check.BIjuYp/`.

Local evidence: `.local-corpus/p511-roundtrip-final.ztBNzk/full/` in the original
checkout. `report.json` SHA-256:
`37b8facc2ca4ab0d0587c81d3fe6172a9a6802c64f668679154f0fdfea8a9997`.
`files.jsonl` SHA-256:
`dde3409910143a861dc496394ae64df395ca85826b9cfdf6b19c9dc8b88123a6`.
`triage.json` records the disjoint groups and the LF-only diagnostic. The
configured replay suite passed all 16 checks, including the normal-window
edited-file workflow and the pinned pre-scroll test. This batch is offline
evidence; named desktop-client comparison and final PTT/BBS acceptance
remain open.

### Full rerun after the carriage-return and wide-row fixes

The rerun replayed all 5,168 distinct text originals and 4,948 saved copies:
**3,186 exact in PTT**, **1,555 cursor-only**, **207 other playback
differences**, and **220 editor refusals**. All 4,948 copies reopened with
exact editor grids; the runner had no failures. The 207 playback differences
were the 202 files at most 80 columns wide and the five wide files with
lone LF. All 4,778 previously successful non-wide outputs were byte-for-byte
identical to baseline. The inventory and original replay evidence were
unchanged. The full rerun is in `.local-corpus/p511-wide-padding.SHEeRK/full/`;
`report.json` SHA-256:
`2350e320a492261808f89142b89e266ede63a160f72586f24c5f00514277f5b7`.
The Big5 suite passed 1,494 tests with four skips; all 16 configured replay
tests passed. Strict pinned-terminal parity and desktop-client acceptance
remain open.

For the remaining 197 unfinished-command save refusals, a pinned replay
diagnostic removed only the final bytes in memory: 33 files ended in ESC,
and 164 ended in ESC `[`. Every comparison matched cells, scrolled rows
and cursor position; only the unfinished parser state differed.
`1116.ans` is the lone-ESC example: its two visible PNG captures are
byte-identical. The original line endings were kept in both captures.
Local evidence: `.local-corpus/p511-tail-diagnostic.qpaQN0/`;
`report.json` SHA-256:
`f3f95b59cfe10c834fcafc5d8f15d02dbd12fd8287d5f6376a64315bd7caef21`.
This is an EOF diagnostic, not a decision to drop the bytes or a test
of playback when more bytes follow the incomplete command.

LunaGlyph now saves both recognized incomplete endings. It validates the
retained source and its diagnostic, writes the normal final reset, then
copies the exact ESC or ESC `[` bytes to the end of the artwork, before
any generated SAUCE footer. This preserves the observed EOF behavior;
it does not make an incomplete command safe to concatenate with later
terminal input. Unrecognized or unverified diagnostics still block save.

All 197 affected originals passed the edited ANSI save, exact reopen,
and in-place resave check. The second saves were byte-for-byte identical
to the first, including exactly one preserved ending; every original hash
was unchanged. For `1000.ans` and `1116.ans`, the edited exports differed
from the user-accepted CRLF diagnostic in only the intended displayed
cell and retained the same unfinished parser state. Local verification:
`.local-corpus/p511-tail-roundtrip-final.mCW54A/`, `report.json` SHA-256
`0f61374f9de1d246dc5763d1671809b57fe08c6f90d00944dad36b56eb50834a`.

The odd wrap in `1116.ans` is separate: all 22 line breaks are lone LF,
and the source rows are 65–75 cells wide. In pinned playback the second
and third source rows start at zero-based columns 70 and 61. Converting
only LF to CRLF in a diagnostic copy dropped scrolling from 19 rows to
zero. The unfinished ESC and the parser's final state stayed the same.
The user accepted the appearance of the CRLF-only version of `1116.ans`.

All six NUL import refusals had exactly one NUL, at EOF, with no embedded
NULs. Removing that byte in each diagnostic copy allowed import and
left the pinned cells, scroll and cursor unchanged. The `1182.ans`
original and diagnostic PNGs are byte-identical, and the user accepted
its appearance. Local evidence:
`.local-corpus/p511-nul-diagnostic.5w9X6h/`, `report.json` SHA-256
`5e4f7e9fec8f4d2b94b0d33677ded738c2f7a29d58776d706bbc5519920acd40`.
LunaGlyph now accepts one NUL at physical EOF, retaining the exact source
bytes and rejecting embedded or repeated NULs. All six production
save/reopens restored the exact editor grid; the saved copies omit that
non-rendering byte and match PTT pixels and scrolling, with only
cursor-position differences. Original hashes are unchanged. Local
verification: `.local-corpus/p511-nul-verified.Yurjo3/`. The Big5 suite
passed 1,498 tests with four skips.

The nine width-limit refusals have measured physical row maxima from
208–283 columns (seven files), or 842 and 1,178 columns (two outliers).
In `5442.ans`, 90 of 93 rows exceed 200 columns. Replaying the unchanged
original at 234×93 with the pinned parser and renderer produced a full
cityscape with zero rows scrolled off; standard 80×24 replay scrolled
254 rows. LunaGlyph rejects the original at its 200-column import limit.
Local evidence: `.local-corpus/p511-width-diagnostic.jd5y9C/`.

The user chose to keep the 800-row limit while widening to 300 columns,
for 240,000 cells. All seven in-range originals (211–283 columns) opened,
accepted an edit, saved and reopened with exact grids in ANSI and `.mb5`,
and exported full-size PNGs under Linux/Xvfb. Original hashes remained
unchanged; all seven unedited saves matched pinned 80-column replay exactly,
including the original wrapping and scroll. The two extreme widths still
reject rather than losing content. Local evidence:
`.local-corpus/p511-300-authentic.tnCSJf/`.

The dense 300×800 desktop workflow passed under Linux/Xvfb: far-edge
scrolling and drawing, Undo/Redo, oversized Cut refusal, exact `.mb5`
reopen, and a 3,000×16,000 PNG. The recorded run took 935 ms to export,
with renderer RSS of 395 MiB after export. See the
[implementation plan](../superpowers/plans/2026-12-11-wide-canvas-300x800.md)
for the resource bounds and command. This is headless evidence, not
desktop or cross-platform acceptance.

The two extreme widths occur only on the final physical row. All other
rows in `3853.ans` fit 125 columns. Its final row reaches column 842
with nonblank fragments at roughly 120-column intervals. All other
rows in `5769.ans` fit 100 columns. Its last row has visible content in
columns 1–99, a blank span through column 1,151, then visible cells
through column 1,178. Rendering at 125 and 100 columns respectively
shows the main artwork and wraps the extra tail content below it.
These are not empty trailing padding that can safely be dropped, but
they do not show that the entire pieces need 842- or 1,178-column
canvases. Diagnostic PNGs are in
`.local-corpus/p511-width-diagnostic.jd5y9C/`.

The user marked `3853.ans` as probably corrupt after reviewing two
diagnostic layouts for the last row. Moving the six candidate breaks
into gaps kept the lower-right fragments together, but did not establish
the intended source layout. Preserve the original and keep its width
refusal in the corpus totals. The candidate layouts are in
`.local-corpus/p511-3853-review.1P0xZ2/`.

The two height refusals are separate from the width outliers. `4730.ans`
has 859 physical rows; 51 rows beyond row 800 contain non-space
characters. `5419.ans` has 960 rows, with non-space characters in 127
rows beyond row 800. Both already use CRLF. A pinned diagnostic at
80×859 replays `4730.ans` without scrolling and shows continuous art
across the row-800 boundary. Evidence:
`.local-corpus/p511-height-diagnostic.nM4dyL/`.

For `1214.ans`, the final `C7` lead byte has no trail byte. Removing
only that byte in memory allowed an 80×23 import and changed only the
pinned parser's pending lead, not its artwork, scroll or cursor.
Changing only LF to CRLF stopped scrolling and produced the view the
user accepted; that version retains `C7` and still fails import.
The original remains unchanged. Evidence:
`.local-corpus/p511-incomplete-pair.XTWCQO/`.

`173.ans` has an orphan `A2` at byte offset 5,760 followed only by a
complete colour reset. Removing the orphan in memory allowed an 80×41
import without changing pinned artwork, scrolling or cursor. The user
accepted the CRLF-only view, which reduced scrolling from 54 to 17 and
still contains the orphan. Evidence: `.local-corpus/p511-173-diagnostic.75Tnyx/`.

`407.ans` has the same incomplete `A2` followed by a colour reset at
EOF. Removing only `A2` allowed an exact-sized 80×23 import and changed
only the pinned pending-lead state. The user accepted the CRLF-only
view, which retains the orphan and reduces scrolling from 19 to zero.
Evidence: `.local-corpus/p511-407-diagnostic.e4f68K/`.

In `2754.ans`, the `A2` lead at offset 3,114 is followed by a colour
reset and a row break, with no Big5 trail byte. Pinned PTT displays a
one-cell `¢` at row 16, column 79. Removing the orphan in a diagnostic
copy permits an 80×48 import and changes exactly that cell to a blank,
with no change to scrolling. The user judged the `¢` not part of the
artwork. Evidence: `.local-corpus/p511-2754-diagnostic.t7lcqN/`.

In `5822.ans`, `B6` at offset 11,648 is followed by complete SGR and an
invalid trail (`20`) within row 60. Omitting `B6` enabled an 80×102
import but shifted the rest of that line. The user accepted the
diagnostic that replaced `B6` with one space, keeping the rest of the
row's characters and attributes one cell farther right. Both previews
used CRLF and the source is unchanged. This is a file-specific recovery
judgment, not a general malformed-pair rule. Evidence:
`.local-corpus/p511-5822-diagnostic.RaA1ty/`.

The user accepted the corrected `693.ans` layout. At EOF, `A2` starts a
Big5 character and is followed by the unfinished command `ESC [`.
Removing only `A2` allowed an exact 80×23 ANSI save/reopen with `ESC [`
preserved before the generated SAUCE footer. In pinned PTT, that removal
changed only the pending lead. The separate LF-to-CRLF change reduced
scrolling from 18 rows to zero and produced the accepted view. This was
a diagnostic copy; the original still fails import. Evidence:
`.local-corpus/p511-693-diagnostic.eALLen/`.

LunaGlyph now opens these five originals by skipping an unfinished lead
only at a recognized row break or at the end of the artwork. It reports
the skipped character without adding a cell or guessing a replacement.
Save opens the file chooser for a recovered original. A new ANSI copy
omits the lead, while an editable `.mb5` copy retains the original bytes
and the warning. Editing and reopening both formats passed for all five
files; their original hashes still match the baseline. The native Linux
headless check also verified cancellation and subsequent Save to the
new copy. Evidence: `.local-corpus/p511-recovered-edits.jYxLQF/`.

With the approved 1,000-row limit, both originals opened at 80×859 and
80×960. The Linux/Xvfb check edited a cell below row 800 in each file,
saved and reopened exact grids in `.ans` and `.mb5`, and exported full
800×17,180 and 800×19,200 PNGs. The originals were unchanged. Unedited
saves had the same PTT cells and scroll counts as the originals; only
their final cursor positions differed. Evidence:
`.local-corpus/p511-1000-authentic.4SNZ1t/`. See the
[implementation plan](../superpowers/plans/2026-12-11-canvas-height-1000.md)
for the bounded file limits and maximum-canvas verification.

### Full rerun after incomplete Big5 recovery

All 5,168 distinct text originals replayed, and their source hashes
matched the previous full run. LunaGlyph saved and reopened 5,165 with
exact grids, without changing any previously successful saved output.
The only refusals were `3853.ans` and `5769.ans` (`ROW_OVERFLOW`) and
`5822.ans` (`MALFORMED_PAIR`). The runner reported zero unexpected
failures. Pinned PTT playback was exact for 3,193 files, differed only in
cursor position for 1,563, and had other differences for 409.

Evidence: `.local-corpus/p511-orphan-recovery-final.pv3dun/full/`;
`report.json` SHA-256:
`80dbbee7cad984c3df0d8402411fcc2df205add042ccbba9e4b6bbc6c3fe7658`.
Core: 1,501 passed, four skipped, none failed. Configured PTT: 16 passed.

### Full rerun after removing final-row padding

All 5,168 originals replayed, with the same source hashes. The 5,165
successful saves reopened with the same artwork and dimensions. The three
original refusals remained, with zero unexpected failures. Pinned PTT matched
4,667 files exactly; 89 differed only in final cursor position and 409 still
had other differences. All 1,474 newly exact results were previously
cursor-only. In `100.ans`, the original and the save both stop at column 78
of the last row and have the same pinned playback hash.

Final evidence: `.local-corpus/p511-final-row-verified.BiDBGG/full/`;
`report.json` SHA-256:
`dba780081288451fadb420488819ffe92dda9dd4b2c9510b753a3a476cddeb98`.
All 16 configured PTT tests passed, including the headless ANSI save
workflow. The Linux/Xvfb core (1,511 passed, one skipped) and Electron groups
also passed, and the separate workflow rerun passed after updating its
blocked-project assertion to compare the full editor state. The remaining
playback and desktop-client acceptance work is open.

### Editable copies of the three remaining previews

The user chose editable copies that reproduce the previews, including
the wrapped original preview for `3853.ans`. The `3853.ans` and
`5769.ans` copies insert physical row breaks in the last row at the
pinned client's 125- and 100-column wrap positions, respectively. No
artwork bytes were removed from either file. The `5822.ans` copy uses
the approved space substitution and CRLF line endings.

The three copied ANSI files reproduced the pinned preview PNGs
byte-for-byte at the same viewport settings. Linux/Xvfb LunaGlyph
opened both ANSI and `.mb5` at 125×29, 100×76, and 80×102,
respectively, with matching cell grids. Each `.mb5` retains the
original bytes. Originals still match their baseline hashes; the
copies do not change which originals the importer refuses. Files and
hash report: `.local-corpus/p511-editable-preview-copies.JRIOnH/`.

### Latest replay triage — CRLF diagnostic

The [full rerun after removing final-row padding](#full-rerun-after-removing-final-row-padding)
produced a `files.jsonl` ledger with SHA-256
`ba62c2fdd5feefb034b0fa9f11dad8d464aa6b5c09d1e51378f7715b404f1f73`.
The diagnostic verified the pinned upstream asset manifest, rehashed all
5,172 source paths and the six editable copies, and reproduced all 498
discrepant comparisons with the existing replay core.

A read-only pinned-parser diagnostic replaced lone LF with CRLF in original
bytes in memory and compared saved replay state (EOF cells, scrolled cells,
cursor, pending lead, and escape state/buffer). It did not rerun Canvas.
In pinned playback, LF advances the row without resetting the column; CR
resets the column. LunaGlyph writes CRLF between rows. The diagnostic
accounts for the 409 non-cursor differences in disjoint groups:

| Cause | Files | Result after converting only lone LF |
| --- | ---: | --- |
| Lone LF, at most 80 columns | 379 | Exact match. |
| Lone LF, wider than 80 columns | 9 | Exact match for `1606`, `210`, `222`, `23`, `4260`, `4300`, `474`, `5616`, and `75`; no separate width-related difference. |
| Lone LF and final cursor placement | 16 | Cursor only: `1057`, `1175`, `1427`, `1466`, `1863`, `3824`, `600`, `610`, `611`, `612`, `625`, `628`, `890`, `892`, `894`, and `960`. |
| Lone LF and orphan Big5 lead at EOF | 4 | Only the pending lead differs: `1214`, `173`, `407`, and `693`. |
| Orphan Big5 lead before a row break | 1 | `2754.ans` has no lone LF. Removing orphan `A2` changes one scrolled-out cell from `¢` to a blank, including its colours. The user judged the `¢` not part of the artwork. |

The user accepted the CRLF appearance of `1010.ans`, `1000.ans`, `1116.ans`,
`1214.ans`, `173.ans`, `407.ans`, and `693.ans`. In a side-by-side review of
`2045.ans`, the user also chose the saved CRLF layout on the right. The
original has 22 lone-LF breaks and scrolls 17 rows in pinned playback; the
save scrolls none. The user also accepted the CRLF layout in the ending
view of `1519.ans`, with blinking text visible. The original has 50 lone-LF
breaks and scrolls 77 rows; the save scrolls 27. The user accepted the CRLF
ending view of `1015.ans` as well: its 85 lone-LF breaks scroll 147 rows in
the original, versus 62 rows in the save. For `75.ans`, the user accepted
the CRLF layout after seeing both versions at full width in a 97×48
viewport using the pinned renderer. In the separate 80×24 comparison,
the original scrolled 22 rows and the save scrolled two. The user also
accepted the CRLF layout of `1057.ans`: its 21 lone-LF breaks scroll
13 rows in the original, versus none in the save. Converting only the
line breaks leaves a final cursor difference. In the next batch, the user
accepted the CRLF ending views for `1005.ans` and `626.ans`, where the
originals scrolled 21 and 14 rows respectively and the saves scrolled
none. Blink was shown in its visible phase for `626.ans`. The user
also accepted the CRLF layout of `4260.ans` after seeing both versions at
full width in a 96×48 viewport. In the separate 80×24 comparison, the
original scrolled 20 rows and the save scrolled none.

The approved CRLF-plus-space recovery for `5822.ans` remains part of the
[editable preview copies](#editable-copies-of-the-three-remaining-previews).

**Bounded CRLF approval:** The user approved the current saved CRLF layout
for the 371 remaining files in the 379-file group at most 80 columns wide
whose sole replay difference is the original lone LF. For each, replacing
only lone LF in the original artwork with CRLF makes the replay match its
save exactly, including scrolled cells, cursor, and parser state. The eight
already accepted individually in this group are `1000`, `1005`, `1010`,
`1015`, `1116`, `1519`, `2045`, and `626`. The SHA-256 of the 371 approved
filenames, sorted lexically with one filename per line and a final LF, is
`369b5efd384f9de63f02af2f8939b5261ad3f75fb9eb63aa9618d750335e1103`.
This is approval by rule for the recorded corpus cases; the group was not
reviewed image by image, the original-byte replay remains different,
and no playback behavior changed.

**Wide-art batches accepted:** The user accepted the saved CRLF layouts of
`1606.ans`, `23.ans`, and `474.ans` individually after seeing the original and
save at matched full-width viewports of 82×128, 99×48, and 140×48, respectively.
In the separate 80×24 replays, the original/save scroll counts were 98/39,
23/7, and 18/0 rows. Fresh inputs, saves, and 80×24 replay results matched
the full ledger. At full width, replacing only lone LF with CRLF in each
original matched the save's EOF cells, final parser state, and PNG. The user
then accepted `210.ans`, `222.ans`, and `4300.ans` individually after reviewing
matched viewports of 87×184, 87×120, and 81×88. Their separate 80×24
original/save scroll counts were 154/66, 88/37, and 55/24 rows. The same
ledger and full-width normalization checks matched for all three. The user
accepted `5616.ans` after a single-pane full-width review at 84×48. Its
original/save scroll counts at 80×24 were 22/0 rows, and the same ledger
and normalization checks matched. All nine wide CRLF cases are accepted.
For subsequent visual reviews, show each version at the full available
width and label the standard 80×24 ending views separately.

**CRLF plus final cursor difference accepted:** The user accepted `1175.ans`,
`1427.ans`, and `1466.ans` individually. In matched 80×48 views, replacing
only lone LF with CRLF matched each save's EOF cells and PNG. The final
cursor remained at zero-based row/column `(21, 80)`, `(19, 80)`, and
`(21, 79)` respectively in the normalized originals, versus `(22, 0)` in
all three saves. Fresh 80×24 original/save replays matched the ledger.
The user also accepted `1863.ans`, `3824.ans`, and `600.ans` individually
after the same checks. Their normalized original cursors ended at
`(21, 0)`, `(17, 79)`, and `(14, 30)` respectively, versus `(22, 0)` in
all three saves.

The user accepted `610.ans`, `611.ans`, and `612.ans` individually after
the same checks. Their normalized original cursors ended at `(21, 42)`,
`(21, 79)`, and `(21, 79)` respectively, versus `(22, 0)` in all three saves.

The user accepted `625.ans`, `628.ans`, and `890.ans` individually after
the same checks. Their normalized original cursors ended at `(21, 78)`,
`(21, 78)`, and `(13, 0)` respectively, versus `(22, 0)` in all three saves.
The normalized original and save also matched in both blink phases for `628`.

The user accepted `892.ans`, `894.ans`, and `960.ans` individually after
the same checks. Their normalized original cursors ended at `(20, 58)`,
`(15, 0)`, and `(21, 37)` respectively, versus `(22, 0)` in all three saves.
This completes the CRLF review for the 408 lone-LF cases: 37 accepted
individually and 371 accepted by rule. The 89 baseline cursor-only results
below are outside the CRLF approval.

**Separate 89 cursor-only results:** The saved canvases are all 23 rows
high (88 are 80 columns wide and one is 160). The 1–13 added row breaks
move the final cursor down by the same count. In 81 cases the column also
changes; in eight it stays the same. Cutting the saved stream back to
the original physical row count in memory made 20 comparisons exact
and left 69 cursor-only. This is diagnostic evidence only.
None of the 89 scrolled in either replay. The SHA-256 of the 89 ledger
filenames, sorted lexically with one filename per line and a final LF, is
`a2b27479bfc30e9f1eeede02417ce62a319ec02e093c10e0cdb5a7a411cf8820`.

The user accepted all 89 as a group for static artwork after reviewing
representative examples. Fresh 80×24 captures reproduced the ledger and
gave byte-identical original/save PNGs for `1303.ans` (one-row cursor shift),
`537.ans` (13-row shift, same column), and `4377.ans` (the 160-column file).
The latter also had identical original/save EOF cells and PNGs in a separate
160×48 diagnostic. Each example was shown with both final cursor positions
marked. Group approval does not cover where text sent after playback appears.

Accounting remains 4,667 exact, 89 cursor-only, and 409 with other playback
differences, totaling 5,165 completed comparisons; the three refusals remain
separate: `3853.ans` and `5769.ans` (width), and `5822.ans` (malformed pair).
Their editable `.ans`/`.mb5` preview copies and dimensions are recorded above.
The 409 consist of the 408 accepted lone-LF cases and the orphan `¢` in
`2754.ans` that the user judged outside the artwork. This closes review of
the pinned offline differences within the accepted static-artwork scope.
Named desktop-client and live PTT/BBS acceptance remain open.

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
