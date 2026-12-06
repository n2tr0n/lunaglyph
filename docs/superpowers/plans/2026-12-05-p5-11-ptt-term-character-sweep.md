# P5.11 ptt-term Character Sweep Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans and keep changes unstaged.

**Goal:** Capture every mapped Big5-UAO byte pair in the pinned web client.

**Architecture:** Add a generated-page mode to the verified offline replay harness. Use the same parser, Canvas renderer, fixed settings and readback, and keep the reviewed UMing HK fixture path intact.

**Tech Stack:** Existing JavaScript, Electron and Xvfb harness.

**Spec:** Approved chat design: sweep every mapped pair (including aliases), retain raw bytes and report decoding and pixels separately. Use existing artwork for separate authentic comparisons.

## Global Constraints

- Verify the exact pinned upstream assets and run offline. Use fresh output directories and sequential Xvfb runs.
- Scope findings to the recorded Linux font environment. A visible tile is not proof of glyph shape or font attribution.
- No general ANSI coverage, full corpus comparison, desktop-client comparison, live posting, or changes to product save behavior.

## Review Focus

- No mapped table slot is discarded, aliased away, or lost at a page boundary. Any mapped slot outside Big5 pair syntax blocks the sweep with an explicit error.
- Byte offset, position, decoded identity and two-cell placement are checked independently of pixel appearance.
- Use matched-width replacement/missing-glyph controls. Exact pixel matches are suspicions, not glyph identification. A blank control must never label other blank tiles as placeholders.
- The report is published only after the last page, and an existing output path is an error.

### Task 1: Generate and verify the sweep

- [x] Add `test/ptt-term/replay-sweep.test.mjs` to test duplicate identities, lead/trail and page boundaries, raw bytes and visual result classification. Check the pinned table inventory in the real capture test.
- [x] Implement `sweepInventory(table)` and `makeSweepPage(entries)` in `test/ptt-term/replay-sweep.mjs`, and expose the existing `replayCases(bytes, upstream, expected)` logic from `replay-core.mjs`. Use up to 19 spaced pairs per row, with every other row blank.
- [x] Add `--sweep` to the existing harness; keep it exclusive with `--fixture`. Reuse the parser and Canvas; emit per-page `.ans`, cell grid and PNG, controls PNG and a final consolidated report. Commit no artifacts.
- [x] Run focused Node and Electron regressions, plus two full sweeps sequentially. Compare the reports and verify counts, decoded pixels, table digest, controls and runtime identity. Document the invocation and measurements; request independent Sol review.

## Evidence

- Ruling: use full blank separator rows. Without them, the renderer let
  neighboring glyphs spill into `A1 40` and some HK tiles. The new regression
  failed on `A1 40` before the fix. The configured suite then passed **10/10**,
  including exact blank/ink agreement with the ordinary HK fixture.
- Two runs at `/tmp/opencode/ptt-character-audit.z9Xrd7/` were byte-identical
  across all artifacts. Independently checked source byte pairs, flags and
  identities against the initialized upstream table.
- Final counts: 19,782 pairs, 19,316 distinct Unicode identities, 19,490
  visible, 292 blank, 0 decode discrepancies, 0 exact nonblank placeholder
  matches. Report SHA-256
  `850228d400f4673810bac2e10709f37c2a202f51afad509d088db6d9be093be3`.
- Configured existing Big5 core: 1,463 passed, one skip, no failures.
- Independent Sol review (requested medium; effective effort unknown)
  checked all guarded tiles and found no spill across a separator midpoint.
  The configured regression now rejects decode discrepancies and unexpected
  parser emissions. The U+FFFF placeholder control itself was blank; only
  the visible U+FFFD reference could detect a match in these runs.
