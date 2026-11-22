# P5.1b Noto Supplement Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans for inline execution or superpowers:subagent-driven-development for delegated execution. Steps use checkboxes for tracking. Leave changes unstaged; the user manages Git.

**Goal:** Enable `93 49` → `戦` and `C8 BE` → `ｦ` in an opt-in Linux configuration without changing existing glyphs, byte identities, or saved projects.

**Architecture:** A fixed two-pair policy selects an exact, unmodified CFF face only after geometry and the base UMing face miss. A distinct saved rendering contract identifies the supplement, and resource resolution requires that exact contract rather than silently choosing a bundle with the same base hash.

**Tech Stack:** Existing JavaScript, Electron 28, Canvas 2D, Node test runner and isolated Xvfb.

**Spec:** [Approved two-glyph design](../specs/2026-11-21-p5-1b-noto-supplement-design.md); see the [coverage tracker](../../architecture/p5-1b-glyph-coverage-research.md) for evidence and exclusions.

## Global constraints

- Unchanged Ruby Big5-UAO mapping, aliases, 10×20 cells, 20 px glyphs, and independent half attributes. UMing stays at baseline 17; Noto uses 18.
- No default change, system fallback, project migration, new dependencies, font conversion or bundling, public release work, toolbar expansion, or private-use additions.
- Existing bounds: at most 64 MiB per font, 1 MiB config, 16 MiB editable project; no paths or font data embedded in projects.
- Verify exact candidate provenance before enabling the opt-in config. A different upstream binary requires repeating the sample fit/cmap checks and recording the result; never relabel a mismatched file as verified.

## Review focus

1. Same base hash with two different rendering contracts — legacy opens and renders identically; supplemented state never resolves to base-only (Task 3).
2. Valid CFF resource with a mismatched hash, or a matching test hash whose cmap lacks a required identity — refuse before registration (Task 1).
3. A nonapproved pair, covered UMing glyph or geometric glyph — never route to Noto (Task 2).
4. Halfwidth ink or split colour — retain two cells and check per-pixel half blending, not just visible text (Tasks 2 and 4).
5. Missing supplement on reopen — preserve the editable state in the existing blocked path; never substitute or allow writes/exports (Tasks 3 and 4).

### Task 1: Screen the exact candidate and load it as a separate resource

**Files:** `app/big5/supplement-font.js` (new), `app/big5/profile-config.js`, `test/big5/supplement-font.test.js` (new), coverage tracker.

- [ ] Record the candidate's SHA-256, authoritative upstream release or source, exact license/notice, and selected face. Match against upstream bytes without copying binaries into tracked files. If a match cannot be established, stop the product-adoption path and record the specific evidence gap; a differently pinned upstream font must first reproduce the isolated sample for both pairs.
- [ ] Add tests for `loadSupplementFont({fontPath, fontHash}, platform)` and `loadLocalConfig(file)` covering old config unchanged, relative `supplementFontPath` + `supplementFontHash` as an all-or-nothing pair, bad digest, mismatched file, wrong sfnt format, zero/missing required glyph index, and no `FontFace` publication before checks. Generate minimal tables in memory for parser tests; do not distribute fixture font assets.
- [ ] Run `node --test test/big5/supplement-font.test.js`; expect RED on missing support.
- [ ] Implement `loadSupplementFont({fontPath, fontHash}, platform)` → `{fontHash, faceIndex: 0, family, hasGlyph}`. Accept a standalone `OTTO` file with CFF outlines, validate bounded table ranges and Unicode cmap index against `maxp`, and require both codepoints. Register unchanged bytes with a family derived from the exact hash; reject invalid coverage or failed `FontFace` load. Keep `loadFontResource`'s TrueType strictness intact; any shared cmap reader keeps existing checks. `loadLocalConfig` returns optional `supplement: {fontPath, fontHash}` with an absolute path; it does not change old config semantics.
- [ ] Re-run the focused tests and existing font/config tests. Use an ignored local config only after provenance and the real font load are verified.

### Task 2: Resolve exact pairs through one renderer

**Files:** `app/big5/supplement-policy.js` (new), `app/big5/renderer.js`, `app/big5/resource-bundle.js`, `test/electron/character-bank-renderer-tests.js`.

- [ ] Add focused assertions: `93 49` and `C8 BE` only enter the supplement if the profile maps them to U+6226 and U+FF66 respectively, and if geometry/UMing miss. Disagreement must reject a supplement bundle. Compare exact legacy UMing/geometry control pixels; check `82 64` stays unavailable and nonapproved aliases for a supplemented Unicode value do not inherit availability. Check `ｦ` has a 20×20 tile with ink confined to its left half; compare all 400 pixels of split `戦` to neutral-mask blending.
- [ ] Run the existing `npm run test:big5-banks -- --config "$P51B_BASE_UAO_CONFIG"` entry point with the new injected-supplement renderer assertions; expect RED before adding production routing. Set the variable to the existing exact full-UAO config. Use its built-in isolated Xvfb stages; the actual opt-in resource bundle is checked after Task 3.
- [ ] Export `SUPPLEMENT_POLICY_ID` (`noto-two-pairs-v1`), `SUPPLEMENT_BASELINE_PX` (`18`), and `supplementIdentityFor(bytes)` (required Unicode string or `null`) from `supplement-policy.js`. `createRenderer({profile, font, supplement, canvasFactory})` shares routing between `glyphStatus` and mask production, with geometry → UMing → exact pair allowlist. Cache masks by resolved face/baseline as well as glyph, not Unicode alone. Continue painting using byte width and per-half attributes. `loadResourceBundle` attaches the loaded supplement only for the opt-in config and validates expected pair identities before returning the bundle.
- [ ] Re-run focused checks. Keep the base UAO count at `19,136`; assert `19,138` with the injected supplement here and with the real opt-in config in Task 4.

### Task 3: Bind the supplement to editable-project resource identity

**Files:** `app/big5/project.js`, `app/big5/resource-bundle.js`, `app/big5/renderer.js`, `app/big5/resources.js`, `app/big5/session.js`, `app/big5/controller.js`, `test/big5/project.test.js`, resource and session tests under `test/big5/`.

- [ ] Test base-only saves still emit v2, v1/v2 fixtures reopen with unchanged rendering, opt-in saves emit v3, and a supplemented state with a missing/different hash or policy remains structurally valid but blocked where its saved contract is supported and its resources are not. Reject malformed fields, embedded paths, mixed v1/v2 supplement metadata, and v3 without supplement metadata. Test both registration orders and an old project opened from a supplemented default, and the reverse recovery case.
- [ ] Run `node --test test/big5/project.test.js` and the affected resource and session tests; expect RED on the new contract.
- [ ] Add `converter-canvas-noto-v1` with exact rendering field `supplement: {fontHash, faceIndex: 0, policyId: "noto-two-pairs-v1", baselinePx: 18}`. Keep base rendering fields unchanged. The policy identifier fixes the exact allowlist and its Unicode identities. Export `projectVersionFor(state)` (2 for base, 3 for the supplemented contract) for `encodeProject` and internal registry/session envelope construction. Require the exact supplement descriptor when resolving v3, preserve the old path for v1/v2, and never match a supplemented bundle to a legacy project. Pass the rendering resource descriptor from resource registry, session, and controller to the codec; reuse existing blocked-resource handling with absence/mismatch diagnostics. `renderer` independently rejects a request with an incompatible descriptor.
- [ ] Re-run the focused tests, including serialization, session, and recoverability. Confirm legacy save bytes/metadata and known old-project rendering are unchanged.

### Task 4: Verify the opt-in artist workflow and record residuals

**Files:** `test/electron/noto-supplement-harness.js` (new), `test/electron/character-bank-renderer-tests.js`, `docs/architecture/p5-1b-glyph-coverage-research.md`; ignored local configuration only.

- [ ] Add a test that opens hash-verified B5-0005 through the actual app session with the opt-in configuration, selects and places both pairs through the picker, edits a split-colour pair, exports PNG, saves, closes and reopens, and continues editing. Check exact pair and source bytes, retained warning, grid positions/attributes, PNG vs. artwork pixels, and the missing-resource blocked path on reopen. With the unchanged base configuration confirm B5-0005 remains blocked and no frozen acceptance data changes. B5-0036 is a placeholder reference, not a glyph golden.
- [ ] Run the focused command: `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/noto-supplement-harness.js --config "$P51B_CONFIG"`. Set `P51B_CONFIG` to the ignored, verified opt-in config's absolute path. Require the named assertions to pass; a missing real resource is a blocker, not a skip counted as success.
- [ ] Run public `npm run test:big5` and configured `npm run test:big5-all`; run the existing bank matrix with the unchanged full-UAO config via `npm run test:big5-banks -- --config "$P51B_BASE_UAO_CONFIG"`. Record commands, configurations, counts, log paths, hashes, and any limitations. Do not raise timeouts or alter accepted corpus results.
- [ ] Record the two enabled pairs separately from the other 404 cmap candidates. Prepare the residual review, prioritizing authentic usage and separating Unicode-defined gaps from private-use reference leads. Do not select more glyphs, change defaults, or claim historical fidelity without evidence and user review.
