# LunaGlyph

LunaGlyph edits Taiwanese Big5-UAO ANSI art. Reuse existing editor commands so
desktop and MCP edits follow the same rules and share undo history.

## Drawing with MCP

Use the `lunaglyph` MCP server if it is already connected. Otherwise, configure
your MCP client to launch one of these commands over stdio:

- **Packaged release (recommended):** Use the absolute path to the LunaGlyph
  executable, such as `LunaGlyph.AppImage`, with `["--mcp"]` as arguments.
- **Source checkout:** Run `npm ci` in the checkout. Use the absolute path to
  `<repo>/node_modules/.bin/electron` with `["<repo>", "--mcp"]` as arguments.
  Replace `<repo>` with the absolute checkout path.

Call `canvas` with `{}` to confirm the target. On Unix, use **File → Connect
Drawing Client… → Copy connection settings** to work on an existing window.
Use `--mcp` for new artwork. Windows attach is unavailable; report connection
errors before editing. See the [local drawing API guide](docs/local-drawing-api.md)
for the smoke command, compact block drawing, and scoped recolour.

## Tests

- `npm run test:big5` — core editor tests.
- `npm run test:local-drawing-api` — Linux shared-window MCP test.
- [Headless testing](docs/development/headless-testing.md) — full suite and prerequisites.
