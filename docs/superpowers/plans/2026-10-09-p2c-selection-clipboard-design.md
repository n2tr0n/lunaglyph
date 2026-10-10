# MoeB5ius P2c — Selection and clipboard design

Date: 2026-10-09
Status: Assembled design and separate implementation plan approved by the user;
sequential subagent-driven execution with independent Sol review authorized.
Build mode enabled; documented here before product implementation. No Git writes
authorized. These are provisional artist-editor rules to test, not BBS semantics.

## Intent and inspected state

Add usable rectangular selection and lossless block editing while preserving the
accepted P2b editing/history/save/reopen/PNG workflow. Read AGENTS.md, the living
project specification, Big5 architecture research, P2b acceptance handoff and
approved design/plan, PNG-first handoff, corpus/converter and byte-alias research.
Inspected upstream select/clipboard/cursor, active Big5 model/operations/cursor/
history/session/input/controller/panel, menu/main routing and headless/render tests.

Git intake and execution preflight: clean `p2c`, tracking `origin/p2c`, at
`b28ea04fb8b582e72cbe6e37e11c2df8973edf69`; main/origin/main at the same commit.
P2b was committed as b940d8f and merged through PR #11. Do not infer future Git
state from this observation. P2b automated/review/Linux user acceptance is recorded
in [its handoff](2026-10-09-p2b-acceptance-handoff.md), not re-established by Git.

## 1. Selection and interaction

- Mouse drag and Shift+arrows create/extend a terminal-cell rectangle; Select All
  selects the grid. Shift movement follows P2b whole-character cursor movement.
- Expand the entire rectangle repeatedly until neither vertical edge bisects a
  character on any selected row. Display the actual expanded extent. Recompute
  from requested endpoints so dragging back can shrink it.
- Rectangular selection is distinct from the existing unit/half colour target.
- Copy retains selection. Escape deselects. Delete clears selected content to
  spaces retaining each cell's colours, without row shifting.
- Typing, Backspace and Stamp/Replace/Apply-colour actions are disabled during
  rectangle/preview modes with guidance. Ordinary P2b behavior remains unchanged
  otherwise. Do not silently interpret typing as rectangle replacement.

## 2. Move, copy-block and paste

Each opens a single-placement floating preview. Pointer positions use physical
columns without owner snapping; arrows position by cells. Click/Enter places;
Escape restores pre-preview cursor/selection context. Reject out-of-grid placement
without clipping, wrapping or row creation; retain a cancelable/repositionable
invalid preview. Show incoming artwork and additional destination cells affected.

Replace whole destination characters touched by the block. Leftover cells outside
the block become spaces retaining their previous colours, consistent with P2b
overwrite. Move captures original content, then clears source and places
destination in one transaction, correctly handling overlap. Source spaces retain
cell colours. Placement selects the destination rectangle. Repeated stamping,
transparency, rotation and flipping are excluded.

## 3. Clipboard and identity

One Electron 28 clipboard write contains plain Unicode text (row separators and
spaces preserved) and an explicitly tagged/versioned HTML metadata envelope with
block dimensions, exact bytes, independent per-cell attributes and mapping-profile
identity. Electron 28's documented multi-format write supports text+HTML, not
arbitrary custom-format+text; do not assume newer ClipboardItem APIs or upgrade.

The pure decoder validates bounded payload/dimensions, structure, unit ownership,
bytes, attributes and destination-profile compatibility. No HTML execution,
arbitrary object merging or upstream untagged JSON acceptance. Valid internal data
preserves byte aliases and split attributes across windows. Recognized malformed/
incompatible metadata fails visibly with no silent text fallback. Ordinary external
HTML is ignored in favor of plain text. No source ANSI stream, file paths, fonts
or rendering resources travel with a block; destination rendering is authoritative.
Normal clipboard only; Linux primary-selection/middle-click and raw ANSI import
are excluded. Cross-window preservation requires native tests, not assumption.

Cut plans and renders the cleared result first, then writes/verifies clipboard
representations before committing artwork. Clipboard failure preserves artwork/
history. The OS clipboard is an external side effect, not undoable or guaranteed
rollbackable. Undo never rewinds clipboard contents.

## 4. External text

- LF/CRLF separate rows; preserve empty rows including a final empty row.
- Exact active-profile conversion, no normalization; unsupported scalars become
  warned `?` using P2b input policy and character/position provenance.
- Width is terminal-cell width. Shorter rows get spaces in captured Typing colours;
  padding overwrites destination content. Both halves of new text use that pair.
- Reject tabs, bare CR and other controls atomically. Empty text does nothing;
  overlarge rectangles fail without truncation.
- Show converted content and substitution feedback before placement. Insert mode
  does not shift rows for block placement. Clipboard changes after preview creation
  do not alter captured content.

## 5. History, failure and lifecycle

Extend existing editor-context validation/history with rectangular selection; no
parallel stack. Preview is transient session state outside committed artwork/history.
Cut, clear, move and placement each create at most one artwork entry. Undo/redo
restores exact bytes, attributes, cursor, preferred column and selection, including
overwritten/lost destination content. Selection movement, Copy, preview movement/
cancel and document no-ops do not dirty artwork or clear redo. Disable undo/redo
while previewing. Placement history is pre-preview context to placed-selection
context; redo does not reopen preview.

Validate/render before commit. Failure preserves artwork, editor context, dirty
checkpoint and stacks. Save/PNG operate on committed artwork only. Successful
Open/Revert/Close discards preview; failed/canceled lifecycle retains it. `.mb5`
stays document-only; reopen resets context/history as today. Typing settings,
clipboard and warnings remain outside history. Retain existing save-in-flight
checkpoint semantics and blocked/resource/lifecycle gates.

## 6. Architecture and validation

Recommended: pure Big5 selection/block/clipboard-codec modules integrated through
existing serialized session commands, with thin input/preview/panel/menu adapters.
Reuse workspace/renderer, not upstream single-byte selection singletons or text
planner's truncating batch semantics. Rejected alternatives: upstream activation
reintroduces byte assumptions; UI-owned transformations bypass validation/history.

Test first: cascading expansion and shrink/reverse/staggered rows; boundaries;
exact aliases and independent half fg/bg; overlapping moves and destination spill;
payload validation, cross-window round trips, text padding/conversion/unsupported
input and exactly-once shortcuts; complete history/no-op redo/failure/lifecycle;
authentic B5-0021/B5-0012/warning-bearing B5-0030 through save, genuine Close/reopen,
continued edit and exact artwork-only PNG agreement. Preserve supplemental tall
P2b coverage, source/resources and all 31 outcomes/28 renders/three exclusions.

Electron tests use scripts/headless-run.sh, isolated authenticated Xvfb, mandatory
local configurations and pinned software rendering. Run sequentially; keep exact
commands, logs, exit/signal, timestamps and hashes. Stop on stalls or functioning
headless timeouts, not retries/longer deadlines/weaker assertions/rebaselines.
Independent review and scoped Linux user acceptance remain separate gates.

## 7. Limits and carry-forward

Carry forward corpus/provenance/rights/mapping/font/reference-client/control/
malformed-input evidence gaps, existing CSP harness debt, P2a behavioral-RED gap,
unresolved historical Close/modal stall, and P2b hardening notes: adapter/control-
order/history-peek assertions, measured narrow-window separation, independent sixth
authentic-edit oracle and native Redo exactly-once evidence. P2c exercises the last
two where relevant without retrospectively changing P2b evidence. Retain typing-
versus-sampled-colour UI clarity follow-up; no confirmed colour-state defect exists.

No IME/P2d/full P2 completion, BBS/ANSI export, unrelated tools, new mappings/fonts,
project-schema redesign, cross-platform/public-release or Git-action authorization.

## Approval record

User accepted each selection, preview, placement, clipboard, external text,
interaction and lifetime section, then the assembled design (`looks good`). User
separately approved the implementation plan and recommended execution method,
switched to Build and explicitly requested both documents in the usual repository
location. No plan/design files were written while Plan-mode permission was absent.
