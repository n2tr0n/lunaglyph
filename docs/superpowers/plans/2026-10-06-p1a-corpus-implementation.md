# P1a — Corpus Import/Rendering Implementation Plan

> **For agentic workers:** The user approved this written plan and selected subagent-driven execution in the current checkout. Execute tasks with RED→GREEN checks; leave changes unstaged. Do not stage or commit; the user handles milestone commits.

**Goal:** Assess all 31 starter files under a versioned corpus profile, support narrowly retained incomplete EOF tails, and produce reviewed visual outcomes without changing the working application routes.

**Architecture:** Extend the existing independently testable Big5 importer and local profile preparer. A local Electron assessment harness renders all eligible files and separates investigation candidates from immutable accepted baselines. Keep the accepted proof resources and application intact; start a read-only dependency inventory for later consolidation.

**Tech Stack:** Existing CommonJS, Node test runner, Electron 28/Chromium 120 on Linux, Canvas and `upng-js`; no new product dependencies.

**Spec:** `docs/superpowers/plans/2026-10-06-p1-big5-only-design.md` (approved umbrella design), supplemented by the approved P1a/P1b/P1c scope split in the delivery overview. Authoritative documents have moved into the repository after leaving Plan mode.

## Global Constraints

- Account for all 31 files; blocked cases do not count as supported. Reuse existing intake, mapping observations and local resources.
- Preserve exact source bytes, ASCII and Big5 aliases; no normalization, repair, invented substitution, cropping or implicit wrapping.
- Retain 80-cell physical rows, independent half colours, 10×20 geometry, font size 20, baseline 17, strict Canvas cell clipping and current limits (2 MiB source, 300 rows/24,000 cells, 16 MiB project, 64 MiB font).
- Only final ESC/ESC-[ with no pending DBCS may become retained warnings. Other unsupported content still blocks editable import.
- Preserve the existing profile, two approved snapshots and application workflow. No startup/New/Open changes, registry/session-resource switching, new settings UI or legacy deletion in P1a.
- Keep ten existing picker choices; expanded import repertoire does not implement the artist picker or full tools/IME.
- Derived mapping/font/artwork/report assets remain ignored/local. No redistribution or new asset acquisition.
- Public synthetic tests supplement authentic checks. Missing mandatory local assets cannot produce acceptance PASS.
- No Git mutation or destructive action against unrelated user work. Implementation requires plan approval, execution choice and switching out of Plan mode.

## Review Focus

1. Proof profile fingerprint/output identity must remain unchanged when corpus scope is added (Task 2).
2. EOF-tail exceptions must not accept a pending Big5 lead or a different truncated control (Task 3).
3. A stale manifest, mismatched reference or path escape must fail assessment, not become a normal blocked fixture (Task 4).
4. Tall-image dimension/chunk differences must remain visible, never disappear through cropping or automatic baseline regeneration (Tasks 4–5).
5. A successful parse must not be promoted to visual acceptance, and changed blocked outcomes must require review (Task 5).

## Files and Responsibilities

| Files | Responsibility |
| --- | --- |
| `docs/architecture/p1-dependency-audit.md` | Initial non-destructive migration inventory; not an approved deletion list |
| `scripts/big5-local-profile.js` | Explicit proof/corpus scope and exclusive-create derived resources |
| `app/big5/import.js` | Two narrowly supported EOF warnings, retaining version-1 project shape |
| `scripts/big5-corpus.js` | Injectable local corpus assessment and immutable acceptance verification |
| `test/electron/corpus-harness.js` | Pinned-runtime Canvas/font loading and CLI adapter |
| `test/big5/{corpus-profile,corpus}.test.js`, existing importer/project tests | Public RED→GREEN contract tests |
| `test/electron/corpus-tests.js` | Actual rendering, tall chunk and PNG equality assertions |
| `docs/architecture/p1a-working-profile.md`, `README.md`, `package.json` | Reproduction, outcomes, limits and new assessment/verify scripts |
| `docs/superpowers/plans/2026-10-06-p1a-acceptance-handoff.md` | Evidence, exclusions and P1b design inputs |

Avoid creating a standalone warning helper for one string. Keep the diagnostic formatting local to the importer. Do not modify the project schema; existing `source.diagnostics: string[]` can retain warnings.

## Task 1 — Baseline and Initial Migration Inventory

**Files:** Create `docs/architecture/p1-dependency-audit.md`. Move approved design/overview/stage plan to matching repository paths after mode switch. Inspect integration surfaces and useful artist tools read-only.

**Produces:** Inventory rows `{path, consumers, sideEffects, classification, reusableParts, unsafeDependencies, futureStage, openQuestions}`. All retirement entries are proposals pending P1c review.

- [ ] Recheck `git status --short --branch` and `git log -5 --oneline`; preserve existing work and move only the approved documents once permitted.
- [ ] Discover the existing local configuration/display setup; record hashes of original intake assets, font, old profile/config and accepted manifest/snapshots. Do not overwrite ignored user resources or execution ledgers.
- [ ] Run `npm run test:big5-all` with the existing absolute `profile-v1/config.json` in `MOEB5_LOCAL_CONFIG`, usable display, and `ELECTRON_RUN_AS_NODE` unset. Expected: accepted Node/Electron/lifecycle/authentic loops PASS.
- [ ] Run `npm run compare:big5 -- --config <absolute-old-config>`. Expected: exact matches for B5-0021/B5-0012 and unchanged original comparison diagnostics. Investigate a baseline failure before proceeding.
- [ ] Write an initial inventory for `app/{controller,legacy-controller,moebius,window,menu,backend-ipc,prefs}.js`, shared workspace helpers and artist tools. Distinguish retain/adapt/preserve-for-later/proposed-retire. Note direct unsafe `doc`, keyboard, serializer and history dependencies; do not finish or approve broad deletion here.

**Gate:** Working proof preserved and initial inventory exists. No product retirement or commit.

## Task 2 — Explicit 31-file Profile Preparation

**Files:** Modify `scripts/big5-local-profile.js`, `test/big5/local-profile.test.js`; create `test/big5/corpus-profile.test.js`.

**Consumes:** Existing local manifest, Ruby UAO probe and AAC primary decode table; no re-acquisition.

**Produces:** `prepareLocalProfile({corpus,font,face,out,scope='proof'}) -> Promise<{pairCount,pickerCount,configPath}>`. Scope is `'proof'|'corpus'`. Proof preserves id `converter-subset-v1` and fingerprint; corpus uses `converter-corpus-v1`, requires B5-0001…B5-0031 exactly once and selects their observed-pair union plus existing ten picker entries and `a440`. CLI `--scope` defaults to proof.

- [ ] Write tests `proof_fingerprint_unchanged`, `corpus_requires_31_distinct_raw_ids`, `corpus_selects_observed_pairs_not_whole_table`, `mapping_conflict_or_absence_fails`, `aliases_preserve_original_pairs`, and `existing_out_directory_rejects`. Use synthetic tables/manifests; check `a451` and `a2cc` remain distinct encoded identities when present.
- [ ] Run `node --test test/big5/local-profile.test.js test/big5/corpus-profile.test.js`; expected RED specifically for the missing corpus option.
- [ ] Implement deterministic selection, existing AAC/Ruby identity checks and exclusive-create provenance. Record observed-pair count separately from added picker/input entries; do not assume final profile size equals 393.
- [ ] Run targeted tests; expected PASS and unchanged proof outputs for identical inputs.
- [ ] Prepare a new ignored `.local-corpus/moebius-experiment/profile-p1a-v1/` using existing font/face and `--scope corpus`. If the directory exists, choose a new recorded destination; never overwrite. Verify the observed union is 393 and old-resource hashes are unchanged. Mapping conflicts stop for evidence review rather than automatic fallback.

**Gate:** Expanded profile is explicit and reproducible; old profile untouched. No commit.

## Task 3 — Preserve Incomplete Final Escape Tails

**Files:** Modify `app/big5/import.js`; extend `test/big5/import.test.js`, `project.test.js`, `session.test.js`.

**Consumes/Produces:** Keep `importAnsi(input,profile,rendering) -> frozenState`, version-1 project schema and `source.diagnostics: string[]`. An allowed tail warning is exactly `INCOMPLETE_ESCAPE_TAIL at byte offset ${offset}: retained incomplete final escape; not rendered`.

- [ ] Write `final_esc_and_esc_bracket_warn_without_rendering`: compare cell grids with the same input without its tail; assert exact original bytes/hash and warning offset. Use both permitted suffixes.

```js
const raw = Uint8Array.from([0x41, 0x1b, 0x5b]);
const state = importAnsi(raw, profile(), rendering());
assert.deepEqual(state.source.diagnostics, [
  'INCOMPLETE_ESCAPE_TAIL at byte offset 1: retained incomplete final escape; not rendered'
]);
assert.deepEqual(Buffer.from(state.source.bytesBase64, 'base64'), Buffer.from(raw));
assert.deepEqual(state.cells, importAnsi(Uint8Array.of(0x41), profile(), rendering()).cells);
```

- [ ] Write `pending_pair_tail_rejects`, `other_truncated_controls_reject`, and `warning_survives_edit_save_reopen`. Assert `[0xa4,0x1b]` and `[0xa4,0x1b,0x5b]` still fail; `[0x41,0x1b,0x5b,0x33]` still yields `INCOMPLETE_ESCAPE`. Keep SGR-5, overflow and malformed rejection assertions.
- [ ] Run `node --test test/big5/import.test.js test/big5/project.test.js test/big5/session.test.js`; expected tail tests RED.
- [ ] Implement only suffix ESC/ESC-[ when `pending === null`; collect one warning string, keep source bytes immutable and do not invent cells or attributes.
- [ ] Run targeted tests and `npm run test:big5`; expected PASS. Assert physical-row handling and limits: 80 cells, same-row paired occupancy, supported LF/CRLF, repeated interbyte SGR, trailing-newline dimensions and explicit rejection at the existing row limit.

**Gate:** Tail warnings persist in core/project state without weakening other rejections. UI warning presentation is explicitly deferred to P1b; P1a reports display them. No commit.

## Task 4 — All-file Assessment and Real Rendering Evidence

**Files:** Create `scripts/big5-corpus.js`, `test/big5/corpus.test.js`, `test/electron/corpus-harness.js`, `test/electron/corpus-tests.js`; add `assess:big5-corpus` in `package.json`.

**Interfaces:** `assessCorpus({manifestPath,intakeRoot,profile,font,rendering,renderer,out}) -> Promise<report>`. Renderer exposes existing `render(state)`/`exportPng(state)`; font exposes `hasGlyph(unicode)`. Node tests inject substitutes; Electron loads real pinned resources.

Report has exactly 31 rows keyed by corpus ID: `{id,status,diagnostics,dimensions,mappingCoverage,glyphCoverage,visualStatus,candidatePath,comparison}`. Status is `'supported'|'supported-with-diagnostics'|'blocked'`; visualStatus is `'pending-review'|'blocked'`. Coverage objects report checked count, missing identities and `complete`. Blocked rows omit candidatePath and report primary code/offset; unperformed checks are explicitly incomplete. Font absence matters only where `geometricMask` does not provide the glyph.

`run({configPath,manifestPath,intakeRoot,out,mode,acceptancePath})` is exported by the script for the Electron harness. This task implements `mode:'assess'`; Task 5 adds verify. Defaults: intake manifest/root at existing `.local-corpus` locations. Assessment requires a new output directory; paths must remain within intakeRoot after realpath resolution. Asset/malformed-inventory failures abort, not become ordinary unsupported rows.

- [ ] Write `all_31_ids_once`, `inventory_hash_mismatch_aborts`, `realpath_escape_rejects`, `existing_output_rejects`, `tail_warning_distinct_from_blocked_sgr`, `missing_font_glyph_is_explicit`, and `dimension_mismatch_never_crops`. Assert candidates do not imply accepted baselines and every original input remains unchanged.
- [ ] Run `node --test test/big5/corpus.test.js`; expected RED for missing assessor.
- [ ] Implement bounded manifest reads, raw/reference pairing using existing records, hash checks, importer, glyph checks and PNG generation. Reuse `comparePixels` for equal-sized images; for differing dimensions record both sizes and an explicit mismatch instead of calling it or cropping.
- [ ] Implement harness loading `loadLocalConfig`, `loadFontResource`, `createRenderer`, existing software runtime and rendering configuration. CLI accepts `--config`, `--out`, `--manifest`, `--intake-root`; add script `assess:big5-corpus: electron test/electron/corpus-harness.js --mode assess`.
- [ ] Run public assessor tests; expected PASS. Run `npm run assess:big5-corpus -- --config <new-config> --out <new-local-output>`. Expected: 31 assessment rows, candidates for supported files, all visual candidates pending review—not acceptance PASS.
- [ ] Add real Electron checks for a supported tall file: dimensions, sequential 100-row chunks, joins with no missing/duplicated row, fixed palette/half attributes and decoded PNG equality to joined artwork. Also compare observed pair counts for successful imports with existing intake counts and source hashes. If no tall file is supportable, record that blocker rather than substituting synthetic coverage for the milestone claim.
- [ ] Run `electron test/electron/corpus-harness.js --mode assess --config <new-config> --out <another-new-output> --check-rendering`. `--check-rendering` invokes `test/electron/corpus-tests.js` exported `run({report,profile,font,rendering,renderer,intakeRoot,manifestPath})`; expected PASS for supported authentic render/PNG assertions. Repeat original `compare:big5` with old config, unchanged.

**Gate:** All files accounted for, supported rendering evidence available, original proof still works. No application integration changes or commit.

## Task 5 — Review Outcomes, Freeze New Evidence and Handoff

**Files:** Extend corpus script/tests; add `test:big5-corpus` script; create `docs/architecture/p1a-working-profile.md` and `docs/superpowers/plans/2026-10-06-p1a-acceptance-handoff.md`; update README with P1a instructions/limits.

**Interfaces:** New local manifest `{version:1,id:'p1a-canvas-clipped-v1',fixtures:[...]}` has exactly 31 reviewed IDs. Each entry includes `review: {accepted: true, note: nonemptyString}` recording the user's decision separately from automated results; missing/false review rejects verification. Supported entries include status/diagnostics, source/reference hashes and snapshot fields expected by existing `verifySnapshot` (`width,height,rawHash,referenceHash,profileHash,fontHash,derivedFontHash,faceIndex,baselinePx,geometryVersion,runtimeFingerprint,rgbaHash`). Blocked entries include source/reference hashes and reviewed primary code/offset. Acceptance of a blocked outcome means agreement on its exclusion, not support for that file.

`run(... mode:'verify',acceptancePath)` rerenders supported files and validates frozen identity/pixel hashes and warning equality; blocked cases must retain reviewed reason/offset. Verify writes no baselines/candidates, requires acceptancePath, rejects missing/unreviewed entries and never updates manifests. CLI `--acceptance` maps to acceptancePath; script `test:big5-corpus: electron test/electron/corpus-harness.js --mode verify`.

- [ ] Write tests `parse_success_is_not_acceptance`, `missing_review_rejects`, `one_channel_pixel_change_fails`, `changed_resource_or_source_fails`, `blocked_outcome_change_requires_review`, and `verify_never_writes_acceptance`. Run `node --test test/big5/corpus.test.js`; expected new tests RED.
- [ ] Implement complete reviewed-outcome verification, reusing `verifySnapshot` without changing the original comparison script or manifests. Run assessor/verify tests; expected PASS.
- [ ] Present candidate images and discrepancies to the user in manageable batches, including tall, warning and blocked cases. Investigate unexplained mapping/layout/colour/geometry differences. Retain documented Canvas-versus-converter edge/bleed distinctions; no global tolerance or automatic freezing.
- [ ] After explicit visual/outcome review, exclusively create a new ignored acceptance directory and manifest tied to reviewed candidates. A dimension mismatch requires documented explanation and explicit review; if unexplained, mark visual acceptance unresolved and P1a incomplete. Do not alter old accepted resources or snapshots.
- [ ] Run `npm run test:big5-corpus -- --config <new-config> --acceptance <new-manifest>`; expected exact reviewed outcomes for all 31 IDs. Run `npm run test:big5-all` with the old config/display and original `compare:big5`; expected unchanged original proof passes. Public tests must also pass without private resources, with skips clearly not claimed as local acceptance.
- [ ] Compare final original asset/profile/font/baseline hashes with Task 1; expected unchanged. Run `git diff --check`, inspect changed paths and confirm no asset publication, application routing change, legacy deletion or Git mutation.
- [ ] Use the user-selected workflow for a fresh review; fix scoped findings with RED→GREEN tests and rerun relevant acceptance. Record evidence and remaining blockers in handoff, separating user acceptance from automated verification.
- [ ] Document next action: review P1b plan based on accepted corpus outcomes. Include exact resources needed for old/new profiles, warning presentation work, resource-switch compatibility requirements and the initial tool inventory. P1a is not umbrella P1 completion.

**Gate:** Every file has a reviewed outcome; supported visual/preservation checks pass and original proof remains intact. If review/assets/checks are incomplete, report partial progress—not P1a acceptance. No commit.

## Self-review and User Gates

- [x] Scope: only profile/importer/evidence tooling changes; no application consolidation or retirement.
- [x] Interfaces: assessment font/renderer injection, CLI flags and snapshot fields are defined; source/project schema stays unchanged.
- [x] Coverage: original proof regression, alias/source retention, EOF exceptions, unsupported outcomes, tall rendering/PNG, review/immutable acceptance and handoff each have an owning task.
- [x] Review focus: all five failure classes have named tests; missing authentic tall coverage remains a reported blocker.
- [x] User approved this P1a plan and selected subagent-driven execution.
- [x] User switched out of Plan mode and approved working in the existing fresh branch/checkout.

No implementation, test/assessment run, asset creation or Git action occurred during plan preparation. Task commands are future instructions, not evidence of completed work.
