# UMing HK Opt-In Expansion Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans for coupled integration and follow AGENTS.md for narrow delegation, independent review and unstaged delivery.

**Goal:** Add the AAC-observed UMing HK drawing glyphs and a dedicated Type filter to the opt-in trial, and make the full review ANSI file load in MoeB5ius.

**Architecture:** Extend the 396-glyph trial with a new exact rendering policy, adding face #1 of the same pinned `uming.ttc`. Keep the old trial config and policy available for exact project reopen.

**Tech Stack:** JavaScript, Electron Canvas, Node tests, and the existing Linux Xvfb wrapper.

**Spec:** Approved chat scope: one expanded opt-in with the 396 existing trial additions plus the verified UMing HK candidates, **Type → UMing HK glyphs**, and a full `.ans` review fixture. See the prior [trial design](../specs/2026-11-22-defined-glyph-trial-design.md) and [coverage tracker](../../architecture/p5-1b-glyph-coverage-research.md#residual-grid-aac-and-ansiazure-full-batches-2026-11-22).

## Global constraints

- Keep plain `npm start`, the 396-glyph trial, saved descriptors, and all Big5 mappings and source bytes unchanged. Do not replace UMing CN face #0.
- Use exact byte-pair eligibility and the already pinned UMing collection only. HK face #1 is a reviewed drawing resource, not a generic PUA fallback or a PTT compatibility claim.
- Keep two-cell geometry, independent left/right colours, and existing PNG and editable project formats. No bundling, publication, or Git writes.

## Review focus

- The collection hash is the same for both UMing faces; the exact HK face index is required.
- A private-use slot or alias isn't enough to make a pair eligible.
- Projects saved with the 396-only and HK-expanded policies reopen with their exact rendering, not interchangeable resources.
- Switching projects and reopening the picker must not leave a stale HK filter or stale glyph pixels.
- All eligible pairs should open together in the review file; any exclusion must be explicit, not silently dropped.

### Task 1: Verify fit and wire the new rendering policy

**Files:** `app/big5/{supplement-policy,supplement-font,profile-config,resource-bundle,project,renderer}.js`, `app/big5/data/uming-hk-trial-v1.json`, `test/big5/{project,supplement-font}.test.js`; local probe/results under `.local-corpus/glyph-investigation 2026-11-22/`.

- [ ] Join the original manifest with `aac/pair-report.json` by exact pair. Extract only the 129 private-use rows with `uming-hk.render_status === "real_glyph"` and matching AAC raw pair and Unicode. Probe pinned UMing face #1 using the production font loader and the prior padded Canvas fit method. Prefer 20 px/baseline 18, then the tested baseline/size alternatives. Record ink, spill and per-half coverage. If a candidate cannot draw without clipping, diagnose it before claiming full-fixture support; do not invent a different glyph or change the bytes.
- [ ] Add RED codec/config tests for new policy admission, missing or incorrect HK role/hash/index, and exact mismatch in both directions between the prior and expanded trial. Reuse v4's role dictionary with `umingHK: {fontHash,faceIndex:1}`; all other roles stay face 0. Run `node --test test/big5/{project,supplement-font}.test.js` and confirm expected failure.
- [ ] Reserve `observed-ptt-digits-defined-hk-trial-v1` as the explicit config policy. Derive the HK role from the existing pinned UMing collection path; do not add a user-supplied HK path or accept another face. Add the measured exact-byte rows to this policy only. Preserve base/geometric priority, cache face/size/baseline identity, and use the existing descriptor matching for reopen.
- [ ] Rerun the focused Node tests, require zero failures, and add the ignored `uming-hk-trial-config.json` registering the earlier trial, normal default, and known legacy configs directly. Do not replace `trial-config.json`.

### Task 2: Expose the Type filter and verify the review file

**Files:** `app/big5/{character-banks,character-bank-view,panel}.js`, `test/big5/character-banks.test.js`, `test/electron/uming-hk-trial-harness.js`, coverage tracker.

- [ ] Add RED checks for a `uming-hk` Type option with label `UMing HK glyphs`, offered only when the active catalog has available HK policy entries; Verify exact keys, intersection with personal Groups, existing Type behavior, and a stale filter reset when switching to an old project. Do not add a persisted preference or change Other/All membership.
- [ ] Derive HK membership from the active rendering policy and exact pair availability in the catalog; wire it into the chooser without redefining Unicode script classification.
- [ ] Open the existing ignored `uming-hk-129-review.ans` (SHA-256 `91435d2826da2366629d2efff3c5821b50c06a437e576896b638f46e02a9d0de`) in the expanded trial. Verify all 258 ordinary/split instances, byte identities, independent pixels from padded Canvas, PNG parity, save/reopen/continue editing, and explicit blocked recovery without the exact HK policy. Check previously available glyph pixels and older `.mb5` reopen, including a 396-trial supplement glyph. If all 129 pass, expect 19,726 available and 151 unavailable. Run unchanged production startup tests.
- [ ] Run focused Node/harness tests, the established `npm run test:big5-all`, and the six-stage bank matrix for the expanded trial. Use `timeout --kill-after=5s 120s bash scripts/headless-run.sh` for the focused Electron commands and do not run Electron suites concurrently. Record exact counts and logs, get independent Sol review, and supply the expanded launch command and existing review file for desktop acceptance.

## Execution evidence

- Existing `P5.1.b---fix-characters` checkout at `dfb321b`; preserve the prior
  unstaged default and 396-trial work. No Git writes.
- The padded Linux Electron probe using pinned UMing HK face #1 found fitting
  placements for all 129: 109 at 20/18, 15 at 20/17, four at 19/18, one at
  19/17 (size/baseline). The ignored `uming-hk-fit.json` SHA-256 is
  `8f8ae20e2f9e2987d4d3ee05df456de74e158e06d1e469e9e5d1aa09fb52a77d`.
- RED: codec/config rejected the unknown trial (`/tmp/opencode/hk-red.log`);
  no HK membership existed (`/tmp/opencode/hk-picker-red.log`). GREEN:
  focused Node 24/24 (`/tmp/opencode/hk-node.log`).
- HK allowlist SHA-256
  `6ee5baf25dd76598f2036cecd15824fe795aaf3b8277830dd0b15b8692d8d2d4`;
  local opt-in config
  `180158463c2601260f1449681afeb342139866fa2eb3deedf085ab919ff85d3d`.
- Future `.ans` save rejection for HK-enabled documents is recorded in
  the P5 backlog only; it is not implemented here.
- Focused Electron exited 0 (`/tmp/opencode/hk-focused-final.log`):
  exact Type pages (96 + 33), Favorites intersection, old chooser reset,
  all 258 ANSI instances matched an independent padded face #1 raster and
  separate split colours, original bytes, v4 exact reopen/recovery and
  continued edit, PNG parity, and exact prior/legacy projects.
- Independent Sol review (requested medium; effective effort unknown) found
  no blocker and verified all 129 exact keys and placements. Deferred test
  gaps: the picker reset check recreates the view instead of driving the
  production controller's same-mapping project switch; pixel parity checks
  prior supplemental output and legacy reopen but do not directly compare
  base/geometric previews under the expanded renderer.
