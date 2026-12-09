# Big5 ANSI Canvas Size Round-Trip Implementation Plan

**Goal:** Save and reopen all current LunaGlyph canvas sizes as genuine Big5
ANSI, preserving dimensions, encoded cells, split colours, and blink.

**Architecture:** Retain the physical-row writer and importer. Use standard
SAUCE dimensions only when the complete rows alone cannot recover the size
under LunaGlyph's metadata-free canvas minimum. The PTT terminal stream and
the editable ANSI file have separate reading rules for the footer.

**Spec:** Approved design in chat, 2026-12-08. See the [first save
slice](../../development/ptt-term-replay.md#verify-an-edited-ansi-round-trip)
for existing behavior and verification.

## Constraints

- Keep the new-canvas default 80×23 and the existing limits of 200 columns,
  800 rows and 160,000 cells. 80 columns is guidance for 80-column viewers.
- Keep the packaged default resource requirement and new-path-only save
  semantics. Leave `.mb5` save and reopen available. Never alter originals.
- Do not add cursor control support, change ANSI character or colour semantics,
  or claim full-corpus, desktop-client, or live PTT acceptance.
- There are prior unstaged ANSI-save changes in `p5.11`; build on them and
  leave all changes unstaged. Do not commit, switch branches, or push.

## Steps

- [x] **Read and write dimensions.** In `app/big5/ansi-write.js` keep writing
  every cell with CRLF between rows and no final CRLF. Emit a SAUCE ANSI
  dimensions record only when width is below 80 or height is below 23. In
  `app/big5/import.js`, parse physical rows against the model limits. For files
  without metadata, use `max(80, widestRow)` and `max(23, physicalRows)`.
  With validated dimensions, use the declared size and reject content that
  exceeds it. Preserve the full original byte buffer and hash, including the
  footer, while passing only the artwork bytes through the existing ANSI
  parser. Put footer handling in `app/big5/ansi-sauce.js`; use the standard
  ANSI type, size, and little-endian dimension fields. Test bad sizes,
  malformed or conflicting footer boundaries, incomplete Big5 pairs,
  trailing spaces and blank rows, and an ordinary legacy short/ragged file.
- [x] **Use one ANSI source byte limit.** Define 3 MiB once and use it in
  `app/big5/import.js`, `session.js` and the source-byte integrity checks in
  `project.js`. In `test/big5/ansi-write.test.js`, round-trip 1×1, 40×10,
  80×23, wide/short, wide/tall, and 200×800 with alternating bright blinking
  foreground colours and a background. The maximum test must exceed the
  old 2 MiB limit and reopen with exact dimensions and cells. Also verify
  `.mb5` save/reopen retaining that source under the existing project-file
  cap, and rejection of input above 3 MiB.
- [x] **Warn without changing wide artwork.** In the `saveAnsi` path in
  `app/big5/controller.js`, report that a saved file wider than 80 columns
  may wrap in an 80-column BBS. Use the width of the saved snapshot even
  if another document is activated before feedback is shown. Verify the
  warning for wide artwork, no warning at 80 columns, cancellation, and
  original-byte preservation in the Electron harness.
- [x] **Verify application and PTT behavior.** Extend the headless ANSI save
  harness to cover normal open, edit, save, reopen, and continued editing of
  a real tall 80-column original and a wide canvas, plus a small file with
  dimensions metadata. Under the pinned replay pipeline, retain the original
  80-column regression, check tall artwork at an early checkpoint and EOF,
  and demonstrate the wide file wrapping in an 80-column viewport. For a
  metadata-bearing file, submit the validated artwork portion to the
  terminal; verify the saved footer is never interpreted as artwork by
  LunaGlyph. The pinned raw terminal parser treats a directly fed `SAUCE00`
  footer as text; no live posting behavior is implied.
- [ ] **Record evidence.** Run focused Big5 tests, configured PTT replay and
  the relevant headless Electron matrix, then `git diff --check`. Update
  `docs/development/ptt-term-replay.md` and the P5.11 backlog with the results
  and retain only local copies of corpus-based artifacts.
