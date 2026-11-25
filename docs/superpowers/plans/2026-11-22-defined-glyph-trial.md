# Opt-In Unicode-Defined Glyph Trial Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans for inline execution or superpowers:subagent-driven-development as approved. Follow AGENTS.md for review, verification, and unstaged delivery.

**Goal:** Enable the 396 fit-tested Unicode-defined Big5 pairs in a Linux opt-in trial.

**Architecture:** Add a versioned rendering policy to the existing pinned mapping and resource pipeline. Keep the current startup config and saved-policy matching intact; the trial uses an ignored local launch config.

**Tech Stack:** JavaScript, Node tests, Electron Canvas and the repository Xvfb wrapper.

**Spec:** [Approved trial design](../specs/2026-11-22-defined-glyph-trial-design.md).

## Global constraints

- Keep normal launch at 19,201 available entries; trial has 19,597. Preserve all mapping identities, source bytes, existing policies and project schema v4.
- Keep geometry 10×20 per cell and base/geometric priority. Keep all five existing pinned font resources; no system fallback, private-use coverage, bundling or publication.
- Use only approved fit-report placements: 390 at 20 px/baseline 18, five adjusted baselines, and `91 F2` at 19 px/baseline 15. Do not import any reference app's data or assets.
- Preserve existing working-tree changes. Do not stage or commit.

## Review focus

- Same mapping but different rendering policy must not resolve the wrong save.
- Aliases such as `9D45` and `9D49` must remain distinct encoded entries.
- Mask caching must not conflate sizes or baselines, even for identical Unicode.
- An unknown or mismatched config policy must fail explicitly, not fall back.
- A visually halfwidth glyph still occupies two Big5 cells and paints both backgrounds.

### Task 1: Register and validate the exact trial policy

**Files:** Create `app/big5/data/defined-glyph-trial-v1.json`; modify `app/big5/{supplement-policy,profile-config,supplement-font,resource-bundle,renderer,project}.js`, `test/big5/{project,supplement-font}.test.js`.

**Interfaces:** Optional config property `observedGlyphPolicy: "observed-ptt-digits-defined-trial-v1"`, accepted only with `mappingVariant: "ptt-digits-v1"` and the existing four supplement paths. Loaded config passes that exact ID to the supplement loader. Existing calls without the property retain their behavior.

- [ ] Add RED tests for accepting the explicit trial, rejecting unknown/mismatched policies and wrong base/face hashes, and distinguishing trial and 65-glyph v4 descriptors in both codec directions. Assert trial-only entries and no private-use glyphs.
- [ ] Run `node --test test/big5/{project,supplement-font}.test.js`; confirm expected trial admission failure.
- [ ] Derive the new asset mechanically from the 396 `rows[].placement` records in the local `moeb5ius-defined-fit/fit-report.json` (SHA-256 `b48384d0a9907405faee0083c732026d1aa26cd3b10974b6c6c644ebbaf830b3`). Store rows `[high, low, unicode, role, baselinePx, fontSize]` in exact-byte order. Verify against the residual manifest, reject duplicates/overlap or private-use entries, and check the six exceptions against the report. Do not copy the raw reference reports into tracked files.
- [ ] Extend `observedPolicy`, config admission, loader and bundle routing for the new ID. Use the same mapping ID/hash, base face requirement and four font-role hashes as the 65-glyph policy, while retaining separate exact descriptor identity. Reuse old rows unchanged. In `renderer.js`, default supplement size to 20 for existing policies; apply per-row size only for eligible supplement glyphs, and include size in the mask key. `.mb5` descriptor fields and version stay unchanged.
- [ ] Rerun the focused Node suites; require green, including unchanged legacy cases.

### Task 2: Verify the opt-in editor end to end

**Files:** Create `test/electron/defined-glyph-trial-harness.js`; create `trial-config.json` and `defined-glyph-trial.ans` under the ignored `.local-corpus/glyph-investigation 2026-11-22/` directory. Update the coverage tracker with verification evidence.

**Interfaces:** Load `trial-config.json` with the existing launch override and registry. List the normal 65-glyph root and its six known auxiliary configs directly because auxiliary discovery is not recursive.

- [ ] Write the headless harness to compare catalog coverage by exact pair, compare unchanged pixels for baseline shapes and all 65 prior additions, and validate every new candidate against a padded independent Canvas raster using its recorded face/placement. Assert visible ink and zero spill, including size/baseline exceptions. Verify `91 F2` uses 19 px and halfwidth kana paints the right background even when there is no right-side ink.
- [ ] Generate a local review ANSI fixture with representative Han, Katakana and Other, both arrow aliases, and all six exceptions, with ordinary and inter-byte split-colour examples. Assert original byte stream, exact owner/continuation, independent split pixels and both aliases. Save/reopen the trial project, continue editing, and compare PNG to artwork pixels.
- [ ] Prove a normal launch can reopen its existing projects without the trial; prove the trial can reopen the 65-glyph and legacy saves exactly; prove the normal config blocks trial projects until exact recovery is registered. Keep the production startup test unchanged.
- [ ] Run the commands below sequentially, keeping the pinned Linux resources and configured headless setup. Expect zero failures. Record counts, config/hash and full log paths; request one scoped independent Sol review. Share the opt-in command and review fixture, without claiming new desktop acceptance or switching the default.

```sh
trial="$PWD/.local-corpus/glyph-investigation 2026-11-22/trial-config.json"
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/defined-glyph-trial-harness.js --config "$trial"
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/startup-process-tests.js
env -u MOEB5_LOCAL_CONFIG npm run test:big5
npm run test:big5-all
npm run test:big5-banks -- --config "$trial"
git diff --check
```

### Execution evidence

- Workspace: existing P5 feature checkout at `dfb321b`, with pre-existing
  unstaged work preserved. No Git writes.
- Task 1 RED: focused Node suites failed for unsupported trial identity and
  unrecognized explicit config policy. GREEN: 13/13. The public config unit
  uses a synthetic base file, so admission success with exact font bytes is
  covered by the Electron harness; the unit asserts rejection of the wrong
  base and of unknown/misbound policy values.
- Task 2 focused Electron harness: exit 0. All 396 preview masks matched an
  independent padded-font raster and split-colour composition. Normal masks,
  two arrow aliases, v4 reopen/recovery, legacy rendering and PNG passed.
- Glyph data SHA-256 `ebc0151cdb8108da89c951ddbb359d0b542e22d87b2031f532f81e58b42e7bb5`;
  ignored trial config `67a9f4242252f1eafefc7ed162dd0352ad22bac15d8f31d461dcc0b6363ebbe3`;
  ignored review ANSI `e90972e949662fbc0a086987876b039f737fbbafab9f7efd6c51248701cec2b6`.
- Logs: `/tmp/opencode/defined-trial-*.log`.
- Final sequential matrix exited 0: 13 startup cases, public core 1,411
  passed / 3 optional skips, configured core 1,414/1,414 plus Electron and
  authentic workflows, and all six trial character-bank stages.
- Independent Sol review found no blocker and matched all 396 rows to the
  pinned fit report and manifest. Requested effort was medium; effective
  effort was unknown. Deferred coverage improvements: a synthetic alias
  pair with different mask sizes, older supplemental pixels in the legacy
  reopen loop, and separate ordinary-fixture pixel assertions. Existing
  checks exercise 19 px rendering, the 65 prior glyph masks, legacy policy
  identity, and independent split-colour composition. The review did not
  execute Electron or attest to desktop or platform behavior.
