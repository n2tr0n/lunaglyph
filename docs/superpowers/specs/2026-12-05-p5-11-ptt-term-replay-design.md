# P5.11: Offline ptt-term replay design

**Status:** Design approved in chat. Implementation requires separate plan approval.

## Scope

Build an opt-in Linux/Xvfb test that captures what the pinned `ptt-term`
parser, terminal buffer, and Canvas renderer do with the existing
`uming-hk-129-review.ans` fixture. This file contains 129 Big5 byte pairs,
each used once with ordinary attributes and once with split colours. Read
it and the existing probes from the main checkout's `.local-corpus/`.

Full ANSI feature coverage, authentic corpus and edited-export comparisons,
desktop-client cross-checks, and live PTT posting are separate follow-ups.
This evidence does not close P5.11 or validate the editor's ANSI save path.

## Approaches

- **Selected: reuse the offline parser and Canvas probes.** Replay the whole
  file through upstream code and render the resulting grid in the same run.
  The old per-glyph visual probe is the starting point for the renderer setup.
- **Parser-only replay:** Useful for byte and cell diagnostics, but cannot
  tell whether the client draws ink, a placeholder, or a blank.
- **Full browser session with a local transport:** Exercises more of the
  client stack and adds transport setup. Defer that until a test needs it.

## Replay and evidence

- Verify the existing fixture's SHA-256. Feed the untouched byte stream,
  including CRLF and SGR between lead and trail bytes, through upstream
  revision `c782dff8a88449a6402e63a21b28c2db2b0e00d2` in Big5 mode on an
  80×24 PTT terminal. Observe byte offsets without replacing parser behavior.
- Record the terminal grid and account for all 258 expected instances by
  raw pair, source offsets, position, decoded identity, lead/trail flags,
  and each cell's attributes. Record mapping and placement differences
  or missing cells explicitly.
- Render the same grid with the pinned Canvas renderer and its default
  font stack. Save the screen PNG and per-instance pixel evidence.
  Render blank, literal `?`, and `中` controls separately so the fixture
  remains intact. A blank HK instance is an observation, not a harness failure.
  Report a placeholder resemblance as such; do not infer the actual Canvas
  face from CSS preferences or a DOM font probe.
- Two fresh runs with the same recorded inputs must produce identical
  normalized cell data and decoded pixels. Record the renderer, mapping,
  runtime, geometry, and font-environment identities. Keep source snapshots,
  corpus files, and full capture artifacts local and ignored.

See the [P5.11 backlog](../../final-polish.md#p511--big5-ansi-and-pttbbs-acceptance)
and [previous Canvas replay](../../architecture/p5-1b-glyph-coverage-research.md#ptt-term-visual-replay-of-the-remaining-151-pairs).
