# LunaGlyph artist’s guide

[First drawing](#make-your-first-drawing) · [Characters and colours](#characters-and-colours) ·
[Drawing tools](#drawing-tools) · [Split colours](#split-colours) ·
[Editing](#edit-text-and-selections) · [Colour tools](#colour-tools) ·
[File formats](#save-reopen-and-export) · [Preferences](#preferences) ·
[Shortcuts](#keyboard-shortcuts) · [Common questions](#common-questions)

## Make your first drawing

Try drawing a row of yellow stars on a blue sky.

1. Choose **File → New**. Start with 80 columns if you plan to share the
   drawing with people who use an 80-column viewer.
2. Choose **Draw** (the brush on the left). Click the character preview in
   the top bar to open the character picker.
3. Choose **All characters** under **Bank**. Browse **Type** for a star
   or another solid shape, then click it.
4. In the palette on the left, click yellow for the character and right-click
   blue for the background.
5. Click the canvas to draw one star. Drag to draw a row. Press **Ctrl+Z**
   to undo the row if you want to try again.
6. Choose **File → Save**, name the file `stars.ans` and save it.
   Use **File → Open…** to return to it later.

## Characters and colours

The canvas is a grid. Each square or rectangle on the grid is a **cell**.
An ordinary English letter takes one cell. Most Big5 characters take two
side by side. If a character won’t fit at the end of a row, move one cell
to the left or start a new row.

In **Select/Text**, the strip across the top holds twelve characters.
Click an **F1–F12 label** to browse characters. Choose **Drawing glyphs**
for blocks, lines, corners and diagonals, or **Han** for Chinese characters.
Choosing a character brings its row into the strip. Use the arrows to
browse nearby rows.

Click the **character itself** in the strip to put it on the canvas at the
cursor. You can also press its function key while the canvas has focus.
Right-click a character in the picker to add it to **Favorites**. Right-click
it there again to remove it.

**Foreground (fg.)** is the colour of the character. **Background (bg.)**
is the colour behind it. You have 16 foreground colours and 8 background
colours. To choose both with the keyboard, press **Esc** when no action is
in progress. Use the arrow keys, then press **Enter**.

## Drawing tools

Choose a tool on the left. The top bar changes to show its controls.

- **Draw:** Click or drag to paint with the selected character. Use the
  brush width controls for broader strokes.
- **Half Block:** Paint the upper or lower half of a cell. Use the left
  mouse button for the foreground colour and the right for the background.
  Try this on empty spaces first. The tool skips characters it can’t
  reshape into blocks.
- **Line:** Drag from one end to the other.
- **Rectangle:** Drag between opposite corners.
- **Ellipse:** Start at the centre and drag outwards.

Right-click the rectangle or ellipse tool to switch between an outline and
a filled shape. Release the mouse button to finish a shape, or press **Esc**
during the drag to cancel it.

For a guide while drawing, use **View → Drawing Grids** or **View → Open
Reference Image…**. Press **Ctrl+Tab** to hide or show the reference.
Neither the grid nor the reference appears in your exported image.

Use **View → Show Preview** (**Ctrl+Alt+P**, or **Ctrl+Option+P** on macOS)
to show or hide the right-hand artwork preview in the current window.

## Split colours

A split-colour character (雙色字) has a different colour on each side.
For example, make a star look as if light falls on it from the left:

1. In **Draw**, choose a two-cell star.
2. Set the foreground to yellow and the background to blue in the sidebar.
3. Turn on **Split color**. Under **Right**, set **fg.** to red and
   **bg.** to the same blue.
4. Click the canvas. You’ll see one star with a yellow left half and a
   red right half on a continuous blue background.

You can also give the two halves different backgrounds. Turn off **Split
color** to use the sidebar colours across the whole character. One-cell
characters always use the sidebar colours.
Split colour uses the eight normal backgrounds and does not add blinking.
Split Colorize preserves any Blink already on the character.

## Edit text and selections

Choose **Select/Text** and click where you want to type. Type ordinary
letters and numbers or use the character strip. Press **Insert** to switch
between replacing text and pushing it to the right. Check the **Ins**
indicator before typing.

Drag a rectangle around part of your drawing. Press **M** to move it or
**C** to make a copy. Position the floating block with the arrow keys,
then press **Enter** to place it or **Esc** to cancel. The **Selection**
menu also lets you flip a block or change how it covers existing artwork.

With no rectangle selected, move the cursor to a cell and press **Ctrl+C**.
Move to the destination and press **Ctrl+V** to overwrite the cell without a
preview, even in Insert mode. Copy keeps the colours and Blink and takes both
halves of a double-width character together. One Undo reverses the paste.

Use **Ctrl+C** or **Ctrl+X** to copy or cut a selection, then **Ctrl+V**
to preview where to paste it. To clear a selected area, press **Delete**.
If you can’t switch to Draw, finish or cancel the floating block and clear
the selection. On macOS, use **Cmd** for the clipboard shortcuts.

## Colour tools

- **Colorize** changes colours without replacing characters. Enable **fg.**
  or **bg.** to paint just that colour. With **Split color** off, use
  Draw’s **Colorize** on one half of a character to recolour only that
  half. Shape tools recolour whole characters they touch.
- **Fill** colours connected empty or invisible areas. Visible marks act
  as boundaries. Try clicking inside a closed outline.
- **Eyedropper** picks up a character and its colours, including both
  halves of a split-colour character. Click either half to sample it.
- **Replace** changes one colour wherever you paint. Set the background
  to the colour you want to find and the foreground to its replacement.
  Check any warning about bright colours: backgrounds can only use the
  eight normal colours.
- **Blink** makes a character flash. Drag with the left button to add
  blinking or the right button to remove it. Each half can blink separately.

## Save, reopen and export

| Choose | When you want to… |
| --- | --- |
| **File → Save** | Keep editing the current file. New drawings default to Big5 ANSI (`.ans`). |
| **File → Save As…** | Work under a new name and keep the original. |
| **File → Export PNG…** | Share a still image that looks like the editor preview. |

**To keep editing**, open the `.ans` file with **File → Open…**. Big5 ANSI
is LunaGlyph’s only editable artwork format.
It preserves the character codes, the colours on each side, and blink settings.
Reopening starts a new undo history.

**For ANSI artwork**, LunaGlyph saves the full canvas, up to 300 columns
by 1,000 rows. A warning above 80 columns means other viewers may wrap the
drawing. To change its size, use **Edit → Set Canvas Size…**.

**For PNG**, place any floating block before exporting. The image shows
blinking characters in their visible state. It leaves out selection outlines
and drawing guides. Keep an editable file too: a PNG contains pixels, not
the original characters.

## Preferences

Under **Edit → Settings…**, turn on **Show glyph preview borders** and
choose a border colour to make character previews easier to see. These
borders, your favourites and your custom banks are personal settings.
They don’t travel with the artwork.

## Keyboard shortcuts

| Task | Linux shortcut |
| --- | --- |
| New / Open | Ctrl+N / Ctrl+O |
| Save / Save As | Ctrl+S / Ctrl+Shift+S |
| Export PNG | Ctrl+Shift+E |
| Undo / Redo | Ctrl+Z / Ctrl+Y |
| Select all | Ctrl+A |
| Zoom in / out / actual size | Ctrl+= / Ctrl+− / Ctrl+0 |
| Settings | Ctrl+, |

## Common questions

**Why do some characters look blank?** The picker has 151 **Private-use
slots** for custom glyphs. They show only cell colours in LunaGlyph and PNG
exports. Place a slot where you want your glyph, save as `.ans`, then open it
in a viewer with a font that assigns your glyph to that Big5 code.

**Can I use any character or font?** LunaGlyph uses the Big5-UAO character
set. If you can’t type a symbol, look for it in the picker. You can’t import
your own fonts.

**Will my work look the same on PTT?** Fonts, character codes and line
widths can differ between viewers. Live PTT posting hasn’t been verified.
Share a PNG when you want others to see the same still image.
