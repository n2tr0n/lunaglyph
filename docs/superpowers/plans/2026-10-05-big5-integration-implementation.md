# PNG-first Narrow Moebius Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for native execution or superpowers:subagent-driven-development if the user chooses delegation. Steps use checkbox (`- [ ]`) syntax for tracking. Execution method and this written plan require user approval before building.

**Goal:** Demonstrate two authentic Big5 artworks, ten-character stamping/replacement, ordinary/split colour editing, undo/redo, editable reopen and artwork-only PNG in the Moebius workspace.

**Architecture:** Select an experimental controller before legacy document/tool modules load. A DOM-free byte-aware core owns state, operations, history and project validation; shared viewport/preview/zoom helpers connect its renderer to the existing workspace. Local mapping/font resources are explicit, pinned and excluded from tracked assets.

**Tech Stack:** Existing CommonJS JavaScript, Electron 28, Node built-in test/assert/fs/crypto APIs, Canvas/FontFace, existing upng-js for PNG pixel inspection. No Ruby runtime dependency, new product dependency or whole-tool migration.

**Spec:** `docs/superpowers/plans/2026-10-05-big5-integration-design.md` (written design approved by the user on 2026-10-05).

**Execution status:** Plan approved; native execution in this checkout selected by
the user. README provenance update is committed at `36a1821`.

**Checkpoint (2026-10-05):** Tasks 1–3 are implemented and verified: 27 core/local
tests pass with no skips, including both authentic fixtures. A fresh read-only core
review found issues corrected with regression tests (plus an independent ordinary
fixture coverage check). All 62 original corpus assets retain their baseline hashes.
Task 4's display blocker was resolved on 2026-10-06 using an unpacked Ubuntu Xvfb
package under `/tmp/opencode/moeb5-xvfb`, without root or installed-package changes.
Electron 28 Canvas colour and PNG roundtrip smoke checks pass. Direct FontFace
loading of the pinned UMing TTC fails; user approved local exact-face extraction.
Task 4 now has font extraction/loading, geometry, renderer/export and comparison
tooling: 33 Node tests and real Electron renderer assertions pass. The user committed
the first checkpoint at `b9ddc9f`. Controlled native probes now explain the image
differences as font rasterization and cross-row overhang; an SFNT table-order bug
was corrected with a regression test, without changing Canvas comparison counts.
The user approved those differences; exact frozen local snapshot checks now close
the Task 4 baseline gate for this narrow profile. Task 5's codec and atomic I/O are
implemented. Task 6's DOM-free session/lifecycle portion is tested; shared UI,
bootstrap/menu isolation and artist-panel integration were subsequently implemented
after user checkpoint commit `12c2062`. See
`docs/superpowers/plans/2026-10-06-big5-rendering-review.md`. Fresh checks now pass
57 Node tests (zero skips with local config), real Electron renderer/page/main/menu
checks, concurrent legacy smoke, both authentic artist workflows and exact approved
snapshots. The independent final review's five important findings were corrected
with RED→GREEN regressions and a green full suite. Tasks 6–7 are verified. All new
changes remain unstaged; no BBS, human-usability or cross-platform claim is made.

## Global Constraints

- “PTT/PCMan compatibility, faithful ANSI export, full tool migration, IME, collaboration, clipboard, and public-release packaging are outside this experiment.”
- “Each occupied cell retains its own foreground/background.”
- “Unicode is mapping metadata; bytes plus profile retain encoded identity.”
- “Failed and no-op operations do not create history or dirty the document.”
- “Imported source path and editable project path are distinct.”
- “Display, preview and full-document PNG share the artwork rendering path.”
- “Missing/mismatched resources leave the project data retained with an explicit blocked-render/edit/export state.”
- “No staging, commits or pushes without specific user authorization.” Replace any skill-requested commit steps with unstaged review checkpoints.
- Respect active Plan mode. Only these explicitly requested external plan files may be written now. Move the design and this plan into `docs/superpowers/plans/` once repository edits are permitted; update references and remove authoritative external copies then.
- Reassess Git status and preserve the existing unstaged README.md provenance change before execution. Do not repeat intake or acquisition; never publish local corpus/resources/results.
- Linux-only experiment; no cross-platform/public-release claim. Use Node >=18 for built-in tests; verify the actual installed Node/Electron versions before execution.

## Review Focus

1. Multiple saves finishing out of order must not clear newer edits or replace a newer snapshot (Task 5).
2. A file path alias or symlink must not allow Save As to overwrite the imported source (Task 5).
3. Missing or wrong collection-face font data must block rendering instead of silently using a different font (Tasks 4–5).
4. Shortcuts while a colour/picker form has focus must not move/stamp artwork or run history twice (Task 6).
5. An open request during a pending close/save must not replace unsaved work or activate the wrong backend (Task 6).

## Review summary

| Checkpoint | Deliverable | Stop condition |
| --- | --- | --- |
| 1 | Pinned local profile and ten byte-bearing choices | Mapping/resource identity conflict |
| 2 | Pure model, narrow importer, atomic edits/history | Ownership or byte loss |
| 3 | Shared clean renderer and measured converter comparisons | Placement/colour/geometry disagreement |
| 4 | Validated project file and safe save/reopen | Failed save loses work or reopen changes state |
| 5 | Guarded workspace and complete artist loop | Legacy modules leak into experimental session |
| 6 | Full local acceptance report | Unsupported claim, hidden skips or unresolved critical failures |

## Decisions carried into implementation

### Ten picker entries

All occupy two cells. These exact identities/bytes were checked read-only against
the supplied `page1.html`, AAC `moz18-b2u.txt` and strict Python CP950 on 2026-10-05.
Renderer geometry is still a test gate, not validated by this lookup.

| Glyph | Unicode | Bytes | HTML line | AAC line |
| --- | --- | --- | ---: | ---: |
| ▁ | U+2581 | A2 62 | 1769 | 5344 |
| ▄ | U+2584 | A2 65 | 1784 | 5347 |
| ▇ | U+2587 | A2 68 | 1799 | 5350 |
| █ | U+2588 | A2 69 | 1804 | 5351 |
| ◢ | U+25E2 | A2 A8 | 1909 | 5380 |
| ◣ | U+25E3 | A2 A9 | 1914 | 5381 |
| ◤ | U+25E4 | A2 AB | 1919 | 5383 |
| ◥ | U+25E5 | A2 AA | 1924 | 5382 |
| ─ | U+2500 | A2 77 | 1659 | 5365 |
| │ | U+2502 | A2 78 | 1664 | 5366 |

### State and format contracts

- `State = {columns, rows, cells, profileId, profileHash, rendering, source}`.
- `Cell = {owner, bytes, fg, bg}`: owner is the flat owner-cell index; the owner
  has a frozen byte array of length 1 or 2, a continuation has `bytes:null`.
  Ownership derives width; no duplicated width/Unicode fields in stored cells.
- Foreground indices 0–15; background indices 0–7; palette order is ANSI order,
  not upstream BIN/VGA order. Blank is `[0x20]`, owner=self, fg=7, bg=0.
- `rendering = {id, fontHash, faceIndex, cellWidth:10, cellHeight:20,
  fontSize:20, baselinePx, palette, geometryVersion, runtimeFingerprint}`.
  `baselinePx` is selected by the renderer comparison gate, then pinned.
- `source = null | {bytesBase64, sha256, importProfileId, diagnostics}`.
  Source path is session-only, not a portable dependency of project restoration.
- Project extension `.mb5`; envelope `{format:"moeB5ius-experiment", version:1,
  state}`. Save restores byte/cell state, not an ANSI serialization.
- Limits: columns 1–80, rows 1–300, total cells <=24,000; raw import <=2 MiB,
  project <=16 MiB, profile JSON <=1 MiB, font input <=64 MiB.
  Fixture import fixes columns=80 and rows=max(23, physical rows), no wrapping.
- Core errors carry `{code, message, offset?}`. UI commands return explicit
  `{ok:false,error}` or `{ok:true,changed,...}`; do not swallow exceptions.

### File map

| Files | Responsibility |
| --- | --- |
| `app/big5/profile.js`, `profile-config.js` | Strict subset lookup/validation and local resource resolution |
| `app/big5/model.js`, `import.js` | State/ownership validation and coordinated narrow ANSI/DBCS import |
| `app/big5/operations.js`, `history.js` | Atomic placement/replacement/colours and complete history |
| `app/big5/geometry.js`, `renderer.js`, `font-resource.js` | Explicit masks, artwork canvases and pinned font loading |
| `app/big5/project.js`, `project-io.js` | Schema/limits/integrity and atomic snapshot I/O |
| `app/big5/session.js`, `controller.js`, `input.js`, `panel.js` | Command boundary, lifecycle, input and experimental controls |
| `app/document/ui/workspace-view.js`, `workspace-controls.js` | Shared dependency-injected viewport/preview/zoom helpers |
| Existing `app/controller.js`, new `app/legacy-controller.js` | Bootstrap selection and preserved legacy controller |
| Existing `app/document/ui/canvas.js`, `ui.js` | Legacy wrappers consuming extracted shared helpers |
| Existing `app/window.js`, `moebius.js`, `menu.js` | Backend selection before page load, guarded menu/open/dirty lifecycle |
| Existing `app/html/document.html`, new `app/css/big5.css` | Same workspace with experimental panel/hidden unsupported controls |
| `test/big5/*.test.js`, `test/electron/*.js` | Pure tests, renderer harness and UI/lifecycle checks |
| `scripts/big5-local-profile.js`, `scripts/big5-compare.js` | Explicit local-only preparation and comparison reports |
| `docs/architecture/big5-experiment.md`, `package.json` | Working-profile limits, commands and acceptance record |

---

### Task 1: Pin local profile resources and test entry points

**Files:** Create `app/big5/profile.js`, `profile-config.js`,
`scripts/big5-local-profile.js`, `test/big5/profile.test.js`; modify `package.json`.

**Interfaces:**
- `createProfile({id, pairs, picker}) -> Profile`; `pairs` maps four-digit hex to
  single Unicode scalars; reject conflicts/invalid byte grammar.
- `Profile.lookup(bytes:number[]) -> {bytes,unicode,width}|null`;
  `Profile.picker() -> frozen Entry[10]`; `Profile.fingerprint -> sha256`.
- `loadLocalConfig(path:string) -> Promise<{profile,fontPath,fontHash,faceIndex}>`;
  explicit local config has no system font fallback.

- [ ] **1. Write failing tests.** `profile.test.js` asserts all ten exact bytes/
  Unicode identities/width=2; printable ASCII is width=1; A440 maps to 一 in
  the original synthetic test profile; unknown pair returns null; two byte aliases
  remain separate. Controls, surrogate scalars, duplicate conflicting keys,
  oversized JSON and malformed lead/trail definitions throw named errors.
- [ ] **2. Verify red.** Run `node --test test/big5/profile.test.js`; expect failure
  for missing module/API, then meaningful assertion failure during development.
- [ ] **3. Implement strict profile/config lookup.** Use grammar lead 81–FE,
  trail 40–7E or A1–FE AND explicit pair membership; ASCII 20–7E only.
  Freeze copies rather than caller-owned arrays. Canonical sorted profile content
  defines its hash. Add `test:big5` script `node --test test/big5/*.test.js`.
- [ ] **4. Implement the local preparation script.** CLI
  `node scripts/big5-local-profile.js --corpus .local-corpus --font /usr/share/fonts/truetype/arphic/uming.ttc --face 0 --out <new-local-dir>`
  reads existing manifests/probes/AAC singleton data, extracts only fixture-pair
  union + ten entries + synthetic Han, and validates lookup agreement. Use
  exclusive creation for config/subset outputs. Hash/record exact resource inputs;
  never vendor whole tables or alter originals. Report absent inputs as failure.
  Face 0 is the initial comparison candidate, not an assertion of the historical
  generator face; Task 4 must validate its identity and browser selection.
- [ ] **5. Verify green and local agreement.** Run the unit command and the script
  with output `.local-corpus/moebius-experiment/profile-v1`; require agreement for
  every chosen pair, ten entries, and explicit local-only outputs. Validate before
  use; stop on disagreements. No new acquisition or full-table comparison.

### Task 2: Validate grid state and narrow coordinated import

**Files:** Create `app/big5/model.js`, `import.js`,
`test/big5/model.test.js`, `import.test.js`, `local-import.test.js`.

**Interfaces:** Consumes `Profile.lookup`.
- `createBlank({columns,rows,profile,rendering}) -> State`.
- `validateState(state,profile) -> void` (throws structured error).
- `unitAt(state,x,y) -> {x,y,width,bytes,attrs:[{fg,bg}]}` or bounds error.
- `importAnsi(bytes:Uint8Array,profile,rendering) -> State`; rejects unsupported
  imports with offsets; retains exact original bytes/hash separately.

- [ ] **1. Write failing model tests.** Assert 80x23 blank state, unique one-cell
  spaces, immutable read results, owner lookup from either half, and rejection of
  orphan/overlap/row-crossing, invalid colour/byte and dimensions >limits.
- [ ] **2. Verify red.** `node --test test/big5/model.test.js` must fail.
- [ ] **3. Implement model functions** with copied/frozen state and no Electron,
  DOM or CP437 imports. Core callers receive state snapshots, not mutable storage.
- [ ] **4. Verify green.** Run the same command; require all assertions passing.
- [ ] **5. Write failing importer tests.** For `[A4,ESC,"[31;44m",40]`, expect A440
  with left fg7/bg0, right fg1/bg4. Test empty/reset/bold SGR, lead plus repeated
  SGR (first-lead attributes remain left), ASCII-range trail, CRLF/LF and trailing
  empty row, exactly-80-row then delimiter without extra wrap, and min rows=23.
  Reject standalone CR, SGR5/22/90, cursor/erase, malformed/truncated/unmapped pair,
  incomplete escape, 81st cell and input >2 MiB with exact offending offset.
- [ ] **6. Verify red.** `node --test test/big5/import.test.js` must fail.
- [ ] **7. Implement importAnsi.** Maintain one pending lead plus saved lead
  attributes; process supported SGR 0/1/30–37/40–47 and empty parameters=0;
  physical delimiters own row advance. Do not use upstream tokenization/width.
- [ ] **8. Verify synthetic and authentic import.** Run
  `npm run test:big5`, then
  `MOEB5_LOCAL_CONFIG=.local-corpus/moebius-experiment/profile-v1/config.json node --test test/big5/local-import.test.js`.
  Resolve IDs through the existing manifest, never fixed filenames. Require both
  fixtures at 80x23, exact source hashes and per-pair/SGR spot checks derived from
  documented raw offsets, not only self-reparse equality. Missing local inputs
  fail the explicit local command; optional public-suite skips are visibly labelled.

### Task 3: Atomic editing and complete undo/redo

**Files:** Create `app/big5/operations.js`, `history.js`,
`test/big5/operations.test.js`, `history.test.js`.

**Interfaces:** Consumes `State`, `unitAt`, `validateState`, `Profile`.
- `applyOperation(state,op,profile) -> {state,transaction|null}`.
- `op` is `{type:"place"|"replace",x,y,bytes,attrs?}` or
  `{type:"colors",x,y,target:"whole"|"left"|"right",fg?,bg?}`.
- `transaction={before,after,affectedOwners}` stores complete snapshots for the
  proof; performance optimization is deferred.
- `createHistory(state) -> History` with `commit(result)`, `undo()`, `redo()`,
  `snapshot()`, `markSaved(state)`, `isDirty()`, `canUndo()`, `canRedo()`.

- [ ] **1. Write failing operation tests.** Place two-cell █ into two space cells
  with distinct fg/bg attrs; reject final-column placement, occupied neighbour and
  partial overlap unchanged. Replace via continuation click and preserve both
  attrs; reject cross-width. Whole colours set both halves; half colours change
  only the selected half; invalid/missing colour values fail atomically.

  Representative assertion (using an original synthetic helper state):
  ```js
  const original = stateWithSplitBlock();
  const {state: edited} = applyOperation(original,
      {type: "colors", x: 1, y: 0, target: "right", fg: 1, bg: 4}, profile);
  assert.deepEqual(unitAt(edited, 0, 0).bytes, [0xA2, 0x69]);
  assert.deepEqual(unitAt(edited, 0, 0).attrs,
      [{fg: 7, bg: 0}, {fg: 1, bg: 4}]);
  assert.deepEqual(unitAt(original, 0, 0).attrs,
      [{fg: 7, bg: 0}, {fg: 15, bg: 7}]);
  ```
- [ ] **2. Verify red.** `node --test test/big5/operations.test.js` must fail.
- [ ] **3. Implement applyOperation** by validating first and constructing a new
  state. Place applies brush attrs; replace preserves attrs. No-op returns the
  existing state and null transaction; rejection leaves input unchanged.
- [ ] **4. Verify green.** Run operation tests and model tests together.
- [ ] **5. Write failing history tests.** Three edits -> undo all -> redo all gives
  exact state including byte aliases/ownership/colours; new branch clears redo;
  no-op/rejection adds no history; undo to saved state clears dirty; marking an
  older saved snapshot never marks newer edits clean; reopened history is empty.
- [ ] **6. Verify red.** `node --test test/big5/history.test.js` must fail.
- [ ] **7. Implement History** around complete snapshots, with stable canonical
  state identity for saved checkpoints; UI selection movement is not an edit.
- [ ] **8. Verify green.** `npm run test:big5`; require complete state equality,
  not just glyph/colour sampling. Leave all files unstaged.

### Task 4: Pinned font, geometric masks and shared artwork rendering

**Files:** Create `app/big5/font-resource.js`, `geometry.js`, `renderer.js`,
`test/big5/geometry.test.js`, `test/electron/renderer-harness.js`,
`test/electron/renderer-tests.js`, `scripts/big5-compare.js`.

**Interfaces:** Consumes validated State/Profile.
- `loadFontResource(config,platform) -> Promise<FontResource>` with fingerprint,
  exact face identity, canvas family and `hasGlyph(unicode)` validation.
- `geometricMask(unicode,width=20,height=20) -> Uint8Array|null` (0/255 mask).
- `createRenderer({profile,font,canvasFactory}) -> Renderer`;
  `await renderer.render(state) -> {revision,canvases,width,height}`;
  `await renderer.exportPng(state) -> Uint8Array`.

- [ ] **1. Write failing geometric tests.** All blocks 2581–258F, four triangles
  and FFE3 have pinned coverage/bounds at 20x20; █ covers all pixels. Left/right
  masks agree at the split with no gap. Original synthetic masks are tracked;
  converter/artwork pixels are not. Test unit clipping at final legal columns.
- [ ] **2. Verify red.** `node --test test/big5/geometry.test.js` must fail.
- [ ] **3. Implement geometricMask** from independently specified coverage rules.
  Compare inclusive edges/rounding to observed converter rectangle/polygon output;
  do not paste Ruby code. Any adjusted rule gets a changed expectation and profile
  version, not a larger tolerance hiding geometry error.
- [ ] **4. Verify green.** Run geometry tests; require deterministic exact masks.
- [ ] **5. Write failing Electron renderer tests.** Pin palette in ANSI order:
  normal `000000,800000,008000,808000,000080,800080,008080,C0C0C0`;
  bright `808080,FF0000,00FF00,FFFF00,0000FF,FF00FF,00FFFF,FFFFFF`.
  Test four independent half colours, one-cell ASCII, fixed advance despite font
  metrics, clipped overhang, and rows 99/100 across 100-row canvas chunks.
  Compare decoded export pixels exactly to joined artwork canvases. Simulate
  missing/wrong hash/face/glyph, rejected font load and stale rendering completion.
- [ ] **6. Verify red.** Add/run `npm run test:big5-render` launching Electron with
  `test/electron/renderer-harness.js`; runner reports assertions and nonzero exit
  on failure. Use installed desktop display or xvfb-run if already available;
  lack of a usable display is a blocker, not a pass or install authorization.
- [ ] **7. Implement renderer/font resource loading.** Use FontFace under a unique
  hash-derived family, await font readiness, and require exact local face/glyph
  coverage. Browser TTC defaults cannot silently choose an unverified face. If a
  verified face needs local extraction, review the exact-font/license/provenance
  method first; do not install dependencies or bundle derived font assets.
  Fill backgrounds, draw/crop masks and composite foregrounds per cell. Native
  dimensions are width=columns*10 and height=rows*20. Paint full state initially;
  optimize only after correctness. Export waits for the requested revision.
- [ ] **8. Verify green and compare local authentic images.** Run renderer tests,
  then `npm run compare:big5 -- --config .local-corpus/moebius-experiment/profile-v1/config.json`.
  Add this script to launch `scripts/big5-compare.js` through the same Electron
  renderer harness; write results only under `.local-corpus/moebius-experiment/`.
  Record font hash/face, baselinePx, runtime and converter-source fingerprints.
  Supplied PNGs remain unchanged; do not regenerate them or claim known settings.
- [ ] **9. Baseline review gate.** Produce per-fixture dimension, cell alignment,
  palette/interior, split-boundary and glyph-edge difference reports. Exact
  placement/colours/geometric coverage are mandatory. Choose and pin glyph-edge
  tolerance only from measured differences for user review; no arbitrary global
  percentage threshold. If canvas/font rasterization cannot reproduce useful
  appearance, stop for baseline review before UI integration. Repeated-SGR
  converter disagreements likewise require review, not hidden parser changes.

### Task 5: Validated editable projects and safe snapshot writes

**Files:** Create `app/big5/project.js`, `project-io.js`,
`test/big5/project.test.js`, `project-io.test.js`.

**Interfaces:** Consumes State/Profile validation and history saved checkpoint.
- `encodeProject(state,profile) -> Buffer` (UTF-8 JSON envelope version=1).
- `decodeProject(buffer,profileResolver) -> {state,blockedReasons}`; schema/integrity
  errors throw; missing known resources return retained blocked state.
- `createProjectIO({fs,resolveResources}) -> IO`;
  `IO.save({state,profile,destination,sourcePath}) -> Promise<{savedState,path}>`;
  `IO.open(path) -> Promise<{state,blockedReasons}>`.

- [ ] **1. Write failing project tests.** Exact encode/decode state equality,
  aliases, split attrs, source bytes/hash and rendering config. Reject unknown
  version, malformed JSON/base64, bad hash/ownership/byte/colour, huge dimensions,
  project >16 MiB, and conflicting mapping metadata. Missing font/profile leaves
  bytes available but blocked. Reopen starts fresh history; continued edit/undo works.

  Representative assertions:
  ```js
  const restored = decodeProject(encodeProject(state, profile), resolver);
  assert.deepEqual(restored.state, state);
  assert.deepEqual(restored.blockedReasons, []);
  const reopened = createHistory(restored.state);
  assert.equal(reopened.canUndo(), false);
  assert.equal(reopened.isDirty(), false);
  ```
- [ ] **2. Verify red.** `node --test test/big5/project.test.js` must fail.
- [ ] **3. Implement bounded project codec.** Strict integer/scalar/object checks;
  do not trust prototype-bearing keys. Structural validation works even when a
  declared resource is absent; support becomes enabled only after exact resource
  resolution. Persist palette/geometry/hash, never font blobs or history.
- [ ] **4. Verify green.** Run project tests with the complete core suite.
- [ ] **5. Write failing I/O tests** using dependency-injected fs and scoped temp
  directories: failed create/write/fsync/rename leaves old file intact, same-source
  realpath/symlink/hardlink identity rejected, wrong extension rejected, concurrent
  saves serialized in invocation order, saved snapshot immutable, edits during
  save stay dirty, destination path changes only after success. Verify no project
  read allocation exceeds bounds and no source file is modified.
- [ ] **6. Verify red.** `node --test test/big5/project-io.test.js` must fail.
- [ ] **7. Implement I/O.** Serialize writes, exclusive random temporary sibling,
  flush/close then atomic rename; scoped cleanup of only the created temp on error.
  Check source/destination identity and reject symlink destinations rather than
  following them. Propagate failure. Return exact saved snapshot/path; caller owns
  dirty/path updates. No legacy ANSI writer. Test-owned temp cleanup is narrowly scoped.
- [ ] **8. Verify green.** `npm run test:big5`; require failure injection and
  concurrent-save assertions passing. Document Linux atomic-write limitations;
  do not promise universal crash durability or race-proof security.

### Task 6: Guarded same-workspace controller and artist loop

**Files:** Create `app/big5/session.js`, `controller.js`, `input.js`, `panel.js`,
`app/legacy-controller.js`, `app/document/ui/workspace-view.js`,
`workspace-controls.js`, `app/css/big5.css`, `test/big5/session.test.js`,
`test/electron/session-tests.js`; modify `app/controller.js`, `window.js`,
`moebius.js`, `menu.js`, `app/document/ui/canvas.js`, `ui.js`,
`app/html/document.html`, `package.json`.

**Interfaces:** Consumes core/profile/renderer/project APIs from Tasks 1–5.
- `createSession({profile,rendering,renderer,io,notify}) -> Session`;
  `dispatch(command) -> Promise<Result>` with strict command allowlist;
  `prepareOpen(path,kind:"project"|"ansi")`, `activate(candidate)`, `snapshot()`.
- `createWorkspaceView({elements,onNavigate}) -> {setArtwork(render),
  updateFrame(),dispose()}`; no legacy doc/cursor/keyboard dependencies.
- `createWorkspaceControls({webContents,elements}) -> {zoomIn(),zoomOut(),actualSize()}`.
- Session commands: open/revert/save/saveAs/exportPng/undo/redo/place/replace/colors/
  select/navigate; all others rejected. Blocked sessions allow resource resolution,
  inspection and close, not editing/render/export/save mutation.

- [ ] **1. Write failing session tests.** Transaction failures/no-ops do not notify
  dirty; linked/split UI control changes alone do not mutate. Save-on-close awaits
  success; fail/cancel keeps active work. Open/revert stages candidates before
  unsaved-work confirmation/activation. Queue lifecycle actions and prevent
  open/save/close races. Non-allowlisted commands reject without side effects.
- [ ] **2. Verify red.** `node --test test/big5/session.test.js` must fail.
- [ ] **3. Implement Session** as sole mutation/lifecycle owner. Separate sourcePath
  and projectPath. Serialize destructive lifecycle actions, retain immutable save
  snapshots, publish dirty/history/render status after successful operations.
- [ ] **4. Verify green.** Run session and complete core tests.
- [ ] **5. Write failing Electron integration tests.** Experimental page boot must
  not load legacy doc, keyboard, palette, cursor, tool or upstream ui.js modules
  (check require.cache and behavior). Assert hidden/disabled legacy toolbar routes,
  direct unsupported IPC, function keys, Alt-sampling, clipboard, backup, mirror,
  resize, font changes and serializers cannot mutate or write. Form-focused
  shortcuts stay in forms; undo occurs once through menu/keyboard routing.
  Failed same-window open does not change file/title/dirty state. A legacy window
  retains its normal startup, stamping and PNG/save behavior.
- [ ] **6. Verify red.** Add/run `npm run test:big5-ui` with the Electron harness
  and `test/electron/session-tests.js`; expect failed graph/command assertions.
- [ ] **7. Implement early bootstrap selection.** Preserve existing controller
  code in `app/legacy-controller.js` with unchanged relative imports. Make
  `app/controller.js` choose it or `app/big5/controller.js` from a main-process-set
  page query before loading either backend. Extend window creation with loadFile
  query options; default remains legacy. Add explicit “Import Big5 Experiment…”
  launch and `.mb5` open routing; do not guess Big5 from arbitrary `.ans` files.
  Backend is immutable per window. Cross-backend opens create another window.
- [ ] **8. Extract shared workspace helpers.** Move preview/frame/scroll logic from
  canvas.js into dependency-injected workspace-view.js and zoom helpers from ui.js
  into workspace-controls.js. Keep legacy wrappers/default behavior. Experimental
  controller uses the same document.html viewport/preview containers without loading
  legacy UI or supplying fake code/fg/bg/font compatibility objects.
- [ ] **9. Implement experimental panel/input.** Ten glyph buttons, selected-unit
  outline, placement vs replacement, linked fg/bg and explicit four-colour split
  controls with Apply. Click selects; Stamp/Replace commits explicit action. Retain
  clicked half for split controls. Use 16 ANSI fg and eight bg swatches directly.
  Pointer coordinates use element rect and declared geometry, tested at zoom.
  Arrows navigate owner units; forms keep normal focus behavior. No keydown text
  conversion, IME or legacy keyboard listeners. Display errors without mutation.
- [ ] **10. Implement menu/window lifecycle adaptation.** Pass backend to menu
  creation; allow only supported experimental entries, with no legacy preference
  handlers/touchbar/backup registration. Existing set_file clears dirty, so Big5
  status uses a distinct `big5_session_status` IPC (path,dirty,canUndo,canRedo),
  validated against sender's registered window/backend. Do not preassign main
  docs.file before successful open. Intercept close while dirty OR save pending;
  destroy only after the queued successful decision. Menu focus restores the
  correct backend menu. Revert/open confirmation covers unsaved work.
- [ ] **11. Verify green and manually exercise artist loop.** Run core, renderer
  and UI suites; then launch each fixture, select/edit, independently change both
  backgrounds/foregrounds, undo/redo, save `.mb5`, close/reopen, continue editing,
  export full PNG, and test save cancellation/failure. Repeat with a legacy window
  open concurrently. If isolation needs guards in individual tool modules, stop
  and review architecture rather than broadening tool migration.

### Task 7: End-to-end acceptance and reviewed evidence handoff

**Files:** Create `test/big5/workflow.test.js`, `test/electron/workflow-tests.js`,
`docs/architecture/big5-experiment.md`; update `package.json`, `README.md` as needed.
Private comparison outputs stay under `.local-corpus/moebius-experiment/`.

**Interfaces:** Uses all approved APIs; introduces no new product behavior.

- [ ] **1. Write failing workflow tests.** Synthetic panel exercises ordinary and
  split glyphs, ASCII and supported Han; verify complete operation history,
  source/alias retention, JSON reopen and continued edit/undo. Electron flow
  verifies saved/rendered revision consistency and decoded PNG pixel equality
  with clean artwork despite zoom/scroll/reference/cursor overlays. Authentic
  fixture runs assert both known inputs, profile hashes and native 800x460 size.
- [ ] **2. Verify red.** Run targeted workflow tests and require meaningful
  integration assertions to fail before adding the final orchestration.
- [ ] **3. Implement only missing test orchestration/diagnostics.** No feature
  expansion. Add explicit `test:big5-local` and `test:big5-all` commands combining
  public core, renderer/UI and mandatory local workflow checks. A missing local
  config/font/artwork is a nonzero local acceptance result, not a hidden skip.
- [ ] **4. Verify green with fresh commands.** Run `npm run test:big5`,
  `npm run test:big5-render`, `npm run test:big5-ui`, `npm run test:big5-local`,
  `npm run compare:big5 -- --config .local-corpus/moebius-experiment/profile-v1/config.json`,
  and `git diff --check`. Confirm fixture originals' SHA-256 against existing
  intake baseline; read-only preservation verification is not a repeated intake.
- [ ] **5. Document measured result.** Publish safe fixture IDs, profile scope,
  controls/edit limits, exact palette/geometry, reproducible local commands,
  resource requirements, format/version, disabled routes, test counts and reviewed
  visual criteria. Keep raw names/hashes/artwork/font/profile assets private where
  reports require it. Report differences, skips and Linux-only status explicitly.
- [ ] **6. Final review gate.** Request code review using the applicable skill and
  user-selected review method; fix important findings with failing tests first.
  Present short acceptance summary and changed files. Leave changes unstaged;
  no commit, push, packaging or BBS-fidelity claim.

## Self-review record

- Spec coverage: evidence/profile Task 1; model/import Task 2; edit/history Task 3;
  font/geometry/palette/PNG Task 4; schema/preservation/save failures Task 5;
  guarded workspace/input/lifecycle Task 6; authentic/synthetic acceptance Task 7.
- API/type consistency: bytes arrays/owner indices, ANSI-index attrs, State snapshots,
  profile lookup, project envelope and asynchronous lifecycle are shared contracts.
- Review Focus cases are assigned to concrete failure-injection or Electron tests.
- No product code has been written. Proposed commands/tests do not claim to exist
  or pass yet. Ten picker identities and palette values are read-only findings;
  actual glyph comparisons and font-face viability remain explicit gates.
- The remaining measured baseline tolerance/offset decision is an intentional
  checkpoint, not permission to invent tolerances or silently change the spec.

## Execution handoff

User reviews this plan via the short checkpoint summary and selects execution:
native in-session implementation, or delegated task/review work. Recommend native
execution with a fresh final reviewer: the tasks share tight interfaces, and core,
renderer and UI tests provide early stop gates. Delegation is optional and must
not start unless selected. Switch out of Plan mode before any repository changes.
