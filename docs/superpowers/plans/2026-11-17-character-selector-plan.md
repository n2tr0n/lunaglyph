# Character Selector and Separate Bank Manager Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** Implemented and automatically verified; independent review closed.
Normal-launch Linux user acceptance remains pending. See the
[execution record](2026-11-17-character-selector-execution.md); do not rerun completed
implementation from the historical task descriptions below.

**Goal:** Implement the approved minimal native-size character picker and separate bank manager.

**Architecture:** Restructure the two existing renderer views, preserving their public
factories, navigation/persistence APIs and main-owned personal-bank storage.
Separate display filtering and preview state from the backing exact-byte collections.
Existing panel modal transitions remain authoritative.

**Tech Stack:** Existing CommonJS JavaScript, DOM/CSS, Electron 28, Node tests and
the tracked isolated Xvfb wrapper. No dependencies or asset acquisition.

**Spec:** [Approved chat design and implementation calls](2026-11-17-character-selector-design.md).

## Global constraints

- No staging or commits; preserve pre-existing work.
- Native 10×20 / 20×20 CSS-pixel previews, never text-rendered replacements.
- Preserve all exact byte identities, aliases, sparse custom slot indices and storage.
- Preserve immediate saving, recovery feedback and modal/artwork/history safeguards.
- No curated sets, font work, toolbar redesign or unrelated picker capabilities.
- All Electron checks use `scripts/headless-run.sh`, sequentially, with pinned software
  rendering; do not extend deadlines or weaken resource/timeout assertions.
- Prototype approval is not final product acceptance.

## Review focus

1. Delayed favourite acknowledgements after close/reopen, profile change or disposal:
   no stale publication, duplicate mutation or unintended assignment.
2. Filtering personal banks: choosing F3 still maps to backing F3, not filtered index.
3. Removing the last favourite on a late page, including a peer update:
   clamp page, preserve focus and retain accessible empty-source controls.
4. Hover render races and nonblack brush colours: inversion stays presentation-only;
   no stale canvas or favourite state and no brush/document colour changes.
5. Narrow windows, light theme and 150% zoom: all modal actions remain reachable;
   native CSS geometry at 100% is tested separately from enlarged device pixels.

## Execution and evidence

Project preference: explicitly resolve the latest Luna model/effort before dispatch.
Sol owns selector semantics, shared validation, lifecycle/history integration and final
review. Delegate the settled manager presentation task to Luna/medium with no helpers;
do not allow parallel edits to shared CSS/tests. One independent Sol review covers
the combined product changes and scoped corrections, rather than a fresh seat per
mechanical test migration.

Use the current checkout unless isolation is required; load using-git-worktrees
before implementation and honour its workspace checks. Do not assume a branch action.
Record execution in `docs/superpowers/plans/2026-11-17-character-selector-execution.md`.
Keep full logs under `/tmp/opencode/character-selector/`; report exit/count/config/hash,
not log dumps. Both resource configs must be explicitly identified and hashed:

- Local: `.local-corpus/moebius-experiment/profile-v1/config.json`
- Shipped: `app/big5/data/default-config.json`
- Full configured UAO suite only:
  `.local-corpus/moebius-experiment/default-uao-v1/config.json`, including both
  original auxiliary resource profiles. The six-case authentic bank harness
  explicitly needs this full configuration; the narrow original-only config
  cannot reopen the distinct P1a profile or stand in for UAO.

## Task 1: Picker presentation, Bank/Type controls and favourite interaction (Sol)

**Files**
- Modify `app/big5/character-bank-view.js`, `app/css/big5.css`.
- Modify `test/electron/chooser-controls.js`, `character-bank-view-tests.js`,
  `unified-picker-tests.js`, `personal-bank-view-tests.js`, `personal-bank-workflow.js`,
  `select-text-bar-process-tests.js` under `test/electron/`.
- Create `test/electron/character-selector-process-tests.js` for focused real-startup
  geometry, preview/inversion and trusted right-click checks.
- Audit other `data-bank-group` / `data-script-filter` / `data-favourite-action`
  consumers; update only changed UI contracts, preserving their substantive oracles.

**Interfaces**
- Preserve `createCharacterBankView(options)` and its returned methods,
  `snapshot(): {group,pages,chooserOpen}`, `getActiveSource()` and `getBankSlot(index)`.
- Preserve `onPersonalOperation({type:"favouriteAdd"|"favouriteRemove",key})`,
  exact `{bytes,profileHash}` selection and assignment callback contracts.
- Bank uses `[data-bank-group]` with `all`, `personal:favourites`,
  `personal:bank:<id>` values. Type uses `[data-script-filter]` with `all`,
  the six existing category IDs and existing script IDs. Do not keep a hidden
  duplicate legacy combined dropdown.
- Test helper `selectCollection(value,root)` routes existing category/script values
  through Bank=all then Type=value; `commitCollection` retains exact-byte search.
  Add `toggleFavourite(key,root)` for contextmenu dispatch; production startup tests
  must additionally send trusted right-button input rather than only synthetic events.

- [x] Capture focused baseline logs and starting Git/config/resource identities.
- [x] Add failing assertions for separate dropdowns, no star-button column, exact-byte
  right-click add/remove without selection/activation/history changes, keyboard
  equivalent, normal immediate choose and assignment-only choose.
- [x] Add race tests: deferred mutation across chooser close/reopen/dispose,
  peer favourite changes, blocked/unavailable add rejection, retained unavailable
  removal, last-page shrink and exact alias isolation.
- [x] Add failing preview tests: hover/focus does not select; old hover promise cannot
  overwrite new preview; favourite inversion is independent of selection; canvas
  backing pixels and requested renderer attrs remain unchanged by inversion.
- [x] Run the affected view suites through the commands below and record genuine
  assertion failures before implementation; do not label fixture errors product RED.
- [x] Restructure chooser DOM into header, controls, grid/preview and paging/footer.
  Remove star buttons and verbose normal detail copy. Keep byte readout and errors.
  Use dedicated preview-generation ownership alongside existing page generation.
- [x] Implement Bank/Type filtering over existing catalogue arrays only. Preserve
  originating navigation on cancel and exact backing navigation after choose,
  including orientation-preserving Blocks and sparse personal slots.
- [x] Replace star-button handler with guarded glyph contextmenu/keyboard toggling.
  Preserve revision, profile/epoch and chooser ownership checks; in-flight repeated
  toggles must not race or submit duplicates. Never make unavailable characters
  placeable merely to permit favourite removal.
- [x] Implement native-size fixed-cell modal CSS scoped away from toolbar/tool glyphs.
  Use inversion only for picker/manager favourite previews; preserve renderer content.
- [x] Migrate affected helper/direct-control tests without dropping exact identity,
  whole-artwork/history, cancellation, recovery or renderer assertions. Update verbose
  details assertions to short byte readout plus independent exact-width checks.
- [x] Run focused GREEN checks and new process test for both resource configs.

## Task 2: Separate manager layout (Luna/medium; sequential shared-file ownership)

**Files**
- Modify `app/big5/personal-bank-manager.js`, `app/css/big5.css`.
- Modify `test/electron/personal-bank-manager-tests.js` and any manager-specific
  assertions in the new `character-selector-process-tests.js`.
- Only change `app/big5/panel.js` if a minimal focus/integration adaptation is required;
  Sol owns any lifecycle correction, not the delegated styling task.

**Interfaces**
- Preserve `createPersonalBankManager({root,catalog,renderGlyph,rendering,
  getTypingColors,getState,mutate,chooseCharacter,onModalState,focusArtwork})`
  and `open/close/update/isOpen/dispose`.
- Retain existing `data-personal-*` operation targets so workflow checks continue to
  exercise real production controls. Maintain selected bank ID and slot independently.
- Preserve mutation operation shapes and generation/choice-generation protections.

- [x] Extend manager tests before editing product code: favourites navigation displays
  visual native previews; bank navigation has distinct selected state; all 12 slot
  controls are hit-testable; name input reflects the selected bank without clobbering
  an in-progress edit on unrelated publication.
- [x] Keep tests for hostile names rendered as text, sparse slot assignment/clear,
  unavailable favourite removal, renderer failure, stale chooser callbacks,
  delete-cancel/default focus and blur-retired confirmation. Record failing delta.
- [x] Build header/Close, left bank navigation with Favourites and Create,
  right bank-name/actions, two-row F1–F12 slots and contextual choose/clear controls,
  matching accepted v2. Keep immediate-save footer and contextual validation.
- [x] Use existing preference operations; no new storage, prompt-based production
  workflow or native browser confirm. Preserve explicit named inline delete confirmation.
- [x] Render Favourites as compact glyph tiles with right-click removal and keyboard
  equivalent; retained unavailable entries still show exact bytes/reason and an
  accessible removal action. No long top-of-screen list displacing bank controls.
- [x] Run manager and personal-view GREEN checks; return narrow diff and exact logs
  to Sol without dispatching reviewers/helpers.

## Task 3: Integration, final verification, documentation and independent review (Sol)

**Files**
- Modify `docs/development/ui-style.md` with picker/manager conventions.
- Modify `docs/final-polish.md` to link the scoped work as implemented/pending desktop
  acceptance, never check off the whole picker-overhaul umbrella implicitly.
- Create the execution ledger named above; record user approval, automation, review
  and final user acceptance as distinct evidence.

- [x] Review combined diff and run new native process checks at 1280×900 and
  800×700, dark/light, 100% and 150% zoom. Assert native backing/CSS 10×20 or
  20×20 at 100%, fixed grid-cell sizes, unclipped action hit targets, focus trap,
  trusted right-click isolation and preview state. Capture local screenshots as
  supplementary evidence, not desktop compositor proof.
- [x] Recheck all entry points (Select/Text, Draw, shape, Fill, Eyedropper), empty bank
  access, nested Escape, management recursion guard and input blocking. Preserve
  before/after complete artwork/history snapshots in existing production tests.
- [x] Run the following final matrix sequentially, keeping full logs. Each command
  must pass or have a diagnosed baseline/prerequisite issue surfaced without claiming
  completion. Use both configs where `$CONFIG` is specified:

```sh
npm run test:big5
timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5
npm run test:big5-banks -- --config .local-corpus/moebius-experiment/default-uao-v1/config.json
npm run test:big5-banks -- --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-manager-harness.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --view --config "$CONFIG"
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --interaction --config "$CONFIG"
node test/electron/personal-bank-process-tests.js --config "$CONFIG"
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --authentic --config "$CONFIG"
timeout --kill-after=5s 120s bash scripts/headless-run.sh env MOEB5_SELECT_CONFIG="$CONFIG" node_modules/.bin/electron test/electron/select-text-bar-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh env MOEB5_SELECTOR_CONFIG="$CONFIG" node_modules/.bin/electron test/electron/character-selector-process-tests.js
npm run test:big5-all
git diff --check
```

The two plain Node process orchestrators in this list invoke the tracked headless
wrapper internally; do not wrap their whole multi-stage run in a 120-second timeout.
Authentic harnesses retain mandatory local corpus acquisition rules even when the
active config is shipped. Missing resources are a blocker, not an optional skip.
For the narrow original-only config, run character-bank renderer/view/input/
persistence stages and the restart orchestrator separately on authenticated Xvfb;
do not call its unsupported full original/UAO authentic combination a product failure
or suppress that full suite's resource checks. The full configured and shipped
six-stage suites above retain all six original/UAO authentic workflows unchanged.
The new `MOEB5_SELECTOR_CONFIG` variable is a test-only input to the new process
test, matching `MOEB5_SELECT_CONFIG` precedent; no application configuration feature.

- [x] Resolve an available Sol model/effort and request independent scoped review
  covering the five review-focus classes, modal focus/lifecycle and unchanged
  storage/artwork contracts. Correct scoped findings and rerun affected checks;
  rerun final affected matrix for the final source/test/config/resource state.
- [x] Update documentation/evidence and leave all work unstaged.
- [x] Ask for normal-launch Linux user checks: ordinary choose; favourite inversion
  and persistence; manager create/rename/reorder/assign/clear/delete-cancel; Escape;
  unchanged drawing and Undo. Do not claim those checks until the user reports them.

## Plan self-review

The approved picker, separate manager, favourite method, native pixels and immediate
click rules map to Tasks 1–2. Storage/history/lifecycle and desktop-acceptance boundaries
map to Task 3 and retained tests. The five review risks each have a focused test step.
No APIs, preferences, resources, corpus or font policy are redesigned. Existing factory
and helper interfaces are pinned above; the new process test and its config variable
are explicitly new rather than claimed to exist already.
