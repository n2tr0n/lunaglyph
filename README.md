# LunaGlyph 月紋

LunaGlyph is an English-language desktop editor for Taiwanese Big5-UAO ANSI art.
Draw with one- and two-cell characters, colour each half independently, and
save editable ANSI (`.ans`) or export a PNG.

**Open beta 1.** Core features and performance have been tested. Bugs are
still possible. Further testing and verified PTT compatibility are required
before 1.0. There is no fixed release date. Version 2 is in planning.

[Artist’s guide](docs/user-guide.md) · [Local drawing API](docs/local-drawing-api.md)

## Download LunaGlyph

On [GitHub Releases](https://github.com/n2tr0n/lunaglyph/releases), choose
a version tag and expand **Assets** to download the build for your system:

- **macOS 13 or later:** `LunaGlyph.dmg` (Apple silicon and Intel)
- **Windows x64:** `LunaGlyph.Setup.exe` (installer) or `LunaGlyph.exe` (portable)
- **Linux:** `LunaGlyph.AppImage`

![LunaGlyph editor displaying its ANSI logo: a crescent moon and its reflection](docs/lunaglyph.png)

## Features

- Draw freehand, lines, rectangles and ellipses. Paint half blocks for finer
  detail or trace a reference image.
- Browse characters by type, save favourites, build custom banks and place
  characters with **F1–F12**.
- Set foreground, background and blink independently on each half of a
  two-cell character (雙色字).
- Sample characters and colours, fill connected areas or replace a colour.
- Move, copy, flip or stamp selections. Undo and redo edits.
- Open and save Big5 ANSI artwork. Export a still image as PNG.
- Draw with an AI client in the same window and share undo history.

## What is Big5-UAO?

Big5 is a Taiwanese character encoding for Traditional Chinese text.
Big5-UAO (Unicode-At-On) extends Big5 with Simplified Chinese characters,
Japanese kana and kanji. Taiwan’s PTT bulletin board uses Big5-UAO for
its interface and ANSI art.

LunaGlyph’s character set is based on Big5-2003 and UAO 2.41. The picker
contains over 19,000 distinct characters, including nearly 18,000 Han
characters. It also includes Japanese hiragana and katakana, Taiwan’s
phonetic symbols (Bopomofo), Latin letters and numerals.

The picker also offers over 100 drawing symbols. Build a skyline with
blocks `▁▃▅▇█`, slope a rooftop with triangles `◢◣` or draw a frame with
lines `┌─┐`. Try Han characters as textures: the strokes in `口`, `田`
and `圖` get progressively denser, creating three shades of the same colour.

## Run from source

Use [Node.js 22.23.3](.node-version) and [npm 10.9.9](package.json).
From the project folder, run:

**Linux and macOS**

```sh
npm ci
npm start
```

**Windows PowerShell**

```powershell
npm.cmd ci
npm.cmd start
```

Fonts are included. Choose **File → New** to draw or **File → Open…** to
edit an `.ans` file. Open **Help → Artist’s Guide** for a walkthrough.

## Local drawing API

To share an open drawing, choose **File → Connect Drawing Client…** and
copy the connection settings. For a new drawing, launch the packaged app
with `--mcp` on Linux or macOS. Windows uses `lunaglyph-mcp.exe`.
See [MCP setup](docs/local-drawing-api.md#connect) for installed and source builds.

## For contributors

- [Run the Linux test suite](docs/development/headless-testing.md)
- [Check ANSI artwork with offline PTT replay](docs/development/ptt-term-replay.md)
- [Prepare a release](docs/development/releasing.md)
- [Report a security issue](SECURITY.md)

---

LunaGlyph © 2026 Paul Lopez. Based on [Moebius](https://github.com/blocktronics/moebius)
and the work of its original contributors. Moebius © 2022 Andrew Herbert.
[License terms](LICENSE.md)
