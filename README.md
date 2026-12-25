# LunaGlyph 月紋

LunaGlyph is a desktop editor for Taiwanese Big5-UAO ANSI art. Draw with texmode characters
and symbols, colour each half of a character independently, and save your work
as editable ANSI (`.ans`) or share it as a PNG image.

[Read the artist’s guide](docs/user-guide.md)

![LunaGlyph editor displaying its ANSI logo: a crescent moon and its reflection](docs/lunaglyph.png)

For contributors, see the [Linux headless test setup](docs/development/headless-testing.md)
and the [offline ptt-term replay guide](docs/development/ptt-term-replay.md).

## Features

- **Drawing tools.** Draw scenes, patterns and lettering with a freehand brush,
  straight lines, rectangles and ellipses. Use half blocks for finer detail,
  or bring in a reference image and draw over it.
- **Character picker.** Browse letters, symbols and drawing characters by type.
  Save favourites, build custom banks and place characters with the function
  keys.
- **Split colours and blink.** Set the foreground and background on each half
  of a two-cell character (雙色字). Add blink to either half for flashing details.
- **Colour tools.** Sample characters and colours with the eyedropper, fill
  empty areas, or swap one colour for another without redrawing the artwork.
- **Selection and editing.** Move, copy, flip or repeat a piece of a drawing.
  Undo and redo as you refine the composition.
- **Big5 ANSI and PNG export.** Open and save editable Big5 ANSI (`.ans`).
  Export a PNG to share a still image of your work.
- **Draw with an LLM** in a shared editor window using the
  [local drawing API](docs/local-drawing-api.md).

## What is Big5-UAO?

Big5-UAO (Unicode Add-On) extends Big5, a character encoding widely used in Taiwan for
Traditional Chinese and on the PTT Bulletin Board System. It adds Simplified
Chinese characters and Japanese Kana and Kanji. On PTT, it is used to display
the system interface and ANSI artwork. Big5 contains most of the familiar
unicode characters also.

A character like `あ` can look the same in a Big5-UAO file and a Unicode
document, even though the two store it differently. LunaGlyph keeps the
original Big5-UAO codes when you save ANSI art so a compatible viewer
can read the characters as intended.

## Get started on Linux

LunaGlyph is in **pre-alpha**. To run it from source, install Node.js and npm,
then run these commands in the project folder:

```sh
npm ci
npm start
```

The fonts are included. Choose **File → New** to start drawing or **File → Open…**
to edit existing artwork.

For MCP, use the packaged LunaGlyph executable with `--mcp` (recommended).
From a source checkout, pass the checkout path and `--mcp` to the local Electron
executable. See the [MCP setup examples](docs/local-drawing-api.md#connect).

## Project status

Development and testing focus on Linux. Windows and macOS still need testing.
Other viewers may show your artwork differently.

---

LunaGlyph © 2026 Paul Lopez.

Based on [Moebius](https://github.com/blocktronics/moebius) and the work of its
original contributors. Moebius is copyright © 2022 Andrew Herbert.

[License terms](LICENSE.md)
