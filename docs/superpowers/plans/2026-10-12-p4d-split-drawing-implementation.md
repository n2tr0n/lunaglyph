# P4d Split Drawing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for Sol-owned inline execution, or superpowers:subagent-driven-development if the user selects delegated execution. Follow the ownership rules below. Steps use checkbox syntax for tracking.

**Goal:** Create split-colour artwork directly with pointer Stamp and Freehand without changing ordinary editing or shape semantics.

**Architecture:** Add transient dedicated drawing controls and a separate split-aware brush accessor. Carry strict immutable per-cell attributes through Stamp/Freehand capture and planning, reusing existing per-half state, rendering, history and output. Keep the existing uniform brush accessor for shapes and retain uniform command compatibility.

**Tech Stack:** Existing CommonJS JavaScript, Node test runner, Electron 28, fixed-grid canvas rendering and isolated Xvfb; no new dependencies.

**Spec:** [Approved P4d split drawing design](2026-10-12-p4d-split-drawing-design.md).

**Status:** Plan and Sol-led native execution in the current P4d checkout approved by the user on 2026-10-12. Technical implementation, final verification and independent review complete. User-reported scoped Linux artist acceptance on 2026-10-13 covers the first P4d Stamp/Freehand drawing slice only; whole P4, cross-platform/IME and BBS/ANSI validation remain open. No Git writes performed. See the [execution record](2026-10-12-p4d-split-drawing-execution.md).

## Global constraints

- Dedicated colours are FG 0–15 and BG 0–7; defaults are FG 7 / BG 0 on both halves, split off.
- Big5 uses left/right pairs; ASCII uses Left only. Split off uses uniform Typing colours.
- Split controls affect pointer Stamp/Freehand only, not shapes, keyboard/F-key/glyph-click input, Colorize, Fill, Eyedropper or selected-character controls.
- Preserve settings during same-document tool switching; reset on document activation. No preferences or project-format migration.
- Stamp remains spaces-only; Freehand keeps anchored overwrite/boundary/lifecycle rules and one complete-context Undo per changed stroke.
- Capture before queuing; retain exact bytes, strict ingress and render-before-publication guarantees.
- Electron tests use `scripts/headless-run.sh`, pinned software rendering and existing local resources; never the user's desktop display. Missing prerequisites block verification, not product acceptance.
- No third-party asset acquisition, ANSI export/BBS claim, IME claim or cross-platform acceptance.
- No stage/commit/amend/push. Keep agent work unstaged and preserve unrelated work.

## Review focus

1. Split state retained while switching to a character shape must not affect its preview, ownership checks or output (Task 2).
2. Delayed preview/render completion after control changes or Open must not restore stale colours or publish work into another document (Tasks 1–3).
3. Caller-owned nested colour arrays, getters, named/sparse arrays and conflicting uniform/split fields must not bypass ingress or change queued work (Task 1).
4. Freehand replacement touching an existing two-cell owner outside the brush footprint must preserve current whole-owner cleanup and untouched-space colours (Task 1).
5. Save/reopen must preserve artwork halves but reset transient split choices; subsequent drawing and artwork-only PNG must remain correct (Task 3).

## File and interface map

Create `app/big5/drawing-attributes.js` for strict per-cell colour capture and uniform expansion. Create `test/big5/drawing-attributes.test.js` for its contract.

Modify `app/big5/{stamp-input,freehand-command,stroke-edit,session-freehand,session}.js` for split-aware capture/planning. Do not change the model, renderer, storage or shape command schemas. `session-line.js` continues calling the existing planner with a uniform brush.

Modify `app/big5/{panel,input,controller}.js` for dedicated controls, preview ownership, and a distinct drawing accessor. Existing `getStampChoice()` remains uniform for shapes.

Extend existing core tests in `test/big5/{freehand-command,session-freehand,freehand-history}.test.js` and relevant Stamp/stroke tests discovered by `glob`. Add `test/big5/split-drawing.test.js` for planner/session cases where no existing test owns them.

Create `test/electron/{split-drawing-harness,split-drawing-tests}.js`, reusing the existing Freehand harness patterns for production startup, trusted input, genuine close/reopen and test-only fault injection. Extend `test/electron/freehand-input-tests.js` for isolated routing assertions. No production test hooks.

Create `docs/superpowers/plans/2026-10-12-p4d-split-drawing-execution.md` at execution time for checklist/evidence and human feedback; update this plan's checkboxes as work completes.

## Task 1: Split-aware command and operation contracts

**Owner:** Sol; strict ingress, shared planner, history and asynchronous rendering are coupled work.

**Interfaces:**

- `captureDrawingAttrs(attrs, width)` in `drawing-attributes.js` returns a deeply frozen plain dense array of exactly `width` own-data `{fg, bg}` records. `width` is 1 or 2; each record has exactly these two keys and valid integer ranges. Reject accessor/extra/sparse/named fields without invoking getters; follow existing plain-record/array conventions, including proxy handling where already required by adjacent ingress.
- `uniformDrawingAttrs(fg, bg, width)` returns the same validated immutable shape with identical pairs.
- Existing `captureStampInput(command)` accepts exactly either its old `fg,bg` field set or a new `attrs` field in place of both. Split payload is `{type:'stampEncoded', bytes, profileHash, documentEpoch, x, y, attrs}`. Keep uniform captured return shape compatible; split return carries captured `attrs`.
- `captureFreehandCommand(command)` accepts the same mutually exclusive colour alternatives on Begin only. Split Begin is `{type:'beginFreehand', strokeId, documentEpoch, profileHash, bytes, origin, attrs}`. Extend/End stay unchanged; preserve existing uniform return shape.
- `planFreehandBatch(before, {brush, targets}, profile)` accepts either `{bytes,fg,bg}` or `{bytes,attrs}`. Resolve to per-cell attributes after strict capture. Do not change its result shape.

- [x] **Write failing boundary tests:** distinct pairs `[{fg:12,bg:1},{fg:3,bg:6}]` survive capture/freeze and mutation of the original; one-cell pair succeeds; missing/excess pairs, FG 16, BG 8, getter fields, sparse/named arrays, extra keys and mixed `attrs` plus `fg/bg` fail with `INVALID_COMMAND`. Assert getter counters stay zero. Retain all old uniform acceptance/rejection assertions.
- [x] **Write failing planner/session tests:** two-cell Stamp/Freehand assigns the exact distinct pairs and bytes; ASCII assigns its single pair; old uniform input produces identical prior state. Pin edge/no-fit/occupied refusal, aliases, no-op preserving Redo, complete-context Undo/Redo and displaced-owner cleanup outside the footprint.
- [x] **Run RED:** `node --test test/big5/drawing-attributes.test.js test/big5/split-drawing.test.js test/big5/freehand-command.test.js test/big5/session-freehand.test.js test/big5/freehand-history.test.js`. Preserve genuine missing-feature failures before product edits.
- [x] **Implement colour capture:** add the helper and exact mutually exclusive schemas using property descriptors before reading payload values. Capture nested colours before joining the session queue. Validate count against captured byte width, and retain existing profile/glyph and coordinate checks.
- [x] **Implement application:** `session.js` passes captured Stamp attrs to placement, using uniform expansion only for old uniform input. `session-freehand.js` carries the active command's colour alternative to the planner. `stroke-edit.js` assigns each new cell its indexed pair without altering owner cleanup, cursor/selection normalization or result publication.
- [x] **Add and run asynchronous regressions:** delayed renderer plus caller mutation uses the original colours; stale activation refuses old work; Stamp render failure commits nothing; Freehand failure preserves the last rendered segment and exactly one Undo. Use existing injected renderer/session test patterns rather than relaxed assertions.
- [x] **Run GREEN:** repeat RED command, then `npm run test:big5`; record counts/skips and failures. Run affected existing Stamp and shape planner/session tests discovered in the test map; shape uniform compatibility is mandatory.

## Task 2: Dedicated controls, preview and pointer routing

**Owner:** Sol for integration. Settled isolated test/UI edits may be delegated to Luna only with a narrow brief and resolved model/effort, not shared-file parallel edits.

**Interfaces:**

- `panel.getStampChoice()` retains `{bytes,profileHash,fg,bg}|null` for uniform shape choices.
- New `panel.getDrawingChoice()` returns `{bytes,profileHash,attrs}|null` for pointer Stamp/Freehand. Effective attrs use dedicated controls when enabled, otherwise expanded Typing colours. ASCII capture contains one pair.
- `bindInput({...getDrawingChoice})` consumes the new accessor for Stamp and non-Colorize Freehand only. For old isolated callers lacking it, adapt their uniform `getStampChoice()` using `uniformDrawingAttrs`; production controller explicitly supplies the new accessor. Line ownership/Begin continues using `getStampChoice()`.
- DOM IDs: `big5-drawing-controls`, `big5-drawing-split`, `big5-drawing-left-fg`, `big5-drawing-left-bg`, `big5-drawing-right-fg`, `big5-drawing-right-bg`, `big5-drawing-right-unused`. Reuse existing swatch/palette conventions and `big5-stamp-character` preview.

- [x] **Write failing input tests:** Stamp and Freehand forward captured attrs; caller changes after pointer receipt do not alter payload; Colorize stays uniform/channel-based; Line/Rectangle/Ellipse use Typing pairs despite retained split settings. Verify old isolated uniform accessor fallback.
- [x] **Write failing production UI tests:** defaults/visibility, independent FG/BG edits, one-cell Right-unused label, split-off Typing linkage, stable settings across selection/Eyedropper/tool changes, disabled controls during blocked/rectangle/preview states, and activation reset.
- [x] **Run RED:** `timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-freehand-input`; `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/split-drawing-harness.js --interaction --config app/big5/data/default-config.json`. Run sequentially and retain logs; missing UI/payload assertions must fail before implementation.
- [x] **Implement panel controls/accessors:** preserve separate state from selection-sampled controls and Typing controls. Hide the dedicated group outside Stamp/Freehand. Show four selectors only with split enabled; for ASCII mark Right unused and disable its selectors while retaining their values. On activation reset toggle/pairs; same-document tool changes retain them.
- [x] **Implement preview ownership:** render the effective drawing attrs for Stamp/Freehand and uniform Typing attrs for shapes. Include tool/effective pairs in invalidation, increment generation on choice/colour/toggle/tool/activation/disposal changes, and capture bytes/attrs before starting asynchronous preview. Keep existing missing-glyph behavior. Do not let an older callback null the newer brush choice.
- [x] **Implement control-change lifecycle:** each dedicated change captures its new DOM value, calls the existing stroke finish path, invalidates/repaints preview and restores artwork focus only under the existing epoch/disposal guard. Already captured Freehand brush remains immutable; no old/new colours mix within one stroke.
- [x] **Wire input/controller:** supply `getDrawingChoice`; use attrs for Stamp and Freehand Begin. Preserve selection/mouse fallback, shape ownership, stale-document checks and strict controller Stamp receipt. Update guidance to explain Split drawing without relabeling ordinary typing.
- [x] **Add delayed-preview and gesture tests:** resolve previews out of order and after Open; newest preview wins. Change each dedicated control/toggle during held Freehand and verify old stroke ends with one Undo, subsequent stroke uses new attrs. Test trusted pointer path and existing guarded mousemove fallback; no duplicate stamps/strokes.
- [x] **Run GREEN:** repeat RED commands, then run both default and original-profile interaction checks (omit `--config` for the latter). Require zero failures; record resource identity output. Do not increase timeouts to hide startup/interaction failures.

## Task 3: Authentic output, final verification and acceptance

**Owner:** Sol; independent review uses a fresh Sol session/model resolved explicitly at dispatch.

**Interfaces:** `split-drawing-harness.js --interaction` runs production UI/routing tests; `--authentic` runs B5-0021 and B5-0012 using the existing intake manifest and original hashes. Harness uses test-local temp files under `/tmp/opencode`, pinned runtime configuration and owned windows; no changes to authentic sources.

- [x] **Write authentic workflow tests:** choose available two-cell brush bytes, create split Stamp in a verified blank area and split Freehand overwrite, verify exact cells/bytes/attrs and complete-context Undo/Redo. Save `.mb5`; genuinely Close/reopen in another window; compare exact state; assert split settings reset; enable new colours, continue editing, save/Close/reopen again, and compare artwork-only PNG pixels with the committed renderer. Keep UI overlays visible for exclusion checks.
- [x] **Verify authentic regression detection:** the workflow extends the already RED-proven product path from Tasks 1/2 and needed no further product implementation. A temporary uniform-colour mutation of pointer Stamp genuinely failed the authentic exact split oracle; immediately restored and verified GREEN. This is mutation evidence, not a new implementation RED or fabricated setup failure.
- [x] **Run focused authentic GREEN:** `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/split-drawing-harness.js --authentic`. Require both original-source preservation and genuine reopen equality; configured resource absence is a blocker, not an optional authentic skip.
- [x] **Run final sequential matrix on reviewed product state**, preserving full logs and command/exit/count/duration/config/hash records:
  - `npm run test:big5`
  - `npm run test:big5-all` (retains existing sequential 240s group bounds)
  - `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/split-drawing-harness.js --interaction --config app/big5/data/default-config.json`
  - `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/split-drawing-harness.js --interaction`
  - The focused authentic command above
  - `timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-freehand-authentic`
  - `timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-colorize`
  - `timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-colorize-authentic`
  - For each tool in `lines rectangles ellipses eyedropper fill`, run `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/TOOL-process-tests.js --config app/big5/data/default-config.json` and the same command without `--config`, substituting the literal tool filename. Retain established child bounds/configuration.
  - `npm run test:big5-banks -- --config app/big5/data/default-config.json` (the runner headlessly bounds each of six sequential stages)
  - `timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-corpus -- --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json`
  - `git diff --check`
- [x] **Record identity/evidence:** hash changed/relevant source, tests, scripts, config, mapping/font resources, originals and logs. Record actual invoked configurations; wrapper original config is `.local-corpus/moebius-experiment/profile-v1/config.json`, while explicit default checks use `app/big5/data/default-config.json`. Verify the existing files/resources before running; never substitute mismatched resources. Distinguish public optional skip, configured core, authentic and desktop evidence. Rerun affected checks after corrections; reuse only unchanged identity-verified evidence permitted by AGENTS.md.
- [x] **Obtain independent Sol review:** approved spec/plan coverage, command capture and mutable inputs, shared shape planner/accessors, asynchronous preview/render ownership, history/lifecycle, output and test provenance. Correct findings with focused regression RED/GREEN and re-review; do not stage/commit.
- [x] **Request scoped Linux artist feedback early once the narrow interaction is usable:** concrete two-cell Stamp/Freehand with distinct left/right foregrounds and backgrounds, ASCII left-only, split-off/typing/shapes unchanged, one-stroke Undo/Redo. Incorporate only authorized changes; early prototype feedback is not final acceptance.
- [x] **Request final Linux feedback:** normal launch, preview/creation and stable drawing controls, save/Close/reopen with preserved artwork and reset brush settings, continued split editing and clean PNG. User reported “1-6 passed” on 2026-10-13; the exact six checks and limits are recorded separately from automation in the [execution record](2026-10-12-p4d-split-drawing-execution.md). Update the P4d specification status only to the demonstrated first drawing slice; whole P4/P5/BBS remain open.

## Execution recommendation

Recommend Sol-owned native execution in this existing P4d branch, with one independent Sol whole-change review and scoped correction review as needed. The tasks share strict brush contracts, input routing and lifecycle boundaries; fresh implementers per layer would add coordination risk. Luna may handle genuinely isolated settled work, but is not the owner of shared integration. Confirm workspace choice and execution method with the user before implementation; no Git branch/worktree actions are assumed.
