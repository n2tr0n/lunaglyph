# P4a Drawing Basics — Fresh-Session Handoff

Date: 2026-10-11

## Accepted direction and status

The user approved a high-level P4 delivery breakdown recorded in the [living
specification](../../architecture/project-spec.md#p4-delivery-slices). P4a is
drawing basics: character stamping/freehand drawing, foreground/background colour
painting, and character/colour sampling (eyedropper). This is not approval of tool
semantics, UI, APIs, persistence, or implementation. P4 remains the artist-ready
workflow umbrella; P4 is not complete. Each slice needs an appropriately scoped
reviewed design, automated checks, independent review, and Linux artist feedback.
Architectural changes also need a reviewed written implementation plan; bounded
existing-flow work follows AGENTS.md's approved short chat-design workflow.
Do not defer testing to P4f.

The next session must first make a brief whole-P4 gap inventory, then focus on a
focused P4a audit and recommend one concrete first interaction for early human
feedback. Explain the proposal in plain terms and obtain design approval before
product edits. Split P4a further if that audit finds coupled complexity. Do not
extend scope or assume choices for brush gestures, stroke history, fill criteria,
UI, or storage.

## Fresh-session context and constraints

Recheck `git status`, branch, and HEAD; the recorded starting point was a clean
user-created `P4a` branch at `8e30530` (`Merge PR16 p3`). Do not assume commits,
merges, or branch changes. Preserve user work. No staging, commits or pushes without
the user's specific authorization. Follow AGENTS.md's delegation/model rules for
subsequently approved work; the preceding task authorized roadmap/handoff edits only.

Read `AGENTS.md`, this handoff, `docs/architecture/project-spec.md`,
`docs/architecture/big5-design.md`, the P3 Linux closeout at
`docs/superpowers/plans/2026-10-10-p3-linux-closeout.md`, and
`docs/architecture/web-drawer-research.md`. Follow AGENTS.md's applicable intake
references; do not repeat completed research acquisition. For concrete pattern
audits, inspect `app/big5/input.js`, `app/big5/controller.js`,
`app/big5/session.js`, `app/big5/operations.js`, and
`app/document/tools/brushes.js` plus relevant adjacent tools. These are examples
to audit, not proof that P4 tools are implemented or behavior to reactivate blindly.

Reuse accepted fixed character banks, basic split-colour editing,
selection/clipboard/history, and storage/PNG workflow where evidence supports it.
Audit legacy algorithms before reuse; do not reactivate CP437-specific behavior.
Half-block drawing is research only; IME is optional. ANSI serialization and the
user-reported approximately 7,000-file ANS validation are P6. P5 portability is
required before public release. Rights clearance, Windows/macOS readiness, and BBS
validation remain separate gates.

Local research resources include `app/big5/data/default-config.json` and original
profiles under `.local-corpus/`; preserve originals, do not reacquire completed
research or vendor third-party assets without rights review. The font is not
bundled and its rights are not resolved. P3's reported 716/716 configured result
and other closeout evidence are prior evidence, not a fresh run. Reuse only after
checking source, test, configuration, and resource identities under AGENTS.md's
policy. For needed Electron checks use the tracked `scripts/headless-run.sh` with
the existing valid local configuration and pinned software rendering. Do not run
app tests merely for documentation-only edits.

## Paste-ready kickoff prompt

> Continue P4 planning from `docs/superpowers/plans/2026-10-11-p4a-fresh-session-handoff.md`
> and the P4 delivery slices in `docs/architecture/project-spec.md`. First recheck
> Git status, branch, and HEAD; read AGENTS.md and the linked project/research/closeout
> documents. The user approved only the high-level decomposition, not product design
> or implementation. Briefly inventory gaps across P4, then audit the focused P4a
> scope: character stamping/freehand drawing, foreground/background colour painting,
> and character/colour sampling. Recommend one concrete first interaction for early
> Linux human feedback, describe it plainly, and request design approval before code.
> Split P4a if the audit reveals coupled complexity. Treat gesture, history, API, UI,
> fill, and persistence choices as unsettled until reviewed; audit legacy algorithms
> and avoid CP437 behavior.
> Each slice needs its own tests/review/Linux feedback. Preserve P1–P3 and P5 scope;
> do not repeat evidence acquisition, claim old test results are fresh, stage, commit,
> or push without specific authorization. Follow AGENTS.md's delegation/model rules.
