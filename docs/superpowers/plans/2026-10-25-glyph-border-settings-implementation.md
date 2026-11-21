# Glyph-Border Settings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Edit → Settings… with app-wide, remembered glyph-border visibility and full-colour selection, without changing artwork or unrelated UI outlines.

**Architecture:** A resource-independent renderer settings shell owns a local draft and picker. Main owns strict preference validation, queued atomic persistence, runtime revisions and broadcasts. Shared CSS properties control only existing bank/Fill glyph guides; settings never enter document/history/rendering state.

**Tech Stack:** Existing CommonJS JavaScript, Electron 28 / Chromium 120, DOM/CSS/canvas, node:test, existing JSON5 preference store and isolated-Xvfb harnesses. No new dependencies/assets or framework migration.

**Spec:** [Approved glyph-border settings design](2026-10-25-glyph-border-settings-design.md).

**Status:** User approved plan and Sol-led delegated execution; implementation in progress on existing branch `p5.1.a`, explicitly approved for in-place work.

**Latest approved 2026-10-27 menu refinement:** user accepted the current rectangular
field/horizontal gradient, then approved **Edit → Settings →** with checkbox
**Show glyph preview borders** and sibling item **Choose border color…**. Checkbox
saves/applies immediately; the colour-only dialog removes the visibility checkbox,
retaining Reset to default/Apply/Cancel. This supersedes earlier Settings… dialog
and Show borders copy in this plan. The early preview-feedback gate is satisfied;
Task4 includes this small picker cleanup alongside the menu integration. Saved
record, revision/conflict/failure safety and full verification remain required.

**2026-10-27 approved Task3 preview refinement:** replace the wheel with a rectangular
colour field and the plain brightness range with a visible black→selected colour→white
gradient range. This supersedes wheel/HSV-specific UI mechanics in Task3/global
constraints; local HSL/lightness supplies both endpoints while the persisted RGB
record, reviewed preference/client contracts and Task4/5 integration gates stay
unchanged. Retain keyboard equivalents and all reviewed draft/lifecycle safeguards.
The bounded refinement brief and evidence are in this plan's ignored ledger directory.

## Global Constraints

- Exact current UI copy: **Edit → Settings →**, **Show glyph preview borders**, **Choose border color…**, **Reset to default**, **Apply**, **Cancel**. Colour dialog title: **Choose border color**; no visibility checkbox inside it.
- Default: visible, opaque sRGB `#b0e8ff`. Reset changes only draft colour, not visibility.
- HSV wheel plus brightness slider, keyboard equivalents and six-digit hex input; no alpha or CSS colour expressions.
- Local colour draft preview only. Successful Apply persists, publishes and closes; Cancel/Escape discards. Failure retains the draft and committed settings. The menu visibility checkbox persists immediately with failure rollback to committed state.
- Apply across all open/new document windows and restart. Reject stale draft revisions rather than overwriting another window's commit.
- Affect existing native bank-strip and Fill Code glyph guides only; no chooser-grid guide additions. Leave swatches, focus/chosen markers, artwork outlines and exports unchanged.
- Retain 10×20/20×20 glyph pixels, 22px previews, Fill 48px height, other-tab heights, 14px/12px text baselines and 48px/24px field gaps.
- Settings works without valid rendering resources. No revival of legacy preferences/update_prefs, no unrelated settings or error-placement backlog implementation.
- Reuse the single preference transaction queue; preserve all unrelated keys and authoritative state after failed writes/authorization loss.
- Preserve user work. No staging, commits, pushes, global configuration edits or installations. Leave work unstaged.
- Electron checks use `scripts/headless-run.sh`, authenticated isolated Xvfb, pinned resources/software and existing stage bounds; Linux automation is not native/cross-platform acceptance.

## Review Focus

1. A stale startup read arrives after a committed update: never restore old guide settings (Task 2/4).
2. Another window saves while a dirty picker is open: preserve the draft and require explicit reload before retry (Task 2/3).
3. Black/grey or partially typed hex input: retain meaningful hue and text; never jump colour or silently save invalid input (Task 1/3).
4. Opening Settings during a held artwork gesture, or closing during Apply: do not finalize/cancel artwork through the settings command or publish an unauthorized late write (Task 4).
5. Missing resources and shared CSS selectors: keep Settings usable without recolouring swatches/focus markers or putting guides into PNGs (Task 3/4/5).

## Execution structure and file map

Current user-created HEAD is `d6c0791` (`fill_final`); recheck branch/status/log before execution. The new design document is the only pre-plan untracked file. Recheck rather than assume a commit/worktree exists. If execution needs isolation, use the worktree skill then; do not move user work or create commits to prepare it.

New focused modules:
- `app/big5/glyph-border-settings.js`: pure schema, defaults and HSV/hex conversion.
- `app/big5/glyph-border-client.js`: renderer committed-snapshot/revision coordination.
- `app/big5/glyph-border-picker.js`: local draft, accessible wheel/controls and sample lifetime.
- `app/big5/settings-shell.js`: modal lifetime, focus and transport wiring independent of resources.
- `app/big5-settings-ipc.js`: strict main-owned read/write/modal IPC and broadcasts.
- `app/css/big5-settings.css`: isolated settings/picker presentation.

Existing integration files:
- `app/big5/preference-store.js`, `app/prefs.js`: add narrow methods using the existing queue.
- `app/menu.js`, `app/moebius.js`: menu entry, sender authorization, modal/menu/close state.
- `app/big5/controller.js`, `app/big5/input.js`: boot-level settings shell, input gating and resource sample hookup.
- `app/css/big5.css`: separate bank/Fill glyph guide visibility/colour from other outline tokens.
- `package.json`: one focused settings test command, not replacement of existing aggregate stages.
- `docs/development/{artist-workflow,ui-style}.md`, `docs/final-polish.md`: current workflow and accurately scoped backlog status.

Tests created below live under existing `test/big5/` and `test/electron/`. Do not refactor the controller/session architecture beyond the specific settings hooks.

Documentation check: Context7 Electron security/IPC documentation confirms sender-frame validation and structured invoke replies. Its current docs are not a version upgrade instruction; retain the existing Electron 28 `ipcMain.handle` / `ipcRenderer.invoke` / `webContents.send` patterns and verify actual behavior in the pinned runtime.

### Task 1: Pure settings contract and colour conversion

**Owner:** Luna/medium, with scoped independent Sol review. No helpers.

**Files:** Create `app/big5/glyph-border-settings.js`; create `test/big5/glyph-border-settings.test.js`.

**Interfaces:**
- `DEFAULT_GLYPH_BORDERS = Object.freeze({version: 1, visible: true, color: "#b0e8ff"})`.
- `captureGlyphBorders(value) -> {version:1, visible:boolean, color:string}`: fresh strict captured record; reject unsupported version, accessors, symbol/extra keys, non-data objects and noncanonical colour with `GLYPH_BORDER_INVALID`.
- `readGlyphBorders(value) -> record`: default on missing/malformed/unsupported saved data; never mutate input or write.
- `normalizeHex(text) -> canonical string`: accept exactly six digits, optional `#`, either case; throw on other strings. Keep normalization at UI boundary; persisted/IPC records require canonical input.
- `hexToHsv(color, previousHue = 0) -> {h,s,v}` and `hsvToHex({h,s,v}) -> string`: finite hue degrees `[0,360)`, saturation/value `[0,1]`; round RGB to nearest integer. Achromatic conversion retains `previousHue`. Reject invalid numeric input rather than accepting NaN/Infinity.

- [ ] **1. Write RED tests:** defaults are fresh copies; valid data is captured; inherited/accessor/extra fields rejected; fallback doesn't modify saved objects. Assert `normalizeHex("B0E8FF") === "#b0e8ff"`, rejection of `red`, `#fff`, alpha, whitespace and unfinished values; primary/end-point HSV conversions and representative RGB round trips. Black/grey retain prior hue; HSV draft value/saturation remain separate from persisted RGB.
- [ ] **2. Run RED:** `node --test test/big5/glyph-border-settings.test.js`. Confirm the missing implementation fails as intended.

Minimum literal assertions for the pure contract:
```js
assert.deepEqual(readGlyphBorders(undefined), {version: 1, visible: true, color: "#b0e8ff"});
assert.equal(normalizeHex("B0E8FF"), "#b0e8ff");
assert.throws(() => normalizeHex("#fff"));
assert.equal(hsvToHex({h: 0, s: 1, v: 1}), "#ff0000");
assert.equal(hexToHsv("#000000", 240).h, 240);
```
- [ ] **3. Implement the interfaces** with pure functions only. No Electron/DOM imports, global preference state or picker rendering.
- [ ] **4. Run GREEN:** same focused command, then `env -u MOEB5_LOCAL_CONFIG npm run test:big5`. Record counts/failures; never weaken existing assertions.
- [ ] **5. Review and record:** compare against spec, run `git diff --check`; leave unstaged.

### Task 2: Durable app-wide settings and ordered IPC snapshots

**Owner:** Sol/medium (preference/IPC trust boundary). Independent Sol review.

**Files:** Modify `app/big5/preference-store.js`, `app/prefs.js`; create `app/big5-settings-ipc.js`, `app/big5/glyph-border-client.js`; create `test/big5/glyph-border-preferences.test.js`, `test/big5/settings-ipc.test.js`, `test/big5/glyph-border-client.test.js`.

**Interfaces:**
- Store: `readGlyphBorderSettings() -> {revision, settings}` and `rememberGlyphBorderSettings({expectedRevision, settings}, authorize = () => true) -> Promise<snapshot>`. Use Task 1 records. Persist only `big5_glyph_borders: settings`; runtime revision starts at 0 per store and increments after durable commit. Failed/no-op writes do not increment. Validate expected revision even for a no-op. The only writer remains the existing serialized transaction queue.
- Conflict: `GLYPH_BORDER_CONFLICT` with latest snapshot; save failures: `GLYPH_BORDER_SAVE_FAILED`; invalid/unauthorized cases retain explicit codes. Requests capture data before queuing. Return defensive copies, including conflict state.
- `registerBig5SettingsIPC({ipcMain, getDocument, listDocuments, read, remember, modalChanged})`: register once; exact channels `big5_settings_read` (`{id}`), `big5_settings_write` (`{id,expectedRevision,settings}`), and `big5_settings_modal` (`{id,open}`). Return structured `{ok:true,snapshot}` for reads/writes, `{ok:true}` for modal updates, or `{ok:false,error:{code,message},snapshot?}`.
- `big5_settings_changed`: broadcast latest snapshot after durable writes to live shell-ready document main frames. Isolate a disappearing recipient's send failure from a successful commit and other recipients.
- Authorize exact live document/window/main frame, not claimed IDs alone; reject close-requested/destroyed/replaced senders and recheck before commit. Main tracks an in-flight settings write before its first await so the OS-close guard cannot race it. Modal close is rejected while that write is pending. Do not expose arbitrary preference keys or payload paths.
- `createGlyphBorderClient({read,write,onChanged,publish}) -> {start(),snapshot(),apply(settings,expectedRevision),idle(),dispose()}`. Subscribe before initial read, retain only greater/equal consistent revisions, ignore stale read/write replies, publish only committed snapshots and preserve conflict errors. Dispose removes listener and suppresses late callbacks; it does not undo a durable commit.

- [ ] **1. Write RED persistence tests:** merge concurrent glyph, bank navigation, personal bank, config and legacy synchronous writes without dropping keys; fresh store reconstructs saved values; malformed saved record defaults without read-write. Inject create/write/rename faults and authorization revocation at async boundaries: disk/in-memory/revision unchanged and owned temporary cleanup attempted. Same-revision competing writes: one success, one conflict.
- [ ] **2. Write RED IPC/client tests:** foreign ID, subframe, null/stale frame, non-data/oversized/extra-key request, document replacement/close during write; failure does not broadcast. Burst writes publish ordered committed revisions; one closing receiver doesn't block another. Event-before-read/reply, disposal during read/apply and conflict-with-newer-event cannot roll back state. Modal state cannot be forged by another window or cleared during a pending write.
- [ ] **3. Run RED:** `node --test test/big5/glyph-border-preferences.test.js test/big5/settings-ipc.test.js test/big5/glyph-border-client.test.js`. Confirm named missing-contract failures.
- [ ] **4. Implement interfaces** using Task 1 schema, existing `dataRecord`-style strict capture and the existing preference transaction queue. Compare expected revision inside queued work; bump only after atomic commit. Keep main revision authoritative and separate from persisted schema version.
- [ ] **5. Run GREEN:** same focused command plus `node --test test/big5/bank-preferences.test.js test/big5/personal-bank-preferences.test.js test/big5/bank-ipc.test.js test/big5/personal-bank-ipc.test.js`; then public core suite. Review and record exact evidence.

### Task 3: Accessible local-draft colour picker and early artist feedback

**Owner:** Luna/medium for settled isolated UI; Sol reviews accessibility, lifecycle and spec. No helpers or controller/main edits in this task.

**Files:** Create `app/big5/glyph-border-picker.js`, `app/css/big5-settings.css`; create `test/electron/glyph-border-picker-tests.js`, `test/electron/glyph-border-picker-harness.js`.

**Interfaces:**
- `createGlyphBorderPicker({root, snapshot, apply, onApplied, onCancel, renderSample}) -> {update(snapshot), setSampleRenderer(renderSample), snapshot(), isPending(), cancel(), idle(), dispose()}`. `snapshot` is Task 2 shape. `apply(settings,expectedRevision)` uses Task 2 response; optional `renderSample({settings})` returns a native canvas or `{canvas}`, directly or asynchronously. The picker owns the sample's CSS guide visibility/colour without changing canvas pixels. This view never reads/writes disk, main IPC or artwork state directly.
- Maintain canonical valid draft plus raw hex text; local HSV retains hue/saturation through black, hue through grey. The wheel maps angle to hue (red at right, increasing clockwise) and radius to saturation, clamped to the circle; brightness doesn't change wheel position.
- Keyboard-equivalent labelled range controls: Hue 0–359 degrees, Saturation 0–100%, Brightness 0–100%; text shows current values. Preserve finer wheel precision internally until RGB quantization. Native ranges provide keyboard semantics; wheel dragging uses pointer capture with complete cancellation/disposal cleanup.
- Use exact copy from Global Constraints; hex field label **Hex colour**; conflict action **Reload current settings**. Wheel/sample don't steal arbitrary keyboard focus. Disabling guides preserves colour and keeps controls usable.
- Draft-only sample uses native rendered canvas when available; otherwise **Glyph preview unavailable**. No fallback artwork font. Generation-check async sample results. Apply validates, disables duplicate submit/dismissal until settled, calls `onApplied` only on success; failure remains open. Cancel never writes. Clean incoming snapshots refresh controls; dirty incoming snapshots preserve draft with conflict feedback; reload explicitly discards draft and adopts latest snapshot.

- [ ] **1. Write RED real-DOM tests:** defaults/copy, wheel edge/center/drag capture, keyboard hue/saturation/brightness and hex agreement, partial/invalid hex preservation and blocked Apply, black/grey restoration, hidden border with remembered colour, Reset changes only colour, cancellation without writes, successful/failed/pending Apply, clean update versus dirty conflict/reload, stale sample rejection/disposal.
- [ ] **2. Run RED:** `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/glyph-border-picker-harness.js`. Use a disposable local test window, not user's desktop/preferences. Confirm missing production view failures.
- [ ] **3. Implement view/CSS** using Task 1 conversion contracts and injected Task 2 snapshot/apply contract. No external package, assets or production-only test hooks.
- [ ] **4. Run GREEN:** same command; inspect keyboard and wheel against concrete RGB output, not mocked event counts. Save screenshots locally as supplemental evidence, not native acceptance.
- [ ] **5. Artist-feedback checkpoint:** present the isolated picker's concrete screenshot and controls for user feedback before full integration. If interactive feedback is needed, the harness supports a separately labelled `--interactive` manual mode that opens only its disposable picker window, runs no automated assertions and waits for the user to close it; user launches this themselves. Automated mode always retains its watchdog/Xvfb isolation. Record their response separately from automation; fix only in-scope feedback with RED/GREEN. This is the intentional early human-feedback gate, not an approval request after every coding task.

### Task 4: Production menu, resource-independent modal and glyph-guide wiring

**Owner:** Sol/medium (controller/input/window integration). Independent Sol review.

**Files:** Create `app/big5/settings-shell.js`; modify `app/menu.js`, `app/moebius.js`, `app/big5/controller.js`, `app/big5/input.js`, `app/css/big5.css`; create `test/electron/settings-tests.js`, `test/electron/settings-harness.js`. Add `test:big5-settings` in `package.json` as `electron test/electron/settings-harness.js`. Real input/modal coverage belongs in the Electron tests, not a fabricated existing input-contract test file.

Latest approved menu adaptation additionally modifies the four existing picker
files (`app/big5/glyph-border-picker.js`, `app/css/big5-settings.css`,
`test/electron/glyph-border-picker-tests.js`, `test/electron/glyph-border-picker-harness.js`)
to remove the visibility checkbox and use the exact new title. Retain visibility
in captured snapshots/Apply records and native sample styling; only the menu edits
it. Scope isolated-picker CSS to avoid changing the host application's body/font/
box-sizing/toolbar; move preview-window-only base styles into its test harness.
Task4 shell also exposes `setVisible(visible)` for resource-independent immediate
menu writes via the existing client. Strict native UI commands are
`{type:"showSettings"}` (open/focus colour dialog) and
`{type:"setGlyphBorderVisibility",visible:boolean}` (persist checkbox choice).
Publish authoritative settings/revision to main through a strict validated UI-state
notification if needed for menu synchronization; verify against main-owned stored
snapshot, not renderer-claimed arbitrary settings. All windows' checkbox states
must follow committed main authority, including initialization and write failures.

**Interfaces:**
- `createSettingsShell({document, client, canOpen, onModalState, focusArtwork, renderSample}) -> {open(),isOpen(),isPending(),setSampleRenderer(fn),close(),idle(),dispose()}`. Own one modal root with labelled dialog semantics, focus trap/restore and Task 3 picker. Create before resource configuration attempt; no dependency on resolved `controller.ready`. Subscribe/apply CSS at shell boot; failure to read preferences displays recoverable feedback, never destroys the setup chooser.
- `input.interactionBusy() -> boolean`: side-effect-free aggregate of active pointer selection/stroke/shape/fill/sample gestures, pending gesture work and active composition/quarantine. Do not change pointer ownership/cancel logic. Settings admission also checks pending document departure/replacement and existing chooser/manager/tool transition. A settled selection/placement preview is not an active gesture and must remain intact if Settings opens.
- `big5_command: {type:"showSettings"}` is a shell/UI command handled before `receive`/`handleCommand` calls that currently finish strokes or cancel shapes. Reject opening during active gestures/other modals rather than queuing it to an unrelated later state; repeated open focuses the existing settings dialog.
- Main `settingsOpen` and in-flight-write state update menu enablement. While open, disable artwork-changing and document-replacing menu actions but leave Settings, text-control clipboard editing, Help and normal close behavior accessible. OS close during Apply is prevented until the result; normal close discards an unsaved draft before existing document close/save prompts. New/Open/Revert queued before admission must prevent opening; new native artwork commands while modal is active must be rejected at ingress and dispatch, not replayed after dismissal.
- Aggregate settings modal state with existing `ordinaryFormFocused`, `big5_form_focus`, `nativeContext` and `artworkInputBlocked`; focus events cannot accidentally clear the modal lock. Guard controller `command()` as well as native/menu ingress; no bypass through old panel buttons, text/F-keys, picker-bank actions, clipboard or hidden artwork input. Do not expand the document session command vocabulary.
- Apply CSS properties `--big5-glyph-guide-color` and `--big5-glyph-guide-width` (1px/0px) plus a root enabled attribute. Use them only on the bank native-canvas guide and Fill Code canvas outline; leave Fill swatch `--big5-tool-guide-color`, chosen/focus markers and all artwork overlays untouched. New/rebuilt panels inherit root properties automatically. Settings sample uses local draft styling, not committed root overrides.
- Feed the shell a renderer after resources become available/replaced; retire old samples with generation checks. For a sample use bytes `[0xA2,0x62]` with two normal `{fg:7,bg:0}` halves only if supported by the active profile/renderer; otherwise report sample unavailable.

- [ ] **1. Write RED production tests:** actual Settings menu item opens/focuses one modal before/after successful resource initialization; invalid config still provides working controls. Real keyboard Tab/Shift+Tab/Escape and form Ctrl+C/V/A/Z do not mutate artwork or history; attempts via menu/panel/programmatic command ingress are blocked without later replay. Held selection/freehand/shape/fill/sample and composition reject Settings without settings-command-triggered finalization/cancellation. Close/pending Apply/refocus/activation races preserve state and authorization.
- [ ] **2. Write RED presentation tests:** native Select/shared-bank and Fill guides toggle and recolour on initial/rebuilt/new panels; default Reset returns `#b0e8ff`; swatches/chosen/focus/selection remain independent. Exact geometry/native pixels/baselines remain unchanged. Resource loss during pending sample cannot affect another document.
- [ ] **3. Run RED:** `timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-settings -- --config app/big5/data/default-config.json`. Confirm real missing menu/modal/style contract failures, not prerequisites.
- [ ] **4. Implement shell and narrow hooks** above; register Task 2 IPC in main and export Task 2 store methods from `prefs.js`. Keep shell alive across panel/resource replacement, dispose on unload; retain all current artwork lifecycle/history behavior.
- [ ] **5. Run GREEN:** same focused command, then `timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-settings` for wrapper-local full-UAO. Run Task 2 pure tests and existing configured/full-UAO Fill harnesses. Independently review trust boundaries before Task 5.

### Task 5: Multi-window/restart and authentic regression closeout

**Owner:** Sol/medium for shared verification and review coordination; batch settled documentation edits to Luna/low if delegated. Resolve exact available model IDs/variants before dispatch; no helper chains or Git writes.

**Files:** Create `test/electron/settings-process-tests.js`; extend `test/electron/settings-tests.js`, `test/electron/settings-harness.js`; update `docs/development/artist-workflow.md`, `docs/development/ui-style.md`, `docs/final-polish.md`; create `docs/superpowers/plans/2026-10-25-glyph-border-settings-execution.md`.

**Interfaces:** Process driver launches the real app against its own temporary user-data directory (set before requiring prefs), commits via real menu/UI/IPC, quits then launches a second genuine process with the same isolated storage. Never alter the user's real preferences. Process test CLI accepts `--config PATH` like existing bank tests; it launches `settings-harness.js --phase write|read --user-data PATH --config PATH`, with each child individually wrapped in `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron ...`. The harness supports only those explicit phase/user-data arguments in addition to normal full-run config selection. Test IPC helpers are strict, owned-window/main-frame-only and live only in test harnesses.

- [ ] **1. Write RED integration oracles:** two open windows, dirty concurrent dialogs, same-revision Apply conflict, explicit reload/reapply, new-window initial read racing commit, closing receiver during broadcast, pending write/OS close and real process restart. Assert both durable file contents and visible guides; no stale response can roll back newer committed state. Fault-injected failed Apply retains file, draft and all windows' old guides.
- [ ] **2. Add authentic invariants:** existing local raw fixture hashes unchanged; guide settings do not dirty artwork, add history, alter exact bytes/split attrs, change saved `.mb5` content or artwork-only PNG pixels. Save/real Close/reopen/continued editing and Undo/Redo still work with custom and hidden borders. Compare full state and native pixels, not only screenshots.
- [ ] **3. Run focused RED where possible, then minimal corrections and GREEN.** New oracles already satisfied by earlier task code are integration confirmations, not invented RED evidence; deliberately exercise stale-order/fault cases without production test hooks. Record any missing RED provenance honestly.
- [ ] **4. Run final matrix sequentially** using the resource settings below, after final product/test edits; preserve complete logs locally and exact source/config/resource hashes. Stop and diagnose failures; don't inflate stage timeouts or retry blindly.
- [ ] **5. Update docs/backlog and execution ledger:** mark only the approved Settings scope implemented, retaining pending desktop/platform acceptance and unrelated backlog items. Record early picker feedback separately. Leave all changes unstaged, then obtain independent whole-change Sol review and correct findings with focused regression rechecks plus affected final checks.
- [ ] **6. Ask for scoped Linux acceptance:** toggle/custom/reset in Select and Fill, multi-window propagation, restart, keyboard/picker feel and unchanged editing/export. Do not claim user acceptance from Xvfb results.

## Final verification commands and resource configuration

Use installed/fallback Xvfb through the tracked wrapper; do not use inherited desktop DISPLAY/XAUTHORITY or install packages. Configured commands explicitly pass `app/big5/data/default-config.json`; local full-UAO commands use the wrapper-provided `.local-corpus/moebius-experiment/profile-v1/config.json`. Public Node command explicitly unsets `MOEB5_LOCAL_CONFIG`. Recheck resource identity rather than assume the two configs are interchangeable; preserve their distinct profile hashes. Pinned Linux software rendering uses font SHA256 `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, face0, 10×20 cells, baseline17, converter-shapes-v1; record complete identities/palette in logs.

```sh
env -u MOEB5_LOCAL_CONFIG npm run test:big5
npm run test:big5-all
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/glyph-border-picker-harness.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-settings -- --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-settings
node test/electron/settings-process-tests.js --config app/big5/data/default-config.json
node test/electron/settings-process-tests.js --config .local-corpus/moebius-experiment/profile-v1/config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/fill-harness.js --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/fill-harness.js
npm run test:big5-banks -- --config app/big5/data/default-config.json
npm run test:big5-banks -- --config .local-corpus/moebius-experiment/profile-v1/config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-manager-harness.js
git diff --check
```

The existing manager harness is a resource-independent DOM suite and takes no config argument; do not mislabel it a configured/authentic check. Each new settings restart driver has two individually bounded headless child phases: allow a 260000ms outer tool timeout to cover both, without extending either child's 120s bound. `test:big5-all` already has three separate 240s bounds: allow an outer tool timeout of 760000ms, not a single 240s total. Other focused commands retain 120s bounds. Keep logs under `/tmp/opencode/glyph-border-settings/`; summarize exits/counts/hash/config/log paths, not entire logs.

## Plan self-review and execution gate

- [x] Map spec sections to Tasks 1–5: UI/draft/reset (1/3), guide scope (4), persistence/revisions/authorization (2), resource/focus/lifecycle (3/4), acceptance (5).
- [x] Pin independent baseline APIs, exact UI copy, schemas, channels and data ownership; no arbitrary preference writes or artwork-state settings.
- [x] Review five failure classes and assign explicit tests to owning tasks.
- [x] Separate early picker feedback from final acceptance and automated evidence.
- [x] User reviews this implementation plan and selects execution method (“proceed”; current branch approved).

Recommended execution: Sol-led subagent-driven work with Luna for the isolated colour contract/picker and Sol for preference trust boundaries, controller/input integration and final verification. No implementation begins before plan review and method selection. No generic skill instruction authorizes commits here.
