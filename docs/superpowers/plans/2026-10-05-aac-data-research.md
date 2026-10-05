# AAC Data Research Intake Plan

> **For agentic workers:** Use the executing-plans skill for inline research, task by task. This is data inspection/documentation, not product implementation. Do not stage, commit, or push.

**Goal:** Analyze the supplied AAC data folder and produce reusable project context on symbol identities, mapping differences, palettes and font configuration, with original files preserved and limits explicit.

**Architecture:** Keep the collection unchanged in `.local-corpus/aac-client-datafolder/`. Put inventories, derived comparisons and the research ledger in its ignored `analysis/` subdirectory. Publish independently written findings in `docs/architecture/aac-data-research.md`; do not import AAC assets or adopt its configuration as a compatibility contract.

**Tech stack:** Read-only XML/text/font metadata inspection and existing Python standard-library tooling for hashes and comparisons. No AAC execution, font installation, dependency installation, or decompilation in this pass.

**Brief:** User requested a quick look and an analysis plan like the web-drawer intake. Related context: `docs/architecture/web-drawer-research.md`, `docs/architecture/converter-research.md`, `docs/architecture/test-corpus.md`, and `docs/superpowers/plans/2026-10-04-png-first-handoff.md`. Architectural implications remain subject to the living specification and later milestone review.

## Preliminary inspection — 2026-10-05

These observations frame the plan; they are not the completed analysis:

- Exact uploaded path: `.local-corpus/aac-client-datafolder/`, not an `AAC intake/` folder. Keep it in place.
- Twelve files in `Colors/`, `Fonts/`, `Glyphs/`, and `Mapping/`; no symlinks, executable, DLLs, license files or acquisition notes found in this upload.
- `Glyphs/Glyphs.default` parses as XML: 5 tabs, 36 groups, 1,094 glyph entries. Entries are not necessarily unique characters. Tab names include basic, text, numbers, special symbols and CP437.
- `Glyphs/Builds.default` has four default tab references; determine which tab is excluded rather than assuming all five are exposed.
- Sample glyph entries contain Unicode text and explicit `Big5` hex values: stronger identity evidence than screenshot shapes, but still declarations requiring cross-checking.
- `Mapping/mapping.config` declares decoding source `moz18-b2u.txt` with `big5e.txt` fallback, encoding source `moz18-u2b.txt` with `big5-uao240a3.txt` fallback, and width data `EastAsianWidth.txt`. Loader precedence and interpretation remain unverified.
- `EastAsianWidth.txt` identifies itself as Unicode 8.0.0 data, with a terms-of-use link. Do not treat that as an approved terminal-width profile or complete rights review.
- `Colors/16_colors.config` contains 11 named modes with 40 ANSI entries each; `256_colors.config` has 256 entries. This does not establish AAC's selected mode or runtime SGR semantics.
- `Fonts/font.config` lists named font offsets, including a -0.5 Y offset for Noto Sans Mono CJK TC; an OTF is present. Units, actual font selection and geometry are not established.
- `git check-ignore` confirms the collection is ignored; `git ls-files` finds no tracked collection files.

## Global constraints

- Execution approved in Build mode on 2026-10-05; this repository plan is the authoritative copy.
- Preserve all originals and other local corpus batches; no renaming, conversion, repairs, font installation or overwriting user work.
- Keep third-party files, complete tables, fonts, hashes, detailed provenance and derived bulk datasets ignored/local. Tracked report uses original prose and safe evidence references.
- Review rights independently for mappings, Unicode data, glyph definitions and font. A recognizable filename, bundled font, or dependency license is not permission to redistribute everything.
- Keep bytes, Unicode characters, terminal cells and glyph shapes distinct. Do not silently normalize duplicate mappings or route AAC CP437 entries into our Big5 repertoire.
- Maintain the converter-aligned PNG-first baseline. AAC data is supplementary evidence, not proof of BBS fidelity, approved mapping selection, or a rendering baseline change.
- Verify the other AI's claims where possible; mark the WPF executable, 324 resources, loading logic and translation feasibility as not verifiable from this data-only upload.
- Translation/resource patching, ILSpy setup, executable acquisition, Windows runtime tests and product implementation are separate tasks, not dependencies of this report.
- No staging, commits, pushes or unrelated roadmap changes. Leave documentation unstaged.

## Review focus

1. Mapping direction and fallback ambiguity: file formats must be established before comparison; model declared source-first lookup only as a hypothesis, not actual AAC behavior.
2. Duplicate and incompatible identities: count entries separately from unique values/byte identities; preserve conflicts and encode/decode asymmetry rather than choose winners silently.
3. Mixed CP437/Big5 glyphs and Unicode-width rules: separate tabs/profiles; do not equate East Asian Width with original encoded occupancy.
4. Palette/font assumptions: named modes and offsets are configuration evidence only; no runtime font, glyph geometry, split-colour or brightness claim without independent evidence.
5. Missing provenance/rights/executable: limit conclusions to supplied data, keep unknowns explicit and avoid introducing decompilation or redistribution scope.

## Task 1: Preserve and inventory the intake

**Inputs:** The twelve originals under `.local-corpus/aac-client-datafolder/`.

**Outputs in `analysis/`:** `manifest.json`, `provenance.md`, `notes.md`.

- [x] Read Git status, this plan, `AGENTS.md`, the living specification, Big5 design research and the related context documents. Preserve any existing changes and `analysis/` contents.
- [x] Confirm current ignore/tracking status with `git check-ignore '.local-corpus/aac-client-datafolder/'` and `git ls-files -- '.local-corpus/aac-client-datafolder'`. Collection ignored and no tracked originals.
- [x] Inventory all supplied originals: stable AAC evidence IDs, relative paths, file type/category, byte sizes, SHA-256, symlink/archive/duplicate diagnostics, source URL if known, and rights status. Exclude generated `analysis/` files; do not follow links outside intake.
- [x] Record source/version/download details as user-reported or unknown. Keep the prior AI summary separate from observed facts. Missing provenance is a non-blocking follow-up, not permission to invent it.
- [x] Establish immutable-original baseline hashes before generating analysis outputs.

**Gate:** Original-file set and hashes recorded, collection ignored/untracked, no supplied files changed; ledger tracks tasks and decisions.

## Task 2: Inspect symbols and mapping contracts

**Inputs:** `Glyphs/Glyphs.default`, `Glyphs/Builds.default`, `Mapping/mapping.config`, all five mapping/width text files, and existing corpus mapping observations.

**Local outputs:** `analysis/symbol-inventory.json`, `analysis/mapping-comparison.json`, evidence and methodology in `analysis/notes.md`. If reusable parsing helpers are necessary, keep them and synthetic tests in `analysis/` and test them before relying on their results.

- [x] Parse symbol/build XML. Record tab/group/list structure, entry counts, unique values and encoded identities, repeated entries, multi-codepoint values, absent/invalid byte fields and any non-Big5 attributes. Resolve all build tab references and document the CP437 tab's status in the default build.
- [x] Establish each mapping table's field direction and syntax from its contents/configuration; retain comments, line references and unknowns. Validate hex ranges, column counts and Unicode scalar validity. Distinguish ASCII/control entries, legal byte pairs, extensions and unassigned/replacement values without silently dropping records.
- [x] Count duplicate keys, identical duplicates, conflicting mappings, multiple byte identities for one Unicode identity, and differences across the supplied tables. Report these explicitly, including encoding-table canonicalization candidates.
- [x] Model the configuration-declared source/fallback combinations as a **provisional lookup hypothesis**. Show primary/fallback overlaps, conflicts, holes and decode→encode / encode→decode mismatches. Do not assume fallback overwrites or resolves missing/replacement entries without loader evidence.
- [x] Cross-check every parseable Big5-tagged symbol entry against relevant supplied decoding/encoding tables and strict Python CP950 where available. Record declared identity, mapped identity, byte identity and any mismatch/unsupported case separately. Do not substitute CP950 results for a chosen profile.
- [x] Compare the discrepancy byte pairs already recorded in the original corpus intake with these tables using existing local records; do not repeat corpus acquisition or whole-file terminal parsing. Existing JSON was sufficient for all 393 pairs and 47 discrepancies.
- [x] Compare symbol categories with the web-drawer screenshots, concentrating on blocks, triangles and frames. Machine-readable AAC identities can suggest screenshot candidates, but visual similarity does not prove they are identical. No exact screenshot correspondences claimed.
- [x] Inspect the version/defaults/ranges in width data. Sample ASCII, blocks, frames and ambiguous characters to demonstrate where Unicode properties and encoded two-cell identities are distinct; do not adopt a new width rule.
- [x] Test helper mapping direction/storage order, comments/blank lines, invalid records, duplicate keys, fallback overlap, multi-codepoint symbols, width ranges, palette checks and font name parsing. Sixteen tests pass; hand-selected original records checked.

**Gate:** Reproducible symbol and mapping findings with original-line references, documented hypothesis boundaries, and representative manual cross-checks. No codec/profile/model choice promoted to settled behavior.

## Task 3: Palettes, font metadata and rights

**Inputs:** `Colors/16_colors.config`, `Colors/256_colors.config`, `Fonts/font.config`, `Fonts/NotoSansMonoCJKtc-Regular.otf`, and notices in supplied files.

**Local output:** `analysis/rendering-notes.md` and additions to provenance/claim ledger.

- [x] Validate palette key/RGB formats, entry counts, duplicate/missing keys and cross-mode differences. Separate normal/bright foreground and background declarations from actual runtime attribute semantics.
- [x] Compare named-mode values with documented converter palette evidence. Read-only numeric check of existing sibling source matches prior fingerprint; no regeneration or baseline change.
- [x] Record font family names and offsets exactly, with units/selection/application unknown. Inspect OTF name/version/license metadata and existing fc-scan output; no font installation or rendering.
- [x] Inventory licensing evidence per component, including Unicode data header. Embedded metadata is a lead, not an automatic redistribution clearance; no outside licensing sources fetched.
- [x] Record that the data alone does not establish clipping, dual-colour construction, editable storage, PNG export, IME, history or loading precedence. Prior executable/resource claims remain unverified.

**Gate:** Concrete configuration findings separated from unobserved runtime behavior, with rights/provenance gaps retained.

## Task 4: Publish reusable project context and verify

**Tracked outputs:** `docs/architecture/aac-data-research.md`, repository copy of this plan, and one short discoverability link in `docs/architecture/web-drawer-research.md`.

- [x] Write the report in original prose: scope/date/status; evidence classes and IDs; local storage/acquisition limits; symbol/build coverage; mapping sources/directions/conflicts and round-trip findings; corpus overlap; palette/font evidence; rights; relationship to drawer/converter research; prioritized design/test recommendations and open questions.
- [x] Include only small factual identity examples; no full tables, glyph/font assets, private identifiers or extensive source extracts. Explain ignored inputs are absent from clones.
- [x] Prioritize evidence relevant to the narrow proof, not full AAC support. Recommend explicit mapping tests, per-cell identity preservation and palette/font probes, not adoption of AAC's default profile, CP437 repertoire or file format.
- [x] Add one cross-link from web-drawer research. No roadmap rewrite or converter baseline replacement.
- [x] Recompute original inventory/sizes/hashes: twelve originals unchanged, original path set reconciles. Recheck ignore coverage for original/analysis directories and tracked-file absence: pass.
- [x] Sixteen AAC helper tests and ten existing intake tests pass; generated outputs reproduce under --verify. New/changed Markdown links and whitespace checks and `git diff --check` pass. Repeat final checks after review/progress edits.
- [x] Fresh read-only review reproduced key findings, helper checks, inventories, preservation and context link. No Critical, Important or Minor issues found; runtime/rights/executable questions remain unverified.
- [x] Update plan/ledger progress and prepare completion summary with report link, strongest findings, evidence gaps and verification. No application/Windows/BBS success claims.

**Gate:** Useful evidence-qualified report, originals unchanged, assets still ignored/untracked, relevant checks pass or failures explicitly reported, documentation unstaged.

## Execution handoff

Recommended: inline research, like the previous intake, with a final read-only review.
Execution approved in Build mode on 2026-10-05. All four tasks complete; checks
pass and fresh-context read-only review found no issues. Final verification
accompanies the completion summary. Keep analysis data/ledger as future local evidence, not disposable scratch.
Executable inspection is a separately approved future scope, not required now.
