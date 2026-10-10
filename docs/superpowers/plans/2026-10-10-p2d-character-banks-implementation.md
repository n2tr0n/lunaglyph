# P2d Character Banks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development or executing-plans after execution authorization. Follow AGENTS.md's mixed Luna/Sol ownership, compact briefs and independent review. Steps use checkbox tracking. Never stage, commit or push.

**Goal:** Deliver fixed Drawing/All-character banks and a complete Big5-UAO selector grid with exact-byte F1–F12 input, persistent navigation and verified Linux artist interaction.

**Architecture:** A pinned licensed profile feeds an immutable byte-first catalog and pure paging model. Renderer-backed previews are isolated from artwork revisions; a validated encoded-input command reuses existing editing/history. A dedicated bank view integrates through the active Big5 controller, with main-owned serialized preference persistence.

**Tech Stack:** Existing CommonJS JavaScript, Electron 28/Chrome 120, Node test runner, canvas, JSON5 preference infrastructure and isolated authenticated Xvfb. No new product dependency or Ruby runtime.

**Spec:** [Approved design](2026-10-10-p2d-character-banks-design.md), including Appendix A and the future custom-character-palette earmark.

## Global constraints

- Build execution is authorized. Use these authoritative repository documents; no competing external authoritative copies remain after the verified move.
- Current branch was `p2d---traditional-chinese-support` at `b79efcb`, clean. Recheck status/branch/log; no inferred commits/merges or authorization for worktree/Git writes.
- Use Ruby 3.3.8 Big5-UAO as a specifically versioned mapping: 19,782 pairs + 95 ASCII identities = 19,877 entries, 1,657 banks. Keep all aliases.
- Preserve current UMing hash `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, face 0, 10×20 cells, baseline 17, existing palette/geometric rules and software runtime.
- 741 entries lack current font/geometric coverage: visible but disabled, no fallback. Cmap coverage alone is not rasterization acceptance.
- Drawing/All fixed banks; 12 slots per bank, 96 entries per chooser page. No custom assignments in this slice.
- Character placement uses exact bytes, current Typing colours and Insert/Overwrite; reuse `planTextEdit`, existing render-before-commit and complete editor history.
- Preserve accepted P2c live mouse selection/fallback, shaped clipboard/clipping, source clearing, split colours, exact Undo/Redo, editable save/reopen and artwork-only PNG.
- Old `.mb5` profiles/resources stay exact. No implicit profile upgrade, baseline replacement, malformed/control reinterpretation or CP437 conversion.
- OS-level IME remains an eventual product requirement but is not implemented or accepted here; custom character palettes, Windows/macOS, faithful ANSI export and BBS/telnet fidelity are not implemented or accepted here.
- Native checks run sequentially using `scripts/headless-run.sh`. Existing aggregate 240s bound and native 120s watchdog are unchanged; new checks have their own focused bounded invocation, not a longer legacy timeout.
- No package installation, user-desktop automation, restricted-asset copying or unrelated refactoring.

## Review focus

1. Two identical-looking alias choices must write their chosen bytes, not an encoder's canonical alias — Tasks 1/4/6.
2. Fast bank/colour/zoom changes must not publish stale previews or cancel artwork/PNG — Tasks 2/3/6.
3. Chooser/form focus and late events after document activation must not type into the wrong artwork — Tasks 3/4/6.
4. Simultaneous config/navigation writes and multiple windows must preserve settings, and older read responses must not overwrite fresh navigation — Tasks 5/6.
5. A complete mapping does not grant a glyph: unavailable entries, partial last banks and old-profile projects must remain honest and usable — Tasks 1/2/3/6.

## File/responsibility map

| Boundary | Files |
|---|---|
| Licensed mapping and provenance | `third-party/ruby/{big5-uao-tbl.rb,COPYING,BSDL,LEGAL,README.md}`, `app/big5/data/ruby-uao-v1.json`, `scripts/build-big5-uao-profile.js` |
| New local config without resource mutation | `scripts/create-big5-uao-config.js` |
| Inventory/paging | `app/big5/profile.js`, new `app/big5/character-banks.js` |
| Shared exact previews | `app/big5/renderer.js` |
| Separate artist bank/grid UI | new `app/big5/character-bank-view.js`, `app/big5/panel.js`, `app/css/big5.css` |
| Input/session/lifecycle integration | `app/big5/{input,session,session-selection,controller}.js` |
| Preference trust boundary | new `app/big5/bank-preferences.js`, new `app/big5-bank-ipc.js`, `app/big5/preference-store.js`, `app/{prefs,moebius}.js` |
| Focused/native tests and docs | tests listed per task, `package.json`, `docs/architecture/project-spec.md`, `docs/development/character-banks.md`, P2d acceptance handoff and pilot ledger |

Keep bank logic out of the existing large panel/controller except thin wiring.
Do not activate historical UI/input singletons or obsolete F-key IPC channels.

## Execution and evidence setup

- [ ] Re-read approved design and AGENTS.md; recheck Git status/branch/log and existing ignored evidence/resources.
- [ ] Use the existing user-prepared feature branch only if its isolation checks pass; do not create a worktree or branch without specific user authorization.
- [ ] Resolve actual available Luna/Sol IDs and variants before any dispatch. Requested effort: medium for product tasks, low for batched documentation. Record effective effort as unknown if not exposed; never change global configuration.
- [ ] Sol owns architecture and coupled boundaries. Proposed ownership: Luna Task 1's settled generation/config scripts and Task 3's isolated view; Sol Tasks 2/4/5/6. A Luna worker gets exact files/contracts/tests and must not dispatch helpers. Escalate unexpected coupling to Sol.
- [ ] Create an exclusive evidence directory `W=.superpowers/sdd/2026-10-10-p2d-character-banks-implementation`; if occupied, use a fresh suffix rather than overwrite.
- [ ] Pin an inventory of existing `.local-corpus` and external configured font resources before generating anything. New source downloads/configs/logs go under W or explicitly listed new tracked asset paths, never into original corpus directories.
- [ ] Record each verification's argv/cwd, time, exit/signal, source/test/config/resource hashes, full log SHA-256 and PASS counts/markers. Keep failed attempts too. Do not label invocation failures product RED.
- [ ] Focused RED/GREEN for every changed behavior, combined scoped correction review, independent Sol whole-change review, then rerun affected checks and the final matrix. No fresh reviewer seat for trivial documentation edits alone.

### Task 1 — Pinned expanded profile and non-mutating configuration

**Files:** Create mapping/provenance files, generated JSON and both scripts from the map above; create `test/big5/uao-profile.test.js`, `test/big5/uao-config.test.js`; retain `profile-config.js` behavior unless a proven contract gap requires scoped review.

**Interfaces:** Generated definition `{id:'converter-ruby-uao-v1', pairs, picker}` is consumed by existing `createProfile`. Export `parseRubyUAOTable(bytes)` and `buildUAOProfile(bytes)` from the build script; both require the pinned source SHA-256 and never eval Ruby. Config CLI: `--source-config PATH --output-config PATH [--resource-config PATH ...]`; exclusive-create output only.

- [ ] Write tests asserting source hash, 19,782 legal distinct pair keys, 19,877 inventory identities once ASCII is included, original bytes for aliases, reproducible generated JSON, exact mappings for the recorded corpus/subset, and rejection of edited/truncated/duplicate source data.
- [ ] Write config tests asserting profile hash is computed with `createProfile`, source font/hash/face remain unchanged, paths are made absolute, source config is an explicit auxiliary for old-project resolution, additional resources are explicit and bounded, and existing outputs/source files are never overwritten. Failed generation must not publish a partial usable config.
- [ ] Run `node --test test/big5/uao-profile.test.js test/big5/uao-config.test.js`; retain genuine failures before implementation.
- [ ] Acquire only the four pinned Ruby `v3_3_8` files named in design Appendix A; verify every recorded SHA-256 before adoption. Retain license/notices and document derivation in `third-party/ruby/README.md`. Build the JSON from the exact table. Retain the ten independently defined pair picker keys from `test/big5/helpers.js` for the existing profile constructor contract; do not change old profile fingerprints.
- [ ] Implement the exclusive config generator using existing config validation. Point it at the tracked generated profile, preserving the pinned font settings. No startup/config precedence change and no bundled font acquisition.
- [ ] Run the focused tests and `node --test test/big5/profile.test.js test/big5/profile-config.test.js test/big5/config-selection.test.js`. All pass; generated profile stays within the existing 1 MiB config/profile read limit.
- [ ] In W, generate `uao-config.json` from the original profile-v1 config with profile-p1a-v1 explicitly added as another resource. Preserve all original paths/hashes; this config is for new/full-profile documents, not old-project migration.

### Task 2 — Byte-first catalog, navigation and isolated renderer previews

**Files:** Modify `app/big5/profile.js`, `app/big5/renderer.js`; create `app/big5/character-banks.js`, `test/big5/character-banks.test.js`, `test/electron/character-bank-renderer-tests.js` and the focused `test/electron/character-banks-harness.js` with initial `--renderer` support.

**Interfaces:** Add `profile.entries(): frozen Entry[]`, with `Entry={bytes:number[],unicode:string,width:1|2}`. `createCharacterCatalog({profile,glyphStatus})` returns frozen `{profileHash,all,drawing}`; entries add `{key:string,available:boolean,reason:null|'MISSING_GLYPH'}`. `glyphStatus(bytes)` is supplied by the active renderer, which already owns the pinned font; do not add font objects to session status. `bankPage(entries,page)` and `gridPage(entries,page)` return `{page,totalPages,entries}`; pages are zero-based internally, one-based in UI. `locateEntry(entries,key)` returns `{bankPage,slot,gridPage}` or null. `stepPage(page,delta,totalPages)` wraps; direct numbers validate rather than clamp silently.

`renderer.glyphStatus(bytes)` returns `{available:boolean,reason:null|'MISSING_GLYPH'}` after profile validation. `renderer.renderGlyph({bytes,rendering,attrs})` returns `Promise<{canvas,width,height}>` without changing artwork revision. Attrs contain exactly one/two validated `{fg,bg}` cell pairs according to width. Artwork and glyph previews share the same mask/compositing rules and pinned resources.

- [ ] Write pure tests for deterministic complete inventory, unchanged fingerprints/picker order, immutable copied byte arrays, aliases, 12/96 pagination, empty groups, wrapping, direct-page rejection, last-bank five populated slots in the full profile, and chooser location roundtrip for every entry.
- [ ] Define Drawing membership/order independently: blocks U+2580–259F and triangles U+25E2–25E5 plus U+FFE3; frames U+2500–257F; remaining symbols/arrows/math U+2190–21FF, U+2200–23FF, U+25A0–25FF; punctuation U+2000–206F, U+3000–303F, U+FF01–FF65; printable ASCII last. First matching category wins; within each category sort by byte key. Include only currently available entries, retaining aliases. All remains complete, including unavailable entries. Test exact membership/range edges, no duplicate byte keys and no invented mappings.
- [ ] Write native pixel tests for ASCII, geometric blocks/triangles and font glyphs: standalone glyph pixels equal the corresponding artwork crop, including independent half attributes. Race glyph preview with artwork render/export and prove it cannot trigger `STALE_RENDER` or change exported bytes. Test missing-font glyph refusal and geometric availability.
- [ ] Run pure RED: `node --test test/big5/character-banks.test.js`; run native RED with `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/character-banks-harness.js --renderer --config "$W/uao-config.json"`.
- [ ] Implement immutable enumeration/catalog/paging and renderer `renderGlyph`; factor only the mask/unit painting needed to remove preview/artwork duplication. Do not build a second row renderer or introduce font fallback.
- [ ] Run focused GREEN and the existing renderer tests. With the pinned full-profile config, availability must remain 19,136 available entries / 741 unavailable. Test a synthetic missing font independently so clone tests do not depend on the local font.

### Task 3 — Bank/grid view and early artist feedback

**Files:** Create `app/big5/character-bank-view.js`, `test/electron/character-bank-view-tests.js`; modify `app/css/big5.css` and thin mounting in `app/big5/panel.js`/`controller.js`. Extend focused `test/electron/character-banks-harness.js` with `--view`.

**Interfaces:** `createCharacterBankView({root,catalog,renderGlyph,rendering,getTypingColors,onActivate,onSelect,onNavigation,onChooserState,focusArtwork})` returns `{update(status),restoreNavigation(record),snapshot(),dispose()}`. `onActivate({bytes,profileHash})` sends a copied identity; no Unicode conversion. The optional `onSelect({bytes,profileHash})` callback reports only a committed chooser selection so the existing Stamp/Replace choice can follow it without treating page browsing/cancellation as selection. `onNavigation({group,pages})` reports `{group:'drawing'|'all',pages:{drawing:number,all:number}}`. `onChooserState(boolean)` lets controller/input suppress artwork routing while open. `snapshot()` exposes plain navigation/chooser state, not canvas or session mutation.

- [ ] Write view tests for all 12 labels/previews, left/right/full-bank replacement, `Bank N / total`, group switching, direct page entry, 96-entry chooser pages/numbers, byte/codepoint/width details, labelled space, empty final slots, disabled missing glyphs and selected-slot highlighting.
- [ ] Assert choosing a grid entry navigates/closes without invoking `onActivate`, while glyph click invokes it once; Escape/cancel restores previous navigation; chooser focus is contained and restored. Pending preview promises from disposed/replaced catalogs cannot publish into the new view.
- [ ] Run view RED with `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/character-banks-harness.js --view --config "$W/uao-config.json"`, then implement the view against pure callbacks. Render only current bank/grid pages, use per-view generation guards, dispose listeners/canvases and keep feedback separate from source warnings. Update previews for typing colours without document/history mutation.
- [ ] Run headless view GREEN using the tracked wrapper and 120s outer bound. Mount the narrow slice with artwork placement callbacks still guarded until Task 4; preserve the existing Stamp/Replace picker choice by updating it with exact byte selection, not by removing those operations.
- [ ] Have the user launch normally with the separately generated UAO config and inspect concrete Drawing/All banks, arrows/direct page numbers and grid navigation. Record requested corrections and approval of the prototype interaction; do not call it final acceptance. Stop at genuine new semantics rather than guess.
- [ ] Apply only approved scoped feedback, rerun affected view/native tests, and preserve the original feedback evidence.

### Task 4 — Encoded typing and focus/lifecycle integration

**Files:** Modify `app/big5/{input,session,session-selection,controller}.js`; add `test/big5/session-encoded-input.test.js`, `test/electron/character-bank-input-tests.js`; extend focused harness with `--input`. Keep old composition quarantine tests intact.

**Interfaces:** Session command `{type:'typeEncoded',bytes:number[],profileHash:string,documentEpoch:number}`. Copy/validate only exact own-data fields and dense 1/2-byte arrays; dispatch captures an immutable payload before queueing. `bindInput` accepts `getBankSlot(index): {bytes,profileHash}|null` and `artworkInputBlocked():boolean`; it continues exporting existing focus/quarantine/reset/idle methods.

- [ ] Write pure RED for exact alias bytes (e.g. A2CC versus A451), ASCII/pair placement, both modes/typing colours, displacement/cleanup, cursor advance, one Undo, no-op redo retention and last-cell refusal with unchanged context. Include malformed arrays/accessors, stale profile/epoch, caller mutation after dispatch and injected render failure.
- [ ] Add `typeEncoded` to session allowed/text-edit handling and rectangle/preview guards. Reuse `planTextEdit` type operation and render-before-history commit; do not pass it through `prepareTextInput`. Preserve session serialization and profile resolution.
- [ ] Run `node --test test/big5/session-encoded-input.test.js test/big5/session-editing.test.js test/big5/session-selection.test.js` for RED/GREEN evidence.
- [ ] Write native RED for trusted F1–F12 events and slot click: exactly one edit per accepted keydown/click, no keyup insertion, normal key repeat follows existing typing behavior, modified F-keys do not place. Escape/Enter/arrows in chooser/forms must not reach artwork. Composition, rectangle, preview, blocked/closed, pending Open and stale activation deny placement.
- [ ] Wire `getBankSlot` and chooser guards; add `typeEncoded` to controller ingress document-actions and native receipt/epoch authorization. Use the existing artwork interaction queue for click/key placement and capture bytes/profile/epoch at receipt, not after awaiting. Prevent recognized artwork F-key defaults; do not create a competing main-process shortcut route.
- [ ] Apply the chooser-open guard to existing artwork text/navigation/block-pointer ingress and controller native/menu authorization too, not just the new F-key branch. Test a forced focus escape while the chooser remains open: neither ordinary typing, artwork click/drag nor menu Undo/Cut may change artwork/context behind it.
- [ ] For glyph clicks, authorize deliberately despite the button's ordinary form focus, but reject if chooser/composition/rectangle/preview/lifecycle blocked; return focus only when the same document remains active. Disabled/unrenderable slots provide visible feedback without dispatching a mutation.
- [ ] Run native GREEN via `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/character-banks-harness.js --input --config "$W/uao-config.json"`; preserve existing production input/composition and held-mousemove selection checks.

### Task 5 — Main-owned navigation persistence

**Files:** Create `app/big5/bank-preferences.js`, `app/big5-bank-ipc.js`, `test/big5/bank-preferences.test.js`, `test/big5/bank-ipc.test.js`; modify `app/big5/preference-store.js`, `app/{prefs,moebius}.js`, controller/view wiring and `test/big5/config-persistence.test.js`.

**Interfaces:** Preference key `big5_character_banks`, record `{version:1,profiles:{[64hexFingerprint]:{group,pages}}}`; at most 32 profile records. Pure `validateBankNavigation(value,{allPages,drawingPages})` returns a frozen validated record. Store exposes `readBankNavigation(profileHash): record|null` and `rememberBankNavigation(profileHash,record):Promise<record>` using the SAME queue/atomic transaction as `rememberBig5Config`.

Main IPC `big5_bank_navigation_read` receives exact `{id,profileHash}`; `big5_bank_navigation_write` receives exact `{id,profileHash,navigation}`. Responses are `{ok:true,navigation}` or `{ok:false,error:{code,message}}`. Frame/window ownership matches config IPC before and after async work. Profile hash must be strict lowercase 64hex; page values safe integers in 0..1656, with active-catalog-specific tighter range checked before UI restoration/writing. Only groups drawing/all are legal. Persistent records are navigation, never custom assignments.

- [ ] Write RED for restart reconstruction, per-profile/group page isolation, invalid fields/prototypes/accessors, excessive records, illegal pages/groups, and malformed saved state. Absent navigation defaults to Drawing first page when available, otherwise All first page. Malformed navigation shows recovery feedback without modifying unrelated settings.
- [ ] Write RED for interleaved config/navigation/legacy writes, two windows, last serialized write winning for one profile, and 32-record overflow rejected visibly without eviction. Disk/write/temp failures must retain last durable memory/disk state; user session navigation can continue with a persistence warning.
- [ ] Write IPC RED for extra/hidden fields, non-main frames, another window, destroyed/replaced documents and authorization changes while persistence awaits. All invalid requests perform zero writes.
- [ ] Run `node --test test/big5/bank-preferences.test.js test/big5/bank-ipc.test.js test/big5/config-persistence.test.js test/big5/config-ipc.test.js` before implementation.
- [ ] Implement a small shared preference transaction primitive inside the existing store; keep legacy behavior/atomicity tests and unknown-key merging. Wire new store methods through prefs and register dedicated strict main handlers. No generic renderer preference setter.
- [ ] Controller/view reads once per profile activation; generation/navigation counters prevent a late read response from overriding a newer user choice. Persist valid changes through ordered writes, surfacing errors without clearing persistent input/source warnings. Cross-window last-writer behavior is serialized, not automatic live synchronization.
- [ ] Run pure GREEN; add native persistence checks to the focused harness `--persistence`, using isolated userData and an actual quit/relaunch with the same userData. Check the remembered group/pages, separate profiles and unchanged sentinel preferences/config.

### Task 6 — Integration, preservation matrix and acceptance

**Files:** Complete focused harness/stages; add `test/electron/character-bank-authentic-tests.js` and `test/electron/character-banks-process-tests.js`; register `test:big5-banks` in `package.json` separately from unchanged `test:big5-all`; add `docs/development/character-banks.md` and `docs/superpowers/plans/2026-10-10-p2d-character-banks-acceptance-handoff.md`. Update approved design/plan, project-spec P2d/P4 follow-ups and efficiency ledger.

**Interfaces:** Focused harness modes `--renderer`, `--view`, `--input`, `--persistence`, `--authentic`; explicit `--config PATH` overrides only its new full-profile window configuration, not wrapper's mandatory original `MOEB5_LOCAL_CONFIG`. Main-owned process harness drives actual quit/relaunch and trusted native events. Aggregate bank command runs modes sequentially with bounded focused invocations, not a longer legacy suite timeout.

- [ ] Add authentic RED/GREEN coverage for B5-0021, B5-0012 and warning-bearing B5-0030 with original profiles preserved, plus separately opened UAO-profile copies. Assert exact source bytes/hash, split attributes, untouched rows, F-key history, clipping/move interaction, genuine Close/reopen and every PNG RGBA byte. Never rewrite originals/old accepted manifests.
- [ ] Verify old subset `.mb5` opens via its exact auxiliary resources and shows only its saved repertoire. No automatic migration. Validate separately any changed raw-import result under UAO; retain original-profile 31/28/3 outcome evidence independently. Do not approve new control/malformed handling based on mapping availability.
- [ ] Add real-process preview/export race, stale cross-profile UI completion, native exactly-once F-key and restarted preference checks. Persist test evidence only to W/scratch; don't alter desktop preferences.
- [ ] Run independent Sol whole-change SPEC/QUALITY review with scoped corrections and fresh affected tests. Give reviewer exact commands/resources and failed-attempt evidence; do not manufacture retrospective RED or omit repair rounds.
- [ ] Run the final matrix below for the reviewed state. Recheck resource inventory: originals exactly unchanged, only specifically pinned additions in W or reviewed new tracked assets. Any mismatch blocks preservation acceptance.
- [ ] User performs normal Linux desktop checks in the design with the explicit UAO config, without IME installation. Record each accepted/rejected check separately; automation is not human acceptance. Preserve P2c's prior scoped acceptance rather than claiming it was reobserved automatically.
- [ ] Document the exact manual launch from the repository root: `MOEB5_LOCAL_CONFIG="$PWD/$W/uao-config.json" npm start` when W is relative as specified above; if W is absolute use `MOEB5_LOCAL_CONFIG="$W/uao-config.json" npm start`. This is a launch-only selection, not an overwrite of remembered configuration or desktop display settings.
- [ ] Document full-profile setup, fixed banks versus grid pages, exact bytes/aliases, unavailable glyphs, old-profile limits and warnings. Update roadmap P2d to character banks, retain a separately deferred OS-level IME task, and earmark custom character palettes/favourites/user-defined F-key banks under future P4 without implementation/schema scaffolding.
- [ ] Write handoff: changed files, reviewed/automated/user-accepted scope, hashes/logs/counts/config, open platform/rights/BBS limits and next P2e action. No Git actions.
- [ ] Collect implementation-task usage once with final verification across unique coordinator/worker/reviewer sessions, retries, repairs and compactions when exposed. Keep categories separate and unavailable data unknown; distinguish this implementation record from the planning record below. Record in pilot ledger without implying A/B enrollment or savings.

## Final verification commands

Set W to the exclusive evidence directory chosen at execution; retain full logs and metadata for each command.

1. `npm run test:big5` — all public tests pass; only previously labelled optional-local skips are permitted, never new hidden skips.
2. `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-all` — unchanged configured legacy/core/native/authentic matrix passes, with mandatory original resources, no configured skips, original completion markers and 31 accepted corpus outcomes.
3. For each stage `renderer`, `view`, `input`, `persistence`, `authentic`, run sequentially: `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/character-banks-harness.js --STAGE --config "$W/uao-config.json"`, replacing STAGE with that literal stage name. Require main-owned completion and named bank-stage PASS markers; independent full logs. Existing native internal watchdog remains 120s.
4. `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/character-banks-process-tests.js --config "$W/uao-config.json"` — native/restart/race routes pass on production startup with isolated userData.
5. `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/selection-diagnostic-process-tests.js` — existing diagnostic/native mouse route remains intact.
6. `timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-corpus -- --config "$PWD/.local-corpus/moebius-experiment/profile-p1a-v1/config.json" --acceptance "$PWD/.local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json"` — original accepted corpus profile/configuration, not silently UAO-rebased comparisons. Require all 31 reviewed outcomes, 28 exact supported renders and three retained exclusions.
7. Read-only inventory/hash reconciliation, `git diff --check`, and exact changed-file inspection. Documentation links/whitespace checked separately; never call these product GREEN.

Missing resources/display are prerequisites, not passes or product defects. A functioning-display timeout/modal/Close stall is a stop for focused diagnosis, not permission to retry, enlarge deadlines or weaken assertions.

## Plan self-review and execution gate

- Approved spec sections map to Tasks 1–6: profile/repertoire 1; inventory/previews 2; UI/early feedback 3; input/history/focus 4; persistence/trust 5; regression/authentic/desktop/docs/accounting 6.
- The five review-focus cases each have owning tests above. Interfaces use `profileHash`, zero-based pages and copied byte identities consistently.
- Substantive UI correction/profile transition semantics require approval. No profile-upgrade/custom-palette feature is smuggled into task bodies.
- Recommended execution: mixed scoped Luna/Sol implementation under AGENTS.md, independent Sol whole-change review and scoped correction review. Complex shared boundaries stay with Sol rather than a fresh weak worker.
- Implementation is authorized. Continue within this approved plan and applicable repository/harness constraints; no additional authorization is implied for scope changes, Git writes, publication, or unrelated work.

## Planning-task verification and efficiency record

**Temporary pilot-ledger entry:** P2d design, repertoire research and implementation
planning, including the initial IME discussion and user-directed scope corrections.
Not enrolled in a randomized six-task A/B arm. Outcome: approved design and profile
direction; at the time this planning record was written, the implementation plan
was awaiting separate user review/execution choice. That historical status is
superseded by subsequent user approval and Build execution authorization.

- Model: OpenAI GPT-6.1 Sol; effective effort/variant unknown. No subagents,
  implementers or independent reviewers dispatched; independent product review
  remains planned for execution. Self-review was inline.
- Once-only collection: `2026-10-10T16:06:12.593Z`, alongside final document/Git
  verification, using the documented OpenCode V2 read-only session API through
  its authenticated CLI. Collection failed parsing returned JSON:
  `Unterminated string in JSON at position 729654 (line 1 column 729655)`.
  No second collection or tracking agent was used.

| Consumption category | Recorded planning-task amount |
|---|---|
| Raw/exposed input tokens | unknown |
| Cache-read tokens | unknown |
| Cache-write tokens | unknown |
| Output tokens | unknown |
| Reasoning tokens | unknown |
| Combined total | unknown; no overlap assumptions or reconciliation |
| Subagent token contribution | 0; none dispatched |
| Current response/final-report tail | unknown |
| Provider retry/compaction breakdown | unknown |
| Root/session-total discrepancy | unknown |
| Session ID, active/wall time and monetary cost | unknown |

- Failed attempts/repairs retained: one research launcher flag failure corrected
  from Python `-e` to `-c`, three rejected external-document patches with no
  partial writes, corrected file-path lookups, and the once-only accounting parse
  failure. No product regression failure, implementation or product RED/GREEN
  is claimed for this planning phase. All consumption for these attempts remains
  unknown rather than omitted from a fabricated total.
- Read-only research verification: strict four-candidate enumeration/coverage
  comparison exit 0 after the launcher repair; 393/393 UAO corpus identities,
  76/76 subset identities, 19,782/19,782 AAC pair agreement, 741 uncovered entries.
  Upstream source/runtime equality and license/source fingerprint probe exit 0.
  Five inspected local resource hashes remained unchanged.
- Planning document checks at the planning phase: no trailing whitespace,
  placeholder markers or broken local design/plan links. Git status/diff-check clean at
  `b79efcb9104e0975ee34bb61bbe58741899819e7` on
  `p2d---traditional-chinese-support`. No application tests or desktop acceptance
  were run; existing P2c human acceptance is carried evidence, not a new observation.
- User-approved future earmark: custom character palettes/favourite banks under
  P4, not custom colour palettes and not implemented in P2d.

**Ledger transfer:** The safe planning entry is in the repository pilot ledger.
Unavailable categories remain unknown; this historical planning phase is distinct
from implementation and makes no claim of measured savings.

## Build execution checkpoint

Execution authorized by the user after separate design/plan/mixed Luna–Sol approval.
The existing clean user-prepared feature checkout was retained; it is not a linked
worktree. No branch/worktree creation, staging, commit or push was performed.

- [x] Rechecked clean initial status, branch and log at `b79efcb`.
- [x] Re-read architectural authorities and approved design; moved authoritative
  plan/design into this repository, removing temporary external copies.
- [x] Recorded requested future custom character palettes and explicit P5
  exact-file mapping/font/derived-asset license pass in the living roadmap.
- [x] Resolved available Luna/Sol IDs and explicit variants before dispatch.
- [x] Task 1 profile/config scripts and Task 2 catalog/isolated renderer implemented;
  focused RED/GREEN retained. Independent scoped correction review is in progress.
- [x] Fixed review's public-config-test local-resource dependency and preview
  background-range disagreement, with regression evidence. Hidden/accessor
  attribute checks also corrected; full-profile location/partial-bank tests added.
- [x] Task 3 view/mount corrected and independently reviewed, with fresh public,
  configured regression and full-profile focused native checks.
- [x] Required early user bank/grid interaction feedback: user authorized six drawing categories, retained All, and directed continued Build execution. This is not final desktop acceptance.
- [x] Task 4 exact-byte F-key/glyph typing and lifecycle authorization implemented; final regression evidence is in the acceptance handoff.
- [x] Task 5 durable profile-scoped navigation persistence implemented, including reviewed queued-write retirement and successful-Close draining.
- [x] Task 6 whole-change review/corrections and final automated matrix; see acceptance handoff. Real Linux desktop acceptance remains pending separately.
- [x] Once-only implementation consumption collection with final verification;
  seven unique worker/reviewer sessions captured, including same-session repairs.
  Root phase extraction failed; complete implementation totals/hidden retry usage
  remain unknown. No retry; historical planning consumption remains separate.

Evidence directory: `.superpowers/sdd/2026-10-10-p2d-character-banks-implementation/`.
Retain all failed tests/invocations and full logs, not only final green attempts.
Prototype mounting deliberately leaves F-key typing and navigation persistence
unconnected, with visible feedback; exact chooser selection updates the existing
Stamp/Replace choice. No final P2d/IME/P2e acceptance is implied.

Internal callback refinement during scoped review: navigation notifications
cannot safely imply committed glyph selection. The optional `onSelect` above
separates those already-approved artist semantics; it does not assign slots,
insert artwork or add a new user-facing feature. Review also exposed same-profile
Open leaving a chooser active; document-epoch updates now invalidate it, and
disposed views cannot publish stale activation callbacks.

The current [prototype feedback handoff](2026-10-10-p2d-character-banks-prototype-handoff.md)
records fresh 659/659 configured evidence, public 658 pass/one existing skip,
full-profile native stages, preserved original resources, review follow-ups and
the required early human-feedback gate. It is not final P2d sign-off.

### Approved category-refinement contract (supersedes two-group interfaces)

The design's prototype-feedback refinement replaces the broad Drawing selector
with six drawing categories plus All. Catalog exports frozen group definitions
and `groups` arrays, retaining the `drawing` aggregate for internal compatibility.
View navigation and Task 5 persistence use `{group,pages}` with exactly the seven
IDs `blocks`, `lines`, `triangles`, `symbols`, `punctuation`, `ascii`, `all`; one
bank page per category, zero-based internally. Use these IDs wherever Tasks 3/5
above previously name only drawing/all or drawingPages/allPages. Active-catalog
bounds are derived per group; the IPC-wide maximum remains 1656. No bank navigation
has been persisted by the prototype, so no old two-group preference migration is
required. Profile/resource identities, All completeness, 12/96 page sizes and
chooser selection/cancel semantics remain unchanged.

Execution recovery/checklist and rulings are recorded under the existing evidence
directory in `progress.md`; retain all older evidence and failed attempts.
