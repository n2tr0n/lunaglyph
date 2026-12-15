# P5.11 ptt-term Replay Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans for this coupled validation task. Follow `AGENTS.md` for independent Sol review. Steps use checkboxes. Leave changes unstaged.

**Goal:** Reproduce offline `ptt-term` cell and Canvas observations for all 258 ordinary/split instances in the existing 129-pair UMing HK fixture.

**Architecture:** Reuse the local parser trace and Canvas probe in one offline headless Electron harness. Feed the fixture in source order, compare whole-buffer and traced feeds, then export the actual terminal grid and render it without intermediate text conversion.

**Tech Stack:** Existing Linux/Xvfb wrapper, Node/Electron and PNG decoding dependency; pinned upstream `ptt-term` and its Big5-UAO mapping.

**Spec:** [Approved offline replay design](../specs/2026-12-05-p5-11-ptt-term-replay-design.md).

## Global Constraints

- Work in the existing `p5.11` worktree. Read local resources explicitly from `/home/me/repo/moeB5ius/.local-corpus`; do not copy them into tracked paths. Do not modify the main checkout, the original fixture, or the earlier reports.
- Pin upstream to `c782dff8a88449a6402e63a21b28c2db2b0e00d2`. Runtime replay is offline. No new npm dependency, app integration, or corpus acquisition.
- Use the existing `scripts/headless-run.sh`, a fresh Electron profile, and the project's pinned software-rendering setup. Run Electron checks sequentially and keep the 120-second focused timeout.
- Fix the terminal to 80 columns × 24 rows, site `ptt`, Big5 mode. Use the prior Canvas probe geometry (13×26 backing pixels per cell, font size 26, DPR 1) with the pinned client default font preferences. Record the resulting geometry, not a desktop equivalence claim.
- Keep raw data, upstream assets and reports ignored. No ANSI serialization, full feature/corpus pass, desktop client check, live posting, or P5.11 closeout.

## Review Focus

1. Wrong fixture, missing renderer, or drifted upstream asset: fail preflight with an actionable error.
2. Intra-glyph SGR with a nonadjacent source offset: preserve both bytes, both cell flags, and both colour states.
3. Missing glyph or differing mapping: report the actual observation without filling in an expected glyph or dropping the case.
4. Split backgrounds can contain pixels even when the glyph has no ink: compare against a blank with matching attributes.
5. An existing output directory or changed render environment must not be mistaken for a repeatable run.

## Task 1: Verify inputs and capture terminal cells

**Files:** Create `test/ptt-term/replay-core.mjs` and `test/ptt-term/replay-core.test.mjs`. Reuse the observation strategy in `.local-corpus/ptt-term-probe/runner.mjs`; the folder scanner and coverage inventory are not needed.

**Interface:** `replayFixture(bytes, upstream) -> {terminal, cells, instances, diagnostics}`, where `bytes` is a `Uint8Array`; `upstream` supplies the verified `AnsiParser`, `TermBuf`, and initialized UAO table. `terminal` is the upstream instance used by Task 2. `cells` are a row-major 24×80 array of `{ch,isDBCSLead,isDBCSTrail,fg,bg,bright,blink,invert,underLine}`. `instances` contains 258 fixture expectations with actual observations, ordered by source offset. Use zero-based byte offsets and grid coordinates throughout.

- [ ] **Verify the local prerequisites.** Use `glyph-investigation 2026-11-22/uming-hk-129-review.ans` (4,644 bytes, SHA-256 `91435d2826da2366629d2efff3c5821b50c06a437e576896b638f46e02a9d0de`) and `app/big5/data/uming-hk-trial-v1.json` for independent expected pair membership. Inventory the parser snapshot in `ptt-term-probe/upstream/` and the scripts in `glyph-investigation 2026-11-22/ptt-term-151-render-instrumented/`. The visual probe's `replay-bundle.js` and Canvas source were not found in the saved probe folder. Restore missing upstream files from the exact revision, with the license, into a fresh ignored directory if needed; never replace prior inputs. Record verifiable per-file hashes for the module graph and generated mapping artifacts used. Establish provenance of generated artifacts from pinned inputs; stop if the source or build cannot be verified. No implicit download during replay.
- [ ] **Add regression checks.** Check wrong fixture bytes and missing or altered upstream files. With the configured fixture, assert first-pair ordinary offsets `[9, 10]` at row 0 columns 5–6 and split offsets `[20, 29]` at columns 8–9. Assert first ordinary colours `(7,0)/(7,0)` and first split colours `(1,0)/(2,4)`. Assert 129 allowlisted pairs, exactly one ordinary and one split case per pair, and complete accounting for all 258 expectations. Exercise a missing observed event and a differing decoded identity without discarding the corresponding expected entry.
- [ ] **Run RED:** `node --test test/ptt-term/replay-core.test.mjs`; confirm the checks fail because the replay/preflight behavior is missing.
- [ ] **Implement preflight and replay.** Independently read the fixed fixture layout to locate each labeled pair, offsets and expected cells. This is a fixture-specific check, not a second ANSI parser. Replay the complete bytes in a single feed; separately trace one byte at a time with the prior probe's pending-lead tracking and a forwarding `putDBCS` observer. Compare the final grids and cursor/parser end state. Pair observations to expectations by exact offsets, and record wrong, missing and unexpected observations separately. Keep the whole-feed terminal for rendering. Record pending lead and escape state without flushing or appending bytes.
- [ ] **Run GREEN:** `node --test test/ptt-term/replay-core.test.mjs`, then repeat with `PTT_REPLAY_CORPUS=/home/me/repo/moeB5ius/.local-corpus` and the verified asset root supplied as `PTT_REPLAY_UPSTREAM`. Require the configured run to execute the fixture assertions. Treat missing configured prerequisites as an error, not a successful fixture run.

## Task 2: Capture Canvas output and prove replay repeatability

**Files:** Create `test/ptt-term/replay-harness.cjs`, `test/ptt-term/replay-page.html`, `test/ptt-term/replay-page.mjs`, and `docs/development/ptt-term-replay.md`. Extend the core preflight to check renderer assets if needed.

**Interface:** `replay-harness.cjs --upstream DIR --fixture FILE --out NEW_DIR`. `DIR` points to the verified asset set from Task 1. A successful capture writes `cells.json`, `screen.png`, `controls.png`, and `report.json`; stable report fields include decoded RGBA SHA-256, per-instance ink/placeholder observations, diagnostics, and render-environment identity. Runtime paths and timestamps do not enter the cell/pixel equivalence check.

- [ ] **Add the focused acceptance checks.** Require the 80×24 screen PNG to decode to 1040×624 at DPR 1. Verify all 258 instance regions have an observation, including explicit reasons for nonlocated cells. Check visible `中` and `?` controls, zero ink on a blank control, and correct split backgrounds independently of foreground ink. A deliberately existing output directory and an incomplete asset set must fail without overwriting evidence. Before implementing the capture, run the focused invocation and confirm the capture checks cannot pass.
- [ ] **Implement the offline capture.** Load verified upstream modules into a local page with a bounded lifetime and no remote requests. In the renderer, apply the upstream defaults, wait for fonts, and call the existing `CanvasRenderer.draw` on the full `terminal.lines`. Render separate controls and same-attribute blank regions through the upstream renderer. Compare decoded pixels by half against their matching blank backgrounds. Report blank/visible/unclassified results and literal-`?` resemblance separately from byte/cell differences; do not assert an HK visibility count before measuring it.
- [ ] **Record reproducibility inputs.** Include upstream revision and verified asset hashes, fixture hash, Electron/Chromium versions, platform, palette/preferences, font stack, configured or resolved font file/family identities and hashes where established, and measured cell geometry/DPR. Record any unresolved Canvas fallback attribution as unknown. Keep a fresh output directory for each run; do not reuse the original 151-glyph output directory.
- [ ] **Run GREEN twice, sequentially.** With `REPO=/home/me/repo/moeB5ius`, `FIXTURE="$REPO/.local-corpus/glyph-investigation 2026-11-22/uming-hk-129-review.ans"`, `UPSTREAM` set to the verified root, and `OUT` set to a fresh directory under `/tmp/opencode`, run from the `p5.11` worktree:

  ```bash
  timeout --kill-after=5s 120s bash scripts/headless-run.sh \
    "$REPO/node_modules/.bin/electron" test/ptt-term/replay-harness.cjs \
    --upstream "$UPSTREAM" --fixture "$FIXTURE" --out "$OUT/run-1"
  timeout --kill-after=5s 120s bash scripts/headless-run.sh \
    "$REPO/node_modules/.bin/electron" test/ptt-term/replay-harness.cjs \
    --upstream "$UPSTREAM" --fixture "$FIXTURE" --out "$OUT/run-2"
  cmp "$OUT/run-1/cells.json" "$OUT/run-2/cells.json"
  ```

  Require both exits to be zero, identical recorded environment fingerprints, and identical decoded RGBA hashes for screen and controls. Confirm the failure checks, source fixture hash, and unchanged prior artifacts. Preserve the full local logs and record scope-limited counts, differences and evidence paths.
- [ ] **Document the actual setup and get independent Sol review.** In `docs/development/ptt-term-replay.md`, record the verified asset-preparation procedure, exact run commands, outputs and interpretation limits. Review byte offsets, split attributes, renderer installation and background-aware pixel checks. Report the first fixture outcome separately from the open P5.11 gates.

## Execution record

- Both tasks delivered in `test/ptt-term/` with the
  [setup and interpretation guide](../../development/ptt-term-replay.md).
  Used native ES modules from the exact upstream revision; the missing legacy
  bundle did not need to be rebuilt.
- Independent Sol review checked all 27 pinned assets and all 258 instance
  offsets and cell attributes. Fixed the two important findings: stale runs
  can no longer satisfy the documented comparison, and blank controls now
  check every pixel against the expected colours. The stale-output check
  and off-background pixel regression failed before correction and passed after.
- Deferred minor findings: the grid captures all cell flags and attributes,
  but the per-instance difference list checks the primary lead/trail flags,
  text identity, position and foreground/background indices. Literal `?`
  equality is a comparison with the single-cell control and cannot identify
  a separately scaled question-mark fallback.
- Final Xvfb run: **6/6 replay tests**. Two fresh invocation results under
  `/tmp/opencode/ptt-term-replay.rr9z0l/final.U2W5b9/` matched exactly in cells
  and report, including both decoded PNG hashes. All 258 instances were
  accounted for and rendered without glyph ink in this environment.
  The existing configured Big5 core suite passed 1,463 tests with one skip.
