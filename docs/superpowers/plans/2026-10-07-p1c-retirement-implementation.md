# P1c Audited Retirement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this approved plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. User selected subagent-driven execution in the current `p1c` checkout. Repository instructions require Luna for narrow implementation tasks and Sol for coordination, architectural decisions and final review; resolve model IDs at dispatch time. No implementer may dispatch helpers.

**Goal:** Retire verified legacy application/network implementation without losing reusable artist source, attribution/resources or the accepted Linux Big5 workflow, then seek umbrella P1 acceptance.

**Architecture:** Keep the existing sole Big5 bootstrap and command/session boundaries. Remove dormant main/menu orchestration and exclusive network entry points; preserve the unloaded tool dependency graph and the live static attribution renderer. Keep current sender guards and obsolete-channel rejection listeners.

**Tech Stack:** Existing JavaScript, Node tests, Electron 28 development runtime, Canvas, authenticated Xvfb and the existing local resource/corpus harnesses. No toolchain upgrades.

**Spec:** `docs/superpowers/plans/2026-10-07-p1c-retirement-design.md` (user approved after written review and lay explanation). Both approved artifacts moved from the external Plan-mode directory after Build-mode execution authorization.

## Global Constraints

- Execution is authorized in the current `p1c` checkout; no separate worktree or branch creation. Follow the reviewed deletion scope and verification gates.
- Recheck status/branch/log; inspected baseline was clean `p1c` at `0cbd2d6`. Do not assume execution checkout.
- Never stage, commit, push, reset, unstage user work or alter global model configuration.
- Preserve all accepted profiles/fonts/snapshots, source bytes and all 62 intake originals; no asset acquisition or baseline regeneration.
- Preserve fixed cells, byte identities, independent half attributes, complete transactions/history and exact-resource selection; no model/schema/profile/renderer changes.
- Preserve the existing 60 deny-only obsolete IPC listeners returning false and all live ownership/frame/payload guards.
- Preserve all artist-tool candidates and supporting source in existing locations, unloaded. No P2/P4 extraction or adaptation.
- No tools/IME, ANSI export, BBS fidelity, public-release/cross-platform work, dependency upgrades or installation.
- Historical Close/modal stalls remain unexplained. Any recurrence stops acceptance for diagnosis; do not increase timeouts, weaken assertions or treat retries as fixes.
- Review each task independently; leave a working application after each task. Evidence and review artifacts live in ignored `.superpowers/sdd/2026-10-07-p1c-retirement-implementation/` (resolved by the SDD workspace helper).

## Review Focus

1. Parented/static/foreign renderers: removing the obsolete facade must not grant config or document permissions (Task 2 modal and existing config/routing checks).
2. Old synchronous requests: body retirement must still return false promptly rather than hang (Task 2 existing 60-channel static assertions).
3. Preserved source dependencies: removal must not strand tools, attribution or auxiliary references (Tasks 1/3 reference inventory and presence/closure tests).
4. Package sharing: obsolete network dependencies must not remove shared transitive packages or change retained versions (Task 4 manifest/lockfile assertions).
5. Invalid setup and Save-before-Open/Revert: cleanup must preserve the PR-corrected recovery/freshness behavior (Tasks 2/6 startup and session regressions).

## File and interface map

- Modify `app/moebius.js`: sole application ownership/routing/events; keep exports `new_document_window(options = {})`, `open_file(file)`, `open(win, current = false)` and existing Promise results.
- Modify `app/menu.js`: supported menu construction/state only; retain `document_menu(win, debug, backend = "big5")` compatibility (ignore obsolete third argument), `update_state(doc)`, application/dock/modal accessors and cleanup/events used by main/window.
- Modify `app/window.js`: remove facade registration only; keep `new_doc({configPath, configError, onCreated})`, `new_modal(file, window_opts, touchbar, touchbar_opts)`, `static(...)`, `close_static(name)` and remote setup.
- Create `test/big5/retirement.test.js`: public static inventory/package regression checks; separate named tests by task to permit focused RED/GREEN cycles.
- Modify `test/electron/routing-tests.js` and `config-tests.js`: strengthen retirement/isolation/modal assertions without removing existing behavior coverage.
- Modify `package.json`, `package-lock.json`: exclusive dependency/script removal only.
- Modify `electron-builder.yml`, `README.md`, `docs/architecture/p1-dependency-audit.md`: routing metadata, truthful supported usage and completed audit.
- Delete exactly the reviewed implementation paths in Task 3 plus `app/backend-ipc.js` in Task 2. No directories/assets outside that list.
- Preserve document registry `backend: "big5"`, document query/body backend markers and config guard contracts; redundant menu maps are not permission to remove security metadata.

## Verification recipe (all execution tasks)

Run Node public checks without an inherited private override:

`env -u MOEB5_LOCAL_CONFIG npm run test:big5`

For every Electron command, including Node commands that launch Electron subprocesses, prefix:

`bash .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-headless-run.sh`

The existing wrapper prefers installed Xvfb tooling or `/tmp/opencode/moeb5-xvfb/usr/bin`, requires `xauth`, chooses an automatically free authenticated display with `-nolisten tcp`, unsets inherited DISPLAY/XAUTHORITY/ELECTRON_RUN_AS_NODE and supplies absolute original `profile-v1/config.json` through `MOEB5_LOCAL_CONFIG`. Production/harness runtime code pins software rendering. Verify wrapper/tool availability; no package installation or desktop workaround. Expanded corpus resources use explicit `--config` below. Startup test child overrides are intentional and must remain unchanged. Do not run Electron suites concurrently. Capture command, environment/resource paths, exit code and completion markers in each ledger log.

### Task 1: Establish baseline and final consumer/preservation inventory

**Files:** Move the approved external design and this plan into repository plans after execution authorization; update their status/references. Modify `docs/architecture/p1-dependency-audit.md`; create ignored ledger `baseline.md`, `retirement-inventory.json`, `preservation-before.json`, `assertion-disposition.md`.

**Interfaces:** Consumes approved design and current checkout. Produces exact delete/preserve/package consumer inventory and before-identities for later tasks; JSON records identify path, classification, consumers, side effects, replacement/future stage and checks. Preservation entries contain relative path and SHA-256, including local resources only in ignored evidence.

- [ ] Recheck Git; read both artifacts and current AGENTS.md. If unrelated work or a different base affects scope, stop for user decision; never reset it.
- [ ] Enumerate tracked require/import, HTML/script, CSS/asset, dynamic reference, IPC, tests, scripts and builder consumers for each proposed deletion. Record preexisting unresolved references separately; do not opportunistically fix them.
- [ ] Hash preserved tools/input/doc/UI/palette/senders/textmode/fonts/auxiliary UI/touchbar/hourly-saver and all build assets. Record private resource/accepted-snapshot identities using existing verifiers; never publish private paths/hashes/artwork in public fixtures.
- [ ] Inspect every legacy-controller and obsolete-test responsibility. Map each old assertion to current supported test coverage or an explicitly retired feature; record useful workflow references before deletion.
- [ ] Run public tests and the full final command matrix in Task 6 as baseline. Expected: public optional local-resource skip only; 170 configured core tests and every required Electron/authentic completion marker, nine startup cases, unchanged 31 corpus outcomes and original identities. Missing prerequisites or failures block deletion.
- [ ] Update current audit with final inventory and caveats while preserving dated historical findings. Submit this task for review before Task 2.

### Task 2: Remove dormant main/menu orchestration and obsolete facade

**Files:** Modify `app/moebius.js`, `app/menu.js`, `app/window.js`, `test/electron/routing-tests.js`, `test/electron/config-tests.js`; create `test/big5/retirement.test.js`; delete `app/backend-ipc.js`; update audit/evidence.

**Interfaces:** Keep file/interface map above. `new_modal` returns the existing BrowserWindow; deleting facade registration must not change generic parent/remote lifecycle. Existing Big5 config handler still determines authority from registered document ownership, not modal registration. Existing obsolete channel list/false handlers remain in main.

- [ ] Add Node test `application_source_has_no_inert_legacy_registrar`: main/menu must not contain `ipcMain: {on() {}}` or disabled `if (false)` route blocks; window must not import backend-ipc and that file must be absent. Use targeted source assertions as retirement evidence, not a substitute for runtime checks.

```js
// retirement.test.js uses node:test, node:assert/strict and node:fs;
// resolve repository paths from __dirname, not the process working directory.
for (const name of ['app/moebius.js', 'app/menu.js']) {
    const source = fs.readFileSync(path.resolve(__dirname, '../..', name), 'utf8');
    assert.doesNotMatch(source, /ipcMain:\s*\{on\(\)\s*\{\}\}/);
    assert.doesNotMatch(source, /if\s*\(false\)/);
}
assert.equal(fs.existsSync(path.resolve(__dirname, '../../app/backend-ipc.js')), false);
assert.doesNotMatch(fs.readFileSync(path.resolve(__dirname, '../../app/window.js'), 'utf8'), /backend-ipc/);
```

- [ ] Run `node --test --test-name-pattern=application_source_has_no_inert_legacy_registrar test/big5/retirement.test.js`; expect genuine failure on existing facade/dead route scaffolding.
- [ ] Strengthen config's actual rendering-modal test: assert it is parented to the document; config invoke returns `UNAUTHORIZED`; obsolete `sendSync('set_fkey', {id: win.id, num: -1, fkey_index: 0, code: 220})` returns false; no preferences/document mutation. Keep existing static/foreign and before/after-validation assertions.
- [ ] Remove only audited dead main/menu bodies/imports/state and facade hook/file. Keep real Electron access, supported menus, registered Big5 identity, request ownership, config selection/error delivery, form-focus and close behavior. Keep default/query compatibility tests and all 60 rejection names unchanged. No live session/core edits.
- [ ] Run focused Node retirement test (PASS), public core, Xvfb `npm run test:big5-ui`, Xvfb `node_modules/.bin/electron test/electron/config-harness.js`, and Xvfb `node test/electron/startup-process-tests.js`. Expected: supported UI/security checks and all nine startup cases pass, no timeout or early exit.
- [ ] Review source diff against live channel inventory and existing corrected startup/session contracts. Submit task evidence for independent review.

### Task 3: Delete exclusive network/backend implementation, preserve tools/assets

**Files:** Delete `app/legacy-controller.js`, root `server.js`, `app/server.js`, `app/discord.js`, `app/web_client/{script,web_canvas,web_doc}.js`, `server/{index.html,script.js,style.css}`, `test/electron/{legacy-tests,modal-tests}.js`; modify `package.json` to remove `build-script`; modify retirement/routing tests and audit.

**Interfaces:** Consumes reviewed final deletion list and preservation hashes from Task 1. No new production interface. Preserved source graph remains reference-complete but unloaded; removal of test modules changes no active harness stage.

- [ ] Add named Node test `exclusive_legacy_entrypoints_are_absent`: every exact deletion path above is absent and package scripts have no `build-script`. Add `preserved_migration_and_attribution_sources_exist`: enumerate Task 1's public preserved-path list, require existence and validate literal relative JS imports resolve. Dynamic references remain separately audited; do not claim a regex proves runtime reachability.

```js
// retiredPaths is exactly the Task 3 deletion list, including individual filenames.
for (const name of retiredPaths) assert.equal(fs.existsSync(path.resolve(root, name)), false, name);
assert.equal(Object.hasOwn(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).scripts, 'build-script'), false);
// preservedPaths contains public source/build paths only, never private resources.
for (const name of preservedPaths) assert.equal(fs.existsSync(path.resolve(root, name)), true, name);
```

- [ ] Run `node --test --test-name-pattern='exclusive_legacy_entrypoints_are_absent|preserved_migration_and_attribution_sources_exist' test/big5/retirement.test.js`; expect deletion test RED while preservation test passes before deletion.
- [ ] Delete only named files and remove the browser build script. Update routing cache assertions to include server/web-client implementation and remove misleading wording that deleted test modules are retained. Keep assertions that none loads in normal main/document startup.
- [ ] Rerun the focused Node tests, public core and Xvfb UI/config/authentic workflow checks. Verify real acknowledgement animation and Escape closure, not just HTML presence.
- [ ] Recompute preserved source/build hashes; require exact equality with Task 1. Reconcile every retired legacy assertion in the audit without erasing its historical evidence. Submit task for review.

### Task 4: Prune verified exclusive package declarations and lockfile branches

**Files:** Modify `package.json`, `package-lock.json`, retirement tests and dependency audit.

**Interfaces:** Consumes Task 1 package-consumer evidence and Task 3 removals. Produces matching manifest/lockfile roots with removed direct dependencies and unchanged retained versions/resolutions/integrities.

- [ ] Recheck all tracked references after deletion. Confirm exclusive direct removals: `browserify`, `express`, `ws`, `discord-rpc`, `discord.js`; remove `jquery`, `react`, `react-dom` only if the final non-JS/dynamic/build audit confirms no consumers. If a consumer appears, preserve it and document why; do not expand refactoring.
- [ ] Add Node test `retired_direct_dependencies_are_absent`: approved removed names must be absent from dependencies/devDependencies and lockfile `packages['']`. Test `retained_direct_dependency_versions_are_unchanged` pins retained manifest declarations to Task 1 baseline. Do not assert retired names vanish transitively when another retained dependency requires them.

```js
for (const name of removedPackages) {
    for (const manifest of [pkg, lock.packages['']]) {
        assert.equal(Object.hasOwn(manifest.dependencies || {}, name), false, name);
        assert.equal(Object.hasOwn(manifest.devDependencies || {}, name), false, name);
    }
}
for (const [name, version] of Object.entries(retainedVersions)) {
    assert.equal(pkg.dependencies?.[name] ?? pkg.devDependencies?.[name], version, name);
}
```

- [ ] Run targeted Node test; expect RED on current direct declarations.
- [ ] Prepare a temporary isolated manifest/lockfile copy under `/tmp/opencode/`; reconcile only removals with `npm install --package-lock-only --ignore-scripts --offline --no-audit --no-fund`. This is lockfile metadata work, not dependency installation; never operate on repository node_modules. If cache is insufficient, stop rather than install or use network.
- [ ] Reject any candidate that changes retained locked version/resolution/integrity, drops a shared dependency or adds packages. Apply only a reviewed removal-only lockfile delta to repository files. The candidate root manifest and lockfile must agree. No manual guessed transitive pruning.
- [ ] Run focused Node/package checks, public core and configured Xvfb full suite. Existing node_modules can mask accidental missing declarations: independently trace every surviving external source import to a declared direct dependency (built-ins excepted) and validate retained dependency closure against the lockfile. Submit task for review; no clean install is claimed.

### Task 5: Align routing metadata, user documentation and completed audit

**Files:** Modify `electron-builder.yml`, `README.md`, `docs/architecture/p1-dependency-audit.md`, retirement tests. No branding/runtime/build-target redesign.

**Interfaces:** Builder associations advertise only supported `.ans` import and provisional `.mb5` project routes; exact output/saving contracts remain the existing classifier/session implementations.

- [ ] Add Node test `builder_associations_match_supported_file_routes`: read existing simple association entries and assert normalized extensions equal `['ans', 'mb5']`. Run targeted test; expect RED on legacy declarations.

```js
const yaml = fs.readFileSync(path.join(root, 'electron-builder.yml'), 'utf8');
const extensions = [...yaml.matchAll(/^\s+- ext:\s*\.?([a-z0-9]+)\s*$/gm)].map(m => m[1]);
assert.deepEqual(extensions.sort(), ['ans', 'mb5']);
```

- [ ] Remove `.bin/.xb/.diz/.nfo/.asc` association blocks; retain `.ans`, add `.mb5` using existing document icon/Editor conventions with name `MoeB5ius Editable Project (provisional)`. Do not alter Electron version, platform targets, product/app IDs, extraResources or assets.
- [ ] Update README supported startup/setup/Open/editable-save/PNG guidance and limitations; remove active server instructions or explicitly identify their upstream historical status. Preserve credits, copyright, licence text/links and font/artwork acknowledgements. Do not promise unavailable tools/IME or `.ans` Save.
- [ ] Complete audit dispositions: live workflow, retired routes/packages, retained attribution graph, exact source/tool migration register, assertion replacements and known risks. Every preserved artist candidate names reusable parts, unsafe dependencies, P2/P4/research stage and unresolved semantics; preservation is not availability.
- [ ] Run targeted Node metadata test, public core and `git diff --check`. Check local Markdown link targets in edited README/audit and moved design/plan against repository paths; distinguish historical references from new broken links. Verify preserved notices/assets against baseline and inspect final supported menu/README claims. No packaged-build or cross-platform acceptance claimed. Submit task for review.

### Task 6: Final regression, independent review and user acceptance

**Files:** No speculative product changes. Record ignored final command/results/review evidence; create `docs/superpowers/plans/2026-10-07-p1c-acceptance-handoff.md` with acceptance pending until user confirmation. Update current audit acceptance status only when evidenced.

**Interfaces:** Consumes reviewed Tasks 1–5; produces reproducible umbrella P1 evidence and an honest acceptance/handoff record.

- [ ] Run the following sequentially, capturing exact exit codes and completion markers. Electron/subprocess commands all use the headless prefix above:

| Command | Required result |
| --- | --- |
| `env -u MOEB5_LOCAL_CONFIG npm run test:big5` (no headless prefix) | Public checks pass; optional authentic skip explicitly reported |
| `npm run test:big5-all` | 170 baseline configured core checks plus retirement tests; zero missing-resource skips; all Electron/authentic stages complete |
| `node_modules/.bin/electron test/electron/config-harness.js` | Real native resource validation, remembering, static/modal/foreign rejection pass |
| `node test/electron/startup-process-tests.js` | All nine production startup cases pass |
| `npm run test:big5-authentic-workflow` | Final completion marker; warning/split/history/save/reopen/edit/PNG/resource/exclusion/Help checks pass |
| `npm run test:big5-corpus -- --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json` | Exact 31 reviewed outcomes; 28 supported renders unchanged; three exclusions unchanged |
| `npm run compare:big5` | Both original snapshots exact; documented converter differences retained |
| `node .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-verify-resources.js` (no headless prefix) | 62 originals/12 recorded resources, original profile identity and 393 pairs unchanged |
| `git diff --check` (no headless prefix) | Clean whitespace |

- [ ] Recheck preserved source/build hashes and accepted manifest/provenance/frozen PNG identities against Task 1. Inspect entire diff, deletion/reference inventory, direct declarations/lockfile closure, live IPC list and preservation register. Request independent whole-change review and address only authorized scoped findings with regression evidence.
- [ ] If a functioning-headless timeout or Close/modal stall occurs, retain logs and stop acceptance for systematic diagnosis. Never replace failed evidence with an unexplained passing retry or weaken assertions.
- [ ] Provide focused manual guide using existing remembered setup or `.local-corpus/moebius-experiment/p1b-resource-setup/config.json`: startup, B5-0030 warning/edit/split/undo/new-path save/Close/reopen/continued edit/PNG, dirty-Close Cancel then successful Close, original-profile project recovery, tall B5-0018/PNG, rejected imports preserving work, Help/Escape. Never overwrite artwork/projects/preferences to force setup.
- [ ] Wait for explicit user acceptance. Before confirmation, state automation results and manual gate pending. After confirmation, record scoped Linux umbrella P1 acceptance, retained historical Close risk, unchanged 31 outcomes and deferred P2–P5/BBS work. Leave changes unstaged and give handoff path; no commit/merge assumption.

## Plan self-review and execution handoff

Coverage: design scope/inventory → Tasks 1–5; preservation/security → Tasks 1–4; metadata/docs → Task 5; all verification/human/evidence boundaries → Task 6. Review Focus cases each have owned checks. Existing function signatures are preserved; no new production subsystem is introduced. The lockfile gate prevents undeclared packages from being hidden by old node_modules. Task 1 baseline failures halt work; future user acceptance is not pre-recorded.

Approved method: subagent-driven, with narrowly scoped Luna implementers and independent reviews, coordinated by Sol. Cleanup can quietly remove a necessary consumer, so each retirement/package task merits its own review gate. The user approved this plan, selected this method and authorized execution in the current checkout; manual acceptance remains pending.
