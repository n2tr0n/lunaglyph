# Web Drawer Research Intake Plan

> **For agentic workers:** Use the executing-plans skill to carry out this research task-by-task. Do not stage, commit, or push anything.

**Goal:** Inspect the user's downloaded material from https://ansi.azurewebsites.net/ and produce a reusable, evidence-qualified project research report without importing third-party implementation or assets.

**Architecture:** Preserve the supplied collection under the already-ignored `.local-corpus/` directory. Keep detailed inventories and working notes local; publish only independently written research findings suitable for repository documentation. This is research intake, not a new application subsystem or an approved implementation design.

**Tech stack:** Read-only JavaScript/text/image inspection; existing shell/Python tools for inventory and SHA-256 checks. No downloaded code execution or dependency installation by default.

**Brief:** The user's request in this conversation: keep downloaded JS, a visual character map, and accompanying AI notes handy in an ignored repository folder; analyze them and write useful Markdown context. Current direction is documented in `docs/superpowers/plans/2026-10-04-png-first-handoff.md` and `docs/architecture/converter-research.md`.

## Constraints

- Execution approved on 2026-10-05 in Build mode; this repository copy is the authoritative plan.
- `.gitignore` already contains `/.local-corpus/`; no new ignore rule should be necessary.
- Preserve originals in `.local-corpus/ansi.azurewebsites.net intake/` and existing corpus records. Do not rename or move the supplied folders or mix them with the completed `.local-corpus/intake/` batch. Quote shell paths containing spaces.
- Unknown source/font/image rights mean local-only assets, not permission to vendor or redistribute them.
- Treat source observations, user reports, AI claims, and observed browser behavior as different evidence levels.
- Do not claim complete character coverage, verified Big5 mappings, or PTT/PCMan compatibility from a visual palette or source inspection alone.
- No production code changes, dependencies, broad refactoring, corpus reacquisition, or automatic adoption of the drawer's behavior.
- No staging, commits, or pushes. Leave documentation changes unstaged.

## Review focus

- Incomplete downloads or absent dependencies: report missing pieces and restrict conclusions to inspected files.
- AI-generated character labels: verify against actual tables/source or mark identities and mappings unresolved.
- Minified/generated bundles: cite original file hashes and precise search anchors; do not pretend generated line numbers are upstream source locations.
- Fonts, embedded images, source maps, and private metadata: inspect rights/privacy before putting excerpts or identifiers into tracked documentation.
- Drawer/converter disagreements: preserve both observations; do not silently change the current converter-aligned baseline.

## Task 1: Verify the supplied local-only intake

**Locations:**
- `.local-corpus/ansi.azurewebsites.net intake/site code/` — supplied site files; retain structure and originals.
- `.local-corpus/ansi.azurewebsites.net intake/character image refs/` — supplied visual character references; retain structure and originals.
- `.local-corpus/ansi.azurewebsites.net intake/analysis/provenance.md` — collected origin/date/method notes, with unknowns stated explicitly.
- `.local-corpus/ansi.azurewebsites.net intake/analysis/manifest.json` — agent-produced relative paths, byte sizes, SHA-256 hashes, type/category, source URL if known, and rights status.
- `.local-corpus/ansi.azurewebsites.net intake/analysis/notes.md` — local evidence ledger and detailed findings.

- [x] Locate the uploaded collection: both `site code/` and `character image refs/` exist under `.local-corpus/ansi.azurewebsites.net intake/`. Contents have not yet been analyzed.
- [x] Inspect the supplied folders for source maps, licenses, README files, and the other AI's notes. None supplied; recorded in local provenance and report.
- [x] Record original URLs/date/method and screenshot generation gaps as unknown, with a non-blocking user follow-up. Ruling: do not interrupt approved analysis to acquire missing provenance.
- [x] Read Git status and existing local paths before creating anything. Clean starting status; no existing `analysis/`; supplied files preserved.
- [x] Verify ignore coverage with `git check-ignore '.local-corpus/ansi.azurewebsites.net intake/site code/' '.local-corpus/ansi.azurewebsites.net intake/character image refs/'`. Both ignored; `git ls-files -- '.local-corpus/ansi.azurewebsites.net intake'` returned no tracked files.
- [x] Inventory supplied files without running them. Eight readable files; no symlinks, archives, or exact duplicates.
- [x] Record a pre-analysis hash manifest for every supplied original. Generated material stays in `analysis/` and is excluded from originals.

**Completion gate:** Collection is accessible, ignored and untracked; inventory and baseline hashes exist; provenance limitations are recorded.

## Task 2: Analyze evidence relevant to MoeB5ius

**Read first:** `AGENTS.md`, `docs/architecture/project-spec.md`, `docs/architecture/big5-design.md`, `docs/architecture/test-corpus.md`, `docs/architecture/converter-research.md`, and the PNG-first handoff.

- [x] No AI report supplied; user-reported acquisition/coverage claims are recorded separately in the local claim ledger.
- [x] Identify supplied application JS and images; record missing dependencies, mapping tables, fonts, licenses, and delegated application/server source.
- [x] Inspect picker screenshots and `changeGlyph` entry point. No backing character table; visible palette is not verified complete accepted input.
- [x] Record useful visual categories, with exact Unicode/byte identities and per-entry occupancy explicitly unverified. No screenshot-only mapping invented.
- [x] Trace placement, fonts, clipping, colour lookup, split controls, tools, cache and exports with line citations. Undo/redo and IME not evidenced in supplied JS.
- [x] Assess useful workflow patterns for the narrow proof; no wholesale port proposed.
- [x] Compare source findings with converter research; no runtime or pixel-equivalence claim.
- [x] Record unknown rights per original and missing licensing evidence; no source/font/image import.
- [x] Static inspection only; browser and additional acquisition probes remain explicitly future work.

**Completion gate:** Every significant conclusion has an inspectable evidence reference and an explicit evidence level; missing coverage and unverified AI claims are listed.

## Task 3: Publish useful project context and verify preservation

**Files:**
- Create `docs/architecture/web-drawer-research.md`.
- Modify `docs/architecture/converter-research.md` only to link the new report with a short statement of its role.
- Update `.local-corpus/ansi.azurewebsites.net intake/analysis/notes.md` with verification results and remaining questions.

- [x] Write `docs/architecture/web-drawer-research.md` in original prose with the planned findings, limits and next tasks.
- [x] Use WD evidence IDs and relative paths; originals, hashes and images remain local-only. No downloaded source excerpts in tracked report.
- [x] Explain local material is absent from clones; report remains usable as standalone context.
- [x] Recommend future identity/rendering tests, not settled mappings, model APIs or storage designs. No product implementation.
- [x] Add one discoverability link in converter research; no roadmap rewrite.
- [x] Recompute all original sizes/hashes and inventory: eight unchanged, zero missing/added originals; five PNG chunk CRC/structure checks pass.
- [x] Verify initial ignore/tracking checks; repeat final checks before completion summary.
- [x] Run initial `git diff --check` and local Markdown-link checks: pass; repeat after final review/progress edits.
- [x] Prepare completion summary linking the report with useful findings, verification and remaining gaps; no application/browser testing claim.

**Completion gate:** Reusable Markdown context exists, links are valid, original files are unchanged, assets remain ignored/untracked, and only authorized documentation changes are left unstaged.

## Handoff

Inline execution approved by the user's “proceed with the analysis” on 2026-10-05.
All three tasks are complete. Fresh-context review found no Critical/Important
issues; its two minor accuracy/inventory corrections were incorporated. Detailed
decisions and verification are in the ignored `analysis/notes.md` ledger. Final
checks accompany the completion summary. No application tests or browser
comparisons are claimed; provenance and exact character identities remain open.
