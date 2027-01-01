# LunaGlyph artist’s guide

[First drawing](#make-your-first-drawing) · [Characters and colours](#characters-and-colours) ·
[Drawing tools](#drawing-tools) · [Split colours](#split-colours) ·
[Editing](#edit-text-and-selections) · [Colour tools](#colour-tools) ·
[File formats](#save-reopen-and-export) · [Preferences](#preferences) ·
[Shortcuts](#keyboard-shortcuts) · [Common questions](#common-questions)

## Make your first drawing

Draw a row of yellow stars on blue:

1. Choose **File → New**. Use 80 columns for an 80-column viewer.
2. Select **Draw** (the brush on the left). Click the character preview
   in the top bar.
3. Set **Collection** to **All characters**. Under **Type**, choose
   **Decorative symbols** and click **★**.
4. In the left palette, click yellow for the star and right-click blue
   for the background.
5. Click to draw one star or drag to draw a row. **Ctrl+Z** undoes the
   stroke (**Cmd+Z** on macOS).
6. Choose **File → Save** and name the drawing `stars.ans`.
   Reopen it with **File → Open…**.

## Characters and colours

Each **cell** holds one English letter. Most Big5 characters span two
adjacent cells. At the right edge, move left one cell or start a new row
to fit a two-cell character.

In **Select/Text**, the top strip holds twelve characters:

- Click an **F1–F12 label** to open the picker. Under **Type**, choose
  **Drawing glyphs** for blocks, lines, corners and diagonals, or a type under
  **Han** to browse characters used in a writing tradition. The lists can
  overlap. Cantonese, Taiwanese Hokkien, and Taiwanese Hakka offer starter
  selections; **All Han** shows every Han character in the active mapping.
  Hover or use the arrow keys in the **Type** list to preview the grid. Click
  or press **Enter** to apply a type, or press **Esc** to keep the current
  one. Select **Favorites** to show your banks in the same list. Click a
  character to load its row into the strip. Use the arrows to browse rows.
- Click a strip **character** to place it at the cursor, or press its
  function key with the canvas focused.
- Right-click a character in the picker to add it to **Favorites**.
  Right-click it there to remove it.

Click for foreground (**fg.**, the character), right-click or **Ctrl+click**
for background (**bg.**). When idle, press **Esc**, choose with the arrow
keys and press **Enter**.

ANSI stores 16 foregrounds and eight backgrounds. For ordinary characters
and background **Colorize**, bright background selections (8–15) set
the corresponding dark colour plus blink.

## Drawing tools

Choose a tool on the left, then set its options in the top bar.

- **Draw:** Click or drag to paint with the chosen character. Increase
  brush width for broader strokes.
- **Line:** Drag between endpoints.
- **Rectangle:** Drag between opposite corners.
- **Ellipse:** Drag outwards from the centre.

Right-click **Rectangle** or **Ellipse** to switch between outline and
filled shapes. Release to finish a shape or press **Esc** mid-drag to cancel.

With any of these tools, choose **Half Block** in the top bar to paint
the upper or lower half of a cell. Left-click for foreground, right-click
for background. Half Block and Blocks can replace characters they cannot
reshape. To protect existing artwork, turn off **Allow Half Block and Blocks
to overwrite artwork** under **Settings → Tools**.

Choose **Blocks** in the toolbox for **Auto**, **Horizontal**, **Vertical**, or
**Triangles**. In **Horizontal** and **Triangles**, the pointer height sets
the thickness of the band.
In **Vertical**, the pointer's horizontal position sets the width of the band.
Use the arrows to choose the edge the paint grows from. In the horizontal
modes, enable **Half-width Steps** to work in one column at a time.
**Auto** chooses Horizontal or Vertical. For **Line**, it updates the choice
as you move the endpoint. **Freehand** keeps the direction of the first clear
movement. **Curve** uses Horizontal on shallow sections and Vertical on steep
ones. Auto reuses the arrow settings for each direction and applies
**Half-width Steps** only when drawing horizontally.
If two half steps need different heights that a Big5 glyph cannot represent,
Blocks uses their shared height on blank cells to keep the edge joined.
Choose **Freehand** to draw directly, or **Line** to drag from one endpoint
to the other and release to paint. With **Curve**, drag between the endpoints,
then drag the bend handle to shape the curve. Left- or right-click away from
the handle in the artwork, or press **Enter**, to keep the curve. Press **Esc**
to cancel a staged line or curve.
Choose **Triangles** to use triangle glyphs with split colours
where they fit a diagonal edge. On blank cells,
near-45° strokes snap to joined corners when **Half-width Steps** is off.
The hover preview shows the sharp glyph. If **Smooth ANSI art** is on,
the canvas also blends its edges with neighbouring blocks after painting.

Use **View → Drawing Grids** or **View → Open Reference Image…** for guides.
**Ctrl+Tab** toggles the reference. Neither appears in PNG exports.
**View → Show Preview** toggles the right-hand preview in this window
(**Ctrl+Alt+P**, **Ctrl+Option+P** on macOS).

Use **View → Display → PTT-style** to turn on both smoothing controls in
this window. PTT-style is checked whenever both controls are on.
**Smooth ANSI art** softens steps between matching blocks;
**Smooth text** softens glyph edges. Turn off ANSI art smoothing to inspect
the original block shapes. PNG exports follow the current display controls.
Saving ANSI preserves the artwork's cells and colours.

## Split colours

Split colour (雙色字) gives each half of a two-cell character its own
colours. To light a star from the left:

1. In **Draw**, choose **★**. Set the sidebar foreground to yellow and
   the background to blue.
2. Turn on **Split color**. Under **Right**, set **fg.** to red and
   **bg.** to blue.
3. Click the canvas. The star is yellow on the left and red on the right,
   with a continuous blue background.

The backgrounds can also differ. Turn off **Split color** to use the
sidebar colours throughout. One-cell characters always use those colours.
Split colour uses the eight normal backgrounds and adds no blink.
**Colorize** in split mode preserves existing blink.

To recolour one glyph in **Select/Text**, open **Split Colour Studio**
beside **Favorites**, or press **Ctrl+D** (**Cmd+D** on macOS). It opens
on the glyph you just placed; move the cursor to edit a different glyph.
If the current target cannot be edited, Studio uses the last selected
glyph or the first editable glyph in the piece and shows its location.
Click a preview or press **F1–F12** to choose a layout. Left- or right-click
a swatch to select it. Use the **arrow keys** to move between controls
and **Space** to activate the focused control. **Enter** applies the
colours and **Esc** cancels.

## Edit text and selections

Choose **Select/Text** and click to position the cursor. Type letters and
numbers or use the character strip. **Insert** toggles overwrite and insert
mode. When **Ins** appears, typing pushes text to the right.

**One character:** With no selection, press **Ctrl+C** at the cursor.
Move to the destination and press **Ctrl+V**. This overwrites immediately,
even in insert mode. Both halves, colours and blink travel together.
One Undo reverses the paste.

**A block:** Drag a rectangle. Press **M** to move or **C** to copy.
Use **Ctrl+C** or **Ctrl+X** to copy or cut to the clipboard, then
**Ctrl+V** to preview the paste. Use **Cmd** for clipboard shortcuts on
macOS. **Delete** clears a selected rectangle.

Position a floating block with the arrow keys. Use **Selection** to flip
it or choose how it covers existing artwork.

- **Enter** places the block and finishes.
- **S** (Stamp) places the block and keeps a copy floating. During a move,
  the first stamp clears the original location. Later stamps make copies.
- **Esc** cancels only the preview. It keeps any stamped move or copies.

If **Draw** is unavailable, finish or cancel the block and clear the selection.

## Colour tools

On the left:

- **Fill** follows adjoining areas of the same colour in spaces and
  supported rectangular blocks. Other characters stop the fill, even
  when their foreground and background match. Try a closed outline.
- **Eyedropper** samples a character and its colours. Click either half
  to pick up both sides of a split-colour character.

In the top bar with **Draw**, **Line**, **Rectangle** or **Ellipse**:

- **Colorize** changes colours without replacing characters. Select
  **fg.**, **bg.** or both. With **Split color** off, **Draw** can
  recolour one half. Shapes recolour whole characters they touch.
- **Replace** finds the exact sidebar background colour wherever you
  paint and replaces it with the foreground. Check bright-colour warnings:
  backgrounds support only the eight normal colours.
- **Blink** makes characters flash. Drag with the left button to add
  blink or the right to remove it. Each half can blink independently.

## Save, reopen and export

**Big5 ANSI (`.ans`)** is the only editable format. It preserves character
codes, colours and blink on each side. Reopening starts a new undo history.

- **File → Save** updates the current file or asks for a name. If another
  app changes the file, choose **Overwrite**, **Save As…**, or **Cancel**.
  If the file is missing but its original folder is still available, Save
  recreates it there.
- **File → Save As…** switches to the selected file after saving. If the name
  already exists, choose **Overwrite**, **Choose New Name…**, or **Cancel**.
  Use it after recovery of an incomplete Big5 character or if the original
  is a symbolic link or has external SAUCE metadata. The original
  keeps its metadata; the new file omits author details and comments.
- **File → Export PNG…** writes a still image to an unused filename.
  Place or cancel any floating block first. Blinking characters appear
  visible; selection outlines and guides are omitted. Keep the `.ans`
  file for editing.

New ANSI and PNG files require a drive that supports hard links.
ANSI input is limited to 5 MiB. **Edit → Set Canvas Size…** allows
up to 300 columns and 1,000 rows. Widths above 80 save intact but may wrap
in other viewers.

## Preferences

Under **Edit → Settings…**, enable **Show glyph preview borders** and choose
a border colour. Borders, favourites and custom banks stay on your computer.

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

See **Help → Keyboard Shortcuts** for illustrated shortcuts.

## Common questions

**Why are some characters blank?** The 151 **Private-use slots** show
only cell colours in LunaGlyph and PNGs. Place a slot, save as `.ans` and
open it in a viewer whose font assigns your glyph to that Big5 code.

**Can I use any character or font?** LunaGlyph uses Big5-UAO and bundled
fonts. Look in the picker for symbols you can’t type. Unsupported pasted
characters can become `?`. You can’t import fonts.

**Will my work look the same on PTT?** Fonts, character codes and line
widths vary by viewer. Live PTT posting remains unverified. Share a PNG
for a consistent still image.
