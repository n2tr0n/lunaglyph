# P1b Big5-only Workflow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (selected user workflow) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the sole Big5 application workflow with remembered local configuration, exact old/new project resources, safe lifecycle and persistent warnings.

**Architecture:** Establish exact resource bundles and atomic session activation before changing routing. Keep default-import resources distinct from active-project resources. Add recoverable startup and a small validated main-process settings boundary, then consolidate application/menu entry points without physically deleting legacy implementations.

**Tech Stack:** Existing CommonJS JavaScript, Node test runner, Electron 28, Canvas, JSON5 preferences and upng-js. No new dependencies or project schema version.

**Spec:** Approved `docs/superpowers/plans/2026-10-07-p1b-workflow-design.md`, refining approved `docs/superpowers/plans/2026-10-06-p1-big5-only-design.md`.

Status: User reviewed and confirmed the written plan, then enabled Build and said “proceed”. Both authoritative planning documents have moved into the repository. Subagent-driven execution is authorized in the existing p1b checkout; no implementation or test execution had occurred at approval.

## Global Constraints

- Existing `p1b` checkout; initial inspected HEAD `6d54501`, clean, tracking origin/p1b. Recheck status/branch/log; do not create another branch/worktree without a reason and authorization.
- No staging, commits, pushes, resets, package installs, asset acquisition or baseline regeneration. Preserve user work and ignored execution evidence.
- Preserve original bytes/aliases, source diagnostics and project version 1. Bounds: 2 MiB source, 300 rows/24,000 cells, 16 MiB project, 64 MiB font, 1 MiB local config/profile.
- Preserve 80 physical ANSI columns, 10×20 cells, size 20, baseline 17, approved palette/geometry/runtime and independent half attributes. No wrapping/font substitution or support expansion.
- All 31 P1a outcomes remain exact: 27 supported, one warning, three blocked deferrals. Original proof assets and both snapshots are immutable.
- Explicit launch configuration overrides remembered configuration; invalid higher-priority selection shows recovery rather than silently falling through. Launch override does not rewrite preferences.
- New/ANSI import use the configured default; project opens/recovery use exact saved resources and do not change that default. Save uses the active project's profile.
- Remember validated user-selected setup configuration only; preserve unrelated on-disk settings. Recovery registration is not a default switch.
- Case-insensitive `.ans` and `.mb5` only through normal Open; no `.txt` convenience, content sniffing, ANSI Save or JSON renamed as ANSI.
- Every live IPC handler validates sender/window ownership and payload. Legacy/tool/network implementation remains preserved, but no normal route activates it. Physical retirement and broad settings cleanup belong to P1c.
- Automated Electron checks use isolated authenticated Xvfb, TCP disabled, pinned software rendering, `ELECTRON_RUN_AS_NODE` unset and explicit local configuration. Never use inherited desktop display.
- Sol plans/coordinates/reviews; latest discovered Luna implements small specified tasks/fixes. Complex resource/controller/routing integration stays with Sol. No implementer helper agents.

## Review Focus

1. Dirty old-profile project while default is expanded: Save-before-Open must use OLD profile, not candidate/default resources; canceled or failed save must not replace work (Task 2).
2. Stale explicit launch path with a valid remembered path: show setup, not silent fallback; persistence failure must remain visible without falsely claiming success (Tasks 3–4).
3. Slow setup with multiple initial requests and early Close: requests execute once in order, destroyed windows never activate, Close does not await a permanently pending ready promise (Tasks 4–5).
4. Same profile name/different hash, symlinked duplicate configs and concurrent registrations: no substitution, duplicate load, unbounded registry growth or partial publication (Task 1).
5. Warnings through successful selection/edit/undo and transient errors, then save/reopen under another default: exact warning/source retained and visible independently (Tasks 4, 6).

## File and Responsibility Map

| Files | Responsibility |
| --- | --- |
| `app/big5/profile-config.js`, new `resources.js`, new `resource-bundle.js` | Bounded explicit configuration discovery, exact bundle registry and renderer-side bundle construction |
| `app/big5/session.js`, existing `project-io.js` | Candidate-owned resources, atomic lifecycle, active/default separation; retain asynchronous I/O resolver |
| New `app/big5/config-selection.js`, new `app/big5-config-ipc.js`; `app/prefs.js`, `app/moebius.js` | Pure precedence helper, guarded persistence bridge and preserved preferences |
| `app/big5/controller.js`, `panel.js`, `app/css/big5.css` | Setup/ready lifecycle, resource controls, persistent warnings and queued requests |
| New `app/file-routing.js`; `app/{controller,moebius,window,menu}.js` | One classifier and sole Big5 startup/Open/menu shell; existing backend guard remains until audited retirement |
| `test/big5/*`, `test/electron/*` | Public core tests and real startup/resource/lifecycle/route acceptance |
| `README.md`, dependency audit and new P1b acceptance handoff | Reproduction, actual live-route audit, honest completion/deferred scope |

## Task 1 — Exact Resource Registry and Bundle Construction

**Files:** Modify `app/big5/profile-config.js`; create `app/big5/resources.js`, `resource-bundle.js`, `test/big5/resources.test.js`; extend `test/big5/profile-config.test.js` if present, otherwise create it. Existing font/resource/renderer interfaces remain unchanged.

**Interfaces:** `loadLocalConfig(file)` retains existing fields and adds absolute `resourceConfigPaths`, default `[]`. Optional JSON `resourceConfigPaths` is an array of at most 31 nonempty strings resolved relative to that config; auxiliary declarations are NOT followed recursively.

`createResourceRegistry({defaultConfigPath, loadBundle, canonicalize = fs.realpath})` returns async `defaultBundle()`, `resolve(state)`, `register(configPath)` and read-only `diagnostics()`. `loadBundle(path) -> {configPath, resourceConfigPaths, profile, font, rendering, renderer}` is injected. `resolve -> bundle|null`; diagnostics reports path/code/message for unavailable auxiliary resources. Root failure rejects defaultBundle; auxiliary failure cannot invalidate a usable default. Successful bundle validation occurs before publication. At most 32 canonical configs total; reserve pending slots so concurrent registration cannot exceed the bound. Deduplicate realpaths/in-flight loads; failed explicit registration throws and releases its unpublished slot, retry allowed.

Renderer-side `loadResourceBundle(configPath) -> bundle` in `resource-bundle.js` uses existing config/font loading, `createRenderer` and runtime fingerprint. Exact matching requires profile id/hash, font source hash/face, runtime and every saved supported rendering field. Reuse existing codec compatibility checks rather than inventing a more permissive matcher. Root's auxiliary paths are discovered after validated loading; only those explicit paths and subsequently registered paths are candidates.

- [ ] Before product edits, recheck branch/status/log and run untouched full headless suite, original comparison, accepted corpus verifier and recorded resource checker using commands below. Record baseline in the new P1b execution ledger; investigate failures before proceeding. Do not regenerate any artifacts.
- [ ] Write `old_config_compatible`, `bounded_nonrecursive_auxiliaries`, `same_id_different_hash_blocks`, `full_rendering_identity_required`, `canonical_duplicate_loads_once`, `concurrent_registration_reserves_capacity`, `failed_registration_not_published_retry_allowed`, `failed_auxiliary_does_not_break_default`. Assert exactly 32 allowed/33rd rejected, symlink duplicate one load, mismatched palette/runtime/baseline null, original return fields unchanged, nested auxiliary never loaded and valid default remains accessible.
- [ ] Run `node --test test/big5/resources.test.js test/big5/profile-config.test.js`; expected new API/behavior failures (not unavailable private assets).
- [ ] Implement interfaces with bounded asynchronous registry state and the pinned bundle builder; no assets/configs modified in place. Normalize rendering identity consistently with existing codec's case-insensitive palette comparison; do not broaden supported values.
- [ ] Rerun targeted tests and `npm run test:big5`; expected public tests pass with any authentic skip explicitly reported. Capture report and independent task review before Task 2.

**Deliverable:** Independently testable exact selection; current dual application still works. Suggested implementer Sol for registry integration; narrow config/test fixes may use Luna.

## Task 2 — Atomic Session/Resource Activation

**Files:** Modify `app/big5/session.js`; extend `test/big5/session.test.js`, `test/big5/project-io.test.js`. Change `project-io.js` only if needed to preserve its current resolver contract; do not alter `project.js` schema/identity rules.

**Interfaces:** Extend `createSession({...existing, defaultBundle?, resolveBundle?})`, with `resolveBundle(state) -> Promise<bundle|null>`. Absent options preserve all old tests/callers. The initial existing profile/rendering/renderer form the default when no defaultBundle is provided. Add `activeResources() -> {profile,rendering,renderer}|null` (null for resource-blocked active projects).

Candidates own their resolved bundle/render, state, paths and blocked reasons. `io.open()` still performs structural/source validation before resolution; wire `createProjectIO({resolveResources: async state => ...})` to the registry, mapping bundles to `{profile,font,runtimeFingerprint}`. Session must independently ensure candidate renderer and codec-selected identities agree. Prepared project render uses project bundle; ANSI import always uses immutable configured default bundle. Activation swaps history/selection/state/resources/path and publishes once after approval. Blocked activation has no usable active renderer/profile; retain default separately.

Add command `{type:'resolveResources', bundle}` while preserving existing legacy-shaped injected recovery command tests during the intermediate stage. Recovery validates the exact state/bundle, paints before activation, clears block without changing state/dirty/history or default. Save encodes with active profile, export uses active renderer. Registry-aware I/O is stable, not replaced with a closure over a selected candidate.

- [ ] Write `old_new_old_switch_owns_correct_bundle`, `ansi_open_uses_default_after_old_project`, `save_before_open_uses_active_old_profile`, `failed_save_or_cancel_keeps_active_work`, `candidate_render_failure_preserves_state_history_resources`, `delayed_open_blocks_intervening_edit`, `queued_close_during_resolution_is_safe`, `blocked_recovery_is_exact_and_not_dirty`. Assert actual encoded metadata/bytes and renderer calls, not only bundle labels; snapshot/history/selection/file paths unchanged on failed candidate or canceled confirmation except legitimate successful save effects.
- [ ] Run `node --test test/big5/session.test.js test/big5/project-io.test.js`; expected new tests RED.
- [ ] Implement candidate resource ownership within existing lifecycle/edit queues. Include direct `prepareOpen`/`activate` callers in validity checks; no public candidate may activate after intervening dirty work, close or resource mismatch.
- [ ] Rerun targeted tests, `npm run test:big5`, existing headless UI/workflow checks; expected prior behaviors preserved before controller adoption. Record actual headless invocation/resources and independent task review.

**Deliverable:** Exact multi-profile session behavior without application routing change. Implementer Sol; no full model/history rewrite.

## Task 3 — Remembered Configuration and Validated Settings Bridge

**Files:** Create `app/big5/config-selection.js`, `app/big5-config-ipc.js`, `test/big5/config-selection.test.js`, `test/big5/config-persistence.test.js`; modify `app/prefs.js` and registration in `app/moebius.js`; extend `test/electron/resource-tests.js` or create focused `config-tests.js`.

**Interfaces:** Pure `selectConfigPath({explicitPath, environmentPath, rememberedPath}) -> {path:string|null, origin:'explicit'|'environment'|'remembered'|'none'}`. Explicit function/query path first, existing `MOEB5_LOCAL_CONFIG` next, remembered setting next. Defined invalid/nonstring nonempty selection raises `INVALID_RESOURCE`; absence is null/undefined/empty. Filesystem/resource validation happens later; never fallback after a selected path fails loading.

Persist `big5_default_config_path` only. Add nonmutating preference read `peek(key)`, preserving existing getters. Add narrow `rememberBig5Config(canonicalPath)` that atomically writes a cloned preferences object using an exclusive temporary file and rename before publishing this key in memory; failure preserves prior in-memory/disk state and cleans only its own temporary file. Preserve all unknown keys/legacy settings, no `get_all` default rewrite for this flow. Isolate preference I/O with injected adapters in public tests rather than importing Electron there.

`registerBig5ConfigIPC({ipcMain,getDocument,remember,validateConfig})` registers `ipcMain.handle('big5_remember_config', ...)` once. Payload exactly `{id,configPath}`; authorize current registered live document webContents, not modal/static/foreign sender. Validate payload type/length (path 1–4096 chars), canonicalize/read/validate selected config/font before persistence; this is not a remote arbitrary preference setter. Return `{ok:true,path}` or `{ok:false,error:{code,message}}`. Controller invokes only after usable setup bundle/initial rendering; resource registration alone never remembers. Explicit launch selection never invokes it automatically.

- [ ] Write `precedence_explicit_env_remembered_none`, `invalid_selected_path_does_not_fall_back`, `override_does_not_write_preferences`, `remember_preserves_unknown_keys`, `write_failure_keeps_old_memory_and_disk`, `foreign_id_modal_static_and_malformed_payload_reject`. Assert actual unchanged sentinel settings, canonical selected path and failed persistence result. Test symlink canonicalization without permitting unvalidated resource metadata.
- [ ] Run `node --test test/big5/config-selection.test.js test/big5/config-persistence.test.js`; expected RED.
- [ ] Implement pure helper/persistence boundary and guarded main registration; route remembered setting to new-window config selection without changing backend routing yet. Existing Big5 explicit windows continue to work.
- [ ] Rerun public tests and focused real Electron bridge tests under Xvfb. Test isolated userData, main-side spoof rejection and a new process reading persisted selection. No desktop preference changes. Independent task review.

**Deliverable:** Remembered config selection works independently of setup UI. Suggested Luna implementer if exact adapter contracts are sufficient; escalate main integration uncertainty to Sol.

## Task 4 — Recoverable Controller, Resource Controls and Persistent Warnings

**Files:** Modify `app/big5/controller.js`, `panel.js`, `app/css/big5.css`, the Big5 readiness/close handlers in `app/moebius.js`; extend `test/electron/resource-tests.js`, `startup-tests.js`, `session-tests.js`; create `setup-tests.js` as needed. Use Tasks 1–3 interfaces.

**Interfaces:** Controller keeps exported `ready -> Promise<ui>` resolving only when a usable session exists, with `ui.session`, `command`, `controls`, `view`, `handleCommand`, `idle`. Setup errors do not permanently reject ready. Add explicit DOM `#big5-setup`, `#big5-setup-choose`, `#big5-setup-error`; setup state can receive Close independently of ready. Native JSON chooser cancellation leaves setup; root mismatch displays reason/path. Exactly one successful setup/session/ready notification, listener binding once.

Use registry-aware project I/O/session, immutable default bundle and activeResources for panel refresh. Successful setup from chooser invokes `big5_remember_config`; persistence error is visible separately and usable setup may continue with clearly temporary selection. Keep explicit/default selection origin; no implicit environment persistence.

Add panel `#big5-source-warnings` updated from snapshot source diagnostics, separate from `#big5-error` and blocked reasons; use textContent/list items, not HTML. Warn on source tail exactly as stored; no mutation of source. Rebuild/refresh picker only on active resource identity change, dispose old listeners if replaced. Blocked state disables editing/export and clears artwork/preview; recovery registers and validates exact chosen bundle before resource-aware activation.

Buffer `big5_initialize` and non-Close lifecycle commands once in receive order during setup. Initialization without path means initialize/show blank, not an extra queued select that can reorder opens. Destroyed/closing windows discard queued work. Close before session sends `big5_close_ready`. Add sender-validated `big5_shell_ready` once renderer listeners/DOM are ready, distinct from usable `big5_ready`; main delivers queued Close at shell readiness even when setup is incomplete. Keep existing legacy-window close branch unchanged at this intermediate checkpoint. Initial pending promise must not create unhandled rejections or indefinite awaited close.

- [ ] Write real-page assertions for missing config/error/retry/cancel, bad explicit with good remembered remains setup, chooser persistence failure notice, concurrent retry creates one session, two initial files activate in order exactly once, Close during missing resources, and destroy while loader pending never paints/announces ready.
- [ ] Add `old_new_old_picker_and_save_identity`, `warning_survives_success_error_undo_and_reopen`, `recovery_does_not_change_default_or_dirty`, `blocked_preview_and_export_disabled`. Use distinct synthetic profile picker orders for switching tests, authentic B5-0030 for mandatory warning workflow. Check saved source bytes/diagnostic strings and active renderer identity.
- [ ] Run targeted Electron tests via headless UI harness; RED must reflect missing behavior, not display/config failure. Existing failed-startup tests must be updated to observe setup DOM rather than waiting for ready rejection; preserve close assertion.
- [ ] Implement setup/queue/controller wiring and panel refresh. Update harness only to incorporate these tests; retain legacy comparisons until Task 5 intentionally changes reachable application behavior.
- [ ] Run public suite, headless UI and both original authentic workflows; no timeout increases/assertion weakening. Independent task review.

**Deliverable:** Recoverable Big5 page with complete exact resource/warning lifecycle; legacy startup still temporarily available until next task. Implementer Sol.

## Task 5 — Sole Big5 Routing, Supported Menus and Live IPC Isolation

**Files:** Create `app/file-routing.js`, `test/big5/file-routing.test.js`; modify `app/controller.js`, `moebius.js`, `window.js`, `menu.js`; extend `test/electron/{ui-harness,window-tests,startup-tests}.js`, create `routing-tests.js`. Update `docs/architecture/p1-dependency-audit.md` live-route evidence. Do not delete `legacy-controller`, tools, legacy test modules, packages or old HTML.

**Interfaces:** `classifyFile(file) -> {path:absolutePath,kind:'ansi'|'project'}`; nonempty string at most4096 chars, case-insensitive `.ans`/`.mb5`, else `UNSUPPORTED_FORMAT` (malformed payload `INVALID_PATH`). Used for dialog, exported `open_file`, CLI, OS/recent and current-window paths. `new_document_window({configPath?}={})` and `window.new_doc` always Big5; ignore obsolete backend parameter/query rather than selecting legacy. `app/controller.js` unconditionally loads Big5 controller.

`open_file(file) -> Promise<window|null>` validates before creation; failure shows precise path/error and returns null without crash. Share current-window classifier; dispatch project/ansi with explicit kind into session. Maintain stable request ownership: default each valid external/multi-file request creates or focuses its own document window; Open in Current Window processes chosen files sequentially through one session with confirmation for each. Dialog cancel creates no request/window. Track imported source path as well as project path for duplicate focus; skip duplicate pending/existing requests per canonical file path. Pending setup work remains attached to its window, not a global replacement slot. CLI nonexistent/malformed/unsupported arguments report errors instead of being silently filtered away.

Main registers ownership before load and reuses Task 4's shell/session readiness separation for every document window. No Close bypass of an initialized dirty session. Missing setup stays closable.

Menus expose New/Open/Open in Current Window/Save/Save As/Revert/Close, PNG Export, Resolve Project Resources, supported undo/redo/zoom and acknowledgement/help routes only. Provide setup chooser access from setup screen; no active default-switch action in P1b. App/dock/no-document/modal menus cannot resurrect legacy preferences/network/splash/font/tools. Remove experiment/import labels and legacy title suffix. Keep unsupported edit actions absent, enabled state synchronized with setup/blocked/saving/undo and form focus. New default blank remains existing80×23, not legacy row preferences.

Disconnect live legacy-only IPC/menu registrations from normal shell entry points (registration guards or inert facade branches, not physical deletion). Keep `backend-ipc.js` where tests/shared retained infrastructure still require it. A source channel audit names every surviving main registration, sender class and payload shape; remove or disable unneeded `update_prefs`, Discord/network/modal/font routes from live registration. Generic guarded facade is not enough for no-id legacy calls from static windows. Validate all surviving channels including shell/config/status/close and any general Open/New; obsolete synchronous IPC must reject promptly rather than hang renderer. No eager Discord login/module side effects on normal startup.

- [ ] Write pure classifier tests mixed-case extensions, unsupported `.txt`/`.bin` and malformed paths. RED command `node --test test/big5/file-routing.test.js`.
- [ ] Write real main/page tests for blank startup/New, CLI/OS callbacks (Linux simulated OS callback marked not macOS validation), dialog/current-window dirty cancel, multiple requests, duplicates and stale recent path. Add a subprocess startup harness with isolated userData for no-file startup and actual CLI arguments, not only exported helper calls. Assert require.cache excludes legacy controller/doc/input/tools under normal windows, including absent/legacy query and obsolete backend argument.
- [ ] Add forged sender/ID/payload tests for every surviving channel, stale/destroyed ownership, static window no-id forbidden legacy call; UI/menu snapshots must contain no network/CP437/ANSI-save routes. Assert setup-close handshake and queued request ownership with genuine main handlers.
- [ ] Implement routing/main/menu consolidation. Adapt `ui-harness.js` to no longer expect default legacy windows or invoke unreachable legacy modal flows; replace those stages with Big5-only route/security/lifecycle assertions. Preserve legacy test source unloaded for P1c; record each replaced assertion and why it has no live consumer. Keep all relevant save/close/form-focus/resource/bootstrap/authentic assertions. New startup process harness may stub native dialogs, but exercise real production entry points; no test-specific backend bypass.
- [ ] Run public suite and headless UI/local workflows, update live-route audit with concrete registrations/imports/menu references. Independent review checks both product delta and removed/replaced test coverage.

**Deliverable:** Normal application exclusively Big5, with preserved useful code and no physical retirement. Implementer Sol for integration; pure classifier may be a scoped Luna unit inside this review gate, never concurrent with a conflicting implementer.

## Task 6 — Authentic P1b Gate, Documentation and Handoff

**Files:** Extend `test/electron/{workflow-tests,resource-tests,ui-harness}.js`; add focused acceptance harness if needed and package script only for that harness. Update `README.md`, `docs/architecture/p1a-working-profile.md` application-usage section and dependency audit; create `docs/superpowers/plans/2026-10-07-p1b-acceptance-handoff.md`. No reinterpretation of P1a acceptance metadata.

**Interfaces:** Real workflow verifies old/expanded resource selection using untouched original configs plus NEW ignored temporary registry config pointing to both. Temporary derived test config/picker-order variants are clearly synthetic—not accepted profiles—and cannot replace hashes/baselines. Expose any new test command in package.json; all authoritative product behavior is exercised through ordinary routing/controller/session.

- [ ] Extend authentic B5-0030 workflow: ordinary `.ans` Open under expanded default → visible warning → supported edit/undo → `.mb5` save/close/reopen while root default is original with expanded registered → exact expanded resources/warning/source → continued edit/undo → artwork-only PNG. Add authentic B5-0018 at accepted 800×5320, 266 rows; check chunk boundary/lower row output against accepted RGBA. Exercise default original projects B5-0021/B5-0012 unchanged and old→expanded→old path through the real controller.
- [ ] Run new focused tests RED for missing test coverage only if introducing product behavior requires a fix; all fixes follow RED→GREEN and scoped review, not direct controller patching. Add assertions for authentic excluded0005/0022/0027 normal Open leaving active work intact with reason/path; no candidate activation.
- [ ] Run public `npm run test:big5` without local config; record skip separately. Run mandatory configured full suite with original resources and isolated headless display. Run exact expanded accepted verifier and old snapshot comparator, not a new assessment/freezer. Commands below must all exit0 with no unexplained skipped mandatory stage.
- [ ] Recheck all62 intake originals and original12 resource records using existing P1a read-only inventory checker; inspect accepted manifest/PNG identities unchanged. Run `git diff --check` and status/diff inspection; confirm no third-party publication/deletion/dependency changes/staging/commits.
- [ ] Write actual accepted-versus-automated results, exact commands/config paths/logs and remaining reliability/platform gaps to handoff. Update application reproduction docs and live-route audit; retain deferred exclusion/artist-tool register and required licence notices.
- [ ] Independent task review and final whole-branch working-tree review including new files/test changes. Resolve scoped findings using Luna where small and clearly specified, Sol for complex work; user reviews real setup/warning/ordinary opening interaction before claiming the artist-facing P1b gate. No automatic UI acceptance from headless pass. Leave unstaged current branch for user-managed milestone commit; next action P1c design/audit review, not deletion.

**Deliverable:** Reviewed Linux P1b gate and honest handoff; umbrellaP1 remains incomplete until P1c. No extra tool/IME/ANSI work.

## Headless Invocation and Evidence

Before execution, verify installed Xvfb/xvfb-run/xauth or the known unpacked `/tmp/opencode/moeb5-xvfb/usr/` setup. Reuse existing `.superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-headless-run.sh`; don't alter its original proof default. Copy the invocation into P1b ledger (and a P1b-owned wrapper if necessary), not the old ledger. Missing tooling is a prerequisite blocker requiring authorized local restoration, not a product failure.

```sh
bash .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-headless-run.sh npm run test:big5-all
bash .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-headless-run.sh npm run compare:big5
bash .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-headless-run.sh npm run test:big5-corpus -- --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json
node .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-verify-resources.js
```

No Electron suites run concurrently. Intermittent timeout on working Xvfb triggers focused systematic diagnosis; retain failed and passing evidence, no blind timeout changes. Headless acceptance does not validate desktop IME, macOS OS events or Windows packaging.

## Self-review and Authorization Gates

- [x] Spec mapping: resources1, atomic lifecycle2, persistence3, setup/warnings4, application/IPC5, authentic gate/docs6. No requirement assigned only to vague final testing.
- [x] Interface scan: registry bundle2/4, selection/persistence3/4/5, setup shell handshake4/5, classifier/menu5, authentic6; shared file edits are sequential, no concurrent conflicting workers.
- [x] Compatibility: version1 preserved, default distinct from active, unchanged old caller defaults, warnings strings/source unchanged; legacy assertion replacements reviewed explicitly.
- [x] Review-focus ownership: all five failure classes have named tests under implementing tasks.
- [x] Physical retirement remains P1c; full tools/input remain separate. No source assets/publication or on-disk user preference cleanup.
- [x] User reviews this written implementation plan.
- [x] User switches to Build and authorizes execution in existing `p1b` checkout. Preserve selected subagent workflow/model policy; do not ask again about already supplied method.
- [x] Move external design/plan into repository and record approved provenance before dispatch. Keep per-task reports, diffs including new files, exact test logs and reviewer IDs in the P1b ledger; preserve P1a ledger.
