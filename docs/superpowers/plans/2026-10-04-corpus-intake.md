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

**Spec:** `docs/architecture/project-spec.md`, principally F1.1, F1.4, and F1.6.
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
| `.local-corpus/intake/` | User-provided raw files, preserved in their supplied directory structure; ignored and never staged. |
| `.local-corpus/intake-manifest.json` | Local inventory and baseline/final hashes, including private provenance if needed. |
| `docs/architecture/test-corpus.md` | Publishable corpus inventory, storage policy, coverage gaps, and follow-up task IDs. |

External originals can remain at their user-provided location. If copied into the
intake directory, preserve relative paths and verify source/copy hash equality.
Do not move or delete originals. If a destination already exists, stop and resolve
the collision rather than overwrite it. Public fixture copies are a separate task
after rights are verified; none are planned here.

---

## Task 1: Establish intake storage and request F1.1

**Files:** Modify `.gitignore`; create the local intake directory when needed.

**Consumes:** User-selected source directory or supplied files.
**Produces:** An identified batch and a verified ignored destination.

- [ ] Ask only for the existing raw artwork batch (F1.1), its location, and any
  already-known source/permission notes. Do not require screenshots or font material.
- [ ] Inspect `.gitignore` and existing intake paths. Add `/.local-corpus/` without
  changing other rules; do not overwrite existing local material.
- [ ] Run `git check-ignore .local-corpus/intake/example.ans`.
  Expected: `.local-corpus/intake/example.ans` is reported as ignored.
- [ ] Use `git ls-files -- .local-corpus` to check for already-tracked material.
  Expected: no output. If there is output, stop and consult the user; ignoring a
  path does not untrack it, and the agent must not change the index.
- [ ] Confirm the batch is accessible and nonempty. Report unreadable entries and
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
`candidate_categories`, `reference_ids`, and `intake_issue`.
Use `null` for unknown scalar fields, empty arrays for absent observations/references,
and permission values `unknown`, `restricted`, or `verified-redistributable`.
Verified permission requires a supporting source/license note.

- [ ] Enumerate supplied regular files deterministically by relative path and assign
  stable IDs `B5-0001`, `B5-0002`, etc. Continue existing IDs if an inventory exists.
  Record inaccessible entries separately; do not assign invented hashes.
- [ ] Read each original as bytes and calculate byte size and SHA-256 with Python's
  `Path.read_bytes()` and `hashlib.sha256(data).hexdigest()` before further inspection.
- [ ] If copying files locally, compare the original and copied hashes immediately.
  Expected: equal hashes for every copy; preserve original directory structure.
- [ ] Inspect byte-level features such as ESC sequences, line endings, high-byte
  patterns, and possible metadata. Do not open/save artwork as decoded text.
- [ ] Record suspected encoding and candidate coverage categories as hypotheses.
  Dual-colour appearance and correct rendering remain unvalidated without references.
- [ ] Link duplicate-content records by their identical hashes while preserving
  separate sample IDs, paths, and provenance. Confirm same-name files in different
  directories remain distinct and no destination was overwritten.
- [ ] Record available source/permission notes. Ask only targeted provenance questions
  needed for this batch; never infer redistribution rights from public availability.

**Gate:** Every supplied entry is accounted for, with original hashes or an explicit
intake issue. No encoding, rendering, or permission claim exceeds its evidence.

## Task 3: Publish a safe intake report (F1.6 and initial F1.5)

**Files:** Create/update `docs/architecture/test-corpus.md`.

**Consumes:** Task 2's local manifest, with private information filtered out.
**Produces:** A reviewable inventory and individual follow-up tasks.

- [ ] Document public/local-only separation, the ignored storage convention, and the
  rule that public fixture additions require verified redistribution rights.
- [ ] Add a public inventory with sample ID, safe label, byte size/hash where permitted,
  publishable source, rights status, encoding hypothesis, candidate categories,
  reference availability, and validation status. Keep private paths/source notes local.
  Use a neutral label if an original filename contains sensitive information.
- [ ] Build a coverage table for ASCII-only ANSI, ordinary Chinese, mixed content,
  graphical characters/punctuation, colour-heavy art, cursor/erase controls,
  backgrounds, boundaries, malformed/incomplete bytes, historical art, and dual-colour.
  Distinguish candidate evidence, validated evidence, and missing evidence.
- [ ] List F1.2 (dual-colour contribution), F1.3 (reference-image contribution), and
  F5.1 (font research contribution) separately as pending unless independently
  completed. Cross-reference incidental supplied evidence without conflating tasks.
- [ ] Create individually owned acquisition/reference follow-ups for observed gaps.
  Name the evidence needed and the validation method, not a speculative software fix.
- [ ] Review the report for sensitive information and unsupported claims. Unknown
  permissions must leave raw assets local; absent reference output must not be
  described as a rendering pass.

**Gate:** The report is useful to a fresh session without publishing restricted
material or presenting hypotheses as validated compatibility.

## Task 4: Verify preservation and hand off

**Files:** Update final hashes in the local manifest and completion notes in the report.

- [ ] Recalculate SHA-256 for every original and retained copy. Compare against the
  baseline. Expected: all accessible originals/copies unchanged; mismatches block
  completion and are investigated without overwriting or restoring user files.
- [ ] Reconcile the supplied path list with the manifest. Expected: every entry has
  a record or an explicit intake issue; duplicate content is not silently dropped.
- [ ] Re-run `git check-ignore .local-corpus/intake/example.ans` and
  `git ls-files -- .local-corpus`; expect the ignored path and no tracked entries.
- [ ] Run `git diff --check` and inspect `git status --short --untracked-files=all`.
  Expected: no whitespace errors; no raw intake assets appear as new Git files.
  Account for unrelated existing changes without modifying them.
- [ ] Read the newly created report directly (untracked files are not included in
  ordinary `git diff`). Check sample IDs, permission evidence, links, and coverage claims.
- [ ] Summarize changed repository files, preservation results, unresolved issues,
  and the next individual request for user review. Do not stage or commit anything.

**Completion:** The first batch is safely inventoried and gaps are explicit.
This does not mark the authentic compatibility corpus foundation complete.

## Review and execution handoff

Review this plan before execution. The recommended method is inline execution with
the executing-plans skill: this is a small, sequential research/documentation task
with user-provided inputs, not independent implementation work needing subagents.
The batch location remains a user input to Task 1, not an assumed filesystem path.
