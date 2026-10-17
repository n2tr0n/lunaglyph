# P4e Personal Character Banks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for Sol-led native execution, or superpowers:subagent-driven-development if the user selects delegated execution. Follow project-local ownership rules. Steps use checkbox syntax for tracking.

**Goal:** Add application-wide, profile-scoped favourites and named twelve-slot character banks without changing artwork storage or existing drawing semantics.

**Architecture:** Keep immutable fixed catalogues separate from a pure personal-bank model. Main serializes revision-checked preference operations and publishes saved collections; a renderer coordinator owns local navigation, unsaved proposals and lifecycle guards. A separate management view reuses catalogue selection, glyph previews and exact-byte activation.

**Tech Stack:** Existing CommonJS JavaScript, Node test runner, Electron 28 and isolated Xvfb; no added dependency.

**Spec:** `2026-10-13-p4e-personal-character-banks-design.md` beside this plan. User approved the written spec in chat on 2026-10-13, superseding its original review-status heading. Approval includes its proposed limits and recovery rules.

**Status:** Plan and recommended Sol-led execution approved by the user on 2026-10-13; user chose the current p4e checkout. Both authoritative documents now live under `docs/superpowers/plans/`, replacing their temporary Plan-mode copies. Preserve the early artist-feedback gate before Task 4. No Git writes authorized.

## Global Constraints

- Application-wide preferences, separated by exact profile fingerprint; no `.mb5` schema, model, mapping, font, renderer-algorithm or third-party asset change.
- 32 stored profiles; 64 custom banks per profile; exactly 12 slots per custom bank; 1,024 favourites per profile.
- Names: trim outer whitespace; 1–64 Unicode scalar values and at most 256 UTF-8 bytes; reject control characters, malformed surrogates and exact duplicate trimmed names within a profile. Do not normalize names or byte identities.
- Main-generated bounded bank IDs; safe-integer revisions; refuse exhaustion rather than wrapping. Mutation payload maximum 16 KiB serialized UTF-8; saved personal-bank record maximum 4 MiB UTF-8. No eviction/truncation.
- Capture immutable operations at receipt; reject accessors, sparse/named arrays, unexpected own fields and invalid bytes. Preserve exact aliases; unavailable retained identities are visible and disabled.
- Fixed banks and existing navigation storage remain compatible. Management must not mutate artwork, dirty state, artwork history or brush colours.
- A failed/conflicting change remains visibly unsaved locally. No further management mutations until retry/discard. Leaving with unsaved work requires discard-or-stay; do not broadcast it as saved.
- Electron verification uses authenticated isolated Xvfb via `scripts/headless-run.sh`, pinned software rendering and exact existing resources. Never use the desktop display or run Electron suites concurrently.
- No package installation, corpus reacquisition, baseline refresh, weakened assertions, relaxed deadlines or claims of Windows/macOS, IME, public-release rights or BBS/ANSI fidelity.
- No stage/commit/amend/push. Preserve `docs/final-polish.md` and unrelated work; leave execution changes unstaged.

## Review Focus

1. A stale retry targeting a bank deleted in another window must not resurrect it or overwrite a newer assignment (Tasks 2/4).
2. The chooser's favourite/assignment action must not insert artwork, navigate unexpectedly, or accept a late selection into another slot/profile (Tasks 3/4).
3. Lost acknowledgements, older initial reads and duplicate publications must not replay a mutation or clear an unresolved local proposal (Tasks 2/4).
4. Malformed persisted data, unknown but structurally valid identities, dangerous names and oversized IPC must not destroy preferences or become executable HTML/placeable content (Tasks 1–3).
5. Immediate Close/Open/resource replacement during a gated write or deletion confirmation must preserve discard-or-stay, commit authorization and existing artwork close decisions (Tasks 2/4/5).

## File and Interface Map

Create:

- `app/big5/personal-banks.js`: pure schema, immutable operations, reducer and catalogue resolution.
- `app/big5/personal-bank-client.js`: revision-aware renderer state, pending/unsaved proposal and transport lifecycle.
- `app/big5/personal-bank-manager.js`: focus-owning management DOM; no direct disk/session edits.
- `app/big5/personal-bank-lifecycle.js`: controller-side drain, leave decision and activation ownership.
- `app/big5-personal-bank-ipc.js`: strict owned subscription/mutation/publication boundary.
- `test/big5/personal-{banks,bank-preferences,bank-ipc,bank-client,bank-lifecycle}.test.js`.
- `test/electron/personal-bank-{harness,view-tests,interaction-tests,authentic-tests,process-tests}.js`.
- `test/electron/personal-bank-{manager-harness,manager-tests,prototype}.js`: isolated manager verification and the approved throwaway early-feedback composition, without a normal-startup test adapter.

Modify:

- `app/big5/preference-store.js`, `app/prefs.js`, `app/moebius.js`: shared durable queue, main service and authorized windows.
- `app/big5-config-validation.js`: return the already validated profile for main-owned known-profile caching; preserve existing validation checks.
- `app/big5/character-bank-view.js`: personal sources, explicit chooser modes/favourite affordance; retain fixed callbacks/behaviour.
- `app/big5/panel.js`, `app/big5/controller.js`: narrowly wire personal components, current brush favourite action, focus, close/resource lifecycle and idle drains.
- `app/css/big5.css`: management layout using existing styles; not a toolbar redesign.
- Existing bank input/view/preference/IPC tests where they own unchanged-contract regressions.
- At execution: add `docs/superpowers/plans/2026-10-13-p4e-personal-character-banks-execution.md` and update only relevant P4e status in `docs/architecture/project-spec.md`.

No product scripts need to be added to `package.json`; focused harness commands below are explicit. Keep new tests discoverable by the existing Node glob.

### Shared data contracts

Use these names consistently across tasks; JSON-like shapes below are contracts, not public document-format APIs.

```text
ByteKey = lowercase two- or four-hex-digit string
Bank = {id: 32 lowercase hex digits, name: string, slots: Array(12)<ByteKey|null>}
Navigation = {kind: 'fixed'|'favourites'|'custom', bankId: string|null, page: integer}
ProfileBanks = {revision: integer, favourites: ByteKey[], banks: Bank[], navigation: Navigation}
PersonalPreferences = {version: 1, profiles: {[profileHash]: ProfileBanks}}
```

`fixed` and `custom` navigation use page zero; `fixed`/`favourites` require null bankId. `favourites` page is bounded by its current count, treating empty as one display page. `custom` references a present stable bank ID. Initial profile state is revision zero, empty favourites/banks and fixed navigation. Fixed group/pages continue living in `big5_character_banks`; personal state uses new key `big5_personal_character_banks`. Navigation operations never force subscribed peers to change their local source/brush; new windows/restarts may restore the last saved source.

Operation union (each variant has exactly its listed own-data fields):

```text
{type:'favouriteAdd'|'favouriteRemove', key:ByteKey}
{type:'createBank', name:string}
{type:'renameBank', bankId:string, name:string}
{type:'deleteBank', bankId:string}
{type:'moveBank', bankId:string, delta:-1|1}
{type:'assignSlot', bankId:string, slot:0..11, key:ByteKey|null}
{type:'navigate', navigation:Navigation}
```

IDs are allocated with `crypto.randomBytes(16).toString('hex')` in main once per admitted changed create operation; retry collision generation a bounded three times, then fail without mutation. Capture the allocated ID for all recomputations inside that transaction: its snapshot/pre-commit callbacks must never generate different IDs. Renderer optimistic create previews may use a private draft ID, never submit it as a canonical target. On success replace it with main's canonical bank ID; on failure retain the draft only for local browsing/drawing/retry/discard. Retrying create submits the captured name, not an invented persistent ID. Changed operations increment revision once; idempotent add/remove, unchanged assignments/names/navigation and move past an end return unchanged without increment. A missing target bank is an error, never an implicit create. Deletion repairs saved custom navigation to Favourites; favourite removal clamps its saved page.

Mutation request: `{id, subscriptionId, requestId, expectedRevision, operation}`. Main-issued subscription IDs are 32 hex digits; request IDs are 32 renderer-generated hex digits captured once per attempt. Profile ownership comes from the subscription, not a mutation-supplied path or profile table. Subscribe request: `{id, profileHash}`; unsubscribe: `{id, subscriptionId}`. Responses: `{ok:true, subscriptionId, profileHash, requestId, state}` or `{ok:false, error:{code,message}, state?}`; subscribe success omits requestId. Publications carry `{subscriptionId, profileHash, state}` on `big5_personal_banks_changed`. All returned/publication states are validated. Use `PERSONAL_BANK_CONFLICT`, `PERSONAL_BANK_INVALID`, `PERSONAL_BANK_LIMIT`, `PERSONAL_BANK_TARGET_MISSING`, `PERSONAL_BANK_SAVE_FAILED` and `UNAUTHORIZED` for these distinct failures.

Main keeps at most one active subscription per window and one unresolved mutation per subscription. Retain the most recent completed request ID/result per subscription, so retransmitting an unacknowledged attempt cannot execute it twice; reusing that ID with another payload is invalid. Explicit retry after a known conflict/disk failure uses a new request ID and the refreshed revision. Publication is revision-monotonic; identical revisions are idempotent, not a reason to clear local unsaved work.

## Task 1: Pure personal-bank contracts

**Owner:** Sol establishes shared contracts; isolated settled test expansion may be delegated to Luna after explicit model/variant resolution.

**Files:** create `app/big5/personal-banks.js` and `test/big5/personal-banks.test.js`.

**Interfaces:** export `emptyPersonalProfile() -> ProfileBanks`, `capturePersonalOperation(value) -> frozen Operation`, `validatePersonalPreferences(value) -> frozen PersonalPreferences` (undefined means empty root), `reducePersonalBanks(state, operation, {createBankId, lookupEntry}) -> {changed, state}` and `resolvePersonalEntry(key, catalog) -> {key, bytes, entry, available, reason}`. `lookupEntry(key)` returns trusted membership or null; absent resolver permits structurally valid retained keys but grants no rendering/placement availability. Resolution failure reasons are `UNMAPPED_CHARACTER`, `MISSING_GLYPH` or existing preview failure. Persisted validation checks structure, not current font coverage. No getter/proxy trap may execute during capture; follow existing `node:util.types.isProxy` ingress conventions.

- [ ] Write tests `favourites_keep_byte_aliases_and_addition_order`, `custom_slots_stay_twelve_without_compaction`, `bank_ids_survive_rename_and_reorder`, and `navigation_repairs_after_removal`. Assert distinct alias keys remain distinct, duplicate favourite add is unchanged, remove/readd appends, null slots never become spaces, repeated keys in different slots work, and deletion never changes unrelated banks.

  Representative assertions (use fixture-provided distinct byte aliases for the alias case):

  ```js
  const start = emptyPersonalProfile();
  const options = {createBankId: () => "a".repeat(32)};
  const created = reducePersonalBanks(start, {type: "createBank", name: " Lines "}, options);
  assert.equal(created.state.banks[0].name, "Lines");
  assert.deepEqual(created.state.banks[0].slots, Array(12).fill(null));
  const assigned = reducePersonalBanks(created.state,
      {type: "assignSlot", bankId: "a".repeat(32), slot: 1, key: "41"}, options);
  assert.deepEqual(assigned.state.banks[0].slots.slice(0, 3), [null, "41", null]);
  assert.equal(assigned.state.revision, 2);
  assert.equal(reducePersonalBanks(assigned.state,
      {type: "assignSlot", bankId: "a".repeat(32), slot: 1, key: "41"}, options).changed, false);
  ```
- [ ] Write `all_limits_and_hostile_shapes_are_refused`: exact 32/64/12/1024 boundaries, 64 scalars/256 UTF-8 bytes, C0/C1 controls, malformed surrogate, exact trimmed duplicate names, extra/symbol/non-enumerable fields, proxies, accessor counters zero, sparse/named arrays, invalid hex/lead/trail/control byte, revision overflow and 4 MiB root cap. Assert inputs remain untouched and valid unknown keys survive persisted validation but resolve disabled.
- [ ] Run RED: `node --test test/big5/personal-banks.test.js`; record expected missing-feature assertion failures before product implementation. Missing exports may explain the first failure, but do not count syntax/environment failure as behavioural RED.
- [ ] Implement the exports and operation union above. Deep capture all nested data; freeze returned state; reuse immutable catalogue identity rather than Unicode encoding. Names render as text later. Trusted membership is required for additions/assignments when supplied, but remove/clear remain possible for unavailable entries.
- [ ] Run GREEN with the same focused command, then `node --test test/big5/character-banks.test.js test/big5/bank-preferences.test.js`. Record counts/exits; preserve fixed ordering/fingerprints and existing preference tests.

## Task 2: Serialized durable service and multi-window ownership

**Owner:** Sol; preference transactions, IPC authorization and concurrency are coupled trust-boundary work.

**Files:** create `app/big5-personal-bank-ipc.js`, `test/big5/personal-bank-preferences.test.js`, `test/big5/personal-bank-ipc.test.js`; modify preference store, prefs exports, main registration and validated-profile return listed above.

**Interfaces:** add store `readPersonalBanks(profileHash) -> ProfileBanks` and `mutatePersonalBanks(profileHash, {expectedRevision, operation}, {authorize, createBankId, lookupEntry}) -> Promise<ProfileBanks>`. Reuse the store's existing `pending` queue and `transaction`; compare revision inside the serialized transaction, including its fresh pre-commit recomputation, and leave memory/disk unchanged on any error. Error results may attach last canonical state for conflict/recovery. Export through `app/prefs.js`.

`registerPersonalBankIPC({ipcMain, getDocument, read, mutate, lookupProfile}) -> {dispose()}` registers `big5_personal_banks_subscribe`, `big5_personal_banks_mutate`, `big5_personal_banks_unsubscribe` and owns publication/subscription cleanup. Registration must be idempotent. `lookupProfile(hash)` returns a main-known immutable profile or null; never accept a renderer-supplied mapping/path as a trusted resolver.

- [ ] Write `personal_and_existing_writes_merge_without_lost_keys`: concurrently save personal operation, existing bank navigation and Big5 config while an injected legacy preference change interleaves; reconstruct from actual JSON5 disk and assert all keys survive. Gate temporary-file writes to assert success is not reported before commit and failures in create/write/rename leave last durable state unchanged. Count ID-generator calls during repeated transaction snapshots and assert exactly one allocated ID appears in both saved state and acknowledgement.
- [ ] Write `same_revision_competitors_conflict_without_overwrite`, `deleted_target_retry_cannot_resurrect`, `malformed_saved_record_is_preserved`, `revoked_sender_cannot_commit`, and `duplicate_request_id_never_replays`. Assert exactly one competing mutation commits, stale response includes latest state, request retransmission returns its prior result, altered payload under reused ID fails, and profile/size/ID/extra-field bounds are enforced before work/publication.
- [ ] Write owned IPC tests for two same-profile windows versus another profile, absent/wrong main frame, destroyed/replaced window, subscription replacement during a gated mutation, late unsubscribe, failed reply after durable commit, and listeners removed on destruction/disposal. Assert durable commits still publish to remaining authorized peers even if the initiating reply loses ownership; late/revoked writes must not commit.
- [ ] Run RED: `node --test test/big5/personal-bank-preferences.test.js test/big5/personal-bank-ipc.test.js`.
- [ ] Implement durable store methods and IPC. Capture before queueing, bound serialized mutation data to 16 KiB after strict descriptor validation, check authorization at commit and reply, and publish only canonical committed states. Check the full new root against 4 MiB before replacement. Invalid saved root must block personal writes without silently repairing it or affecting fixed-bank usability.
- [ ] Wire main-known profile caching: return `config.profile` from existing `validateBig5Config` after its unchanged native font validation; cache that result by fingerprint in main's validation wrapper. At window creation, load its main-selected config with `loadLocalConfig` and cache its hash-checked profile when available; preserve normal setup-error recovery if it fails. Do not load renderer-supplied arbitrary paths or chase new resources for personal banks. Uncached old-project profiles use structural storage checks plus mandatory renderer catalogue gating.
- [ ] Run GREEN with the focused command, then `node --test test/big5/bank-preferences.test.js test/big5/bank-ipc.test.js`. Retain original config authorization/validation coverage found by the existing test glob. Record all evidence; no commits.

## Task 3: Reviewable personal-bank interaction and early feedback

**Owner:** Sol defines the view interfaces and reviews integration. A scoped, settled manager DOM/style/test task is suitable for Luna/medium after resolving available model ID and explicit variant; no helper dispatch by the implementer.

**Files:** create `app/big5/personal-bank-manager.js`, `test/electron/personal-bank-view-tests.js` and `test/electron/personal-bank-harness.js`; modify character-bank view, panel and CSS. This task uses an in-memory adapter for early interaction feedback; it must be labelled prototype, not durable/multi-window completion.

**Interfaces:** `createPersonalBankManager({root, catalog, renderGlyph, rendering, getTypingColors, getState, mutate, chooseCharacter, onModalState, focusArtwork}) -> {open(), close(), update(), isOpen(), dispose()}`. `mutate(operation) -> Promise<{ok, error?, state?}>` does not edit the session; `getState()` returns effective `ProfileBanks`. `chooseCharacter({initialKey, onChoose, onCancel}) -> boolean` opens explicit assignment mode in the existing chooser; callbacks are owner-bound, `onChoose(key)` receives one ByteKey and `onCancel()` performs no mutation. Extend `createCharacterBankView` with optional `personalState`, `onPersonalOperation`, and `onPersonalNavigation` inputs plus `updatePersonal(state)`, `openAssignmentChooser({initialKey, onChoose, onCancel}) -> boolean`, `getActiveSource() -> string` and `restorePersonalNavigation(nav) -> boolean`. Existing callers without personal options retain fixed-only behaviour and original navigation snapshot shape. `onPersonalOperation` has the same result contract as manager `mutate`; `onPersonalNavigation(nav)` selects/persists the local source through the client rather than the fixed-navigation callback.

Source IDs use `personal:favourites` and `personal:bank:ID`, distinct from immutable category IDs. For ordinary chooser browsing from a personal slot, browse All characters initially highlighted at its exact key; ordinary choose updates brush/fixed navigation as before, never assigns a personal slot. Assignment mode returns a key without touching brush, active source or artwork. Chooser per-entry favourite controls operate independently without closing it. Manager's nested chooser owns focus over the parent modal; Escape unwinds only one level.

- [ ] Write view tests `favourite_actions_do_not_choose_or_insert`, `custom_source_preserves_empty_slots`, `assignment_cancel_and_clear_are_explicit`, `management_names_are_text`, and `nested_focus_and_delete_confirmation`. Assert exact callbacks/keys, twelve stable labels, names such as `<img>` remain literal text, unavailable slots stay visible/removable, and canceled or blur-retired deletion cannot fire later. Assert bank-only switching leaves brush selection unchanged.
- [ ] Add harness `--view --config PATH`: isolated Electron view test, existing software runtime, owned temporary user data, pinned resources, 115-second internal watchdog and established 120-second outer bound. Print resource identity and named PASS groups; no production test hooks.
- [ ] Run RED: `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --view --config app/big5/data/default-config.json`.
- [ ] Implement manager/chooser/source interaction, separate favourite controls and current-brush action. Keep explicit slot target captured before asynchronous chooser work. Render current-page glyphs only, generation-check callbacks, preserve existing renderer/export revision isolation, and reuse Typing-colour preview rules.
- [ ] Run GREEN using the view command, then existing bank view/input stages: `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/character-banks-harness.js --view --config app/big5/data/default-config.json` and the same command with `--input` replacing `--view`. Run sequentially.
- [ ] Request early Linux feedback on the narrow demonstrator: favourite a two-cell brush, see its F-key slot; create a named bank; assign/clear F2 without shifting F3; choose versus assign without drawing. Provide a user-launched `--prototype` mode of the test harness with throwaway in-memory state and an explicit non-persistent label; automated `--view` remains headless and bounded. Do not add a temporary prototype adapter to normal product startup. Stop at this human-feedback gate before Task 4; changes to approved semantics need user agreement.

## Task 4: Production renderer state, navigation and lifecycle

**Owner:** Sol; shared renderer/controller lifecycle must not be assigned to a weaker isolated implementer.

**Files:** create `app/big5/{personal-bank-client,personal-bank-lifecycle}.js`, `test/big5/{personal-bank-client,personal-bank-lifecycle}.test.js`, `test/electron/personal-bank-interaction-tests.js`; modify controller/panel narrowly and extend personal harness `--interaction` mode.

**Interfaces:** `createPersonalBankClient({profileHash, transport, lookupEntry, publish}) -> {start(), snapshot(), submit(operation), retry(), discard(), setLocalNavigation(nav), idle(), dispose()}`. Transport has `subscribe(profileHash)`, `mutate(request)`, `unsubscribe(subscriptionId)`, `onChanged(listener)->removeListener`. Snapshot is `{canonical, effective, phase:'loading'|'ready'|'saving'|'unsaved'|'invalid', pendingOperation, feedback, localNavigation}`. Only one captured pending operation is allowed; `effective` retains its proposal while unsaved and canonical tracks newer peer state independently. `publish(snapshot)` is never artwork/session publication.

`start`, `submit`, `retry` and `setLocalNavigation` return Promises of `{ok, error?, state?}`; `discard` resolves local state synchronously without a write. `setLocalNavigation` updates local source immediately and submits the corresponding captured navigate operation; while a mutation is saving/unsaved, browsing remains possible but does not create a second persisted mutation or replace the pending proposal. Transport attaches the owning window ID to requests and validates reply ownership. Draft-bank selection is session-local until main returns its canonical ID; do not persist a draft ID. Manager uses client effective state and forwards operation results. Bank bar uses effective collections plus `localNavigation`, never peer navigation directly.

`createPersonalBankLifecycle({client, finishStroke, confirmDiscard, isCurrent}) -> {beforeLeave(), idle(), retire()}`: `beforeLeave()->Promise<boolean>` drains already admitted work, then asks discard-or-stay if still unsaved; false means no lifecycle dispatch. `confirmDiscard` presents buttons Stay/Discard, defaults/cancels to Stay, and must remain bound to the owned profile/panel generation. `retire` invalidates callbacks/subscriptions after approved leave or activation. Do not add personal commands to the session model.

- [ ] Write `newer_publication_cannot_replace_unsaved_proposal`, `initial_read_cannot_roll_back_new_revision`, `retry_recaptures_revision_not_target`, `unknown_outcome_retransmits_same_request`, `failed_create_uses_only_local_draft_id`, and `navigation_publication_does_not_jump_peer`. Assert disk/conflict warnings persist, subsequent mutations are blocked, retry of a deleted target fails without creation, duplicate reply/publication cannot clear another pending operation, and latest canonical data drives discard.
- [ ] Write lifecycle tests `stay_prevents_open_close_and_resource_replace`, `discard_precedes_artwork_save_prompt`, `gated_write_drains_before_close_ready`, `canceled_leave_keeps_client_usable`, and `old_profile_callbacks_cannot_assign`. Include caller mutation while a stroke drains, late confirmation resolution after blur/activation, profile departure with failed write, and canceled artwork close after personal discard. Assert Stay retains both artwork and unsaved personal data; no double prompt, lost listeners or duplicate dispatch.
- [ ] Run RED: `node --test test/big5/personal-bank-client.test.js test/big5/personal-bank-lifecycle.test.js`.
- [ ] Implement client and lifecycle contracts. Renderer catalogue must validate availability for new favourite/slot assignments and all placement; preserve unavailable saved keys. Snapshot pending values before waits. An unknown transport outcome stays unsaved and first reconciles the same request ID; it must not become an automatic new-ID retry. Known failed/conflict retries explicitly use refreshed revision and revalidate target/availability.
- [ ] Wire profile-specific client creation/retirement in controller panel ownership. Feed manager and bank view without extending fixed `bank-preferences` schemas. Include client drains in `ui.idle()`, close-ready and unload cleanup; retain retired authorized writes until settled. Before every controller `open`, `revert`, `close` or `resolveResources` dispatch, run the guard even for direct `ui.command(...)`, not only menu `handleCommand`. Guard before asynchronous resource registration where departure could occur. New creates a separate window in current main routing and must not falsely discard this window's personal draft.
- [ ] Treat manager and nested chooser as modal focus ownership everywhere existing `chooserOpen()` gates F-key/native typing, drawing, shape/fill/sample receipt and focus IPC. Finish active stroke before opening and recheck lifecycle ownership afterward. Do not weaken composition quarantine, selection/preview guards or whole-context history. Keep current brush favourite action and peer collection updates from changing dedicated split choices.
- [ ] Write production interaction assertions: trusted F1–F12/glyph clicks use exact custom slots/aliases, insert/overwrite and Typing colours; custom brush Stamp/Freehand uses current Split attributes; management/favourite actions leave complete artwork context/history unchanged. Delay previews and mutation replies across bank/slot/profile changes. Exercise two windows, profile isolation, save failure, conflict, retry/discard, missing glyphs and deletion fallback. Harness `--interaction` starts real `app/moebius` windows and production controls, with isolated user data and test-only fault injection.
- [ ] Run production RED before wiring the product path, then GREEN: `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --interaction --config app/big5/data/default-config.json`. Repeat without `--config` for the original-profile environment, using profile-appropriate available identities rather than hard-coded full-UAO pages. Repeat core client/lifecycle commands. Run affected existing input/stamp/selection checks; retain native receipt and close-ready assertions.

## Task 5: Actual restart, authentic delivery, review and final acceptance

**Owner:** Sol; independent Sol review is a fresh separately resolved model session. No review or implementation agent may stage/commit.

**Files:** add `test/electron/personal-bank-authentic-tests.js`, `test/electron/personal-bank-process-tests.js`; extend personal harness `--authentic`, `--persistence --phase write|read --user-data PATH`. Add execution ledger and scoped roadmap status after evidence.

**Interfaces:** process runner accepts `--config PATH`, creates one owned `/tmp/opencode` user-data directory and launches sequential write/read Electron processes through `scripts/headless-run.sh`, each bounded at 120 seconds. Write phase exercises two simultaneous windows and closes normally; read phase verifies actual restart reconstruction and unrelated-preference sentinels. Process runner prints command/config/phase/exits, never reads or writes the artist's real preferences.

- [ ] Write restart workflow: favourite exact aliases, create/reorder/rename a custom bank with middle empty slot, persist personal source plus fixed category pages, close immediately after a gated admitted write, then genuinely restart. Assert exact canonical bytes/IDs/order/navigation, no draft data, preserved config/sentinel and no manufactured history. Add a second-window stale write and failure/retry case; retain explicit no-timeout-raising policy.
- [ ] Run restart RED against the missing/unfinished product behaviour, then GREEN with `node test/electron/personal-bank-process-tests.js --config app/big5/data/default-config.json`. The runner owns all headless child invocations; do not wrap it in an additional 120-second global limit. Repeat with `.local-corpus/moebius-experiment/profile-v1/config.json`. If already implemented, report this as integration verification, not invented new product RED; use a temporary scoped mutation to prove restart oracle sensitivity and restore it immediately.
- [ ] Write authentic B5-0021/B5-0012 workflow through existing intake-manifest resolution: import, select personal-bank glyph, ordinary F-key and split Stamp/Freehand edits, complete-context Undo/Redo, save `.mb5`, genuine Close/reopen, continued personal-bank editing, second save/Close/reopen and exact artwork-only PNG with visible UI overlays excluded. Assert project JSON has no personal-bank state and original/config/resource hashes remain unchanged.
- [ ] Run authentic GREEN: `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --authentic`. Use original pinned fixtures/resources; unavailable authentic resources block this gate, not an optional skip. Prove at least one exact-byte/slot or output assertion detects a scoped temporary mutation; label mutation evidence accurately.
- [ ] Obtain independent whole-change Sol review of spec/plan coverage, strict ingress, preference/IPC ownership, transaction/revision/request-ID correctness, pending UI/leave lifecycle, fixed-bank compatibility, exact drawing/history/output and test provenance. Resolve findings with focused regression RED/GREEN and scoped re-review. Do not dispatch while Plan mode prohibits implementation; resolve actual latest model/variant only when execution is approved.
- [ ] Run the final sequential matrix below on the reviewed corrected state. Preserve full local logs with exact command, exit, duration, test/PASS-group counts, config identity and SHA-256. Capture before/after identities for relevant source/tests/scripts/config/mapping/font/originals and log hashes. Rerun affected checks after any correction; old P4d evidence is not fresh P4e evidence.
- [ ] Request final Linux desktop checks after automation: favourites add/remove and restart; named-bank operations/clear/empty slots; F-key exact characters with Typing colours and current Split drawing; no management artwork Undo; two-window sharing/conflict recovery; editable save/Close/reopen/continued drawing and clean PNG. Record user-reported acceptance separately from automation. Do not mark P4e/P4f/P4 complete based on early prototype feedback.
- [ ] Update execution ledger, approved artifact locations and P4e roadmap evidence only to actual outcomes. Retain unknown/platform/rights/BBS limits and `docs/final-polish.md`; leave changes unstaged.

### Final sequential command matrix

Run from the repository root, no concurrent Electron processes. Internal and outer deadlines remain unchanged.

```sh
npm run test:big5
npm run test:big5-all
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --view --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --interaction --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --interaction
node test/electron/personal-bank-process-tests.js --config app/big5/data/default-config.json
node test/electron/personal-bank-process-tests.js --config .local-corpus/moebius-experiment/profile-v1/config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --authentic
npm run test:big5-banks -- --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/split-drawing-harness.js --interaction --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/split-drawing-harness.js --interaction
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/split-drawing-harness.js --authentic
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-freehand-authentic
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-colorize
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-colorize-authentic
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-corpus -- --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json
git diff --check
```

Additionally, for each literal filename `lines-process-tests.js`, `rectangles-process-tests.js`, `ellipses-process-tests.js`, `eyedropper-process-tests.js`, and `fill-process-tests.js`, run `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/FILENAME --config app/big5/data/default-config.json` and the same command omitting `--config`. These are ten sequential commands, not a parallel suite. Log their exact expanded invocations.

The wrapper's original configuration is `.local-corpus/moebius-experiment/profile-v1/config.json`; explicit default checks use `app/big5/data/default-config.json`. Retain exact font hash `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, face zero, fixed 10×20 cell geometry and runtime `linux-electron-28.0.0-chrome-120.0.6099.56-software`. Verify existing resources/configuration before running; never substitute or update accepted baseline output. Public optional fixture skips, configured tests, authentic workflows and manual desktop reports are different evidence classes.

## Self-review and Execution Handoff

Coverage: spec §§1/4 → Tasks 1/3/4; §5 → Tasks 1/2; §6 → Tasks 2/4/5; §7 → Tasks 1–4; §8 → all task test steps and Task 5 matrix/artist checks. Fixed catalogue/project storage remain unchanged; profile identity, unavailable content, conflicts, failure retention, leave decisions and authoritative artifact relocation each have an owning task. Review Focus cases are explicitly tested above. No implementation or product RED/GREEN was performed while writing this plan.

Recommendation: **Sol-led native execution** with independent Sol whole-change/correction review, and narrowly scoped Luna work only for a settled manager/view/test unit. The transaction, subscription, renderer-draft and leave lifecycle interfaces are coupled; fresh implementers per layer would add handoff risk. Resolve model IDs and explicit effort variants before any dispatch; do not assume availability/default effort. The user still chooses the execution method and workspace before implementation. Continue approved execution to completion except the mandatory early-feedback gate or a genuine blocker; do not re-ask after every task.
