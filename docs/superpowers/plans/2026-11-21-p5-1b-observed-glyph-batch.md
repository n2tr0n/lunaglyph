# P5.1b Observed Glyph Batch Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans for inline execution. Track steps below and leave everything unstaged.

**Goal:** Offer the six approved glyphs in a separate local Linux opt-in without changing existing rendering contracts or Big5 mappings.

**Architecture:** Introduce one fixed six-pair routing policy with two exact verified resources. Dispatch font selection only after geometry and UMing miss. Treat the pair policy and both faces as a new exact saved resource contract; reuse the existing registry and blocked-project workflow.

**Tech Stack:** JavaScript, Node's test runner, Electron 28, Canvas, Xvfb.

**Spec:** [Six-glyph opt-in design](../specs/2026-11-21-p5-1b-observed-glyph-batch-design.md).

## Global constraints

- No changed default config, fonts in Git, OS fallback, normalization, new mappings,
  or unrelated UI. Keep 10×20 cells, 20 px type, and per-half colours. Existing
  UMing stays at baseline 17; both new supplement faces use 18.
- Geometry → pinned UMing → exact pair policy. New coverage is exactly six
  pairs; `C8 BE` belongs to the existing two-pair Sans profile, not this one.
- Leave v1/v2 projects, and v3 Sans bytes, loading, and appearance intact.
  Keep config/project/font limits and the current resource registering bounds.

## Review focus

1. Partial, mixed, swapped or wrong-hash resources never load as the batch (Task 1).
2. An identical Unicode alias does not acquire coverage or a cached mask (Task 2).
3. A base or Sans config cannot silently open a batch project; a batch config
   can resolve exact base and separately registered Sans projects (Tasks 2–3).
4. Halfwidth-looking ink does not imply one cell; split glyph pixels respect the
   boundary even when the right half is background only (Task 3).
5. Unsupported mapping-disputed and private-use entries remain disabled (Tasks 2–3).

### Task 1: Resource admission

**Files:** `app/big5/profile-config.js`, `app/big5/supplement-policy.js`,
`app/big5/supplement-font.js`, `test/big5/supplement-font.test.js`.

- [ ] Pin Serif 2.003 upstream standalone TC Regular
  `234301038e76e7c35c43113785024700c4e4fe7bdce1d1fbbc42fca7e6683798`
  and the locally tested DejaVu Sans 2.37 Book
  `b4c632e3cdf9acc7f28758fb5a323c8524d7fc6660d46904d9b6cbe2809c419c`.
  Record exact release/package provenance and applicable notices before
  accepting the local files; a different hash needs new measurements.
- [ ] Add config tests for `observedGlyphFonts: {serifPath, deJavuPath}`.
  It takes two nonempty paths relative to the local config, rejects missing or
  extra fields and coexistence with the old supplement fields. Demand an
  error before glyph publication if a configured file has the wrong hash or
  lacks an assigned glyph. Confirm the old config shape is unchanged.
- [ ] Run `node --test test/big5/supplement-font.test.js`; expect the new
  config/loader assertions to fail before implementation.
- [ ] Implement admission and export `loadObservedGlyphFonts({serifPath,
  deJavuPath}, platform)` → `{serif, deJavu}`. Reuse bounded standalone CFF
  checks for Serif and existing strict TrueType loading for DejaVu. The
  hashes come from the fixed policy, not from user config. Verify each face's
  own assignments. Check that the production DejaVu path matches the
  diagnostic face at the sampled size and baseline; do not persist derived
  font files. Keep the existing Sans path and API.
- [ ] Run the same focused tests; require GREEN.

### Task 2: Exact routing and saved resource binding

**Files:** `app/big5/{supplement-policy,renderer,resource-bundle,project,resources,session,controller}.js`
(change session/controller only if needed), `test/big5/project.test.js`
and affected resource tests, `test/electron/observed-glyph-batch-harness.js` (new).

- [ ] Add codec and registry assertions: base v2 and Sans v3 output and
  resolution unchanged; observed batch emits v4; rejects mixed schemas,
  extra descriptor keys, config paths in saved state, or swapped faces;
  unavailable or wrong resources block while retaining valid state. Registry
  must resolve mixed exact legacy/Sans/batch bundles whichever is default.
- [ ] Add renderer assertions for all six exact pairs, 19,142 available
  of 19,877 (base 19,136, Sans 19,138), mapping mismatches rejected,
  and unavailable `C8 BE`, `98 44`, and `82 64` in the new opt-in.
  Warm a target mask before checking a synthetic same-Unicode alias and
  confirm it remains unavailable.
- [ ] Run `node --test test/big5/project.test.js` and the focused Xvfb command
  below before implementation; require failures on missing production behavior.
- [ ] Implement `observedGlyphFor(bytes)` → `{unicode, face}` or `null`,
  with the six pairs and designated fonts from the spec. `createRenderer`
  accepts `observedGlyphFonts` separately from `supplement`; a shared
  resolver drives availability and rendering, cache keys separate
  fallback-eligible exact pairs from aliases. `loadResourceBundle` returns the
  normal base companion as before. Registry auxiliary configs supply the
  older exact bundles when needed.
- [ ] Use rendering ID `converter-canvas-observed-v1` and v4
  `supplement: {policyId: "observed-six-pairs-v1", baselinePx: 18,
  serif: {fontHash, faceIndex: 0}, deJavu: {fontHash, faceIndex: 0}}`.
  Centralize exact descriptor comparison for rendering and resource matching;
  change `projectVersionFor` alongside validation. Include both hashes and
  policy in checks; no path or implicit fallback. Preserve v3 schema and
  digest rules. Re-run focused tests.

### Task 3: Artist workflow and regression gates

**Files:** focused harness above; ignored local opt-in configuration;
`docs/architecture/p5-1b-glyph-coverage-research.md`.

- [ ] Exercise the production picker/catalog-to-artwork path for all six and
  check each exact two-cell mask for nonempty ink and no clipping. Reuse
  hash-verified screened examples `1214.ans`, `5728.ans`, and `5547.ans` for
  `ﾉ`, `❏`, and `☂` split attributes. If full app import rejects one for an
  unrelated limit, use a minimal raw-byte crop with the exact original pair
  and intervening SGR; report which path passed. Assert exact unchanged
  pixels on established UMing and geometry.
- [ ] Save, close, reopen and continue editing a v4 project. Compare decoded
  PNG pixels with the artwork, assert both expected resource hashes and
  retained byte pairs, and test a missing/wrong-face reopen followed by
  exact recovery. Check legacy and existing Sans projects with the batch
  config; their rendering and save format stay unchanged.
- [ ] Run `timeout --kill-after=5s 120s bash scripts/headless-run.sh
  node_modules/.bin/electron test/electron/observed-glyph-batch-harness.js
  --config "$P51B_BATCH_CONFIG"` with the ignored, exact local config; no
  missing-resource skips. Then run `npm run test:big5`, `npm run test:big5-all`,
  and `npm run test:big5-banks -- --config "$PWD/app/big5/data/default-config.json"`.
  Record exact configs, exits, counts and logs; keep fixture identities
  and timeout rules unchanged.
- [ ] Request one scoped independent Sol review of the exact saved-resource
  and rendering boundaries. After verification, document the local launch
  command and ask for desktop feedback. The remaining 49 observed glyph
  candidates and four observed mapping conflicts are out of this slice.
