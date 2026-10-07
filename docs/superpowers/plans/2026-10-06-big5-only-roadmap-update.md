# Big5-only Roadmap Documentation Implementation Plan

Status: Documentation tasks executed; verification recorded below. Product code
and Git actions remain outside this update's scope.

> **For agentic workers:** Use executing-plans for this documentation-only update. Do not interpret it as authorization to delete application modules or implement P1.

**Goal:** Record the user's completed human acceptance and Big5-only product direction in the repository's roadmap.

**Architecture:** The dual-backend integration was temporary viability scaffolding, not a permanent hybrid product. Retain reusable Moebius infrastructure and attribution while planning retirement of CP437-specific editing and unrelated legacy features. Concrete removals require a dependency audit and separately approved milestone design.

**Tech Stack:** Markdown documentation only; existing Electron/CommonJS implementation remains unchanged.

**Spec:** User confirmation and direction in this conversation; docs/architecture/project-spec.md remains the living product authority.

## Global Constraints

- This plan was prepared externally in Plan mode and moved into docs/superpowers/plans/ when Build mode permitted repository edits.
- Leave all changes unstaged; no commits, pushes, merges or application deletion.
- Preserve Moebius attribution and required licence notices.
- ASCII remains supported within Big5 documents; removing CP437 mode does not mean removing ASCII.
- Preserve byte identities, fixed-cell layout, split attributes and editable-state guarantees.
- Preserve historical approved proof documents as historical records rather than rewriting them to describe a different implementation.
- The user wants genuine Big5 .ans saving eventually. Removing legacy does not itself provide an ANSI serializer or settle lossless storage/rendering metadata; do not rename JSON to .ans or claim BBS fidelity.

## Review Focus

1. A future reader must not mistake temporary dual-backend support for a permanent product requirement.
2. Legacy retirement must not delete reusable workspace/tool infrastructure solely because it originated upstream.
3. Human acceptance applies to the two Linux proof fixtures, not all artwork or release platforms.
4. .ans direction must not imply that .mb5 JSON is already ANSI or that removal of CP437 makes serialization correct.
5. Documentary approval must not become implicit approval of unreviewed code removals, APIs or P1 implementation.

### Task 1: Record human acceptance

**Files:** Modify docs/superpowers/plans/2026-10-06-big5-integration-acceptance.md.

- [x] Add a Human acceptance section: user confirmed both fixtures' visual/edit/split/history/save-close-reopen/continued-edit/PNG loop.
- [x] State that blue-background concern was visibility, not a rendering defect; Open-dialog .mb5 filter was corrected and confirmed by the user.
- [x] Preserve Linux-only scope and outstanding cross-platform/rights/BBS limitations.
- [x] Clarify checkpoint versus later amendments: user-confirmed acceptance is not an independent test rerun; do not invent a confirmation date if the current date is uncertain.

### Task 2: Align living roadmap with the focused product

**Files:** Modify docs/architecture/project-spec.md and the current direction note in docs/architecture/big5-design.md.

- [x] State that MoeB5ius is a Big5-only editor, not a hybrid CP437/Big5 product.
- [x] Identify dual-backend mode as temporary viability scaffolding now proved sufficient for the narrow experiment.
- [x] Add Big5-only consolidation to P1 planning: normal Big5 startup/New/Open; dependency audit; retirement of CP437-specific backend and unrelated legacy formats/font/network routes; reuse appropriate shared infrastructure.
- [x] Keep P2 safe editing/IME, P3 hardened storage/PNG, P4 artist tools and P5 release readiness intact. Do not claim the proof completes these broader milestones.
- [x] Record .ans as the user's eventual saving goal with a separate byte-aware serialization/preservation design gate; distinguish useful working-profile export from later proven BBS fidelity.
- [x] Preserve upstream attribution/licensing requirements and explicitly retain ASCII within Big5 documents.

### Task 3: Update handoff and verify consistency

**Files:** Add a current-status note to docs/superpowers/plans/2026-10-04-png-first-handoff.md; move this temporary plan to docs/superpowers/plans/2026-10-06-big5-only-roadmap-update.md.

- [x] Identify the narrow proof as human-accepted and the next task as P1/Big5-only consolidation design, not immediate broad code deletion.
- [x] Specify the next design inputs: dependency inventory for app/controller.js, app/legacy-controller.js, app/moebius.js, app/menu.js, app/window.js, shared workspace helpers and their tests; classify retain/adapt/retire before proposing removals.
- [x] Read the changed sections together, resolve contradictions with current direction, and preserve dated historical observations.
- [x] Run git diff --check and inspect git diff --stat plus the changed Markdown. Expected: only requested documentation/plan files changed, no whitespace errors, no source/assets/index changes.
- [ ] Report changed files and the next design gate; leave committing to the user.

## Handoff

The documentation update does not authorize implementing Big5-only consolidation yet. In the fresh branch/session, inspect dependencies and present a written P1/consolidation design for user review, then its implementation plan before product changes. The user handles committing and merging this first test version.

## Execution record

- Task 1 complete: human acceptance recorded for both Linux fixtures, including the resolved blue visibility concern and confirmed picker fix.
- Task 2 complete: living specification and architecture direction updated to Big5-only; P1 includes consolidation with dependency review, reuse and licence requirements. ASCII support, later milestones, and separate ANSI/BBS gates retained.
- Task 3 documentation complete: current handoff added without rewriting historical proof designs; this plan moved into the repository. Changed Markdown reviewed against the five review-focus items; no code removals or broader implementation approvals implied.
- Read-only Git inspection confirmed integration commit `3bbb9c9` and picker-fix commit `10b7052`; the working tree was clean before this documentation update.
- Verification: `git diff --check` passed. Full local-enabled `test:big5-all` passed (57 Node tests, zero failures/skips, Electron runtime/renderer/UI/lifecycle suites, and both authentic workflows). Log: `/tmp/opencode/moeb5-roadmap-final.log`. Xvfb was used with `ELECTRON_RUN_AS_NODE` unset. No independent agent review was commissioned for this documentation-only amendment.
