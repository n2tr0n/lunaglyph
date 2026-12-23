# Local drawing API release checks

Run these checks on an interactive desktop, using a clean profile and the
actual release build. Record pass, fail, or blocked for each platform.

- **Linux:** Launch the AppImage. Also run `npm run test:local-drawing-api`
  from source.
- **Windows:** Run the packaged and source PowerShell commands in the
  [API guide](../local-drawing-api.md#check-the-connection-without-an-mcp-client).
  Check whether the GUI receives piped input. If `initialize` times out,
  record the transport failure before choosing or testing an alternative.
- **macOS — final P6 pass:** After Linux, Windows, and the other P6 work are
  complete, run this checklist during the single macOS hosting round. Launch
  the executable inside the packaged `.app`, then repeat from source.

For each platform:

1. Run the smoke command from outside the checkout. Use paths with spaces
   for the working directory and app location. Record `canvas_ms` from a
   cold launch, excluding installation.
2. In the desktop, open a portrait and make an unsaved edit. Open a second
   drawing and share both. Use **Copy connection settings** in the portrait
   dialog. Without entering an ID by hand, connect and check that only the
   portrait dialog shows **Connected**. Confirm the portrait's `windowId` and
   canvas contents before editing. Also verify an unspecified attach reports
   both names and opens no new window.
3. Preview a mask over the hair that changes dark and bright blue to the
   respective greens. Use an identically coloured background outside the
   mask. Apply the recolour once and verify the result in the same window:
   the background, purple, glyph bytes, blink, and untargeted channels stay
   unchanged.
4. Close the dialog and verify the client stays connected. Reopen it from the
   **Sharing** indicator and choose **Stop sharing**. Use desktop Undo once;
   only the recolour should revert. Confirm the earlier unsaved edit and the
   second drawing are intact.
5. Draw a fresh flat-colour portrait with compact runs. Record the number of
   `draw` calls, comparing with the reported baseline of 1,062 stamps in 17
   calls. Target at most three drawing calls, plus one preview and one apply
   for a recolour. Export PNG and reopen the editable ANSI file to verify the
   output.
