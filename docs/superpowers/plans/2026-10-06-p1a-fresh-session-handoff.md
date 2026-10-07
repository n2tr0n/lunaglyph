# P1a — Fresh-session Handoff

Date: 2026-10-06
Purpose: Planned fresh session before implementation because the current session is near its context limit.

## Subsequent correction and execution authorization

The user clarified the concern was subscription usage allowance, not conversation context. They chose to continue in this session, explicitly approved the P1a written plan, switched out of Plan mode, and approved working in the existing fresh branch/checkout. Subagent-driven execution is selected. The four authoritative documents have moved to matching filenames under `docs/superpowers/plans/`; earlier external paths and pending-approval statements below are historical. No commits are authorized; the user handles milestone commits. Consult the P1a execution ledger for current task progress rather than this planning-time snapshot.

## Planning-time accepted outcomes and approval state (historical)

- The user approved the consolidated P1 design: assess all 31 starter files, consolidate into one Big5 product workflow, preserve useful Moebius artist-tool code for later adaptation, and use explicit preservation/visual acceptance gates.
- The user approved splitting execution into P1a (corpus import/rendering), P1b (Big5-only application/resource lifecycle), and P1c (audited retirement). Completing P1a is not completing umbrella P1.
- The user selected subagents. Intended execution: separate implementer and reviewer agents per task, followed by whole-stage review, using the applicable subagent-driven-development workflow.
- The focused written P1a implementation plan has been prepared and self-reviewed, but the user has NOT explicitly approved that written plan yet. Obtain approval before implementation. Preference for subagents is not plan approval.
- The current session remains in Plan mode. No repository edits or implementation are permitted until the user switches agents/modes.

## Authoritative session documents

Current authoritative copies (moved after approval and mode switch):

1. Approved umbrella design: `docs/superpowers/plans/2026-10-06-p1-big5-only-design.md`.
2. Delivery overview: `docs/superpowers/plans/2026-10-06-p1-big5-only-implementation.md`. Its old nine-task batch is explicitly superseded and retained only as a reference inventory. Do not execute it end-to-end.
3. Approved focused plan: `docs/superpowers/plans/2026-10-06-p1a-corpus-implementation.md`.
4. This handoff: `docs/superpowers/plans/2026-10-06-p1a-fresh-session-handoff.md`.

Historical preparation instruction: once repository edits were permitted, move authoritative copies into matching filenames under `docs/superpowers/plans/`, update references, and do not leave competing authoritative external copies. The controller completed the authorized move before Task 1; do not repeat it. No staging/commits/pushes; the user manages Git.

## Repository state and verification

Working directory: `/home/me/repo/moeB5ius`.

At initial read-only inspection:

- Branch: `P1-and-Big5-only-consolidation-design`, tracking its corresponding origin branch.
- HEAD: `d139e65`, merge of the accepted narrow proof.
- Working tree: clean.

These are observations, not guarantees about the next session. Recheck status, branch and recent log; never assume commits, merges or branch creation occurred since inspection.

This design session changed only the four external Markdown documents listed above. No repository source edits, test/assessment runs, asset generation, installations, subagent launches or Git mutations occurred. Plan self-review is not automated software verification.

Historical proof acceptance is recorded in `docs/superpowers/plans/2026-10-06-big5-integration-acceptance.md`: the user accepted both Linux fixtures and the prior automated suite passed. Do not report those historical results as fresh checks. Original two frozen snapshots must still be verified at execution baseline.

## P1a scope

Five tasks in the focused plan:

1. Recheck baseline and start a non-destructive dependency/tool migration inventory.
2. Prepare an explicit 31-file profile while preserving proof profile identity.
3. Retain only permitted final ESC/ESC-[ tails as persisted source warnings.
4. Assess all 31 files and produce actual rendering/PNG evidence, including tall documents.
5. Obtain visual/outcome review, freeze new local acceptance evidence and produce a handoff for P1b.

P1a must leave the current application workflow intact. No startup/New/Open consolidation, resource registry/session switching, settings UI, legacy deletion, full tools/IME or ANSI serializer. Those belong to later reviewed stages.

Supported import preserves original bytes, ASCII/Big5 identities and independent half attributes. Unsupported SGR 5, overflow, malformed/unsupported content initially block import with explicit outcomes. Only incomplete final ESC/ESC-[ with no pending DBCS may warn while retaining the exact tail; no silent repair, replacement, clipping or wrapping. All 31 assessed does not mean all 31 supported.

Keep the existing 80-cell physical-row profile, 10×20 geometry, baseline 17, strict Canvas clipping and limits. Old profile/resources/snapshots remain unchanged; new visual snapshots require explicit user review. `.mb5` remains provisional editable storage, not `.ans`.

## Essential repository reading

- `AGENTS.md` and applicable inherited agent instructions.
- `docs/architecture/project-spec.md` — living scope and milestone authority.
- Current direction note in `docs/architecture/big5-design.md` — older proposals remain historical research.
- `docs/superpowers/plans/2026-10-04-png-first-handoff.md` — current post-proof note.
- `docs/superpowers/plans/2026-10-06-big5-integration-acceptance.md`.
- `docs/superpowers/plans/2026-10-06-big5-rendering-review.md`.
- `docs/architecture/test-corpus.md` and `converter-research.md`.
- AAC/FileFormat mapping research when evaluating profile expansion; do not repeat acquisition.

Relevant inspected code: `scripts/big5-local-profile.js`, `scripts/big5-compare.js`, `app/big5/{profile,profile-config,import,model,project,project-io,renderer,font-resource,session,controller,panel}.js`, shared workspace helpers, application routing/menu/window/IPC code and existing Node/Electron tests.

## Local resources and reproduction constraints

- Authentic raws/reference PNGs: `.local-corpus/intake/{ANS,PNG}/` with `.local-corpus/intake-manifest.json` and existing baseline records.
- Existing proof resources: `.local-corpus/moebius-experiment/profile-v1/config.json`.
- Existing accepted snapshots: `.local-corpus/moebius-experiment/accepted-baseline-v1/manifest.json` and its paired local files.
- Existing mapping evidence: `.local-corpus/uao-probe.json` and `.local-corpus/aac-client-datafolder/Mapping/moz18-b2u.txt`.
- Font source path/hash/face are in the proof config; retain exact source identity and derived-font handling. Local research/font-face/probe directories already exist and must not be overwritten.
- Existing temporary display tooling may be under `/tmp/opencode/moeb5-xvfb/`; discover its current availability and usable display rather than assuming a process is still running.
- Mandatory acceptance uses authentic local inputs, usable display, pinned software runtime and `ELECTRON_RUN_AS_NODE` unset. `MOEB5_LOCAL_CONFIG` selects the proof configuration for existing local tests. Missing local assets cannot count as acceptance PASS.
- Existing commands: `npm run test:big5-all`, `npm run compare:big5 -- --config <absolute-proof-config>`; corpus commands in the plan are future additions, not existing verified tools.

Do not publish artwork, full mapping tables, fonts, private names/hashes or derived evidence without rights review. Preserve all original 62 intake assets and existing resource/baseline hashes. No independent BBS fidelity, Windows/macOS readiness or release-font decision is established.

## Planning-time resumption checklist (historical; authorization above supersedes pending steps)

1. Read this handoff, approved design, delivery overview and focused P1a plan.
2. Recheck Git status/branch/log and preserve any new user work.
3. Ask whether the focused P1a plan is approved; subagent execution preference is already selected, so do not ask the user to choose it again.
4. If still in Plan mode, remain discussion-only; the user must switch agents before implementation.
5. Once approved and in an editing-capable mode, invoke the execution/isolation skills required by subagent-driven-development. Do not assume permission to create commits, merge, push or change existing Git staging.
6. Execute P1a Task 1 first: move documents, establish fresh baseline evidence, and start the non-destructive inventory before product changes.

Checkpoint after each reviewed task with exact changes, commands/results, pending findings and relevant subagent session IDs. On interruption, inspect real files and verify partial work before resuming; do not duplicate edits or assume an agent survived a reset.

Current repository-path opening request (approval/mode questions below were planning-time only):

> Continue from `docs/superpowers/plans/2026-10-06-p1a-fresh-session-handoff.md`. Read the approved P1 design and focused P1a plan. Subagent-driven execution and the existing checkout are authorized; inspect the execution ledger before continuing. Preserve the current application workflow and useful artist tools; no Git mutations or legacy deletion in P1a.
