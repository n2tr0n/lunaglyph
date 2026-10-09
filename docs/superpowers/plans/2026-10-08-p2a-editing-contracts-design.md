# P2a — Editing contracts

Date: 2026-10-08
Status: Consolidated written design and the separate
[implementation plan](2026-10-08-p2a-editing-contracts-implementation.md) approved
by the user on 2026-10-08; sequential implementation with independent Sol review
was authorized. Pure-core implementation and automated matrix evidence are now
available. Final contract review found an overwrite residual-colour mismatch
against decisions 6/11 below; a scoped correction now has genuine regression RED,
independent SPEC/QUALITY PASS and fresh post-fix core/authentic evidence. Verified
core evidence is available. Subsequent whole-change review found two Important
defects: clone-unstable context admission and lost fallback annotations on clipping.
Both now have scoped corrections and genuine behavioral RED/GREEN evidence;
fresh public checks report 294 tests (293 pass, one optional skip), configured
headless checks 294/294 plus all authentic core fixtures. Independent whole-change
review and its scoped fix re-review are complete: SPEC/QUALITY PASS, with no
residual Critical/Important findings. Scoped user outcome acceptance explicitly
confirmed 2026-10-09; see the updated handoff. Original Task 4
behavioral RED provenance gap and isolated test-renderer CSP debt remain. See the
[evidence/acceptance handoff](2026-10-08-p2a-acceptance-handoff.md). No new core is
activated in the application; P2b–P2e remain outstanding.

## Intent and authority

Establish safe, predictable Big5-family editing rules before integrating typing,
selection/clipboard and IME. Preserve artist intent, even when an intentional row
shift discards edge content: Undo must restore the complete prior artwork.

Authority: [living specification](../../architecture/project-spec.md), AGENTS.md,
and [accepted scoped Linux P1 handoff](2026-10-07-p1c-acceptance-handoff.md).
Architecture research/corpus/converter observations inform invariants but do not
prove native BBS editing semantics. These are artist-editor choices, not terminal
emulation claims. Do not repeat acquisition or regenerate accepted baselines.

Git inspection: clean `p2a` at `a22c983`, P1c merged via PR #8. No commits or Git
actions are authorized for this work; user manages them. Recheck before execution.

## Existing implementation and integration boundary

- `app/big5/model.js` validates fixed cells and encoded owners/continuations;
  `unitAt` resolves either half to the owning unit and retains both attributes.
- `operations.js` supports placement into spaces, same-width replacement and
  explicit whole/half/split colours. It does not implement general text editing.
- `session.js` owns serialized commands, selection, resource identity, history
  and lifecycle. Existing navigation has whole-unit horizontal behavior but this
  does not settle vertical positioning or all boundary rules.
- `input.js` binds pointer selection/arrows/undo and skips composing key events;
  it is not a committed-text or IME implementation.
- Preserved upstream tools remain unloaded. Their raw-cell writes, CP437 and
  singleton history are references, not approved Big5 implementations.

Proposed P2a boundary: a pure, independently testable editing contract layer using
the current model and transactions. Centralize occupancy/row transformations;
do not scatter encoding exceptions through tools. Concrete exports/file layout
belong to the reviewed implementation plan, not illustrative APIs here.

## Confirmed user decisions

1. Ordinary cursor movement treats a two-cell character as one unit. Deliberate
   split-colour controls can still target either half.
2. Overwrite is the default; Insert is a separate mode.
3. Insert may push content off the right edge. A partially displaced two-cell
   character is removed whole; the remaining edge cell becomes a space. Undo
   restores lost units and attributes exactly.
4. Delete removes the current whole character; Backspace removes the previous
   whole character. Remaining content shifts left within that row and the right
   edge is filled with spaces. Neither operation joins adjacent rows.
5. Typed text uses the selected foreground/background. Shifted characters keep
   their original attributes, including independent split colours.
6. Overwriting a two-cell character with ASCII removes it whole, places ASCII at
   its start and leaves the other cell as a space with that cell's prior colours.
7. Unsupported newly typed/pasted text uses ASCII `?` with visible substitution
   feedback. Paste is one Undo action; prior artwork is restored exactly.
8. Direct typing of a two-cell character with only one remaining edge cell leaves
   artwork unchanged and reports that the character will not fit. This differs
   from intentionally clipping existing units displaced by Insert.
9. Enter moves to the start of the next existing row without inserting a row.
   Pasted line breaks do the same. Pasted content beyond the bottom is dropped
   with a warning, as part of the same single Undo action. No row-count change.
10. Left/Right stop at row boundaries. Up/Down aim for the same column and snap
    a continuation-cell destination to its owner's start. Home/End go to the
    first/last character start in the row, including space characters. Ordinary
    text cursor and deliberate half-colour target remain distinct.
11. Insert/Delete/Backspace fill exposed edge cells with spaces in selected
    colours. Overwrite removes whole overlapping characters; residual spaces
    outside the newly written character retain their previous per-cell colours.
12. Undo/Redo restore cursor and selection with artwork. A complete paste,
    including substitution and edge loss, is one history entry. Failure/no-op
    preserves the prior Undo/Redo history.
13. New typed/external Unicode text uses a consistent encoded identity from the
    active profile when multiple identities represent it. Existing artwork and
    internal encoded copy/paste retain exact original bytes, never normalized.

Decision 7 is an explicit, warned input policy, not silent normalization or an
import-repair rule. It does not authorize replacing malformed/unsupported source
bytes in existing documents or changing currently blocked imports.

## Proposed invariants and alternatives

Prefer unit-aware fixed-row transformations over independent byte/cell shifts:
byte shifts can orphan continuations; reflow across rows unexpectedly moves art.
Prefer the current independently testable core over activating upstream cursor/
clipboard singletons, which would introduce SBCS assumptions into supported paths.

- Retained units keep original encoded bytes, including Unicode aliases, and
  each cell's attributes. Only explicitly affected units/spaces may change.
- Every successful operation produces a valid complete grid with no orphaned
  halves or row-crossing glyphs. Reindex owners after shifting units.
- One committed edit has one complete transaction, including cursor/selection
  before/after and dropped edge units.
  No-op/failure leaves artwork, dirty state and redo unchanged.
- Existing raw source bytes/diagnostics and profile/rendering identities remain
  unchanged by ordinary edits. Editable reopen and continued editing remain valid.
- Internal encoded clipboard content must not be round-tripped through Unicode.
  External text conversion is distinct; detailed clipboard transport is P2c.
- Warned substitutions should identify affected input positions and originals;
  retain submitted original text in operation diagnostics rather than silently
  losing it. Warning presentation/persistence requires design before integration.

Undo of a text action restores previous artwork; it does not promise to turn
fallback `?` into a supported original glyph. Missing-font-glyph placeholders
must preserve supported encoded identity rather than rewrite it to `?`; that
mechanism is proposed and must not imply existing blocked glyph imports work.

## Detailed proposals in this consolidated revision

The following make the approved choices reproducible; review them before planning:

- Preserve a preferred physical column across consecutive vertical moves;
  horizontal moves, pointer placement and Home/End reset it. Ordinary pointer
  placement on either half resolves to owner; specialised colour targeting can
  keep its existing half coordinate.
- The text cursor is always at a character start, not an invented extra cell
  beyond the row. After writing at the edge, clamp to the last character start.
  Enter on the final row is a no-op with feedback; no scroll/reflow or row creation.
- For ambiguous new Unicode input, propose lexicographically smallest encoded
  byte sequence among exact matches in the active profile, not a system codec.
  This deterministic policy applies only to new external text, never to retained
  units/internal clipboard. Do not perform Unicode normalization.
- Keep original submitted text and substitution/truncation positions in the
  command result/transaction diagnostics. Feedback must not be silent; an
  artwork-only PNG does not include warnings. No new persistent project schema
  or durable undo-stack requirement is introduced by P2a.

## Later-slice design boundaries

P2a consumes explicitly encoded units, row-break actions and validated editing
context, rather than interpreting arbitrary browser events or clipboard MIME.
Its contract can describe new-input substitution, but Unicode conversion/input
UI belongs to P2b; clipboard transport/multiline parsing to P2c; IME composition
to P2d. Each of these must be designed and tested before being enabled.

Later designs must settle tabs, CR/LF handling, combining sequences/control input,
warning UI/lifetime and rendering-only missing-glyph placeholders. Do not invent
a glyph fallback implementation in P2a or relax existing blocked imports. P2c
must separately define selection expansion/move/overlap and cross-profile internal
clipboard handling; arbitrary half-character copying is not implicitly approved.

## Scope and validation gate

P2a proposes contracts/core tests only, not artist UI, system clipboard, live IME,
ANSI export, new mappings, font acquisition, schema redesign or cross-platform
release work. The implementation plan must identify which contracts P2a actually
implements; downstream UI work remains separately reviewed.

Test matrix: mixed ASCII/two-cell rows; all insertion/deletion/overwrite positions;
split attributes; final-column losses including partially shifted glyphs; both
width directions; alias retention; fallback warnings; invalid/no-op actions;
atomic multi-unit commits and exact Undo/Redo. Assert bytes/owners/per-cell attrs,
not just recognizable rendering. Add explicitly synthetic difficult cases without
claiming authentic malformed-source evidence.

Authentic supported examples B5-0021/B5-0012 and warning-bearing B5-0030 supplement
core tests. Check untouched rows, source warnings, editable save/reopen and PNG
identity through the existing profile/renderer path. Preserve all 31 accepted
corpus outcomes. Use `bash scripts/headless-run.sh` for any Electron verification;
never the desktop. Historical Close/modal stalls remain unexplained and block
acceptance on recurrence; no retries or weakened assertions establish a fix.

Next: user reviews this consolidated revision, including the detailed proposals.
Only afterward write/review a scoped implementation plan and
choose execution method. No implementation has started or been approved by the
existence of this draft.
