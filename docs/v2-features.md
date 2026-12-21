# LunaGlyph v2 feature backlog

This backlog tracks features deferred to v2. Each feature needs a separate design and implementation approval.

## P5.10 — Local agent MCP

- [ ] Let local agents perform editor operations through MCP using the same editing,
  history, save, and export rules as the UI. Big5 collaboration remains separate.

## P7 — Big5 collaboration

- [ ] Build Moebius-style collaboration with a server, shared live drawing, chat,
  and participant and cursor visibility. Validate that shared editing and history
  preserve Big5 byte identities and per-cell colours, including split colours.

## P8 — Solo browser drawer

- [ ] Build a single-user browser drawer in this repository, accessible through
  Google Sites. Use default settings and let artists draw, open and download
  editable Big5-UAO `.ans` files, and export PNG. Full desktop feature parity,
  collaboration, accounts, recent files, remembered settings, and session
  persistence are out of scope.
- [ ] Validate solo import, editing, download, reopen, PNG export, fixed-grid
  rendering, and browser resource licensing. Hosting and Google Sites delivery
  still need design.

## PTT compatibility

- [ ] Validate LunaGlyph’s Big5-UAO ANSI output in PTT, including layout,
  colours, and split-colour characters, before claiming compatibility.
