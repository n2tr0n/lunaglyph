# LunaGlyph local drawing API

An MCP client can start LunaGlyph or attach to an open drawing. You and the
client share a visible window, tools and undo history. This requires a
graphical desktop. MCP uses stdio with no network listener or sign-in.

**Use a trusted client.** It can read and write local files with your
permissions. Even when attached to a desktop drawing, it can close the
window and discard unsaved edits with `close` and `discard: true`.

Shared-window editing has been tested on Linux. Native Windows and macOS
acceptance is pending.

## Connect

Use absolute paths. After connecting, call `canvas` with `{}` and confirm
the `sessionId` and `windowId` before editing. Relative artwork paths resolve
from the editor’s working directory.

### Packaged release (recommended)

**Linux and macOS:** Launch the AppImage or the executable inside the
`.app` bundle with `--mcp`. Example for clients using `mcpServers`:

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

**Installed Windows (x64):** Launch `resources\lunaglyph-mcp.exe` with
`--mcp` and the path to the GUI executable. The launcher uses a local pipe.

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

**Portable Windows:** Open the drawing and [copy its connection settings](#attach-to-an-open-window).
Packaged builds require no checkout, npm or compiler.

### Source checkout

Run `npm ci` in the checkout. On Linux and macOS, pass the checkout path
before `--mcp`:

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

On Windows, put Zig on `PATH` or set `ZIG` to its executable. Run
`npm run build:mcp-win` to build `dist\windows-mcp\lunaglyph-mcp.exe` (x64).
Launch it with `--mcp`, the path to `node_modules\electron\dist\electron.exe`
and the checkout path, in that order.

### Check the connection without an MCP client

Run from the checkout root. `--exe` and `--cwd` take absolute paths;
`--cwd` sets the child process’s working directory. App arguments follow `--`.

```sh
node scripts/smoke-local-drawing.js --exe "/path/to/LunaGlyph.AppImage" --cwd "$PWD" -- --mcp
```

Windows PowerShell (installed, then source):

```powershell
node scripts/smoke-local-drawing.js --exe 'C:\Apps\LunaGlyph\resources\lunaglyph-mcp.exe' --cwd 'C:\Users\me' -- --mcp 'C:\Apps\LunaGlyph\LunaGlyph.exe'
node scripts/smoke-local-drawing.js --exe 'C:\src\LunaGlyph\dist\windows-mcp\lunaglyph-mcp.exe' --cwd 'C:\Users\me' -- --mcp 'C:\src\LunaGlyph\node_modules\electron\dist\electron.exe' 'C:\src\LunaGlyph'
```

The check requires canvas dimensions. It prints them, the session and
window IDs (`unavailable` if absent), and `canvas_ms` from just after spawn
to the first canvas response. It closes fresh test windows and leaves
attached ones open. Errors identify transport, editor readiness or cleanup;
some missing-file messages are classified as asset errors.

### Attach to an open window

1. In the target drawing, choose **File → Connect Drawing Client… → Copy
   connection settings**. Use the copied `command` and `args` for your
   client’s `lunaglyph` entry. Each window accepts one client.
2. Check for **Waiting for a client** or **Connected**. Expand **Connection
   details** for the **Session ID**. Confirm the target with `canvas`.
3. **Close** dismisses the dialog. Reopen it via **Sharing** in the status
   bar or **File → Drawing Client…**. **Stop sharing** disconnects the client
   and keeps the drawing and undo history. Opening another file in that
   window or reverting also stops sharing.

Closing client stdin leaves a `--mcp` window available. Reconnect with
`--mcp-attach=<sessionId>` using the ID from `canvas`:

- **Windows:** Pass the attach argument alone to `lunaglyph-mcp.exe`.
- **Linux and macOS:** Use the same user and app profile. Launch LunaGlyph
  (or Electron with the checkout path). Supply custom profile arguments
  separately. With only one shared drawing, `--mcp-attach` alone suffices.

## Tools

### `canvas`

`{}` returns dimensions, cursor, selection, brush, tool, typing colours, edit
mode, grid, reference image state, paths, unsaved state, undo/redo availability
and recent input feedback.

`{x,y,width,height}` adds `units` for a nonempty rectangle of up to 4,096
cells. Each unit has a start position, `bytes`, `text` and one `attrs` entry
(`fg`, `bg`, `blink`) per cell. Reading either half includes the whole glyph.

- Coordinates start at `(0,0)` at top left. `x` counts physical columns;
  `y` increases downwards. Glyphs span one or two cells.
- Use `bytes` for exact Big5-UAO codes. Unicode uses the editor’s mapping.
- `fg`: 0–15. Stored `bg`: 0–7. Each half has separate blink. The typing
  palette also accepts backgrounds 8–15 for dark colours with blink where supported.

### `draw`

Send `{actions: [...]}` with 1–64 actions. Completed edits form one undo
step. Execution stops at the first failure or refusal, returning its
zero-based `failedAt` index and `results` through that action. Earlier
edits remain.

Before text edits, `stampEncoded`, `blockRuns`, `replace` or `colors`, use
`editor` action `deselect` to remove an active rectangle. Otherwise these
actions can return `RECTANGLE_ACTIVE`. **`clearSelection` erases the selected artwork.**

| `type` | Fields and effect |
| --- | --- |
| `text` | `x`, `y`, `text` (up to 16,384 UTF-16 code units). Moves the cursor and enters Unicode with current colours and insert/overwrite mode. Control characters are rejected. Use `enterText` to start the next row. |
| `gesture` | `points`: 1–4,096 `{x,y}` records, optionally with `pixelX` (0–9, default 5) and `pixelY` (0–19, default 10). Optional `button` (`primary` or `secondary`) and boolean `shift`. Runs a full gesture with Draw, Half Block, Line, Rectangle, Ellipse, Fill, Eyedropper, colour tools or selection. A floating block lands at the first point. |
| `stampEncoded` | `x`, `y`, `bytes`, plus `fg` and `bg` or `attrs` (one `{fg,bg,blink?}` per cell). Stamp into empty cells. |
| `blockRuns` | Deselect first. `runs`: 1–4,096 horizontal `{x,y,count,block,attrs}` records. `count` is in two-cell glyphs. Each target must be a standalone ASCII space (any colour). Supply one `{fg,bg,blink?}` for both halves or an array with one per half. `preview: true` validates without editing; `allowApproximate: true` permits approximate blocks. Returns run, glyph and cell counts. An invalid run cancels this entire action. |
| `replace` | `x`, `y`, `bytes`. Replace a glyph with another of the same width. For colour replacement, use a gesture with Replace active. |
| `colors` | `x`, `y`, `target`. Use `whole` for any character. `left`, `right` and `split` require a two-cell character. Supply `fg` and/or `bg`, or for `split`, two `attrs` records with the desired colours. |
| `deleteText`, `backspaceText`, `enterText` | No additional fields. Apply the corresponding text-edit command. |
| `clearSelection`, `placePreview`, `stampPreview` | No additional fields. Erase selected artwork or place/stamp the floating block. |

### `editor`

Supply `action` and the fields below. A client attached to a regular desktop
drawing cannot use `new`, `open` or `revert`. It can still use `close`.

| Actions | Fields |
| --- | --- |
| `new`, `open`, `revert`, `close` | `new` accepts optional `columns` and `rows`; `open` requires an `.ans` `path`. Set `discard: true` only to replace or close unsaved work. |
| `save`, `saveAs` | Supply a new `.ans` `path` for `saveAs` or if there is no `savePath`. To save edits over the current file, set `overwrite: true`. External changes prevent replacement. |
| `exportPng`, `preview` | `exportPng` takes a new `.png` `path`; `preview` returns a PNG image in the MCP response. Place or cancel a floating block first. |
| `undo`, `redo` | No fields. Shared desktop history. |
| `drawingCapabilities` | Returns the active 16-colour palette, channel limits, and available `blockRuns` names. `exact` describes the shape; `inverted` means the requested foreground is stored as background, so it must be 0–7 and blink is unavailable. |
| `previewRecolor`, `applyRecolor` | Preview with `selection: true` or `mask` (1–4,096 horizontal `{x,y,length}` runs in cells) and `replacements`, e.g. `{"fg":{"1":2,"9":10}}`. Mappings use original colours and affect only targeted channels and cells, including individual halves. Bytes and blink stay intact. Apply consumes the latest `previewId`. Preview again after edits. |
| `resizeCanvas`, `setEditMode`, `setTypingColors` | `columns` and `rows`; `mode` (`insert`/`overwrite`); `fg` and `bg`, respectively. |
| `moveCursor` | `type` inside the `to` record is `left`, `right`, `up`, `down`, `home`, `end`, or `point`; `point` also takes `x`, `y`. |
| `selectRectangle` | `anchor` and `focus` points (`{x,y}`). |
| `copySelection`, `beginPaste` | Optional `cursorFallback: true` matches desktop shortcuts: without a rectangle, copy the cursor character or directly paste a character copied this way. Copy, cut and paste use the local clipboard. |
| `selectAll`, `deselect`, `cutSelection`, `clearSelection`, `beginCopyBlock`, `beginMoveBlock` | No fields. `deselect` removes the selection and keeps the artwork. `clearSelection` erases the selected artwork. |
| `positionPreview`, `transformPreview`, `setPreviewPlacementMode` | Position: `x`, `y`. Transform: `direction` (`x` or `y`). Placement: `mode` (`over`, `underneath`, `transparent`). |
| `placePreview`, `stampPreview`, `centerPreview`, `cancelPreview` | No fields. |
| `zoomIn`, `zoomOut`, `actualSize`, `setDrawingGrid` | The grid takes `presetId` (`4x2`, `6x3`, `8x4`, `12x6`, `16x8`, or `null` to hide). Zoom actions take no fields. |
| `setArtworkDisplay` | Supply `option`: `pttStyle` enables both smoothing settings, `smoothAnsiArt` toggles ANSI art smoothing, and `smoothText` toggles text smoothing. This changes the display without editing the artwork. |
| `referenceOpen`, `referenceVisible`, `referenceOpacity`, `increaseReferenceOpacity`, `decreaseReferenceOpacity` | `path` (PNG or JPEG), `shown` (boolean), `opacity` (integer 0–100), or no fields for the incremental actions. |
| `showSettings`, `dismissInputFeedback`, `artistGuide`, `sourceCode`, `acknowledgements`, `keyboardShortcuts`, `about` | No additional fields. Settings opens the editor’s settings controls. `artistGuide` returns the local path to the User Guide. `sourceCode` returns a URL. |

### `controls`

`{}` lists exposed toolbar and dialog controls (labels, values and disabled
state) and native menus. Use it for tool modes, brush width, split colours,
character banks, pickers and settings. Sharing dialog controls are excluded.

Send `{id, operation, value?}` with a returned ID. `click` is the default;
`context` right-clicks; `set` assigns `value` to a field, selection or checkbox.
Refresh IDs after changing tools or opening popups.

For menus, pass the returned `action` and required fields to `editor`.
Skip `unmapped` and `desktopOnly` items, including sharing, Show Preview,
window management, developer tools and the Favorites Manager menu item.
To open Favorites Manager, use `controls` to click the toolbar’s Favorites button.

## Example

1. Confirm the window with `canvas` (`{}`). Check block support with
   `editor` (`{"action":"drawingCapabilities"}`).
2. In an empty area, call `draw`:
   `{"actions":[{"type":"blockRuns","runs":[{"x":2,"y":2,"count":4,"block":"full","attrs":{"fg":9,"bg":0}}]}]}`.
3. Preview with `editor`:
   `{"action":"previewRecolor","mask":[{"x":2,"y":2,"length":4}],"replacements":{"fg":{"9":10}}}`.
   Check `affectedCells`, then send `{"action":"applyRecolor","previewId":1}`
   to `editor`, substituting the returned ID. Four cells stay blue.
4. View with `editor` (`{"action":"preview"}`) or use `exportPng` with a new `.png` path.

## Errors

Keep each JSON-RPC line within 2,000,000 UTF-16 code units. Oversized
requests fail before execution. Schema errors return `INVALID_ARGUMENTS`
without `failedAt`. Keep at most 32 tool calls pending per connection.
Reusing a pending request ID or exceeding this limit returns JSON-RPC
error `-32000`.

Check `structuredContent` for `ok`, `error.code`, `error.message` and
per-action diagnostics where available. Read `canvas` before retrying a
partial batch.

- `EDITOR_BUSY`: Finish the gesture or dialog and retry.
- `UNSAVED_WORK`: Save first. `OVERWRITE_REQUIRED`: Confirm replacement.
- `EEXIST`: Choose a new filename. `UNKNOWN_CONTROL`: List controls again.
