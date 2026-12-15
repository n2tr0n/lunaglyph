# P5.11 desktop playback: PCManX

The three selected originals and their unchanged LunaGlyph saves produced
identical final artwork pixels in PCManX. A second save of `5044.ans` with
deliberate edits changed only the intended cells. The user accepted the
right-edge difference as a PCManX limitation for this check.

## Setup

- **Client:** PCManX GTK2 1.3, Ubuntu Xenial amd64 package [`1.3-1`].
  Package SHA-256:
  `6884f5c1c3ec587f863e0e7ea64c08272c5c30d62ee1422b491449a8de1fbc88`.
  Extracted client binary SHA-256:
  `98dd78e271b2b3c58763fd70730b35e03a0df3bd51f575ffe78ef81a2340cf2a`.
- **Environment:** Ubuntu 26.04.1 x86-64, GTK2 package `2.24.33-10`
  extracted locally, and an authenticated Xvfb display started with
  `scripts/headless-run.sh`. No system packages or user PCManX settings
  were changed.
- **Client settings:** 80 columns × 24 rows, Big5 with UAO 2.50 and
  double-byte detection enabled, default PCManX colours, and
  Noto Sans Mono CJK TC at size 14 (font collection face index 8).
- **Playback:** A local-only Telnet server sent each artwork's exact
  bytes, with Telnet escaping for any literal `FF` byte. No file had a SAUCE
  footer. A fresh PCManX process and connection were used for each input.
  Comparisons used the full 1,040 × 336 terminal grid from the desktop
  screenshots, excluding window controls and the elapsed-time display.
  Captures included both observed final states (cursor blink for the first
  two artworks and artwork blink for the third).
- **Tested LunaGlyph revision:** `9c1e410`. The unchanged saves were rehashed
  against the existing full-corpus ledger; the edited save was produced
  afresh by `test/electron/ansi-save-harness.cjs` and reopened with the
  expected stored bytes and cell colours. All three originals were rehashed
  against the corpus records and remained unchanged.

[`1.3-1`]: https://launchpad.net/ubuntu/xenial/amd64/pcmanx-gtk2/1.3-1

## Artwork results

| Sample | Desktop result at end of playback |
| --- | --- |
| `503.ans` (B5-0021) | Ordinary Big5 artwork. Exact grid pixels in both captured states. |
| `376.ans` (B5-0012) | Dense split colours. Exact grid pixels in both states; a separate original playback reproduced both. |
| `5044.ans` (B5-0022) | Colour, Big5 text and blinking stars. Exact grid pixels in both blink phases. |
| Edited `5044.ans` | Replaced one Big5 character with `中` and set the right cell of one two-cell blinking star to bright green on dark red. Only the intended star cell and the drawn portion of the replacement glyph changed: 273 pixels in each blink phase. The star's yellow ink still blinks on the left. The right cell is dark red in both phases and has no visible star ink in this setup, so this screenshot does not demonstrate green blinking ink. Editor reopen verified the stored colours, and a separate solid-block probe shows different visible foreground colours on both halves. |

The pixel comparisons establish appearance in this tested client and
configuration. Stored character bytes and cell attributes were checked on
editor reopen; screenshots do not independently prove byte identity.

## Control results and accepted client limit

Small test streams showed cursor positioning, erase to end of line, CR/LF
placement, bottom-row scroll, brightness, split foreground and background
colours, and blink. The right-edge probe placed `中` in columns 79–80, then
sent `X` with no line break. The same probe has two different outcomes:

- **PCManX 1.3:** `中` displays at the right edge; `X` is discarded.
- **Pinned offline `ptt-term`:** `中` displays at the right edge; `X`
  appears in column 1 of the next row.

The archived PCManX source corroborates the observation: the printable-byte
handler in `src/core/termdata.cpp` skips further bytes when the cursor is at
or beyond the final column. This was observed on the standalone control probe;
none of the three original/save comparisons showed a mismatch. The user
accepted this difference for the scoped desktop check and noted that wide
ANSI artwork is valid and that some viewers can show it with horizontal
scrolling. The probe did not test a wide-art viewer. LunaGlyph's playback
and save behavior did not change.

## Local evidence

Evidence is in `.local-corpus/p511-pcmanx.XG9vfp/` in the original checkout.
It includes the packages and their hashes, client settings,
input and screenshot hashes (`capture.json` per run), original and saved
screenshots (`eof/`), control streams and captures, and output from
`verify.py` in `verification.log`. The packaged font file SHA-256 is
`b76b0433203017ca80401b2ee0dd69350349871c4b19d504c34dbdd80541690a`.
The generated edited save is `5044-edited.ans` (SHA-256
`f7eff2561e1c4e633742f42c4e116ec3a330dbc38b8872291445765dc20a47ba`).

The pinned replay of the right-edge control lives in the separate
`offline-control-cross-check/` evidence folder. The completed offline
corpus review and the PNG baseline remain separate. No live PTT session
or posting was tested.

## Synthetic playback gallery

Generate the 12 test files, including one combined artwork, with:

```bash
node test/ptt-term/playback-gallery.cjs /path/to/new-output-directory
```

`index.json` labels the artwork round trips, the wide case, the playback-only
controls, and the malformed input. A repeated generation produced identical
files. In the same PCManX setup above, the client displayed all 12 inputs and
all nine saves. The production importer and writer reopened those nine saves
with identical canvas dimensions, stored character bytes and cell
attributes. LunaGlyph refused both cursor-addressing fixtures and the
malformed Big5 pair as expected.

| Files | Result in PCManX at 80 columns |
| --- | --- |
| `palette`, `glyphs`, `split-colours`, `edge-fit` | Artwork pixels match. The ending cursor moved in the saves. These cover the ANSI palette, brightness and reset, mixed ASCII and Big5, UAO, two byte pairs for `十`, split foreground/background colours, a pair fitting columns 79–80 and trailing spaces. |
| `split-blink`, `combined` | Artwork pixels match in both blink phases; only the ending cursor differs. A full block showed red and green on its two sides. Independently checked neither side blinking, left only, right only, and both. When one side blinked off, its background remained visible. |
| `scroll` | Both final captures match exactly, including the cursor. |
| `line-endings` | Artwork differs: after a bare LF, `end of row` starts at column 9 in the original and column 1 in the save. |
| `wide-100` | The visible 80-column portion matches; the ending cursor differs. PCManX clips the remainder. LunaGlyph reopened the full 100-column save. Horizontal scrolling in a separate viewer was not tested. |
| `cursor-erase`, `right-edge-overflow`, `malformed-pair` | Original playback captures only. These inputs have no LunaGlyph save to compare. The right-edge case reproduces the accepted PCManX clipping observation. |

The separate pinned offline player also moved the text following the bare
LF from column 9 to column 1. In an isolated copy, changing only that LF to
CRLF made its final image and cells exactly match the save. The same offline
player wrapped the 100-column artwork and scrolled one additional screen row
on the save. Adding only the 20 trailing CRLFs to a diagnostic copy of the
original reproduced the saved final image and cells. The raw comparisons
stand. The user closed the scoped PCManX work after reviewing the gallery
and the random sample below. These observations do not require a Save
change for the desktop check and do not establish a general playback rule.

The local gallery evidence is in
`.local-corpus/p511-pcmanx.XG9vfp/gallery-final.80BfyT/`. It holds the
original and saved `.ans` files, `editor.json` with source and save hashes
and reopen results, screenshots in `desktop-original/` and `desktop-saved/`,
pixel differences in `desktop-comparison.json`, and separate
`offline-*` captures. No live PTT session was used.

## Random 100-pair cross-check

The automated comparison drew 100 originals without replacement from the
5,165 successful saves in the verified corpus ledger. The saved random seed
(`340a40338a7b6124a700d52826e6e1a9`) and input hashes make the draw
reproducible. It included five works wider than 80 columns and 38 taller
than 24 rows. Playback used PCManX at 80×24 and compared the final artwork
area in every captured blink state. It did not measure what had already
scrolled off-screen in PCManX.

- **96** pairs had exactly the same captured screen states.
- **2** pairs (`4377.ans`, `2074.ans`) differed only by pixels that matched
  PCManX's exact cursor inversion shape.
- **2** pairs (`1104.ans`, `1040.ans`) showed different artwork placement.
  Copies of the originals with only bare LF changed to CRLF reproduced the
  saved artwork pixels in PCManX. The same diagnostic exactly matched the
  saves in the pinned offline player, including its scrolled rows and
  cursor. These are existing corpus cases covered by the earlier bounded
  CRLF approval, not new exceptions.

All 200 captures completed. Eight isolated displays took 59.51 seconds
wall time for capture and comparison, excluding sample selection and
follow-up diagnostics. The median capture took 2.17 seconds; adding all
pair times gives 441.79 seconds, or about 7 minutes 22 seconds of serial
pair work at the measured rate.

Local evidence is in `.local-corpus/p511-pcmanx.XG9vfp/corpus-100.fiZ2Sv/`.
`selection.json` identifies each pair and hash, `summary.json` gives the
results, and each sample directory contains its screenshots and comparison.
The one-change playback diagnostics are in `triage/`. The run scripts
(`corpus-100.py`, `corpus-100-verify.py`, and `corpus-100-triage.py`) are in
the parent evidence directory next to the local PCManX setup. No originals,
saves, or playback rules were changed. No live PTT test was performed.
