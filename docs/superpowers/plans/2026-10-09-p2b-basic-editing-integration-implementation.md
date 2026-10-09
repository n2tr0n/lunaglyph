# MoeB5ius P2b Basic Editing Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan sequentially with independent Sol review gates. Steps use checkbox (`- [ ]`) syntax for tracking. Repository instructions prohibit staging/commits; leave changes unstaged for review.

**Goal:** Enable safe whole-character basic typing/editing through the production Big5 workspace while preserving complete history, source identity, editable storage and PNG output.

**Architecture:** Integrate the P2a cursor, text planner and editor history as the only editing/history authority. A pure Unicode adapter and focused browser input sink feed serialized session commands; existing Stamp/Replace/Apply receive complete-context wrappers. Render targets before committing any artwork/history mutation.

**Tech Stack:** Existing CommonJS JavaScript, Node test runner, Electron 28.0 / Chromium 120, existing canvas renderer, authenticated Xvfb. No dependency/version changes.

**Spec:** [Approved P2b design](2026-10-09-p2b-basic-editing-integration-design.md).

**Status:** Separately approved by the user, with sequential implementation and independent Sol review gates authorized in the prepared `p2b` checkout. Build mode enabled. No Git writes or resource acquisition authorized. P2a scoped outcome acceptance explicitly confirmed before execution.

## Global Constraints

- Preserve exact encoded identities, independent per-cell attributes, source bytes/diagnostics and accepted rendering resources.
- Never normalize Unicode, compose combining sequences or introduce a system codec.
- Unsupported new text uses annotated ASCII `?`; source content is never repaired.
- Typing foreground/background starts at `7/0`, separate from sampled split controls; preserve it across movement, typing and undo/redo.
- Overwrite is default; successful document activation resets mode to Overwrite; failed/canceled activation preserves mode.
- No clipboard, rectangular selection, real IME, later drawing tools, ANSI export, new mappings, project schema or dependency changes.
- Use P2a's row transformations and complete editor history, not duplicated transformations or parallel stacks.
- `.mb5` persists documents only; no new durable warnings/history/cursor/settings schema.
- Automated Electron checks use `scripts/headless-run.sh`, mandatory local resources and pinned software rendering; never the desktop. Native checks run sequentially.
- Stop on historical Close/modal stall recurrence. No retries, raised internal deadlines, weakened assertions or rebaselines.
- Retain P2a's initial behavioral-RED gap and isolated CSP harness debt as limitations.
- No staging, commits, merge, push, discard or alteration of user work. Recheck Git before execution.

## Review Focus

1. Composition-end followed by plain `insertText`, including after focus changes, must not leak into ordinary typing (Task 4).
2. A save in flight followed by typing must mark only the captured written document saved, leaving newer artwork dirty (Task 2).
3. Undo/redo rendering failure must not consume a history entry or change context (Tasks 1/2).
4. Resource activation must not reuse an old reverse mapping or replay queued input into another document (Tasks 2/4/5).
5. Multiple undismissed warnings and no-op substitutions must remain visible without changing redo or source diagnostics (Tasks 2/3/5).

## File Map and Dependencies

| File | Responsibility |
| --- | --- |
| `app/big5/profile.js` | Exact scalar-to-byte reverse lookup, preserving fingerprint. |
| `app/big5/text-input.js` (new) | Pure submitted-text validation and prepared-token conversion. |
| `app/big5/edit-history.js` | Read-only complete-snapshot history peeks. |
| `app/big5/session.js` | Unified editor history, commands, settings, feedback and lifecycle. |
| `app/big5/panel.js`, `app/css/big5.css` | Separate typing controls/mode and visible input warnings. |
| `app/big5/input.js`, `app/big5/controller.js` | Owned sink, committed-input routing, composition quarantine and focus/menu integration. |
| `test/big5/text-input.test.js`, `session-editing.test.js` (new) | Pure adapter/session behavioral coverage. |
| `test/big5/edit-history.test.js`, `session.test.js` | Peeks and preserved lifecycle/context contracts. |
| `test/electron/editing-harness.js`, `editing-tests.js` (new) | Production-page native input, focused event sequences and authentic continued editing. |
| Existing `test/electron/{session-tests,workflow-tests,window-tests,edit-core-harness}.js` | Deliberate activation/focus expectation changes; retain old guarantees. |
| `package.json` | Add editing script to configured full suite; no dependency changes. |
| P2b acceptance handoff and living spec | Evidence/limits only after verification. |

Tasks are sequential: 1 → 2 → 3 → 4 → 5 → 6. Each ends with focused verification and a review gate appropriate to the execution method selected later. No task is permission to broaden scope.

## Execution and Evidence Setup (at execution time, not during planning)

- [x] Recheck branch/status/log and read approved design/plan. User explicitly confirmed P2a acceptance before execution; not inferred from its merge.
- [x] Assess isolation through the worktree skill. User expressly chose the prepared clean `p2b` checkout; no branch/worktree changes.
- [x] Create ignored ledger `W=.superpowers/sdd/2026-10-09-p2b-basic-editing-integration-implementation/` (skill-resolved authoritative slug), with an exclusive-create evidence runner following retained P2a `evidence.js`. Preserve full stdout/stderr, argv, timestamps, status/signal/error and log SHA-256. Never overwrite a label.
- [x] Record pre-product inventories of private corpus/config/font/accepted resources, app/build and package identities, initial Git state and approved documentation changes. Classify expected source deviations individually; private resources must remain unchanged.
- [x] Verify mandatory original/expanded configs, accepted manifest, font and persistent Xvfb prerequisites read-only. All available; no install/acquisition/regeneration.
- [ ] Use `node W/evidence.js run LABEL COMMAND [ARG ...]` for every RED/GREEN/matrix command; shell orchestration timeout is 0. Native prefix is exactly `timeout --kill-after=5s 240s bash scripts/headless-run.sh` (H below). Keep existing 120-second harness deadlines.

### Task 1: Exact Unicode Adapter and Safe History Peeks

**Files:** Modify `app/big5/profile.js`, `app/big5/edit-history.js`, `test/big5/edit-history.test.js`; create `app/big5/text-input.js`, `test/big5/text-input.test.js`. Reuse `test/big5/{helpers,edit-helpers}.js`.

**Interfaces:**
- `profile.encodeExact(text: string) -> readonly number[] | null`: exactly one valid scalar; printable ASCII chooses its single byte, otherwise the bytewise-smallest exact pair. Invalid/multiple scalars return null; no normalization. Return detached/frozen bytes.
- `prepareTextInput(text: string, profile) -> {ok: true, originalText: string, tokens: Token[]} | {ok: false, originalText: string, diagnostics: InputDiagnostic[]}`. Each token is P2a `{bytes}` or `{bytes:[63], original, index}`; index is zero-based scalar position (a lone surrogate occupies one input position).
- `InputDiagnostic` is `{code:"CONTROL_INPUT_REJECTED", tokenIndex:number, original:string}`; return all control positions in submitted order. Non-string input throws `INVALID_TEXT_INPUT` before conversion; do not coerce caller values. Successful tokens are detached/frozen.
- Adapter rejects C0/C1 controls (`U+0000–001F`, `U+007F–009F`) anywhere before converting any part; report `CONTROL_INPUT_REJECTED` with `tokenIndex`/`original`. Unicode scalars outside these ranges use exact lookup or substitution, not new line-break interpretation. Empty text returns an empty successful batch.
- `createEditHistory(...).peekUndo()/peekRedo() -> EditorSnapshot`: immutable full target, or current snapshot when unavailable; never mutate stacks/context.

- [ ] **Write tests before implementation.** Pin these literal assertions:
  ```js
  assert.deepEqual(p.encodeExact("十"), [0xa2, 0xcc]);
  assert.deepEqual(p.encodeExact("A"), [65]);
  assert.deepEqual(prepareTextInput("A😀十", p).tokens,
    [{bytes:[65]}, {bytes:[63], original:"😀", index:1}, {bytes:[0xa2,0xcc]}]);
  assert.equal(prepareTextInput("A\r\nB", p).ok, false);
  assert.equal(prepareTextInput("A\tB", p).ok, false);
  ```
  Also assert reversed pair-definition order chooses the same bytes and fingerprint; retained `[0xa4,0x51]` identity stays unchanged. Test space, literal `?`, empty text, NUL/DEL/C1, combining mark, variation selector, decomposed versus composed spelling, lone high/low surrogates, non-string rejection, multiple ordered control positions and non-picker supported scalars. Peeks must preserve populated undo/redo stacks, dirty state and full context through navigation after an edit.
- [ ] **Run RED:** `node --test test/big5/text-input.test.js test/big5/edit-history.test.js`. Missing exports may occur initially; retain them, then demonstrate intended behavioral assertions fail against minimal API stubs before implementing conversion/peek behavior. Do not claim missing-module failures as behavioral RED.
- [ ] **Implement exact lookup/adapter/peeks.** Build reverse entries from all active mappings; no lexical locale ordering or mutable shared buffers. Keep profile normalized definition/fingerprint unchanged. Reuse P2a snapshot contexts for peeks.
- [ ] **Run GREEN:** same focused command, then `env -u MOEB5_LOCAL_CONFIG npm run test:big5`. Expected zero failures; the existing labelled optional authentic skip may remain in the public suite.
- [ ] **Review gate:** check exact mapping policy, scalar indexing, immutability, no fingerprint/schema change and unchanged P2a validation. Leave changes unstaged.

### Task 2: Unified Session Editing, Context and Lifecycle

**Files:** Modify `app/big5/session.js`, `test/big5/session.test.js`; create `test/big5/session-editing.test.js`.

**Consumes:** Task 1 adapter/peeks; P2a `createEditorSnapshot(state, point, profile)`, `moveCursor(snapshot, action, profile)`, `planTextEdit(snapshot, command, profile)`, `createEditHistory(initial, profile)`; existing `applyOperation`.

**Produces:** Keep current session public methods/status and add:
- Snapshot `cursor`, `typingColors:{fg,bg}`, `editMode:"overwrite"|"insert"`, `documentEpoch:number`, `inputFeedback:FeedbackRecord[]` alongside existing `state`/`selection`/paths/lifecycle/history flags.
- Commands `moveCursor:{action}`, `commitText:{text,documentEpoch}`, `deleteText`, `backspaceText`, `enterText`, `setTypingColors:{fg,bg}`, `setEditMode:{mode}`, `dismissInputFeedback`, `reportInputFeedback:{code}`.
- `reportInputFeedback` accepts only `IME_NOT_ENABLED` and `INPUT_ROUTE_DISABLED`, not arbitrary externally supplied diagnostics.
- `commitText` requires the matching activation epoch; stale commands fail `STALE_INPUT` before mutation. Settings are captured from ordered session state when an edit executes.
- Feedback record `{id,originalText?,diagnostics}` with monotonically increasing session id; diagnostics reuse P2a entries, Task 1 control diagnostics or `{code:"IME_NOT_ENABLED"|"INPUT_ROUTE_DISABLED"}`. Keep undismissed records; clear on dismissal/successful activation, never modify source diagnostics. Do not pass these extra codes into P2a history's restricted diagnostic validator; only its planner diagnostics belong in a history commit.
- All new commands run through the session's existing edit queue and busy/closed gates. Validate foreground 0–15, background 0–7 and exact mode strings before settings mutation; blocked sessions cannot type or change editing settings. Validate movement action records through P2a, not by repairing malformed positions.

- [ ] **Write session tests first:** activate synthetic 6×2 `.mb5` using existing I/O/test setup; point at continuation, move across mixed rows, verify preferred column, Home/End and final-row Enter. Preserve old explicit `select(x,y)` unit/half targeting; ordinary `moveCursor` point uses half 0. Legacy `navigate:{dx,dy}` remains as a validated compatibility translation to P2a movement, not old navigation arithmetic.
- [ ] **Add literal overwrite/history test:** at fixture owner 1, set typing fg6/bg3, commit `"A"`; cell1 becomes `[65]` fg6/bg3, cell2 becomes `[32]` fg4/bg1. Undo must equal the complete before editor snapshot and redo the complete recorded after even after intervening navigation. Repeat Insert edge loss, Delete/Backspace row-local shifts and independent split attrs.
- [ ] **Add failure/lifecycle tests:** injected render failure on edit/undo/redo leaves full editor snapshot and stacks untouched; no-op text/empty input/control rejection/settings/navigation preserves redo; whole committed batch is one Undo. Test save in flight + later typing, successful checkpoint after undo, blocked resource retention/recovery, failed/canceled activation preserving settings/feedback/context, successful activation increments epoch/resets mode/history/cursor, and stale input rejection. Use different active profiles to prove reverse lookup follows the activated resources. Typing colours remain session settings across activation.
- [ ] **Run behavioral RED:** `node --test test/big5/session-editing.test.js test/big5/session.test.js`; retain exact failure assertions before the session migration.
- [ ] **Integrate one history authority.** Initialize and activate complete editor snapshots; blocked documents may use profile-independent validation while unusable, then rebuild clean editor history after validated recovery. Keep snapshot compatibility by projecting document state from editor history. Point/navigation use `history.move`; no extra selection variable may drift independently of the editor snapshot.
- [ ] **Route text commands.** Single unannotated scalar uses `type`; annotated/multi-token input uses prepared `paste` privately; empty tokens do nothing. Enter/Delete/Backspace reuse P2a planner with ordered typing colours. Keep public clipboard/paste disallowed. Return diagnostics/originalText on results and append warning records even for document no-ops. Reject controls before planning. For existing operations, wrap state transactions in valid full snapshots: preserve each still-valid cursor/selection and preferred column; if a position becomes a continuation, resolve that position through P2a point movement and preserve a selected half only when it remains valid. Never transform cells or duplicate history. Single-character `type` cannot carry originalText into P2a, so attach it to the session command result outside the planner.
- [ ] **Stage renders before commit.** Use read-only peeks for undo/redo, render target, then mutate stack and publish. Validate wrapped results before display. Preserve existing queue/confirmation/source-path/resource-resolution gates; Save captures an editor snapshot for its document checkpoint without replacing current context after I/O.
- [ ] **Run GREEN:** focused session commands then `env -u MOEB5_LOCAL_CONFIG npm run test:big5`; all existing lifecycle guarantees remain. Review before UI activation.

### Task 3: Separate Typing Controls and Persistent Feedback UI

**Files:** Modify `app/big5/panel.js`, `app/css/big5.css`; create `test/electron/editing-harness.js`, `test/electron/editing-tests.js` initially for panel/session checks.

**Consumes:** Task 2 status/commands. **Produces:** DOM ids `big5-typing-fg`, `big5-typing-bg`, `big5-edit-mode`, `big5-input-warnings`, `big5-dismiss-input-warnings`; existing split/picker/source-warning ids remain.

- [ ] **Write production-page assertions:** typing controls initially 7/0 and Overwrite; movement/sample controls do not change them; chosen values survive text/history and update session settings without artwork mutation. Mode selection changes no artwork/redo. Warning text includes original/code-point/one-based position, remains through navigation/Save/undo/unrelated success, accumulates another warning, dismisses explicitly, and clears only on successful activation. Source warnings stay separate and unchanged. Render warning strings via `textContent`, including submitted `<script>`-like text, not HTML.
- [ ] **Create minimal native harness and run RED:** H `node_modules/.bin/electron test/electron/editing-harness.js --panel`. Use real production main/window/controller, mandatory wrapper config, `configureSoftwareRuntime(app)` before ready, unique retained scratch/userData, 120s watchdog, fatal renderer/process checks, main-owned completion flag and exact `PASS: P2b panel controls and feedback` marker. No isolated data-URL renderer or CSP cleanup.
- [ ] **Implement controls/feedback:** fg options 0–15, bg 0–7, mode choices Overwrite/Insert; dispatch ordered settings commands. Existing sampled controls continue governing explicit split/stamp/apply only. Display warnings in a scrollable non-modal area with `role="status"`/`aria-live="polite"`, accessible dismissal and exact provenance; do not overlay artwork. Disable editing/settings on blocked/closed sessions. Do not let panel refresh/focus silently clear warnings.
- [ ] **Run GREEN:** the same panel harness plus H `npm run test:big5-ui`; unchanged tests may need approved Task 4 activation adjustments before the aggregate becomes green—record that boundary explicitly rather than weakening assertions. Review panel behavior separately before input binding.

### Task 4: Committed Input Sink and Composition Quarantine

**Files:** Modify `app/big5/input.js`, `app/big5/controller.js`, `app/css/big5.css`, `test/electron/editing-tests.js`, `test/electron/editing-harness.js`, `test/electron/{session-tests,workflow-tests,window-tests,edit-core-harness}.js`.

**Consumes:** Task 2 commands/epoch, Task 3 UI. **Produces:** extend `bindInput({element,snapshot,command})` return from disposer function to `{dispose(), resetForDocument(), ownsFocus(target)}`; controller owns and calls it after successful activation. Keep `formFocused` for ordinary forms, with an explicit marked owned-sink exemption used by controller/input focus checks.

**Event contract:**
- Create `textarea#big5-text-input` with an owned marker, accessible label, spellcheck/autocorrect/autocomplete disabled; visually off-screen but focusable, not `display:none`. Canvas pointer dispatches P2a point then focuses it without scrolling.
- Printable keydown never dispatches text. Fresh non-composing printable keydown arms one commit for the current epoch; reject keyCode 229 and keys Dead/Process/Unidentified, and Ctrl/Meta/Alt shortcuts (Shift printable typing remains allowed). Navigation remains whole-unit even with Shift; Insert toggle requires no modifiers. Tab navigates focus.
- `beforeinput` authorizes only non-composing `insertText` with string data while the sink owns focus and the fresh-key arm is valid; consume text exactly once on `input`. For noncancelable routes, clear the sink without dispatching if not authorized. Do not mutate artwork from both events. Store submitted data/epoch for the matching input; clear the sink after delivery. Empty data is no-op.
- Compositionstart closes the arm and quarantines composition; update/end/data never arm or commit. Track composition-active separately from trailing-event quarantine: while active, even a key incorrectly marked non-composing cannot arm input. After end, suppress trailing plain `insertText`, even after blur/refocus, until a fresh eligible non-composing printable keydown. No timeout-based release or keydown229 shortcut.
- Focus loss/document activation clears pending data and closes the arm; delayed prior-document input cannot dispatch. A fresh typing key arms new non-composition input. Paste/drop/replacement input types never arm; prevent their native sink behavior where possible and report disabled-route feedback, leaving artwork/history unchanged.
- Native menu owns accelerator events it intercepts; keep the existing renderer fallback only for events actually delivered. Both routes must use the owned-sink focus exemption and pass exactly-once tests.

- [ ] **Write event-sequence tests before binding changes:** ordinary keydown+char+keyup inserts once; keydown alone does not; `insertText` without a fresh arm does not; a fresh eligible key plus `webContents.insertText("十")` delivers representable committed text once; a fresh key plus native multi-character insertion is one Undo. Assert focus target is the owned sink, while normal forms never edit artwork or invoke artwork undo.
- [ ] **Write quarantine cases:** composing keys; active composition with a falsely non-composing printable key; start→update→input→end→trailing plain beforeinput/input; end followed by keyCode229; blur/refocus and document activation during composition; cancel with empty end data; duplicate input without beforeinput; disallowed paste/drop/replacement; new legitimate key after composition unlocks exactly one normal commit. These are automated exclusions, not real IME acceptance.
- [ ] **Run RED:** H `node_modules/.bin/electron test/electron/editing-harness.js --input`. Retain actual native event trace (type/inputType/data/isComposing/key/keyCode/focus/epoch) on failures. Current Electron docs describe `webContents.insertText` as focused-element insertion and `sendInputEvent` keyDown/char/keyUp; verify pinned Electron 28 sequences directly. If its event ordering cannot satisfy this contract, stop for design review—do not silently permit extra event routes.
- [ ] **Implement sink/bindings and controller integration:** connect settings and session epoch, update outline/coordinates from cursor not deliberate half selection, use owned-focus exemption for `big5_form_focus` and menu handling. Dispose listeners on unload. Invoke reset only after successful activation, not failed Open or Save. Preserve existing IPC/bootstrap/lifecycle delivery chain.
- [ ] **Replace only obsolete tests:** production renderer now positively loads P2a cursor/text/history modules; main process still does not load editing modules. Preserve legacy SBCS module deny checks. Replace pointer half1 expectations with owner/half0; retain explicit right-half operation/history tests. Focus expectations target owned sink; document-only unarmed keydown remains inert. Existing native menu undo still proves exactly one action.
- [ ] **Run GREEN:** input harness, then H `npm run test:big5-ui`, H `node_modules/.bin/electron test/electron/edit-core-harness.js`, and public core. Require named focus/composition/disabled-route PASS markers and final input completion. Review native traces and no double dispatch before authentic workflows.

### Task 5: Authentic Production Editing/Storage/PNG Workflows

**Files:** Extend new `test/electron/editing-{harness,tests}.js`; modify `package.json` scripts only. Reuse existing authentic verification helpers read-only where suitable; never duplicate fixture assets.

**Produces:** `test:big5-editing` = `electron test/electron/editing-harness.js`; add it to `test:big5-all` after existing UI checks. Default harness runs panel/input/authentic stages, prints per-fixture and final completion markers, retains scratch and fails fast.

- [ ] **Write RED authentic assertions:** load B5-0021/B5-0012 with original resources and B5-0030 with its accepted expanded resources via normal production Open. Verify raw hashes/config/font identities first. Pointer at an actual two-cell unit, type ASCII in fg6/bg3, assert exact residual half attrs; Undo restores full before context/state. Insert a supported pair, verify shifted byte aliases/attrs/edge loss; Delete/Backspace, Enter and selected split Apply must join one history and restore complete recorded contexts. Include a substitution warning and an unchanged source-warning list for B5-0030.
- [ ] **Assert Save/reopen/PNG:** save to new scratch `.mb5`, perform genuine Close, reopen through main routing, compare exact saved document/resources, then type again/undo. Export PNG and compare complete decoded RGBA to actual production artwork canvases including tall/chunked B5-0030; warning/cursor/zoom overlays must not be present. Reopen resets history/cursor/mode but not document identity. Raw sources and accepted resources remain byte-identical.
- [ ] **Assert activation/stale input:** start composition/pending input in one file, activate another profile, dispatch trailing events and verify no new-document mutation; subsequent fresh representable typing uses new profile. Test failed/canceled activation retains current context/settings/undismissed feedback. Native typing tests use fresh-key arms; do not substitute session calls for all live input.
- [ ] **Run behavioral RED then minimal harness/script changes:** H `node_modules/.bin/electron test/electron/editing-harness.js --authentic`. Record which new assertions fail before their scoped integration corrections; if earlier tasks already satisfy them, retain first GREEN and do not invent RED provenance.
- [ ] **Run GREEN/default harness:** H `npm run test:big5-editing`. Require panel/input markers, three named fixture completion markers and `PASS: P2b basic editing integration`. Marker emission must follow all assertions, resource preservation and genuine Close completion, not merely window launch.
- [ ] **Review gate:** tests are literal against approved contracts, use production controller/input/history, do not introduce private assets/public hashes and do not alter accepted baselines or bypass Close stalls.

### Task 6: Fresh Verification, Independent Review and Handoff

**Files:** Create `docs/superpowers/plans/2026-10-09-p2b-acceptance-handoff.md`; update the living spec's P2b status/evidence only. Execution ledger/manifests remain ignored. Written design/plan move requires Build-mode permission.

- [ ] **Run the exact fresh matrix sequentially through the evidence runner:**

  | Label | Command (H = approved native prefix) | Required result |
  | --- | --- | --- |
  | public | `env -u MOEB5_LOCAL_CONFIG npm run test:big5` | Zero failures; only labelled optional local skip permitted. |
  | wrapper | `node --test test/headless-run.test.js` | All wrapper tests pass. |
  | all | `H npm run test:big5-all` | Configured core no skips/failures; all existing suite markers plus new editing markers. |
  | core-authentic | `H node_modules/.bin/electron test/electron/edit-core-harness.js` | P2a authentic core markers; updated positive renderer activation/main isolation. |
  | config | `H node_modules/.bin/electron test/electron/config-harness.js` | Native resource rejection/persistence markers and exit 0. |
  | startup | `H node test/electron/startup-process-tests.js` | All nine named startup cases and exit 0. |
  | corpus | `H npm run test:big5-corpus -- --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json` | 31 reviewed outcomes, 28 exact supported renders, unchanged three exclusions. |
  | compare | `H npm run compare:big5` | Both original accepted snapshots exact; converter differences remain diagnostics. |
  | resources | `node .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-verify-resources.js` | Original resource verifier passes without baseline freezing. |
  | whitespace | `git diff --check` | Exit 0; also explicitly check new untracked files for whitespace. |

- [ ] **Audit matrix:** record exact expanded argv, counts, all markers, log hashes, exits/signals and completion times; reject absent/truncated/incomplete evidence. Do not routinely rerun condensed tool output; logs are authoritative. Retain failed runs and scratch. No automatic retry on stall.
- [ ] **Verify preservation:** compare pre-execution inventories to after, classify only approved source/test/script/doc edits and newly generated diagnostic outputs. All originals/configs/font/accepted artifacts must be unchanged. No staging or user-work alteration.
- [ ] **Independent review:** obtain a fresh capable Sol reviewer through the execution method selected by the user; review complete diff against written design, five Review Focus cases, literal contract tests, event traces, lifecycle/dirty guarantees and evidence. Corrections require scoped behavioral RED/GREEN and affected fresh verification; do not call a review PASS with residual Critical/Important findings.
- [ ] **Write acceptance handoff:** distinguish fresh/reused results, review findings/resolutions, retained P2a debt, unresolved Close history and explicit user acceptance still pending. Supply a short manual Linux test guide for basic typing/navigation/modes/feedback/history/save/Close/reopen/PNG. Do not ask for real IME acceptance in P2b or claim full P2/cross-platform/BBS support.
- [ ] **Update living P2b row only after evidence exists;** report changed files, verification results and limitations. Leave everything unstaged for VS Code review.

## Plan Self-Review

- [x] Scope maps to approved design: adapter/history (1), session/settings/lifecycle (2), feedback/UI (3), input/composition exclusion (4), authentic storage/PNG (5), evidence/review/handoff (6).
- [x] Interfaces agree across tasks; private prepared `paste` never becomes a public clipboard route.
- [x] Five Review Focus cases have owning tests, including noncancelable/trailing composition input and asynchronous save.
- [x] Test-first requirements distinguish behavioral RED from missing modules and first-GREEN integration evidence; no retrospective provenance claims.
- [x] No commit instructions, resource acquisition, dependencies, schema changes or unrelated CSP fixes.
- [x] Native evidence matrix preserves wrapper/resources/software runtime, full exits/markers, sequential execution and stop-on-stall rule.
- [x] User separately reviews and approves this implementation plan.
- [x] User chooses and authorizes execution method; Build mode enabled for execution.
