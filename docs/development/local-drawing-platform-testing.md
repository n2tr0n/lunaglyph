# Local drawing API release checks

Use a clean profile on an interactive desktop. Test the release build and
record **pass**, **fail** or **blocked** per platform.

- **Linux:** Launch the AppImage. From source, run `npm run test:local-drawing-api`.
- **Windows x64:** Build the source launcher with `npm run build:mcp-win`,
  then run `npm run test:local-drawing-api-win`. Run both PowerShell
  [smoke checks](../local-drawing-api.md#check-the-connection-without-an-mcp-client).
  Verify the installed launcher also works without Node or Zig and the
  portable app can share an open drawing.
- **macOS:** Native acceptance, originally planned after the Windows/Linux
  alpha, is pending. Test the executable inside the packaged `.app`, then
  repeat from source.

## Check each platform

1. Run the smoke script from the checkout root. Set the child’s `--cwd`
   outside the checkout. Include spaces in both working directory and app
   paths. Record cold `canvas_ms` (after spawn to first canvas response,
   excluding installation) and check both IDs.
2. Make an unsaved edit to a portrait. Open a second drawing and share both.
   Use **Copy connection settings** on the portrait without entering an ID.
   Only its dialog should show **Connected**. Verify `windowId` and canvas
   contents. On Linux and macOS, also check that `--mcp-attach` without an
   ID lists both names and opens no window.
3. Mask the hair and preview dark and bright blue mapped to matching greens.
   Apply once. Check the same blues outside the mask, purple, glyph bytes,
   blink and untargeted channels remain unchanged.
4. Close the dialog. Check the connection persists. Reopen via **Sharing**,
   choose **Stop sharing**, then use desktop Undo once. Only the recolour
   should revert. Verify the unsaved edit and second drawing remain intact.
5. Draw a new flat-colour portrait with compact runs. Compare `draw` calls
   with the reported baseline (1,062 stamps in 17 calls). Target at most
   three calls plus one recolour preview and one apply. Save ANSI, export
   PNG and reopen the `.ans` to verify both outputs.
