# First-Batch Upload Preparation Implementation Plan

**Status:** Preparation completed on 2026-10-04; inventory remains pending upload
completion and user authorization. This addendum was temporarily written outside
the repository under Plan mode restrictions and moved here in Build mode.

> **For agentic workers:** Use the executing-plans skill after user review and authorization outside Plan mode. Follow the existing intake plan; do not stage, commit, or push.

**Goal:** Prepare ignored repository-local upload folders for the user's first batch and document raw/image pairing in the existing intake plan.

**Architecture:** Extend `docs/superpowers/plans/2026-10-04-corpus-intake.md`, rather than replace its preservation and rights safeguards. Store supplied raw files and PNG images in separate ignored subfolders, linking them by matching numeric filename identifiers without renaming originals.

**Tech Stack:** Markdown, Git ignore verification, filesystem directories; existing Python standard-library intake tooling when inventory begins.

**Spec:** `docs/architecture/project-spec.md` (F1.1, F1.3, F1.4, F1.6) and the existing corpus intake plan.

## Global Constraints

- Project plans belong in `docs/superpowers/plans/`; external Plan mode drafts are
  temporary and must be moved into the repository once edits are permitted.
- Preserve original bytes, filenames, and supplied subfolders.
- Unknown artwork/image rights mean local-only storage, not permission to publish.
- Do not stage, commit, push, or alter existing user-staged changes.
- User-selected first batch: 31 examples from a collection of 5,000+ ANS/raw examples; the larger collection remains in reserve, outside this intake scope.
- The user will upload files after the destination's ignore protection is verified.
- Matching PNGs are supplied reference material, not proof of a validated client configuration or rendering pass.

## Review Focus

- Existing local material must not be overwritten.
- Ignore rules do not protect already-tracked files; stop if tracked corpus material exists.
- Matching numbers identify candidate raw/image relationships, not encoding or rendering correctness.
- Missing, ambiguous, and duplicate numeric matches must be recorded rather than guessed.
- Image provenance and rights must be assessed separately from raw artwork rights.

## Task 1: Prepare the upload destination and update the repository plan

**Files:**
- Modify `.gitignore` only if `/.local-corpus/` is not already present.
- Create directories `.local-corpus/intake/ANS/` and `.local-corpus/intake/PNG/`.
- Update `docs/superpowers/plans/2026-10-04-corpus-intake.md` with the confirmed batch arrangement and pairing policy.

**Consumes:** User request for repository-local upload storage with ANS and PNG subfolders and matching numbers.
**Produces:** Verified ignored destination and an updated intake plan; no inventory yet.

- [x] After leaving Plan mode, inspect `.gitignore`, existing intake paths, and `git status --short`; preserve unrelated work.
- [x] Run `git ls-files -- .local-corpus`; expected: no output. If tracked files exist, stop and consult the user without changing the index.
- [x] Add `/.local-corpus/` if absent, preserving other ignore rules.
- [x] Create both upload directories without overwriting existing contents or traversing unexpected symlinks.
- [x] Run `git check-ignore .local-corpus/intake/ANS/example.ans .local-corpus/intake/PNG/example.png`; expected: both paths reported ignored.
- [x] Update the repository plan's storage table and Task 1 to describe the 31-example first batch, the two upload folders, and waiting for the user to finish uploading before inventory.
- [x] Update Tasks 2–3 to inventory PNGs as well as raw files, preserve their individual hashes/provenance/rights, and link candidate pairs using matching numeric identifiers. Inspect the actual filename convention before applying it; record unmatched or ambiguous cases without guessing. Stable sample IDs remain separate from supplied filename numbers.
- [x] Keep F1.3 separately tracked: note reference images supplied when present, and record client/version/font/configuration as unknown unless evidenced. Do not treat merely supplying PNGs as rendering validation.
- [x] Run `git diff --check`, inspect the targeted diff, and run `git status --short --untracked-files=all`; expected: no whitespace errors and no raw or image assets listed as untracked Git files.
- [x] Tell the user the destination is ready and ask them to report when uploading is complete. Do not begin inventory merely because folders exist.

## Subsequent Intake

After the user confirms upload completion and authorizes intake, continue Tasks 2–4 of the existing plan with the updated pairing policy. Determine actual file counts from the uploaded contents; 31 examples does not necessarily mean 31 total files. Additional material from the larger collection requires a separately identified batch.

## Handoff

Preparation is complete; verification and the current-checkout ruling are recorded
in [the intake plan](2026-10-04-corpus-intake.md). Do not repeat Task 1 or start
inventory until the user confirms upload completion and authorizes intake.
Leave all repository edits unstaged for user review.
