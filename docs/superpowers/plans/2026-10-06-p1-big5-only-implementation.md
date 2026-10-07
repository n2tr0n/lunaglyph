# P1 Delivery Overview — Staged Execution

Status: User approved splitting execution into P1a/P1b/P1c. The nine-task batch below is superseded as an executable plan and retained only as a requirements/reference inventory. Do not execute it end-to-end.

## Selected delivery stages

| Stage | Deliverable | Gate |
| --- | --- | --- |
| P1a — Corpus import/rendering | Explicit corpus profile, retained EOF warnings, all-31 assessment and reviewed rendering outcomes; begin dependency inventory without retirement | Every file accounted for, supported outcomes reviewed, original proof preserved |
| P1b — Big5-only workflow | Exact resource selection, setup/recovery, startup/New/Open, supported menus and sender-validated IPC | Sole Big5 workflow, old projects and edit/save/reopen/PNG loop verified |
| P1c — Audited retirement | Disconnected legacy/network routes and exclusive dependency removal, supported settings cleanup, artist-tool migration preservation | Reviewed exact removal list, no necessary live consumer lost, full regression checks |

Each stage has a separate implementation-plan review and execution-method choice. Each leaves a working application. P1a deliberately retains the current dual-backend application scaffolding; P1b makes Big5 the sole workflow; P1c removes disconnected implementation after review. Completing P1a is not completion of umbrella P1.

Current approved stage plan: `docs/superpowers/plans/2026-10-06-p1a-corpus-implementation.md`, authorized for subagent-driven execution in the current checkout. P1b/P1c detailed plans are not approved and should be written from the accepted P1a results and updated dependency inventory, not inferred wholesale from the old batch.

Task 4 below is specifically too broad for one review checkpoint. In P1b, split resource registry, atomic session/resource activation, diagnostics presentation, and setup recovery into independently testable tasks.

## Superseded nine-task reference

> **For agentic workers:** The reference below is NOT an executable authorization. Use the separately approved stage plan. No staging or commits.

**Goal:** Assess all 31 starter files and deliver one normal Big5 application workflow while retaining useful Moebius artist-tool migration candidates.

**Architecture:** Extend the tested physical-row Big5 core, retain immutable original source bytes, and select exact resource bundles for each editable project. Route every application entry point into the Big5 session. Inventory dependencies before retiring legacy-only activation, formats and network routes; preserve useful tool algorithms unloaded for later adaptation.

**Tech Stack:** Existing CommonJS JavaScript, Node test runner, Electron 28/Chromium 120 on Linux, Canvas, existing `upng-js`; no new product dependencies required.

**Spec:** `docs/superpowers/plans/2026-10-06-p1-big5-only-design.md`, subsequently approved as a written artifact. The spec and this overview were prepared externally under Plan mode and have now moved into the repository after execution authorization. The historical tasks below remain reference inventory, not an approved end-to-end execution batch.

## Global Constraints

- Assess all 31 existing files; do not promise all are supported. Reuse intake; no repeat acquisition.
- Preserve printable ASCII and exact Big5 bytes/aliases; Unicode is lookup metadata, not a normalization authority.
- Retain 80-cell physical-row import, independent per-half attributes, strict cell clipping, 10×20 cells, font size 20 and baseline 17.
- Keep existing limits: 2 MiB source, 300 rows/24,000 cells, 16 MiB project, 64 MiB font. Do not expand limits without evidence/review.
- Retain source bytes separately from edited cells. Only final ESC/ESC-[ with no pending DBCS may become retained warnings; other unsupported visual behavior initially blocks import.
- Preserve original exact Big5 project resources and both original frozen snapshots; never auto-migrate identities or regenerate accepted baselines.
- Save editable `.mb5`, export PNG, and protect source paths. No `.ans` serializer, full tools/IME, terminal emulation or BBS fidelity claim.
- Useful artist-tool code remains unloaded and available for later migration; audited removal is not wholesale tool deletion.
- Keep assets/tables/private reports local; preserve originals and licences. No bundling or redistribution without rights review.
- Sender validation and safe lifecycle behavior survive backend consolidation.
- Preserve unrelated user files/settings and all user Git work. No staging, commits, pushes, resets or automatic branch changes.
- Plan mode permits no repository changes. Execution requires user plan approval, execution-method selection and an agent-mode switch.

## Review Focus

1. Old `.mb5` opened while the new corpus profile is active must select the exact old renderer/picker, without changing stored bytes or resource metadata (Task 4).
2. A resource switch or failed Open during dirty work must not partially replace state/history/UI or lose unsaved work (Tasks 4, 5).
3. Case-varied filenames, obsolete recent documents and multiple file-open requests must never route to legacy or silently reinterpret unsupported formats (Task 5).
4. A retained EOF escape warning must remain visible after an unrelated successful command and save/reopen, not disappear when transient errors clear (Tasks 3, 4).
5. New tall artwork or changed corpus/reference/resource identities must not acquire acceptance through automatic snapshot regeneration or hidden image cropping (Tasks 6, 9).

## File/Responsibility Map

| Files | Responsibility |
| --- | --- |
| `docs/architecture/p1-dependency-audit.md` | Reachability inventory, retain/adapt/preserve/retire decisions and tool migration register |
| `scripts/big5-local-profile.js` | Backward-compatible two-fixture preparation plus explicit 31-fixture profile selection |
| `app/big5/import.js`, new `app/big5/diagnostics.js` | Existing interpreter plus narrowly allowed source-tail warning strings |
| New `app/big5/resources.js`, existing `profile-config.js` | Bounded registry of exact local resource configs; no implicit profile replacement |
| `app/big5/session.js`, `controller.js`, `panel.js`, `project-io.js` | Atomic candidate/resource activation, persistent warnings, setup/recovery UI |
| New `app/file-routing.js` | Pure extension-to-kind classification shared by all open entry points |
| `app/{controller,moebius,window,menu,prefs}.js`, new `app/document-ipc.js` | Sole Big5 shell, minimal supported menus/settings and validated IPC |
| New `scripts/big5-corpus.js`, `test/electron/corpus-harness.js` | Local corpus assessment/compare/acceptance verification with explicit review gates |
| `test/big5/*.test.js`, `test/electron/*.js` | Independent core tests and actual Electron lifecycle/rendering checks |
| `README.md`, new `docs/architecture/p1-working-profile.md`, `package.json` and lockfile | Reproduction, coverage/limits, scripts and verified dependency cleanup |

Use existing tests/helpers wherever possible. Do not restructure unrelated subsystems. Audit determines exact retirement files before Task 8; this plan does not authorize deletion of an unaudited subtree.

## Task 1 — Establish baseline and actionable dependency inventory

**Files:** Create `docs/architecture/p1-dependency-audit.md`; move approved spec/plan into repository destinations once permitted. Inspect `app/controller.js`, `legacy-controller.js`, `moebius.js`, `window.js`, `menu.js`, `backend-ipc.js`, `prefs.js`, `touchbar.js`, `senders.js`, `app/document/`, `app/libtextmode/`, HTML/modals, network/server/web-client routes, package/build configuration and tests.

**Interfaces:** Produces audit rows `{path, liveConsumers, sideEffects, classification, reusableParts, unsafeDependencies, milestone, removalPrerequisites}` and a reviewed exact removal list. This is a document contract, not a runtime API.

- [ ] Recheck `git status --short --branch` and `git log -5 --oneline`; preserve existing work. Move the approved external documents to repository destinations without leaving a competing authoritative copy.
- [ ] Discover the existing display/local config and verify untouched resource/corpus identities against their recorded manifests. Do not create or replace baseline files.
- [ ] Run existing `npm run test:big5-all` with `MOEB5_LOCAL_CONFIG` pointing to `.local-corpus/moebius-experiment/profile-v1/config.json`, a usable display, and `ELECTRON_RUN_AS_NODE` unset. Run `npm run compare:big5 -- --config <absolute-old-config>` separately. Expected: existing suite passes and both old snapshots match exactly. If the baseline fails, investigate before consolidation.
- [ ] Trace direct imports, side effects, HTML scripts, IPC, build/server scripts, package consumers and tool helpers; write the audit and exact proposed removal list. Record each useful artist tool separately, including transformation and half-block research limits.
- [ ] Review audit against the spec: no shared helper is retired solely by origin; no preserved tool must load at runtime. Ask the user to review concrete retirement decisions before Task 8. Non-destructive core work may continue while that review is pending.

**Checkpoint:** Baseline evidence and audit complete, no product retirement yet. No commit.

## Task 2 — Prepare an explicit corpus mapping profile

**Files:** Modify `scripts/big5-local-profile.js`; extend `test/big5/local-profile.test.js`; add `test/big5/corpus-profile.test.js`. New derived outputs only in a previously nonexistent ignored `.local-corpus/moebius-experiment/profile-p1-v1/` directory during execution.

**Interfaces:** Extend `prepareLocalProfile({corpus, font, face, out, scope = 'proof'}) -> Promise<{pairCount,pickerCount,configPath}>`. `scope` is exactly `'proof'|'corpus'`; proof keeps id `converter-subset-v1` and existing output identity. Corpus uses id `converter-corpus-v1`, IDs B5-0001…B5-0031, union of observed pairs plus the existing ten picker entries and `a440`. CLI adds `--scope proof|corpus` (default proof).

- [ ] Write tests `proof_output_identity_is_unchanged`, `corpus_scope_requires_all_31_distinct_ids`, `selected_pair_conflict_or_missing_mapping_rejects`, `corpus_contains_alias_bytes_without_normalization`, and `existing_output_directory_is_never_overwritten`. Assert the proof profile fingerprint is unchanged for identical inputs and corpus selection excludes unobserved non-picker extras.
- [ ] Run `node --test test/big5/local-profile.test.js test/big5/corpus-profile.test.js`; expect new scope tests to fail on missing corpus behavior, not missing private files.
- [ ] Implement the scope option and deterministic selection/provenance. Retain AAC/Ruby agreement checks and exclusive-create writes. Record observed-pair count separately from added picker/input pairs; don't assert the total profile has exactly 393 entries.
- [ ] Run those tests; expect zero failures. Prepare the corpus profile using existing local mapping/probe/font inputs and a new output directory. Verify the observed union is 393 and old resources retain their recorded identities.
- [ ] Record any mapping disagreement as a design/evidence blocker; never pick a replacement automatically. Preserve ten picker choices and existing profile schema in P1.

**Checkpoint:** Versioned profile generation is reproducible and proof-compatible. No commit.

## Task 3 — Retain narrowly supported incomplete EOF tails

**Files:** Modify `app/big5/import.js`; create `app/big5/diagnostics.js`; extend `test/big5/import.test.js`, `project.test.js`, `session.test.js`.

**Interfaces:** Preserve `importAnsi(input, profile, rendering) -> frozenState`. `source.diagnostics` stays `string[]` in project version 1. New `formatSourceWarning({code,offset}) -> string` accepts only `INCOMPLETE_ESCAPE_TAIL` and integer nonnegative offset, returning `INCOMPLETE_ESCAPE_TAIL at byte offset ${offset}: retained incomplete final escape; not rendered`.

- [ ] Add tests `final_esc_and_esc_bracket_are_retained_warnings`, `pending_pair_plus_escape_tail_still_rejects`, `truncated_sgr_and_nonterminal_escape_still_reject`, and `warnings_survive_project_roundtrip`. Assert exact source bytes/hash, warning offset, no extra cells/attribute changes and unchanged rejection codes for SGR 5, malformed pairs, overflow and other controls.
- [ ] Run `node --test test/big5/import.test.js test/big5/project.test.js test/big5/session.test.js`; expect tail tests RED under the current importer.
- [ ] Implement the two EOF exceptions only when `pending === null`. Retain existing state/source format and populate diagnostic strings without changing version 1 or discarding any source bytes.
- [ ] Run those tests and `npm run test:big5`; expect PASS, including old-source equality checks. Pin 80-cell edge cases, 300-row limit, supported CRLF/LF, repeated interbyte SGR and final newline dimensions with explicit assertions.

**Checkpoint:** Supported tails warn without weakening unsupported-input rejection. No schema migration or commit.

## Task 4 — Select exact resources atomically and expose persistent diagnostics

**Files:** Create `app/big5/resources.js`, `test/big5/resources.test.js`; modify `profile-config.js`, `session.js`, `controller.js`, `panel.js`; extend `session.test.js`, `project-io.test.js`, `test/electron/resource-tests.js` and `startup-tests.js`.

**Interfaces:** Add optional `resourceConfigPaths: string[]` to local config (at most 31 auxiliary entries, relative to its directory, 32 configs total including root); `loadLocalConfig(file)` retains all existing return fields and adds resolved `resourceConfigPaths` (empty for old configs). Do not follow those configs recursively.

`createResourceRegistry({defaultConfigPath, loadBundle}) -> {defaultBundle(), resolve(state), register(configPath)}`; async `loadBundle(configPath) -> {profile,font,rendering,renderer}` is injected by controller. `defaultBundle()` and `resolve(state)` return promises of a bundle, with `resolve` returning null unless profile id/hash, font hash/face, runtime and full supported rendering settings match. `register` validates/loads before publishing; default selection never changes implicitly. Config limit includes the root; same canonical path is loaded once. Failed auxiliary configs are reported on exact resolution, not grounds to corrupt the default bundle.

Extend `createSession` with optional `resolveBundle(state) -> Promise<bundle|null>`; preserve current callers when absent. Add `activeResources() -> {profile,rendering,renderer}` read-only. Candidates carry the resolved bundle; activation swaps history, selection, resource references and paths atomically after rendering/confirmation. Unavailable valid projects activate blocked; corrupt projects fail. Shared project I/O resolves registry resources by saved state. Saving always uses the active exact profile.

- [ ] Write core tests `registry_matches_full_identity_not_only_profile_id`, `old_config_still_loads`, `auxiliary_configs_are_bounded_nonrecursive`, `same_id_different_hash_is_not_substituted`, `switch_old_new_project_is_atomic`, `failed_render_or_cancel_preserves_active_resources_and_history`, and `blocked_project_resolves_without_becoming_dirty`. Include delayed resolution/rendering with intervening lifecycle requests.
- [ ] Run `node --test test/big5/resources.test.js test/big5/session.test.js test/big5/project-io.test.js`; expect new registry/switch tests RED.
- [ ] Implement registry and session bundle selection. Use existing IO `{resolveResources}` hook, mapping a resolved bundle to `{profile, font, runtimeFingerprint: bundle.rendering.runtimeFingerprint}` and returning null for unavailable resources; avoid embedding resource paths/assets in project JSON. Retain existing resource-recovery command, registering candidate resources only after validation and choosing them only by stored identity. ANSI opens use the configured default bundle even after an old project has switched active resources.
- [ ] Refactor controller into setup/ready states: exported `ready` resolves only after a usable session exists; missing root config shows `#big5-setup` with a local JSON config chooser and `#big5-setup-error`. One successful setup creates one session and sends ready. Before a session exists, handle Close immediately with `big5_close_ready`, not by awaiting the pending `ready` promise. Buffer initial file requests in order until setup succeeds, rather than dropping them. Cancellation leaves setup visible; retries cannot duplicate listeners or sessions.
- [ ] Add `#big5-source-warnings` in panel, updated from `snapshot().state.source?.diagnostics || []`, separate from transient `#big5-error`. Refresh picker/rendering controls only when active resources change; blocked state disables mutations/export. Eliminate mutable root-config closures from project resource resolution.
- [ ] Extend real Electron tests: open old→new→old with distinct picker order, replace after each switch, save exact metadata, verify warnings remain after selection/undo/save/reopen, test missing setup resources/retry/cancel/Close. Run `npm run test:big5` and `npm run test:big5-ui`; expect PASS with explicit usable-display/local-resource setup.

**Checkpoint:** Original `.mb5` projects remain usable alongside expanded imports; persistent warnings and setup recovery work. No commit.

## Task 5 — Make startup/New/Open exclusively Big5

**Files:** Create `app/file-routing.js`, `app/document-ipc.js`, `test/big5/file-routing.test.js`; modify `app/controller.js`, `moebius.js`, `window.js`, `menu.js`; update `test/electron/{ui-harness,startup-tests,window-tests,session-tests,workflow-tests}.js`; create `test/electron/consolidation-tests.js`.

**Interfaces:** `classifyFile(file: string) -> {path: absolutePath,kind:'ansi'|'project'}` accepts case-insensitive `.ans`/`.mb5`; throws `INVALID_EXTENSION` for others. `new_document_window({configPath}={}) -> Promise<BrowserWindow>` always Big5; `open_file(file) -> Promise<void>` uses classifier; old `backend:'legacy'` requests must not select legacy.

`registerDocumentHandler({ipcMain,channel,getDocument,validate,handler}) -> void` binds sender to registered document webContents and validates payload before invoking handler; invalid synchronous requests set `returnValue=false`, async requests are ignored. A valid ID alone is insufficient. Keep handler registration before page load.

- [ ] Write tests for uppercase/mixed-case extensions, unsupported old formats, path normalization, missing/non-string inputs and valid source/project classification. Write Electron assertions that default New loads Big5 only and forged/cross-window status/close/focus payloads do not affect another document.
- [ ] Run `node --test test/big5/file-routing.test.js` and updated UI tests; expect RED for missing classifier and legacy defaults.
- [ ] Make `app/controller.js` require Big5 unconditionally; remove backend query selection from `window.new_doc`. Refactor main startup/New and all Open entry points through classifier/session commands. Keep early registration, buffered initial Open/Close, dirty work confirmation and multi-window isolation.
- [ ] Replace menu backend branching with supported File/Edit/View/Help actions. Preserve IDs used by status (`undo`, `redo`, `revert_to_last_save`) and `big5_command` dispatch; show New, Open, Save/Save As, Revert, PNG, resource recovery, zoom and Close. Remove legacy clipboard/font/ANSI/network actions, not supported Big5 operations. Validate existing accelerators/form-focus behavior.
- [ ] Replace live facade registrations with `registerDocumentHandler`; retain application-level New/Open as sender-validated document requests. Remove legacy IPC handlers and backend/chat state from live main/menu code. Do not load Discord, touchbar legacy tools or splash/network pages on startup. Keep credits/licences and safe app/window behavior.
- [ ] Test two default windows, dirty current-window Open cancellation, failed imports, command-line multi-file opening, unknown recent-file extension, pre-boot Open/Close and isolated errors. Test OS file-open handler via injected events on Linux and record that actual macOS integration is not validated.
- [ ] Run `npm run test:big5-ui` and `npm run test:big5-local`; expect new sole-workflow tests plus both original authentic save-close-reopen/PNG loops PASS. Replace concurrent-legacy smoke with a second Big5 window; don't simply remove lifecycle assertions owned by it.

**Checkpoint:** One application workflow with the original proof functionality preserved. No destructive file removal or commit yet.

## Task 6 — Assess all 31 files and generate reviewable rendering evidence

**Files:** Create `scripts/big5-corpus.js`, `test/big5/corpus.test.js`, `test/electron/corpus-harness.js`, `test/electron/corpus-tests.js`; reuse `scripts/big5-compare.js` unchanged for original snapshots; modify `package.json` for `assess:big5-corpus` and `test:big5-corpus`.

**Interfaces:** `assessCorpus({manifestPath, intakeRoot, profile, font, rendering, renderer, out}) -> Promise<report>` with injected renderer and `font.hasGlyph(unicode)` for Node tests. Require exactly IDs B5-0001…B5-0031 and their paired reference records; read paths confined to `intakeRoot` after realpath resolution, verify existing inventory hashes, exclusive-create `out`. Record per ID `{status:'supported'|'supported-with-diagnostics'|'blocked', diagnostics, dimensions, mappingCoverage, glyphCoverage, visualStatus:'pending-review'|'blocked', candidatePath, comparison}`; blocked results omit candidate paths. Parse errors report primary code/offset; unassessed checks say so rather than claiming complete coverage. `mappingCoverage`/`glyphCoverage` report checked count, missing identities and `complete: boolean`; `comparison` holds converter-reference dimensions and pixel counters, or an explicit dimension-mismatch diagnostic with both sizes.

`run({configPath,manifestPath,intakeRoot,out,mode:'assess'|'verify',acceptancePath})` is the Electron harness entry. Assess generates candidates/reports, never accepted baselines. Verify requires a separate reviewed acceptance manifest, verifies exact identity/pixel checks and approved blocked outcomes, and fails on missing/review-pending entries. Both modes require all 31 inputs and fail on asset-integrity or malformed inventory errors rather than labelling those as ordinary unsupported files.

Harness CLI maps `--acceptance` to `acceptancePath`; defaults `manifestPath` to `.local-corpus/intake-manifest.json` and `intakeRoot` to `.local-corpus/intake`. `--out` is required for assess and optional for verify (which writes no candidate files by default). Package scripts are `assess:big5-corpus: electron test/electron/corpus-harness.js --mode assess` and `test:big5-corpus: electron test/electron/corpus-harness.js --mode verify`.

- [ ] Write synthetic tests `all_ids_accounted_for_once`, `source_reference_hash_mismatch_is_fatal`, `path_escape_rejected`, `supported_tail_and_blocked_sgr_are_distinct`, `dimension_mismatch_is_reported_not_cropped`, and `output_exists_rejects`. Inject predictable renderer output; assert no input changes and no acceptance files generated.
- [ ] Run `node --test test/big5/corpus.test.js`; expect RED for missing runner.
- [ ] Implement runner, using `importAnsi`, exact profile bytes, geometric-mask-aware glyph coverage (geometry is not font fallback), renderer/PNG and existing `comparePixels`. Record full dimensions and missing font glyphs; never crop or suppress differences. Keep baseline 17 fixed; no baseline sweep is needed for production assessment.
- [ ] Run synthetic tests; expect PASS. Run assessment through `electron test/electron/corpus-harness.js --mode assess --config <new-config> --out <new-local-directory>` with original corpus manifest/root defaults. Expected: 31 outcome rows and review candidates for supported imports, not an acceptance PASS.
- [ ] Review source/control/placement/attribute assertions against existing intake observations; compare tall outputs across 100-row chunk boundaries and verify decoded PNG equals joined editor artwork. Repeat old `compare:big5` with old config; both existing snapshots must remain exact.

**Checkpoint:** All 31 files have inspectable evidence and precise limitations. New visual acceptance still pending user review. No commit.

## Task 7 — Review new baselines and persist explicit acceptance decisions

**Files:** Extend `scripts/big5-corpus.js` and `test/big5/corpus.test.js`; create `docs/architecture/p1-working-profile.md`. Acceptance material stays in a new ignored `.local-corpus/moebius-experiment/accepted-p1-v1/` directory.

**Interfaces:** New acceptance manifest `{version:1,id:'p1-canvas-clipped-v1',fixtures:[...]}` has exactly 31 distinct IDs. Supported rows contain status, diagnostics, source/reference hashes, width/height, profile/font/derived-font/face/runtime/geometry/baseline identities and candidate RGBA hash; blocked rows contain status, source/reference hashes and expected error code/offset. Reuse `verifySnapshot` for supported exact checks, with explicit reviewed diagnostic equality. Old manifests are never edited.

- [ ] Write tests `verify_rejects_missing_or_pending_review`, `one_channel_pixel_change_fails`, `source_or_resource_identity_change_fails`, `blocked_reason_change_requires_review`, and `verify_never_updates_manifest`. Run `node --test test/big5/corpus.test.js`; expect new verification tests RED.
- [ ] Implement verify mode, returning a passing result only for complete reviewed identities/outcomes. Byte-check acceptance manifests before/after verification in tests. Missing `acceptancePath` is an error in verify mode.
- [ ] Present new candidate images and discrepancy reports to the user in manageable batches, including tall/chunked artwork and all warning/blocked cases. Separate investigated rasterization/clipping differences from placement, mapping or attribute defects. Pause on unexplained discrepancies; do not freeze by tolerance.
- [ ] After explicit review, create the new local acceptance manifest exclusively, tying each decision to the actual reviewed candidate/hash. Publish only permissible IDs/configuration/limits and user-acceptance status in `p1-working-profile.md`. Do not expose private artwork identifiers or table contents.
- [ ] Run `npm run test:big5-corpus -- --config <new-config> --acceptance <new-manifest>`; expect exact reviewed outcomes for 31 IDs. Run original comparison separately with old config; never substitute new profile fingerprint into old snapshots.

**Checkpoint:** Corpus outcomes have explicit reviewed acceptance; no unearned universal-support claim. No commit.

## Task 8 — Retire audited routes and adapt supported settings

**Files:** Modify audit, `app/prefs.js`, `README.md`, `package.json`, lockfile, `app/html/document.html`, `app/css/big5.css`; create `test/big5/dependency-audit.test.js`, `test/electron/preferences-tests.js`. Retire `app/legacy-controller.js` and `app/backend-ipc.js` only after Task 5 has no live callers and user audit approval. Other exact files/dependencies come from Task 1's reviewed inventory.

**Interfaces:** Keep `prefs.get/set` persistence backward compatible; expose only implemented settings in live UI. Add a narrow settings page `app/html/big5-settings.html` and controller `app/windows/big5-settings.js` for local config selection and existing debug setting; store `big5_config_path` without removing old preference keys. Config precedence: explicit window config > `MOEB5_LOCAL_CONFIG` > stored `big5_config_path`; setup chooser can persist a successfully validated choice. Active documents are not reconfigured when defaults change.

- [ ] Write dependency checks asserting live entry points contain no legacy backend/controller/network activation, no CP437 conversion route, and retained tool files/credited licences still exist. Write preference tests showing unrelated keys survive a settings change and invalid/cancelled config selection does not update the saved default.
- [ ] Run `node --test test/big5/dependency-audit.test.js` and Electron settings tests; expect RED while retired live references/settings are present.
- [ ] Implement narrow supported settings with sender validation for that registered settings window. Exclude unsupported backup, font, CP437 function-key and network settings from live UI. Remove/hide legacy DOM controls while retaining workspace IDs consumed by view/controls/controller; do not polish a full tool UI.
- [ ] Reconcile every exact removal with the approved audit. Remove only exclusive live legacy routes/assets/dependencies and obsolete build scripts; leave useful tool source unloaded, recording dormant imports to retired dependencies as migration work, not runtime promises. Never recursively delete `app/document/`, `app/libtextmode/`, or asset trees wholesale.
- [ ] Update lockfile only for verified dependency removals, using lockfile-only package operations with scripts disabled; no broad upgrade or product installation. Keep provenance/attribution/notices. Replace legacy test modules only after equivalent retained lifecycle checks exist; record retired test purposes in audit.
- [ ] Run dependency/settings tests and `npm run test:big5-all`. Expected: no runtime legacy module loading, all sole-workflow tests PASS, retained useful tool files and unrelated user settings intact.

**Checkpoint:** Audited obsolete functionality retired without losing migration candidates or user settings. No commit.

## Task 9 — Final Linux P1 acceptance and handoff

**Files:** Update `README.md`, `docs/architecture/p1-working-profile.md`, `p1-dependency-audit.md`, `docs/architecture/project-spec.md` current status only; create `docs/superpowers/plans/2026-10-06-p1-acceptance-handoff.md`; extend `test/electron/corpus-tests.js` and existing workflow tests as needed.

**Interfaces:** Completion evidence identifies exact runtime/config/acceptance manifest, all 31 outcomes, original baseline results, invariant/lifecycle/PNG results, user visual acceptance and remaining exclusions. Handoff distinguishes verified behavior, user acceptance and proposals.

- [ ] Add final workflow assertions for at least one supported tall fixture, one warning-tail fixture if supported, both original fixtures, and blocked SGR/overflow cases: import -> supported edit/split colours -> undo/redo -> save -> actual close/reopen -> continued edit -> PNG. Assert warning/source metadata persists; blocked opens preserve active dirty state/history. Run targeted tests RED for any missing coverage, then implement only scoped fixes.
- [ ] Run `npm run test:big5` without local env to verify public synthetic coverage (explicit local-test skips are not acceptance). Then run `npm run test:big5-all` with mandatory local resources, both original exact comparisons, and corpus verify against the reviewed 31-entry manifest under the pinned display/runtime.
- [ ] Verify before/after hashes for all original 62 intake assets, source font, old profile resources and original accepted manifest/snapshots. Expected: unchanged. Verify review/verify runs did not mutate new accepted baselines either.
- [ ] Run `git diff --check`, inspect `git diff --stat`, changed paths and dependency/lockfile diff. Confirm no restricted assets, unexpected edits or staged agent changes. Do not disturb user-staged changes.
- [ ] Obtain a fresh review using the user-selected execution workflow; address findings with RED→GREEN tests and rerun relevant/full acceptance. Do not spawn agents before that workflow is authorized.
- [ ] Record exact commands/results, user-reviewed corpus outcomes, failed/untested cases, Windows/macOS/IME/full tools/ANSI/BBS/rights limits and next P2 action. Report changed files and verification; leave committing to the user.

**Checkpoint:** Claim P1 only if its full gates pass. Otherwise publish a partial handoff with blockers; do not mark failed or pending-review files supported.

## Plan Self-review and Approval Status

- [x] Spec coverage: mapping/tails/resources in Tasks 2–4; sole application/IPC in Task 5; all-file assessment/visual review in Tasks 6–7; dependency/tool/settings preservation in Tasks 1/8; full acceptance/handoff in Task 9.
- [x] Step/interface scan: clarified registry limit, IO resource adapter, default profile for new ANSI imports, pre-session Close, assessment font dependency and CLI argument mapping.
- [x] Review-focus scan: all five failure classes have named owning tests in Tasks 3–7/9.
- [x] Proportion/scope scan: plan stays within P1; user gates remain for concrete retirement decisions and new visual baselines. No P2/P4/ANSI implementation slipped in.
- [ ] User reviews this written plan and selects native or subagent-driven execution.
- [ ] User switches agents out of Plan mode before implementation.

No product changes, verification runs, asset-generation runs or Git actions were performed while writing this plan. Task commands describe future execution, not completed evidence.
