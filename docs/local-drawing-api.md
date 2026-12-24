# LunaGlyph local drawing API

LunaGlyph can run as a local MCP server. The client starts a visible editor over
stdio. You and the LLM edit the same drawing, with the same tools and undo
history. There is no network listener or sign-in. The app reads and writes local
files with your normal permissions.

**Platform status:** The shared-window workflow is tested on Linux. Windows
uses a bundled console launcher; native Windows verification is pending.
macOS uses the same setup as Linux, with native acceptance deferred until
after the Windows/Linux alpha.

## Connect

### Packaged release (recommended)

On Linux and macOS, configure your MCP client to launch the packaged
LunaGlyph executable over stdio with `--mcp` as its only argument. On macOS,
use the executable inside the `.app` bundle. For example, with the Linux
AppImage and a client that uses `mcpServers`:

```json
{
  "mcpServers": {
    "lunaglyph": {
      "command": "/absolute/path/to/LunaGlyph.AppImage",
      "args": ["--mcp"]
    }
  }
}
```

On Windows, the MCP client launches `resources\lunaglyph-mcp.exe`. Pass
`--mcp` and the absolute path to the LunaGlyph GUI executable:

```json
{
  "mcpServers": {
    "lunaglyph": {
      "command": "C:\\Apps\\LunaGlyph\\resources\\lunaglyph-mcp.exe",
      "args": ["--mcp", "C:\\Apps\\LunaGlyph\\LunaGlyph.exe"]
    }
  }
}
```

The Windows launcher uses a local pipe to connect to the editor. The
packaged release does not need a source checkout, `npm ci`, or a compiler.

### Source checkout

Run `npm ci` in the checkout to install dependencies. Use the absolute path to
`node_modules/.bin/electron` as the command and pass the checkout path before
`--mcp`:

```json
{
  "mcpServers": {
    "lunaglyph": {
      "command": "/home/me/src/lunaglyph/node_modules/.bin/electron",
      "args": ["/home/me/src/lunaglyph", "--mcp"]
    }
  }
}
```

On Windows, run `npm run build:mcp-win` with Zig on `PATH` to build the
console launcher. Set the client's command to the absolute path to
`dist\windows-mcp\lunaglyph-mcp.exe`; its arguments are `--mcp`, the full path
to `node_modules\electron\dist\electron.exe`, and the full checkout path.

Both methods require a graphical desktop session. Let the MCP client launch
LunaGlyph, then call `canvas` with `{}` to check the connection and identify the
window. Prefer absolute artwork paths; relative paths use the editor process’s
working directory.

### Check the connection without an MCP client

From a checkout, run the smoke command with the absolute executable path and
working directory. Give the app arguments after `--`:

```sh
node scripts/smoke-local-drawing.js --exe "/path/to/LunaGlyph.AppImage" --cwd "$PWD" -- --mcp
```

In Windows PowerShell, use one of these commands to check the installed or
source build:

```powershell
node scripts/smoke-local-drawing.js --exe 'C:\Apps\LunaGlyph\resources\lunaglyph-mcp.exe' --cwd 'C:\Users\me' -- --mcp 'C:\Apps\LunaGlyph\LunaGlyph.exe'
node scripts/smoke-local-drawing.js --exe 'C:\src\LunaGlyph\dist\windows-mcp\lunaglyph-mcp.exe' --cwd 'C:\Users\me' -- --mcp 'C:\src\LunaGlyph\node_modules\electron\dist\electron.exe' 'C:\src\LunaGlyph'
```

The command prints the session ID, window ID, canvas size, and time to the
first canvas read. It reports transport, editor readiness, and asset errors
separately. It closes a fresh test window after a successful check.

### Attach to an open window

Choose **File → Connect Drawing Client…** in the drawing you want to share.
In the dialog, choose **Copy connection settings** and use
the copied `command` and `args` for the `lunaglyph` entry in your MCP client.
The settings point to that drawing, even if other drawings are open. The
dialog shows **Waiting for a client** or **Connected**. Expand **Connection
details** if you need to see the **Session ID**.

**Close** dismisses the dialog and keeps sharing. Select **Sharing** in the
status bar or **File → Drawing Client…** to reopen it. **Stop sharing**
disconnects the client and keeps the drawing and undo history. Opening
another file or reverting in that window also stops sharing.

For a window originally created with `--mcp`, closing the client's stdin
leaves the window available. To reconnect to that exact window, pass
`--mcp-attach=<sessionId>` using the ID returned by `canvas`. On Windows,
pass it to `lunaglyph-mcp.exe`. On Linux or macOS, use the normal LunaGlyph
executable (keep the checkout argument when launching from source). Linux and
macOS also accept `--mcp-attach` without an ID when only one drawing is shared.
Only one client can be connected to a window at a time. Call `canvas` to confirm
the target before editing.

## Tools

### `canvas`

Call with `{}` for dimensions, cursor, selection, current brush and tool, grid,
reference image, document paths, unsaved state, undo/redo availability, and recent
input feedback. Supply `{x, y, width, height}` to include the glyphs in a rectangle of
up to 4,096 cells. Each unit contains its start position, Big5 bytes, display text,
and an `attrs` entry (`fg`, `bg`, `blink`) for each cell it spans. A read that
starts or ends on half of a two-cell glyph includes the whole glyph.

Coordinates are zero-based from the top left, with `x` in physical columns and
`y` increasing downward. One Big5 glyph occupies one or two cells. Use `bytes`
to preserve the exact Big5-UAO code; Unicode input follows the editor’s normal
mapping. Foreground indices are 0–15; stored background indices are 0–7, with
blink stored separately for each half. The typing palette accepts 0–15 for
background: 8–15 selects a dark background plus blink when the tool supports it.

### `draw`

Send `{actions: [...]}` with 1–64 ordered artwork actions. The completed edits
form one undo step. If an action fails or is refused, the tool returns its
zero-based `failedAt` index and the results up to that point. Earlier edits stay
in place and can be undone together. Actions:

| `type` | Fields and effect |
| --- | --- |
| `text` | `x`, `y`, `text`. Move the cursor and commit Unicode text using the current colours and insert/overwrite mode. |
| `gesture` | `points` (1–4,096 `{x,y}` records), optional `button` (`primary` or `secondary`), optional `shift` (boolean). Run a complete gesture with the active tool, from click to release. Includes Draw, Half Block, Line, Rectangle, Ellipse, Fill, Eyedropper, colour tools, and selection. A floating block is placed at the first point. For pixel-sensitive tools, add `pixelX` (0–9) and `pixelY` (0–19) within each cell; the defaults are 5 and 10. |
| `stampEncoded` | `x`, `y`, `bytes`, plus `fg` and `bg` or `attrs` (one `{fg,bg,blink?}` per cell). Stamp into empty cells. |
| `blockRuns` | `runs` (1–4,096 `{x,y,count,block,attrs}` records). Draw compact horizontal runs into empty cells. `count` is the number of two-cell glyphs; `attrs` is one `{fg,bg,blink?}` for both halves or an array with one entry per half. Use `preview: true` to validate without editing. Pass `allowApproximate: true` to use an approximate block. Returns run, glyph, and cell counts. An invalid run leaves the entire action unchanged. |
| `replace` | `x`, `y`, `bytes`. Replace a glyph with another of the same width. For colour replacement, use a gesture with Replace active. |
| `colors` | `x`, `y`, `target` (`whole`, `left`, `right`, `split`). Supply `fg` and/or `bg`, or for `split`, two `attrs` records with the desired colours. |
| `deleteText`, `backspaceText`, `enterText` | No additional fields. Apply the corresponding text-edit command. |
| `clearSelection`, `placePreview`, `stampPreview` | No additional fields. Clear a selection or place/stamp the floating block. |

### `editor`

Every call takes `action` plus the fields below. The native menu list from
`controls` shows which call corresponds to each editor menu item.
When you attach to a regular desktop document, `new`, `open`, and `revert`
are disabled for the client so it cannot replace the document you shared.

| Actions | Fields |
| --- | --- |
| `new`, `open`, `revert`, `close` | `new` accepts optional `columns` and `rows`; `open` requires an `.ans` `path`. Set `discard: true` only to replace or close unsaved work. |
| `save`, `saveAs` | `path` is required for Save As and for an unnamed drawing. To replace the current backing file with `save`, set `overwrite: true`. A changed external file is refused. Save As never replaces an existing file. |
| `exportPng`, `preview` | `exportPng` takes a new `.png` `path`; `preview` returns a PNG image in the MCP response. Place or cancel a floating block first. |
| `undo`, `redo` | No additional fields. The keys and menus in the desktop use the same history. |
| `drawingCapabilities` | Returns the active 16-colour palette, channel limits, and available `blockRuns` names. `exact` describes the shape; `inverted` means the requested foreground is stored as background, so it must be 0–7 and blink is unavailable. |
| `previewRecolor`, `applyRecolor` | Preview takes either `selection: true` or `mask` (1–4,096 horizontal `{x,y,length}` runs) and `replacements` such as `{"fg":{"1":2,"9":10}}`. Apply takes the returned `previewId`; preview again if the editor changed. Mappings read the original colours and apply only to the named channels and cells. Each half of a Big5 glyph can be targeted separately. Glyph bytes and blink stay unchanged. |
| `resizeCanvas`, `setEditMode`, `setTypingColors` | `columns` and `rows`; `mode` (`insert`/`overwrite`); `fg` and `bg`, respectively. |
| `moveCursor` | `type` inside the `to` record is `left`, `right`, `up`, `down`, `home`, `end`, or `point`; `point` also takes `x`, `y`. |
| `selectRectangle`, `selectAll`, `deselect`, `copySelection`, `cutSelection`, `clearSelection`, `beginCopyBlock`, `beginMoveBlock`, `beginPaste` | `selectRectangle` requires `anchor` and `focus` points (`{x,y}`). `copySelection` and `beginPaste` accept optional `cursorFallback: true` to match the desktop shortcuts: with no rectangle, copy the cell at the cursor or paste a cell copied this way in place. Other block commands take no fields. Copy, Cut, and Paste use the local clipboard. |
| `positionPreview`, `transformPreview`, `setPreviewPlacementMode`, `placePreview`, `stampPreview`, `centerPreview`, `cancelPreview` | `positionPreview` takes `x`, `y`; `transformPreview` takes `direction` (`x` or `y`); placement takes `mode` (`over`, `underneath`, `transparent`). The remaining actions take no fields. |
| `zoomIn`, `zoomOut`, `actualSize`, `setDrawingGrid` | The grid takes `presetId` (`4x2`, `6x3`, `8x4`, `12x6`, `16x8`, or `null` to hide). Zoom actions take no fields. |
| `referenceOpen`, `referenceVisible`, `referenceOpacity`, `increaseReferenceOpacity`, `decreaseReferenceOpacity` | `path` (PNG or JPEG), `shown` (boolean), `opacity` (0–100), or no fields for the incremental actions. |
| `showSettings`, `dismissInputFeedback`, `artistGuide`, `sourceCode`, `acknowledgements`, `keyboardShortcuts`, `about` | No additional fields. Settings opens the editor’s settings controls. Artist’s Guide and Source Code return a local path and a URL, respectively. |

### `controls`

Call with `{}` to list visible toolbar and dialog controls and the document’s
native menus. The results show labels, current values, and whether each control
is disabled. This is how to select tool modes, set brush width, change split
colours, browse and edit character banks, and operate pickers and settings.

Call with `{id, operation, value?}` using a returned control ID. `click` is the
default; `context` performs a right-click; `set` changes a field, selection, or
checkbox to `value`. List controls again after opening a popup or changing
tools, since controls may be replaced. For menus, use the returned `action` with
`editor` and supply any required arguments. Platform window-management roles
and developer tools are marked `desktopOnly`.

## Example

1. Call `canvas` with `{}` to confirm the open window. Call `editor` with
   `{"action":"drawingCapabilities"}` to check which blocks it supports.
2. In an empty area, call `draw` with
   `{"actions":[{"type":"blockRuns","runs":[{"x":2,"y":2,"count":4,"block":"full","attrs":{"fg":9,"bg":0}}]}]}`.
3. Call `editor` with
   `{"action":"previewRecolor","mask":[{"x":2,"y":2,"length":4}],"replacements":{"fg":{"9":10}}}`.
   Check `affectedCells`, then call `editor` with `{"action":"applyRecolor","previewId":1}`,
   using the actual ID from the preview. The other four cells stay blue.
4. Call `editor` with `{"action":"preview"}` to view the result, or use
   `exportPng` with a new `.png` path.

## Errors

Read `structuredContent` for `ok`, an `error.code` and `error.message` when
available, and any per-action diagnostics. `EDITOR_BUSY` means a gesture or
dialog owns the editor; finish it and retry. `UNSAVED_WORK`, `OVERWRITE_REQUIRED`,
and `EEXIST` ask for a save, a decision about replacement, or a different file
name. `UNKNOWN_CONTROL` means to list the current controls again. Read the
current canvas before retrying a failed batch; some earlier actions may have
succeeded.
