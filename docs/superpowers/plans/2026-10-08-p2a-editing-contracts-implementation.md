# P2a Editing Contracts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Execution method requires user selection. Resolve current model IDs; use Luna for narrow implementation and Sol for coordination/architectural review. No implementer may dispatch helpers.

**Goal:** Implement independently testable whole-character navigation, fixed-row editing and cursor-aware history without enabling new application UI commands.

**Architecture:** Add a pure editing layer beside the accepted model/operations, plus an editor-history adapter over the existing document history. Keep the current live session/controller/renderer untouched. Encoded batches and explicit row breaks exercise future typing/paste contracts; Unicode conversion, clipboard transport and IME remain later work.

**Tech Stack:** Existing CommonJS JavaScript, Node's test runner, existing Big5 model/history/project codec and Electron verification on authenticated Xvfb. No dependencies or upgrades.

**Spec:** `docs/superpowers/plans/2026-10-08-p2a-editing-contracts-design.md` (consolidated revision approved by the user).

## Global Constraints

- Git baseline inspected: clean `p2a` at `a22c983` before planning; now only roadmap/design documents changed. Recheck status/branch/log. Preserve unrelated work.
- Never stage, commit, push, reset or discard user changes. User manages Git; leave edits unstaged.
- Retained units keep original encoded bytes, including Unicode aliases, and each cell's attributes. Only explicitly affected units/spaces may change.
- Every successful operation produces a valid complete grid with no orphaned halves or row-crossing glyphs. Reindex owners after shifting units.
- Failure/no-op preserves artwork, dirty state and redo. One document edit has one complete transaction, including dropped edge units and cursor/selection before/after.
- Existing raw source bytes/diagnostics and profile/rendering identities remain unchanged by ordinary edits. No schema, profile, font, corpus or accepted-baseline regeneration.
- No live session/controller/input/menu integration, arbitrary Unicode parser, clipboard transport, IME, ANSI export, new mappings or packaging work in P2a.
- Unsupported new-input fallback is explicitly warned ASCII `?`, not a repair policy for malformed source or blocked imports. P2a consumes prepared encoded tokens; later adapters must supply original-input diagnostics.
- Historical Close/modal stalls remain unexplained. Any recurrence stops acceptance; no retry, weakened assertion or increased internal timeout establishes a fix.
- Use `bash scripts/headless-run.sh` for every Electron/subprocess check, mandatory local config, pinned software rendering, sequential execution and durable command/exit/completion evidence. No desktop display or package installation.

## Review Focus

1. Mutation/aliasing: mutable caller snapshots and token arrays must not mutate outputs or be frozen as a side effect (Tasks 1/3).
2. Partial loss: a two-cell unit displaced across the edge disappears whole; its exact split attributes return on Undo (Tasks 2/4).
3. No-op batches: cursor/diagnostic-only outcomes must not erase redo or create a dirty document (Tasks 3/4).
4. Edge versus next row: an overwide typed unit leaves the row unchanged; explicit batch breaks advance rows, not automatic wrap (Task 3).
5. Old contracts: existing place/replace/colour/session and project codecs keep their behavior; new helpers remain unloaded in the real application (Task 5).

## File and interface map

Create:
- `app/big5/edit-cursor.js`: editing snapshot validation, owner-aware cursor navigation.
- `app/big5/row-edit.js`: one-row insert/overwrite/delete transformations.
- `app/big5/text-edit.js`: atomic encoded command/batch planning and diagnostics.
- `app/big5/edit-history.js`: cursor-aware history adapter; existing `history.js` unchanged.
- `test/big5/edit-{cursor,row,text,history,integration}.test.js`: public synthetic contract tests.
- `test/big5/edit-helpers.js`: synthetic rows and editing contexts only; use existing profile/rendering helpers.
- `test/electron/edit-core-tests.js`: authentic core edit/render/storage verification in the existing renderer environment.
- `test/electron/edit-core-harness.js`: isolated renderer harness for the preceding module, using established runtime/bootstrap patterns without modifying application routing.

Modify documentation only as evidence accrues: approved design/status, living roadmap P2a status, final `docs/superpowers/plans/2026-10-08-p2a-acceptance-handoff.md`.

### Shared contracts (exact planned API)

`EditorSnapshot = {state, cursor:{x,y,preferredX}, selection:{x,y,half}}`.
`state` is the existing validated document. Cursor/selection x/y resolve to an
owner; preferredX is an integer in `[0, columns-1]`; half is 0 or 1 only when the
selected unit permits it. Selection is the existing single-unit/half target,
not a rectangular selection invented for P2c. Editing operates at cursor; navigation
sets selection to the ordinary cursor with half0. Ordinary write/delete results do likewise.

`createEditorSnapshot(state, {x=0,y=0}={}, profile)` clones/freezes caller data,
resolves pointer x to owner, sets preferredX to pointer column, selection half0.
`validateEditorSnapshot(snapshot, profile)` rejects malformed/non-owner cursors
or selections; never silently fixes malformed command/history data.
`moveCursor(snapshot, action, profile) -> EditorSnapshot`, with action
`{type:'left'|'right'|'up'|'down'|'home'|'end'|'point', x?, y?}`.

`editRow(state, {type:'overwrite'|'insert'|'delete', x,y,bytes?,fg,bg}, profile)
-> {state, removed}`. This is a pure planning helper, not a history commit.
`removed = [{x,y,bytes,attrs,reason:'overlap'|'delete'|'edge'}]` contains complete
old units only; it is transient diagnostic data, not persistent source rewriting.

`planTextEdit(snapshot, command, profile) -> EditResult`:
- Commands: `{type:'type',mode?,bytes,fg,bg}`, `{type:'paste',mode?,tokens,fg,bg,originalText?}`,
  `{type:'delete'|'backspace'|'enter',fg,bg}`; mode is exactly `'overwrite'|'insert'`,
  default `'overwrite'` when omitted. Validate supplied colours even for no-op actions.
- Tokens: `{bytes, original?, index?}` or `{break:true}`. Bytes must already be
  representable in the active profile. `original/index` together identify a warned
  fallback token and require bytes `[63]`, nonempty original string, nonnegative
  integer input index. Tokens with unsupported encoded bytes are invalid API input,
  never silently converted by the core. Unicode-to-byte conversion is P2b/P2c.
- Result: `{snapshot,transaction,diagnostics,originalText?}`; preserve supplied
  originalText string verbatim in transient result only. Transaction null when document
  identity unchanged, otherwise `{before:EditorSnapshot,after:EditorSnapshot}`.
- Diagnostics: `{code:'CHARACTER_WONT_FIT'|'ROW_END'|'BOTTOM_TRUNCATION'|'SUBSTITUTED_INPUT',
  tokenIndex?,original?,x,y}`. Results/snapshots/transactions/diagnostics deeply frozen.
- Invalid inputs throw coded errors using `util.fail`, never return partial edits.

`createEditHistory(initial, profile)` exposes `snapshot()`, `isDirty()`,
`canUndo()/canRedo()`, `commit(EditResult)`, `move(EditorSnapshot)`, `undo()/redo()`
and `markSaved(EditorSnapshot)`. `move` requires the same document identity; no
history entry. Saved/dirty identity is document-only. Commit validates before/after
against current state AND editing context. Stale/malformed transactions fail atomically.

## Task 1: Editing context and whole-character navigation

**Files:** Create edit-cursor.js, edit-cursor.test.js, edit-helpers.js.
**Interfaces:** Produce snapshot/validation/navigation API above; consume existing model/unitAt/profile/util.

- [ ] Add named failing tests `horizontal_steps_whole_units_without_wrap`, `vertical_keeps_preferred_column`, `pointer_home_end_resolve_owners`, `invalid_or_mutable_context_is_safe`.
  Use a 6-cell two-row fixture: first row ASCII at0, split pair at1–2, ASCII/spaces3–5; second row pair at0–1 and spaces2–5. Right from1 ->3, Left from3 ->1, Left0/Right5 remain; vertical target1 snaps0 while preferredX1 survives down/up. Home0, End owner of last cell (4 if pair4–5). Point at2 resolves1 and resets preferredX2. Assert selection half0 and unchanged document/source.
- [ ] Run `node --test test/big5/edit-cursor.test.js`; retain genuine RED, then implement exact API and run GREEN.
- [ ] Invalid dimensions/actions/coordinates/non-owner saved contexts throw; mutating caller state afterward cannot alter frozen result. Run public core and submit task review.

## Task 2: Fixed-row transformations

**Files:** Create row-edit.js and edit-row.test.js; extend synthetic helper only as needed.
**Interfaces:** Consume existing model and Task1 fixture conventions; produce editRow result above. Input x must be an owner; colours validate fg0–15/bg0–7.

- [ ] Write `insert_clips_whole_units_and_preserves_split_colors`, `overwrite_clears_whole_overlaps`, `delete_shifts_units_and_fills_brush_spaces`, `invalid_row_plan_does_not_mutate`.
  On width6 row ASCII0–3 + split pair4–5, insert ASCII at0: pair would shift5–6, remove whole pair, cell5 becomes brush-coloured space. All retained attrs/bytes exact; row1 untouched. Overwrite pair0–1 with ASCII65 leaves cell1 space with its old attrs. Write pair over ASCII plus the left half of an existing pair: old overlapped pair removed whole, uncovered right cell becomes space with previous attrs. Delete pair removes2 cells, shifts tail2 cells, appends2 brush spaces. Alias a451 must not become a2cc during shifts.
- [ ] Run `node --test test/big5/edit-row.test.js` RED; implement unit extraction/rebuild/reindexed owners; run GREEN plus Task1/public suite.
- [ ] Direct insert/overwrite of a pair at last column returns unchanged state (fit feedback owned by Task3), never clips the new pair. Validate every result with validateState. Capture complete removed units before clipping. Review independently.

## Task 3: Atomic encoded text/batch planning

**Files:** Create text-edit.js and edit-text.test.js.
**Interfaces:** Consume createEditorSnapshot/validateEditorSnapshot and editRow; produce EditResult above. Existing applyOperation remains unchanged.

- [ ] Write `typing_at_one_remaining_cell_is_nonmutating`, `paste_has_one_transaction_and_explicit_row_breaks`, `bottom_loss_and_substitution_are_reported`, `backspace_never_joins_rows`, `no_op_and_invalid_batches_are_atomic`.
  A pair typed at final column produces null transaction plus CHARACTER_WONT_FIT and unchanged cursor/state. Enter increments y/start0; final-row Enter no-op/BOTTOM_TRUNCATION. Backspace at0 no-op; otherwise deletes previous whole unit and places cursor at its start. Delete keeps cursor at original x resolved against new row.
- [ ] RED then implement. Paste validates ALL tokens/colours/context before transformation: invalid final token must not leave earlier mutations. One paste transaction captures original/final snapshot, not intermediate history entries.
- [ ] Track a local insertion position that may equal columns during batch processing (not an out-of-grid cursor). Without a break, subsequent tokens after row exhaustion are dropped with ROW_END; an overwide pair drops whole with CHARACTER_WONT_FIT. Explicit break moves to next existing row0; beyond bottom drop remaining tokens with BOTTOM_TRUNCATION. No automatic wrap. Final displayed cursor clamps to last cell's owner; reset preferredX to that owner. Single-token typing uses the same advancement/clamping rule.
- [ ] Selected colours apply to new bytes and exposed edge spaces; shifted split attributes stay exact. A prepared `{bytes:[63],original:'😀',index:0}` token generates SUBSTITUTED_INPUT carrying original; literal unannotated `[63]` does not. Keep originalText in the transient result only, never document schema. No UI warnings implied yet.
- [ ] Run Task1–3/public GREEN, include mutable/sparse/unknown-key/bad diagnostic token tests; identical cell bytes/attrs imply null transaction even if cursor advances. Review independently.

## Task 4: Cursor/selection-aware transaction history

**Files:** Create edit-history.js and edit-history.test.js; existing history.js not modified.
**Interfaces:** Consume Task3 EditResult and existing createHistory/stateIdentity. Maintain editor before/after metadata alongside base history only for commits that change the document.

- [ ] Add tests `undo_restores_edge_loss_bytes_attrs_and_context`, `paste_undo_is_one_entry`, `navigation_and_noop_keep_redo_and_saved_identity`, `stale_or_fabricated_transactions_reject`.
  Commit insert clipping split pair, move cursor, Undo returns exact original editor context and bytes/colours; Redo returns exact committed after snapshot. No-op paste/Enter/navigation after Undo retains Redo; a real edit clears it. markSaved older snapshot while current is newer leaves dirty; cursor-only move never dirties. Malformed after/before context/state mismatch cannot change either stack.
- [ ] RED -> implement adapter -> GREEN all new tests/public suite. Delegate document identity/checkpoint semantics to existing history; don't duplicate project codec or change live session history. Diagnostic-only/no-op results may update valid transient cursor but never append history. Unknown commands/invalid context fail before mutation. Review independently.

## Task 5: Authentic core/storage/render validation without UI activation

**Files:** Create edit-integration.test.js, edit-core-tests.js, edit-core-harness.js.
**Interfaces:** Use new core modules directly with existing import/profile-config/resource-bundle/project-codec/project-io/renderer APIs. Inspect existing renderer/authentic harnesses before writing the test harness; keep new core modules unloaded by normal main/document startup.

- [ ] Public synthetic integration tests: edit -> undo/redo -> existing project encode/decode exact bytes/attrs/source/resources -> continued editing; immutable render metadata and original source hash. Existing operations still reject general delete through old applyOperation (new API only).
- [ ] New isolated Electron harness follows existing renderer-harness runtime setup, temp userData and fatal-error/terminal exit conventions; run B5-0021, B5-0012, B5-0030 through current authentic loaders. Deterministically choose supported editable units in each snapshot; perform row shift/overwrite/one encoded batch through the core, Undo must equal original bytes/cells/attributes/source diagnostics. Save test projects only to agent-owned scratch, reopen/continue/Undo; compare decoded artwork-only PNG RGBA from original/restored state exactly. B5-0030 warning unchanged. No third-party fixture vendoring or assumed converter validity.
- [ ] Integration-only tests may already pass after Tasks1–4; do not manufacture RED. Any production correction needs its own genuine failing regression first. Run `timeout --kill-after=5s 240s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/edit-core-harness.js` with all3 named fixture markers and final `PASS: P2a authentic core contracts` plus exit0. Native stall -> stop, retain evidence.
- [ ] Public optional resource absence is a labelled skip only; mandatory local authentic harness must not skip. Verify normal routing cache does not load new editor modules via existing real UI checks plus scoped cache assertions in test harness, without altering production bootstrap. Review independently.

## Task 6: Final verification, reviewed handoff and acceptance boundary

**Files:** Update design/roadmap evidence status; create P2a acceptance handoff. No speculative product fixes.

- [ ] Run sequentially with individual terminal exits and saved logs: public `env -u MOEB5_LOCAL_CONFIG npm run test:big5`; `node --test test/headless-run.test.js`; configured `bash scripts/headless-run.sh npm run test:big5-all`; new authentic core harness; config-harness; startup-process-tests (headless prefix even Node spawns Electron); explicit expanded corpus verifier with accepted-p1a-v1 manifest; original `compare:big5`; existing original resource verifier; `git diff --check`. Use sufficiently sized tool orchestration deadline, not default120s for an entire matrix; preserve internal test deadlines.
- [ ] Recheck before-identities for all private originals/profiles/fonts/accepted PNGs and untouched source. No profile mutation, schema change, loss of current warnings, bootstrap activation or accepted31-outcome change. Inspect full diff and request independent whole-change review; retained mappings/lexical alias selection remains unchanged as P2a does not implement Unicode conversion.
- [ ] Record core contract acceptance evidence separately from P2b UI/typing, P2c clipboard/warning presentation and P2d IME. User reviews results/contracts; do not ask them to test a typing feature that remains unavailable. Full P2 and release readiness remain incomplete.
- [ ] Leave concise handoff with verified branch/log/status, test commands/resources/results, approved rules, remaining slices and risks. No staging/commits/push or execution-workspace deletion.

## Plan self-review and execution handoff

Coverage: approved cursor rules ->Task1; whole-unit row shifts/overlap/edge colours
->Task2; encoded actions/multiline/fallback diagnostic contract ->Task3; context
Undo/Redo/no-op/dirty ->Task4; source/resources/storage/render preservation ->Task5;
current application/corpus regression and honest acceptance ->Task6. All five
Review Focus items have named tests. Shared EditorSnapshot/EditResult interfaces
are defined once and consumed consistently. P2a intentionally does not implement
Unicode alias conversion, warning UI, missing-font placeholders or rectangular
selection; those stay in the specified later slices. Existing UI remains usable.

This plan awaits user review and execution-method selection. Recommend
subagent-driven execution: row clipping and cursor-aware history need separate
gates, because a small implementation mistake can silently damage artwork.
