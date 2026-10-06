# FileFormat.Info Big5 intake

Date: 2026-10-05. User approved inline execution of the discussed research plan.
No staging, commits, downloads, application code or third-party vendoring.

## Brief and decisions

Analyze the fifteen supplied HTML files in `.local-corpus/fileformat.info-intake/`
in place. Preserve originals and put full derived data in ignored `analysis/`.
Publish original research prose in `docs/architecture/fileformat-big5-research.md`
and a short discoverability link from AAC research.

User reports owner permission to download all list pages with wget; message and
exact permission terms are not supplied. Redistribution remains unestablished.
Previously fetched charset index identifies Java `sun.nio.cs.Big5`; that page is
not part of this upload, and Java version/generation details remain unknown.

Research runs in the requested checkout rather than a worktree because local
inputs are supplied here and no application changes are involved. Tested local
parsers and preservation checks replace code-oriented commit/worktree steps.
Costs: no application regression or runtime compatibility claims possible.

## Tasks

- [x] Inventory fifteen originals with IDs, hashes, sizes, inferred source URLs,
  permission/provenance unknowns and ignore/tracking checks.
- [x] Test extraction against synthetic HTML before implementation. Use explicit
  Unicode links/numeric entities, not browser glyph appearance; preserve aliases.
- [x] Reconcile fourteen list pages and pagination termination; compare grid
  decode identities with list encode identities, respecting hidden controls and
  distinct byte-length contexts.
- [x] Compare against AAC singleton tables, strict Python CP950 and existing
  corpus probe JSON. Record absence, identity conflicts and alias differences.
- [x] Write report with source anchors, candidate implications and scope/rights
  limits; add AAC discoverability link without changing roadmap/profile.
- [x] Reproduce derived outputs, rerun tests/hash/link/whitespace checks, obtain
  one fresh read-only review and summarize unstaged files and remaining gaps.

## Review focus

Pagination completeness is collection-level, not historical Big5 authority.
List encodings and grid decodings need not be bijective. HTML entity conversion
must not silently replace NUL. Grid blank cells/hidden controls do not establish
malformed-input policy. Java, CP950 and UAO identities are not interchangeable.
No geometry, terminal occupancy, split attributes, IME or storage is validated.

## Execution evidence

Nine helper tests passed after observed scaffold and format regression failures.
Parser failures revealed pagination sharing row0 classes and valid two-ASCII grid
outputs; original formats were investigated before adding precise regressions.
No original repaired or normalized. Full comparison outputs remain local.
Sixteen prior AAC helper tests and ten original corpus helper tests pass unchanged.
`package.json` provides no application test command; no application/build claim.
Fresh review found missing AAC keys misclassified as conflicts by a mutating
defaultdict lookup and one mistyped Unicode example. Both independently confirmed,
corrected, and cleared on follow-up review. Non-mutating membership regression
failed before the fix and passes afterward; generated outputs refreshed/reproduced.
Fifteen original hashes/sizes/membership, ignore/tracking, Markdown links and
whitespace checks pass. No remaining review findings; all changes remain unstaged.
