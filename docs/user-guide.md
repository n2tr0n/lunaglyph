# LunaGlyph User Guide

## Getting started

Choose **File → New** to start a document or **File → Open…** to open a
Big5 ANSI file (`.ans`). To change the number of columns or rows, choose
**Edit → Set Canvas Size…**.

- **File → Save** saves your work as an editable `.ans` file.
- **File → Save As…** saves a copy and switches to that file.
- **File → Export PNG…** saves a still image for sharing. Keep the `.ans`
  file for further editing.

## The workspace

- **Left toolbox:** Select a tool to draw, type or edit.
- **Left colour palette:** Choose the character and background colours.
- **Top bar:** Set options for the current tool. The controls change when
  you switch tools.
- **Canvas:** Draw or type on a grid of cells. An English letter uses one
  cell. Most Big5 characters need two cells side by side.
- **Right preview:** See a smaller view of the document. Click in the
  preview to move to that part of the canvas.

## Drawing tools

Select a tool on the left:

- **Draw:** Click the character preview in the top bar to choose a
  character. Click once or drag to paint. Use **‹** and **›** in the top
  bar to adjust the brush width (1–9).
- **Line:** Drag from the start point to the end point.
- **Rectangle:** Drag from one corner to the opposite corner.
- **Ellipse:** Drag outwards from the centre.
- **Blocks:** Draw stepped edges with **Freehand**, **Line** or **Curve**.
  **Auto** chooses horizontal or vertical steps. Use **Triangles** for
  diagonal edges. For a curve, drag between the endpoints, then drag the
  handle to adjust the bend. Press **Enter** to finish or **Esc** to cancel.
- **Fill:** Click to recolour a connected area of matching colour. Fill
  works on spaces and rectangular blocks. Other characters stop the fill.
- **Eyedropper:** Click a character to pick up its shape and colours.

Right-click **Rectangle** or **Ellipse** in the toolbox to switch between
outlined and filled shapes.

With **Draw**, **Line**, **Rectangle** or **Ellipse**, select **Half Block**
in the top bar to paint the upper or lower half of a cell. The left mouse
button paints with the foreground colour and the right with the background.

**Half Block** and **Blocks** can overwrite existing characters. To protect
them, turn off **Allow Half Block and Blocks to overwrite artwork** under
**Edit → Settings… → Tools**.

## Characters and colours

### Choose a character

Select **Select/Text** and click the canvas to position the cursor.
Click **Chooser** in the top bar. Use **Type** to browse groups of
characters. Click a character to load its row into the top bar.

Click a character in that row or press its **F1–F12** key to place it at
the cursor. Clicking the key label opens the chooser again.

Right-click a character in the chooser to add it to or remove it from
your favourites. Click **Favorites** in the top bar or press **Ctrl+F** to
organise characters into named banks. Use **Ctrl+F1** through **Ctrl+F12**
to switch banks.

### Set colours

In the left palette, click a colour for the foreground (**fg.**, the
character itself). Right-click or **Ctrl+click** for the background
(**bg.**). ANSI supports eight background colours. Choosing a bright
background for ordinary text sets the darker colour and turns on blink.

With **Draw** or a shape tool, use the top bar to change existing artwork:

- **Colorize:** Change the foreground, background or both. **Draw** can
  recolour one half of a character. Shapes recolour whole characters.
- **Replace:** Where you paint, replace the colour selected as the
  background with the colour selected as the foreground.
- **Blink:** Drag with the left button to add blink or the right to remove it.

### Split colours

With **Draw**, **Line**, **Rectangle** or **Ellipse**, turn on **Split color**
to set each half of a two-cell character separately. Use the left palette
for the left half and **Right** in the top bar for the right half.
Drawing this way adds no blink. **Colorize** changes both halves and
preserves existing blink.

In **Select/Text**, click a character and open **Split Colour Studio** in
the top bar (**Ctrl+D**, or **Cmd+D** on macOS). Check the row and column
shown: Studio may select another character if the cursor is on a blank.
Choose a layout and colours. Press **Ctrl+R** (**Cmd+R** on macOS) to
reverse the foreground and background in the preview. Press **Enter** to
apply or **Esc** to cancel.

## Editing

With **Select/Text**, click to position the cursor and type. Use
**Edit → Toggle Insert Mode** to switch between overwriting characters
and pushing them to the right as you type.

Drag to select a rectangle. Press **Delete** to clear it, **M** to move
it or **C** to copy it. For clipboard operations, use **Cut**, **Copy**
and **Paste** in the **Edit** menu.

When a selection floats above the canvas, use the arrow keys to position it.
The **Selection** menu lets you flip it or change how it covers existing work.

- **Enter** places the selection.
- **S** stamps it and keeps a copy ready to place again.
- **Esc** cancels the preview. Stamped copies remain on the canvas.

Use **Edit → Undo** to reverse a change or **Edit → Redo** to restore it.

## View and settings

In the **View** menu:

- **Zoom In**, **Zoom Out** and **Actual Size** change the canvas scale.
- **Show Preview** shows or hides the right panel.
- **Drawing Grids** and **Open Reference Image…** add guides to the canvas.
  Guides stay out of PNG exports.
- **Display** controls smoothing for blocks and text. **PTT-style** enables
  both. Smoothing affects PNG exports and leaves the `.ans` file unchanged.

Open **Edit → Settings…** to change preview borders and tool
behaviour.

## Keyboard shortcuts

Open **Help → Keyboard Shortcuts** for the illustrated shortcut list.
