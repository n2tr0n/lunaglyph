# MoeB5ius P2b — Basic editing integration

Date: 2026-10-09
Status: Written design and separate implementation plan approved by the user.
Sequential implementation with independent Sol review gates authorized, using
the prepared `p2b` checkout. Authoritative documents moved here after Build mode
was enabled; no competing temporary authoritative copy remains.

## 1. Intent, authority and inspected state

Connect the accepted P2a editing contracts to a narrow, usable Linux editing
workflow: whole-character cursor movement, non-composition committed text,
Overwrite and separate Insert mode, Delete/Backspace, and complete
cursor/selection-aware undo/redo. Preserve existing editable save/reopen and
artwork-only PNG delivery. This is artist-editor behavior, not BBS emulation.

Read before design:

- `AGENTS.md`
- `docs/architecture/project-spec.md`
- `docs/superpowers/plans/2026-10-08-p2a-editing-contracts-design.md`
- `docs/superpowers/plans/2026-10-08-p2a-acceptance-handoff.md`
- Supporting Big5 research, PNG-first handoff, corpus/converter reports and
  accepted P1c handoff.

Inspected the four P2a editing modules, profile, model-facing operations, both
history layers, session/controller/input/panel, lifecycle/workflow tests and
headless wrapper. Existing live session history is document-only; its colour
controls resample the selected unit. Neither is the desired typing integration.

Read-only Git inspection found a clean `p2b`, tracking `origin/p2b`, at `473130b`
(P2a merge PR #10). Local `main` and `origin/main` pointed to the same commit.
This is an observation, not authorization for Git actions; recheck before work.
At design intake, P2a's retained handoff recorded user outcome acceptance as pending.
Before execution, the user explicitly clarified that they accepted the P2a handoff
and requested its record be updated. That scoped acceptance is now recorded in
the P2a handoff; it is not inferred from its merge or P2b approval.

## 2. Selected approach and boundaries

Use thin integration over P2a, not another editing engine:

- `session.js` owns one P2a editor snapshot/history and serialized commands.
- `moveCursor` owns ordinary cursor movement.
- `planTextEdit` owns text, Enter, Delete and Backspace planning; `editRow`
  remains the sole fixed-row transformation implementation.
- A small pure text adapter converts new Unicode input through the active profile.
- Controller/input/panel own browser-event routing, focus, mode and feedback.
- Existing Stamp/Replace/Apply operations join the same editor history through
  a thin complete-context transaction wrapper.

Rejected alternatives: parallel old/new histories can diverge; activating
upstream cursor/input singletons reintroduces SBCS assumptions. Do not duplicate
row transformations, clipping rules or history stacks in integration code.

Out of scope: clipboard transport, rectangular selections, selection expansion,
move/copy/paste tools, real IME, later drawing tools, ANSI export, mapping expansion,
font acquisition, project-schema redesign, unrelated retirement/refactoring and
cross-platform release validation.

## 3. Cursor and unit/half selection

The editor snapshot is P2a's `{state, cursor, selection}`. Preserve existing
public status fields and expose cursor/settings needed by the UI.

- Ordinary pointer placement uses `moveCursor` point behavior: either half resolves
  to the owner, ordinary selection has `half: 0`, and P2a records the physical
  pointer column as the preferred column.
- Left/Right treat two-cell characters as one unit and stop at row boundaries.
- Up/Down preserve preferred physical column and snap continuation destinations
  to their owners. Horizontal movement and Home/End reset preferred column.
- Home/End target first/last character starts, including spaces; there is no extra
  cursor cell beyond the row.
- Enter moves to column zero of the next existing row. Final-row Enter reports
  feedback without creating rows, joining rows, scrolling or reflowing artwork.
- Shift does not enable selection expansion.
- Deliberate colour targeting retains explicit unit/half or split targets, separate
  from ordinary pointer placement. P2a's selection is this existing context,
  not approval for rectangular selection.

Existing tests expecting an ordinary pointer click to retain half 1 need deliberate
replacement with whole-character assertions; explicit half-colour preservation
must retain independent coverage.

## 4. Typing colours and mode

Add a separate Typing foreground/background pair, initially foreground 7 and
background 0. It is independent of existing automatically sampled split-colour
controls. Retain it through movement, typing and undo/redo. It is a transient
editor setting, not artwork, history context or project metadata.

Newly typed two-cell characters receive that same pair on both cells. Shifted,
unaffected and retained units keep their exact bytes and independent per-cell
attributes. Existing explicit split-colour controls remain available and distinct.

Overwrite is default. An unmodified Insert key and a visible mode control toggle
Insert. Toggling does not mutate artwork or clear redo. Successful document
activation resets mode to Overwrite; failed/canceled activation preserves it.
History does not restore typing colours or mode.

Use P2a's approved overwrite/insert/delete semantics without amendments:

- Overwrite removes whole overlapping units; residual spaces outside new content
  retain their prior cell colours.
- Insert may discard right-edge content; a partially displaced two-cell unit is
  removed whole. Undo restores all lost content and attributes.
- A directly typed two-cell character with one edge cell remaining does not fit;
  preserve artwork/context and report feedback rather than wrapping.
- Delete removes the current unit; Backspace removes the previous unit in the same
  row. Remaining content shifts left and exposed edge spaces use typing colours.
  Neither operation joins rows.

## 5. Exact Unicode text adapter

Accept non-composition committed text only with artwork input focus. Support a
multi-character commit as one submitted action, not clipboard activation.

- Iterate Unicode scalars; printable ASCII maps to its exact single byte.
- Match other scalars exactly in the active profile. For duplicate identities,
  choose the lexicographically smallest encoded byte sequence among exact matches.
- Add an exact reverse-lookup interface to the profile without changing mapping
  definitions, picker order or fingerprints. Do not rely on the ten picker entries
  as the entire input repertoire or introduce a system codec.
- Never normalize Unicode, compose combining sequences or alter retained artwork.
- Unsupported scalars become annotated ASCII `?`. Combining marks and variation
  selectors are independently looked up/substituted, not silently discarded.
  Unpaired surrogates become warned `?` as well.
- Retain the exact submitted string and scalar positions. Display positions are
  one-based; prepared-token provenance remains consistent with P2a's indexing.
- Reject a committed payload containing CR/LF, tabs or other control characters as
  a whole, visibly and without mutation. Do not interpret it as multiline input.
  Enter is a separate command; Tab retains focus navigation.
- Empty commits do not create history or alter artwork.

Single representable characters use P2a's typing command. Annotated substitutions
and multi-character commits use its prepared-token batch contract, currently named
`paste` internally. This internal reuse does not enable a public paste command,
clipboard MIME handling or multiline interpretation. P2a's batch edge/fit
diagnostics remain authoritative; do not invent wrapping or duplicate clipping.

One accepted commit produces at most one artwork Undo entry. Unsupported-input
substitution is explicit new-input policy, never source repair. A mapped character
that fails rendering fails atomically; it is not rewritten to `?`. No rendering-only
missing-glyph fallback or relaxation of blocked imports is introduced.

## 6. Browser input, focus and composition exclusion

Use a small off-screen text-input sink owned by the artwork surface, not an editable
artwork DOM. Canvas clicks focus it; toolbar controls/forms retain ordinary behavior.
The sink's browser layout never determines artwork width, occupancy or placement.

- One committed-input route supplies text. Printable keydown events are not a
  second insertion route.
- Keydown handles navigation, Enter, Delete, Backspace and Insert only, with
  existing menu-owned shortcut coordination retained.
- Treat the owned sink as artwork focus for menu undo/redo; do not exempt ordinary
  forms from existing focus guards.
- Track composition explicitly. Composition start/update/end, composing key events
  and composition-associated input, including trailing commit delivery, produce
  no artwork edits. Display that IME input is not enabled in P2b.
- Clear pending input on focus loss and successful document activation. Never replay
  pending content into another document or reinterpret composition-end text as typing.
- Paste, drop and browser replacement/autocorrection routes remain disabled rather
  than being accepted as ordinary text. Do not expose clipboard commands.

The implementation plan must specify and test the actual Electron event sequences
used to admit non-composition commits and quarantine composition-associated events.
Synthetic planner calls alone do not demonstrate that boundary. No real IME
support or Linux desktop IME validation is claimed by P2b.

## 7. Visible feedback and provenance

Add a separate non-modal input-warning area. Keep it distinct from operation errors
and the persistent existing source-warning list.

- Identify substitutions by original character, code point and one-based scalar
  position. Retain exact submitted text and diagnostics in transient session feedback.
- Explain character-fit/row-end failures and rejected control-containing payloads.
- Show composition exclusion feedback instead of silently accepting or dropping
  composition as ordinary typing.
- Warnings remain until explicit dismissal or successful document activation.
  Movement, Save, undo/redo and unrelated successful commands do not silently clear
  them. Preserve undismissed warnings when another warning is produced.
- Feedback describes submitted actions; it is not a promise that substituted
  originals exist in current artwork after undo.
- No persistent project schema, durable undo stack or PNG warning overlay is added.
  Source bytes/diagnostics are never replaced by input diagnostics.

## 8. Complete history and failure atomicity

Adopt `createEditHistory` as the single live history authority. It already wraps
document history and owns complete validated before/after editor contexts.

- Navigation and explicit context changes use its context-only movement path.
- Planned text results commit through P2a history without a second stack.
- Existing `applyOperation` results are wrapped with complete before/after editor
  snapshots. Preserve valid cursor/selection context after the operation; do not
  independently transform rows or duplicate history logic.
- Undo/redo restores exact artwork, cursor, preferred column and unit/half selection.
- Context-only movement, mode/settings changes and document no-ops do not create
  artwork entries or clear redo. P2a's approved context-only result behavior remains.
- Keep render-before-mutation. Add narrowly scoped read-only `peekUndo`/`peekRedo`
  editor-snapshot access to P2a history so targets can render before stack mutation.
- Render or validation failure preserves artwork, editor context, dirty state and
  both stacks. Do not mutate history and then attempt rollback after rendering.

Preserve P2a's clone-stable context validation; malformed caller context is rejected,
not silently snapped or repaired. Existing encoded aliases and per-cell split
attributes remain exact through edits, clipping, undo and redo.

## 9. Lifecycle, storage and resources

Keep existing serialized edit/lifecycle coordination, staged Open activation,
resource checks, blocked-project retention, Save/Close confirmation and main/renderer
completion handshakes. New editing must respect those gates, not bypass them.

Save writes the document state captured for that save. Mark that exact written
document as the saved checkpoint even when editing continues during asynchronous
I/O. Current context/settings are not mistaken for saved document identity.

`.mb5` retains its current document-only schema. Reopen preserves layout, encoded
identities, independent attributes, source retention/diagnostics and exact rendering
resources; cursor/history reset and editing may continue. PNG uses the same renderer
and contains artwork only, unaffected by UI warnings, selection, zoom or overlays.

Do not acquire resources, regenerate accepted baselines, normalize source bytes,
change profile/font/geometry/palette identities or silently support excluded imports.
Retain all 31 accepted corpus outcomes and the three existing exclusions.

## 10. Validation and evidence gates

Build genuine behavioral failing tests before implementation changes; retain
unmodified initial failure evidence. Plan tests across these boundaries:

1. Pure adapter/session: aliases, scalar conversion, no normalization, controls,
   substitutions/provenance, multi-unit atomic commits, both modes, typing colours,
   boundaries, preferred column, complete history context, no-op redo retention,
   invalid commands and render-failure atomicity.
2. Linux Electron: actual committed-input delivery and focus, whole-unit pointer
   placement/arrows/Home/End, Insert/Delete/Backspace, warning visibility/lifetime,
   composition quarantine, disabled clipboard/drop/replacement routes and exactly-once
   menu undo/redo. Ordinary form input must not edit artwork.
3. Authentic workflows: B5-0021, B5-0012 and warning-bearing B5-0030 through the
   production integration; combine basic edits with retained split-colour actions,
   complete undo/redo, save, genuine Close/reopen, continued editing and exact
   editor/PNG RGBA agreement. Assert untouched rows, source identity and resources.
4. Regression: preserve existing configuration/startup/lifecycle checks, accepted
   corpus outcomes/resources and legacy-route isolation. Deliberately replace obsolete
   typing-inactive/P2a-unloaded assertions with positive integration coverage; do not
   weaken unrelated isolation or preservation assertions.

Automated Electron verification must use `scripts/headless-run.sh`, persistent
user-owned Xvfb tooling (or the wrapper's preferred installed pair), authenticated
isolated display, mandatory local resources and pinned software rendering. Never
use the user's desktop display or change its configuration.

Run native checks sequentially with unchanged internal deadlines. Preserve complete
logs, exact argv/resource configuration, exit/signal/error, completion timestamps
and required PASS markers. The separate implementation plan must identify exact
commands, evidence locations and fresh versus expressly reused evidence.

Historical Close/modal stalls remain unresolved. Recurrence stops verification
and blocks acceptance: no retries, longer deadlines or weakened assertions.
Missing display/resources are prerequisite failures, not product passes.

## 11. Limitations and approval gates

- Retain P2a's initial Task 4 behavioral-RED provenance gap; later regressions do
  not manufacture retrospective proof.
- Retain isolated test-renderer CSP harness debt; do not turn P2b into an unrelated
  security cleanup or claim packaged CSP validation.
- No P2c/P2d/full P2 completion, real IME, Windows/macOS, public release, new
  malformed-source support, BBS fidelity or ANSI export claim.
- User approval covers the assembled P2b design, including separate typing colours,
  adapter/feedback rules, session/history integration and input/verification section.
- Review this written consolidation before producing the implementation plan.
  Review the plan separately and obtain execution-method approval before implementation.
- Plan mode authorizes no repository edits. Do not stage, commit, merge, push or
  discard changes; the user manages Git through VS Code.

## Design checklist

- [x] Inspect project context, contracts, Git and integration paths.
- [x] Reflect intent and constraints; discuss alternatives.
- [x] Resolve interaction questions and obtain section approvals.
- [x] Obtain assembled conversational design approval.
- [x] Write design in the expressly permitted temporary location.
- [x] Self-review for scope, consistency, placeholders and ambiguity.
- [x] User reviews and approves this written design.
- [x] Write and separately review the implementation plan.
- [x] User selects/approves execution method before implementation.
