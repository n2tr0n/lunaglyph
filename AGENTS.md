# LunaGlyph

LunaGlyph edits Taiwanese Big5-UAO ANSI art. Reuse editor commands to keep
desktop and MCP editing rules and undo history in sync.

## Drawing with MCP

Reuse the connected `lunaglyph` server. For an open window, including
portable Windows, use **File → Connect Drawing Client… → Copy connection settings**.
For new artwork, configure stdio with absolute paths:

- **Packaged (preferred):** LunaGlyph with `["--mcp"]`. On installed Windows,
  use `resources/lunaglyph-mcp.exe` with `["--mcp", "<path to LunaGlyph.exe>"]`.
- **Source:** Run `npm ci`. Launch `<repo>/node_modules/.bin/electron` with
  `["<repo>", "--mcp"]`. On Windows, run `npm run build:mcp-win` and follow
  the [source setup](docs/local-drawing-api.md#source-checkout).

Call `canvas` with `{}` to confirm the target. Report connection errors
before editing. See the [API guide](docs/local-drawing-api.md) for smoke
checks, compact block drawing and scoped recolour.

## Release notes

When closing a feature or user-facing fix, add one short line under the
target version in [Release notes](docs/release-notes.md). Update an existing
line if it already covers the change, such as a line for security fixes.

## Tests

- `npm run test:big5` — core editor tests.
- `npm run test:local-drawing-api` — Linux shared-window MCP test.
- [Headless testing](docs/development/headless-testing.md) — full suite and prerequisites.
