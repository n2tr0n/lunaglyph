# LunaGlyph

LunaGlyph edits Taiwanese Big5-UAO ANSI art. Reuse existing editor commands so
desktop and MCP edits follow the same rules and share undo history.

## Drawing with MCP

Use the `lunaglyph` MCP server if it is already connected. Otherwise, configure
your MCP client to launch one of these commands over stdio:

- **Packaged release (recommended):** Use the absolute path to the LunaGlyph
  executable with `["--mcp"]`. On Windows, use `resources/lunaglyph-mcp.exe`
  with `["--mcp", "<absolute path to LunaGlyph.exe>"]`.
- **Source checkout:** Run `npm ci` in the checkout. Use the absolute path to
  `<repo>/node_modules/.bin/electron` with `["<repo>", "--mcp"]` as arguments.
  On Windows, build the launcher with `npm run build:mcp-win` and use the
  Windows source setup in the API guide.

Call `canvas` with `{}` to confirm the target. Use **File → Connect
Drawing Client… → Copy connection settings** to work on an existing window.
Use `--mcp` for new artwork. Report connection errors before editing.
See the [local drawing API guide](docs/local-drawing-api.md)
for the smoke command, compact block drawing, and scoped recolour.

## Tests

- `npm run test:big5` — core editor tests.
- `npm run test:local-drawing-api` — Linux shared-window MCP test.
- [Headless testing](docs/development/headless-testing.md) — full suite and prerequisites.
