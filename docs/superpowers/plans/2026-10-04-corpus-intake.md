# Initial Big5 Corpus Intake Plan

> **For agentic workers:** Use the executing-plans skill to carry out this plan
> task-by-task after user review and authorization. Track steps with the checkboxes
> below. This is evidence intake, not editor implementation. Do not stage or commit.

**Goal:** Inventory the user's first batch of original raw Big5 artwork without
altering it, and identify the next evidence-gathering tasks.

**Architecture:** Keep publishable documentation in the repository and uncertain
or restricted material in an ignored local intake directory. Inspect raw bytes,
record provenance and hashes, and separate observations from unverified encoding
and rendering hypotheses. No intake application or codec is needed for this batch.

**Tech stack:** Markdown, Python 3 standard library for byte inspection and SHA-256,
and read-only Git inspection. No new dependencies.

**Spec:** `docs/architecture/project-spec.md`, principally F1.1, F1.3, F1.4, and F1.6.
Read `AGENTS.md` and the corpus guidance in `docs/architecture/big5-design.md` too.

## Global constraints

- Preserve original bytes; do not convert encoding, normalize line endings, or edit artwork.
- Unicode conversion is not evidence of the original encoding or byte fidelity.
- Unknown permission is not permission to redistribute artwork or reference images.
- Never stage changes, commit, amend, or push; the user reviews changes in VS Code.
- Repository file creation/editing is allowed within this task's scope.
- This intake does not select a reference client or validate rendering compatibility.
- User contributions for dual-colour samples, reference images, and fonts remain separate tasks.

## Review focus

1. Unknown rights: raw files and sensitive provenance must not enter public documentation.
2. Byte alteration: copies, inspection, and final verification must preserve original hashes.
3. Duplicate names/content: every supplied path remains accounted for without overwriting files.
4. Misclassification: filenames, decoded text, or ANSI patterns do not prove encoding or appearance.
5. Missing/inaccessible files: empty batches, unreadable files, and symlinks are reported, not silently skipped.

## File responsibilities

| Path | Responsibility |
| --- | --- |
| `.gitignore` | Add the root-local corpus exclusion before receiving restricted material. |
| `.local-corpus/intake/ANS/` | User-provided ANS/raw files, preserved unchanged with supplied filenames and subfolders; ignored and never staged. |
| `.local-corpus/intake/PNG/` | Converter-generated comparison images, preserved unchanged and linked to raw files by matching numeric identifiers; ignored and never staged. |
| `.local-corpus/intake-manifest.json` | Local inventory and baseline/final hashes, including private provenance if needed. |
| `docs/architecture/test-corpus.md` | Publishable corpus inventory, storage policy, coverage gaps, and follow-up task IDs. |

External originals can remain at their user-provided location. If copied into the
intake directory, preserve relative paths and verify source/copy hash equality.
Do not move or delete originals. If a destination already exists, stop and resolve
the collision rather than overwrite it. Public fixture copies are a separate task
after rights are verified; none are planned here.

## Confirmed first-batch arrangement

- The user has gathered 5,000+ ANS/raw examples and selected 31 examples for
  this first batch. The larger collection remains in reserve; additional material
  requires a separately identified batch. Count actual uploaded files during intake:
  31 examples does not necessarily mean 31 total files.
- Upload destination: `.local-corpus/intake/` in this checkout, with `ANS/` and
  `PNG/` subfolders. The user will supply raw files and images with matching numbers.
- Preserve filenames; inspect the actual naming convention before extracting numeric
  identifiers. Matching numbers establish candidate relationships only, not proof of
  encoding, rendering correctness, or a known reference-client configuration.
- Wait for the user to confirm upload completion and authorize inventory before
  starting Task 2. Empty prepared folders mean awaiting upload, not unavailable F1.1.
- Raw artwork and images have independent provenance and rights assessments. Unknown
  permissions keep both local. PNGs do not replace authentic raw-byte evidence.

### Uploaded material and PNG provenance (2026-10-04)

- User confirmed the upload; directory listings showed 31 ANS and 31 PNG filenames
  with matching numeric stems. This is a filename check only, not a hashed inventory
  or verification that each PNG depicts its paired raw file.
- User reports PNG generation using the sibling `big5-ansiart-png-converter`, from
  [albb0920/big5-ansiart](https://github.com/albb0920/big5-ansiart).
  [Imported converter research](../../architecture/converter-research.md) records
  provenance, source defaults, dual-colour mechanisms, licensing, and limitations.
- Classify these PNGs as converter-generated comparisons, not independently captured
  reference-client output. Big5-UAO decoding and converter defaults do not establish
  the project's compatibility profile or actual settings for each image.
- User initially authorized documentation import only and deferred artwork analysis.
  The subsequent request to analyze the images/raw files authorized Tasks 2–4;
  completion and remaining evidence gaps are recorded below.

### Preparation progress (2026-10-04)

The completed [upload-preparation addendum](2026-10-04-corpus-intake-addendum.md)
is stored alongside this plan; project plans remain repository-local.

- Initial scope authorized: ignore protection, upload folders, and this plan update only;
  inventory and reporting remain pending user upload completion and authorization.
- Ruling: prepare the requested upload destination in the current `first-intake`
  checkout rather than a separate worktree, so the user's destination stays stable.
  If wrong, preparation would need repeating in the desired checkout; no assets
  are moved and no Git index changes are authorized.
- At preparation handoff: both upload directories existed without symlinks; both example
  paths pass `git check-ignore`; `git ls-files -- .local-corpus` returns no tracked
  files; `git diff --check` passes. Only `.gitignore` and this plan are modified,
  unstaged. At that stage, no inventory, asset inspection, or rendering validation
  had begun.

### Analysis progress (2026-10-04)

- User authorized analysis of this uploaded batch. Tasks 1–4 are complete for
  first-batch intake, not compatibility acceptance; raw/image rights remain unknown.
- Local manifest: 62 files (31 raw + 31 PNG), stable per-file IDs and reciprocal
  numeric pair links. No duplicates or inaccessible/symlink entries; no copies made.
- Byte/PNG inspection and visual overview of all 31 PNGs are recorded in the
  ignored local manifest. All 62 originals match baseline/final SHA-256 values.
- Safe public report: [test-corpus.md](../../architecture/test-corpus.md); it
  withholds filenames, raw/image hashes, artwork text, and private provenance.
- Ruling: retain the current requested checkout and use local-only inspection
  helpers, not production-code changes or a worktree that relocates the assets.
  If wrong, repeat preparation elsewhere; no originals are changed.
- Ruling: keep supplied identifiers and private provenance local pending publication
  permission. If overly cautious, permitted identifiers can be published later.
- Ruling: report physical printable-byte slots, not terminal columns; reference
  control/wrap behavior is unknown. If wrong, revisit measurements with client evidence.
- Local helper regression: incomplete final ESC-[ initially inflated a row count
  by treating `[` as printable. A failing synthetic test reproduced it; the helper
  now excludes incomplete CSI prefixes from byte-slot counts. Originals were untouched.
- Local helper checks: 10/10 pass; PNG structure checks pass for all 31 images.
  No application test script exists and no Electron/build validation is claimed.
- Remaining tasks and ownership are listed as IN-01–IN-11 in the report. None of
  F1–F5, encoding profile, reference rendering, or editing semantics is marked complete.
- Independent read-only review reproduced the counts, report rows, preservation,
  and PNG checks with no critical/important findings. Deferred tooling limitation:
  the local inspector is initial-batch-only, not an ID-preserving extension workflow.

---

## Task 1: Establish intake storage and request F1.1

**Files:** Modify `.gitignore`; create `.local-corpus/intake/ANS/` and
`.local-corpus/intake/PNG/` without overwriting existing material.

**Consumes:** User-selected source directory or supplied files.
**Produces:** An identified batch and a verified ignored destination.

- [x] Identify the existing raw artwork batch (F1.1) and its upload destination:
  31 selected examples, using the folders above. PNGs are voluntarily supplied;
  no additional screenshots or font material are required.
- [x] Record known PNG generator provenance; original source/permissions remain
  explicitly unknown and are tracked as IN-01, not inferred from numeric names.
- [x] Inspect `.gitignore` and existing intake paths. Add `/.local-corpus/` without
  changing other rules; do not overwrite existing local material.
- [x] Create `.local-corpus/intake/ANS/` and `.local-corpus/intake/PNG/` without
  overwriting material or traversing symlinks.
- [x] Run `git check-ignore .local-corpus/intake/ANS/example.ans .local-corpus/intake/PNG/example.png`.
  Expected: both paths are reported as ignored.
- [x] Use `git ls-files -- .local-corpus` to check for already-tracked material.
  Expected: no output. If there is output, stop and consult the user; ignoring a
  path does not untrack it, and the agent must not change the index.
- [x] Receive user confirmation that uploading is complete.
- [x] Receive subsequent user authorization to analyze the images/raw files.
- [x] Confirm the batch is accessible and nonempty. Report unreadable entries and
  symlinks; do not follow links outside the supplied scope without authorization.
  If no raw files are available, record F1.1 as unavailable and plan acquisition
  instead of claiming intake completion.

**Gate:** The supplied scope is clear and sensitive files have a safe local location.

## Task 2: Inventory and inspect originals (F1.4)

**Files:** Create/update `.local-corpus/intake-manifest.json` only for local records.

**Consumes:** Task 1's accessible batch; user provenance notes.
**Produces:** One record per supplied file with baseline hashes and classified uncertainty.

Use a JSON object with `batch_id` and a `files` array. Each file record has:
`sample_id`, `relative_path`, `byte_size`, `sha256_before`, `sha256_after`,
`source_note`, `redistribution_status`, `encoding_hypothesis`, `observations`,
`candidate_categories`, `reference_ids`, and `intake_issue`. Also include
`file_role` (`raw`, `reference-image`, or `other`), `supplied_number`, and
`reference_configuration` (a source-supported note about client/version, OS,
font/settings, and capture procedure, or `null`). For converter-generated images,
record the generator and imported research link in `source_note`; distinguish
user-reported generation, source defaults, and verified per-image settings in
`reference_configuration`. Unknown settings remain explicit rather than inheriting
converter defaults. Numeric identifiers are strings
preserving supplied digits, not replacements for stable sample IDs.
Use `null` for unknown scalar fields, empty arrays for absent observations/references,
and permission values `unknown`, `restricted`, or `verified-redistributable`.
Verified permission requires a supporting source/license note.

- [x] Enumerate supplied regular files deterministically by relative path and assign
  stable IDs `B5-0001`, `B5-0002`, etc. Continue existing IDs if an inventory exists.
  Include raw files, PNGs, and any other supplied files. Record inaccessible entries
  separately; do not assign invented hashes.
- [x] Read each original as bytes and calculate byte size and SHA-256 with Python's
  `Path.read_bytes()` and `hashlib.sha256(data).hexdigest()` before further inspection.
- [x] No copies made. If copying files locally, compare the original and copied hashes immediately.
  Expected: equal hashes for every copy; preserve original directory structure.
- [x] For raw files, inspect byte-level features such as ESC sequences, line endings, high-byte
  patterns, and possible metadata. Do not open/save artwork as decoded text.
- [x] Inspect the filename convention and link raw/image records with matching numeric
  identifiers through `reference_ids`. Record missing, duplicate, or ambiguous matches
  explicitly; do not guess, rename files, or silently collapse identifiers such as
  `01` and `1`. Preserve a separate record and hash for every image.
- [x] Record image provenance, permission status, and known reference configuration
  independently of raw artwork. Unknown configuration remains `null`; images have
  `null` encoding hypotheses and no inferred raw-stream coverage categories.
- [x] Record suspected encoding and candidate coverage categories as hypotheses.
  Dual-colour appearance and correct rendering remain unvalidated without references.
- [x] Check duplicate-content records by their hashes (none found) while preserving
  separate sample IDs, paths, and provenance. Confirm same-name files in different
  directories remain distinct and no destination was overwritten.
- [x] Record available source/permission notes and the targeted IN-01 follow-up
  for this batch; never infer redistribution rights from public availability.

**Gate:** Every supplied entry is accounted for, with original hashes or an explicit
intake issue. No encoding, rendering, or permission claim exceeds its evidence.

## Task 3: Publish a safe intake report (F1.6 and initial F1.5)

**Files:** Create/update `docs/architecture/test-corpus.md`.

**Consumes:** Task 2's local manifest, with private information filtered out.
**Produces:** A reviewable inventory and individual follow-up tasks.

- [x] Document public/local-only separation, the ignored storage convention, and the
  rule that public fixture additions require verified redistribution rights.
- [x] Add a public inventory with sample ID, safe label, byte size/hash where permitted,
  publishable source, rights status, encoding hypothesis, candidate categories,
  reference availability, and validation status. Keep private paths/source notes local.
  Use a neutral label if an original filename contains sensitive information.
- [x] Build a coverage table for ASCII-only ANSI, ordinary Chinese, mixed content,
  graphical characters/punctuation, colour-heavy art, cursor/erase controls,
  backgrounds, boundaries, malformed/incomplete bytes, historical art, and dual-colour.
  Distinguish candidate evidence, validated evidence, and missing evidence.
- [x] List F1.2 (dual-colour contribution), F1.3 (reference-image contribution), and
  F5.1 (font research contribution) separately as pending unless independently
  completed. Cross-reference incidental supplied evidence without conflating tasks.
- [x] For F1.3, record which PNGs were actually supplied and their candidate raw-file
  links. Distinguish image contribution from validated reference evidence; unknown
  client/font/settings or capture provenance must remain explicit. Report unmatched
  or ambiguous pairs and keep private image records local.
- [x] Label the supplied batch's PNGs as converter-generated comparison images;
  independent reference-client captures remain a separate evidence gap. Do not
  describe comparison against these PNGs as a PTT/PCMan rendering pass.
- [x] Create individually owned acquisition/reference follow-ups for observed gaps.
  Name the evidence needed and the validation method, not a speculative software fix.
- [x] Review the report for sensitive information and unsupported claims. Unknown
  permissions must leave raw assets local; absent reference output must not be
  described as a rendering pass.

**Gate:** The report is useful to a fresh session without publishing restricted
material or presenting hypotheses as validated compatibility.

## Task 4: Verify preservation and hand off

**Files:** Update final hashes in the local manifest and completion notes in the report.

- [x] Recalculate SHA-256 for every original and retained copy. Compare against the
  baseline. Expected: all accessible originals/copies unchanged; mismatches block
  completion and are investigated without overwriting or restoring user files.
- [x] Reconcile the supplied path list with the manifest. Expected: every entry has
  a record or an explicit intake issue; duplicate content is not silently dropped.
- [x] Re-run `git check-ignore .local-corpus/intake/ANS/example.ans .local-corpus/intake/PNG/example.png` and
  `git ls-files -- .local-corpus`; expect the ignored path and no tracked entries.
- [x] Run `git diff --check` and inspect `git status --short --untracked-files=all`.
  Expected: no whitespace errors; no raw intake assets or images appear as new Git files.
  Account for unrelated existing changes without modifying them.
- [x] Read the newly created report directly (untracked files are not included in
  ordinary `git diff`). Check sample IDs, permission evidence, links, and coverage claims.
- [x] Summarize changed repository files, preservation results, unresolved issues,
  and the next individual request for user review. Do not stage or commit anything.

**Completion:** The first batch is safely inventoried and gaps are explicit.
This does not mark the authentic compatibility corpus foundation complete.

## Review and execution handoff

First-batch analysis is complete. The user subsequently chose PNG-first drawing,
split colours, editable save/reopen, and PNG export; reference-client compatibility
and faithful BBS ANSI export are deferred. Continue with the
[PNG-first handoff](2026-10-04-png-first-handoff.md), not another intake or a mandatory
client-setup task. Existing rights and compatibility gaps remain tracked.

For this completed intake, the selected method was inline execution with
the executing-plans skill: this is a small, sequential research/documentation task
with user-provided inputs, not independent implementation work needing subagents.
The first batch's upload location is confirmed above. Storage preparation does not
authorize inventory before the user confirms upload completion and authorizes it.
See completion notes and the report before starting any further batch or
compatibility experiment. Do not repeat completed tasks.
