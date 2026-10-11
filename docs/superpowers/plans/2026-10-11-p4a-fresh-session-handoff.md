# P4a Drawing Basics — Fresh-Session Handoff

Date: 2026-10-11

## Accepted direction and status

The user approved a high-level P4 delivery breakdown recorded in the [living
specification](../../architecture/project-spec.md#p4-delivery-slices). A subsequent
bounded first-interaction design was approved in the current chat (details below).
This newer approval is not implementation authorization, implementation, test proof,
or artist acceptance. P4a is
drawing basics: character stamping/freehand drawing, foreground/background colour
painting, and character/colour sampling (eyedropper). Beyond the narrow design below,
tool semantics, UI, APIs, persistence, and implementation remain unapproved. P4 remains the artist-ready
workflow umbrella; P4 is not complete. Each slice needs an appropriately scoped
reviewed design, automated checks, independent review, and Linux artist feedback.
Architectural changes also need a reviewed written implementation plan; bounded
existing-flow work follows AGENTS.md's approved short chat-design workflow.
Do not defer testing to P4f.

The whole-P4 gap inventory and focused source/test audit are complete and recorded
below. A fresh session should read that existing audit, recheck relevant source,
tests, and project changes, and continue from the approved bounded first P4a slice.
Do not restart the inventory, repeat completed research, or re-ask for that first
interaction's approval. Remaining P4a semantics and every other slice still need
their own design; do not extend scope or assume choices for general brush gestures,
stroke history, fill criteria, UI, or storage.

## Fresh-session context and constraints

Recheck `git status`, branch, and HEAD. The audit baseline was a clean P4a tree at
`d2acf0b`; compared with `8e30530` (`Merge PR16 p3`), only specification/handoff
documentation had changed. This is a historical baseline, not a claim about the
current checkout. Do not assume commits,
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

## Completed P4 gap audit (source/test inspection only)

This inventory is authoritative kickoff context. It records code and test inspection,
not tests run, fresh passing evidence, a claim of complete behavior, or artist
acceptance. No tests were run for the audit.

### P4a — Drawing basics

- Existing: exact-byte bank typing and button stamping into spaces; same-width
  replacement; single-unit whole/half colour editing and history.
- Missing: pointer stamp/freehand drawing, colour-paint strokes, and explicit
  character-plus-colour eyedropper sampling.
- `app/document/tools/brushes.js` grid-line interpolation is only a candidate pattern,
  not evidence of a validated Big5 brush. Raw `doc.change_data` and single-cell
  `block.code` assumptions are unsafe for DBCS operations. `sample.js` samples colours
  only, not encoded character identity. Big5-input drags currently select, with the
  previously accepted fallback; do not relabel this as drawing.
- History currently records individual operations. A live stroke that is one Undo
  needs separately approved grouping/lifecycle design.

### P4b–P4f

- **P4b shapes:** legacy geometry exists, but there are no active Big5 shape tools.
- **P4c fill:** legacy fill exists, but safe region and boundary contracts are missing.
- **P4d split colour:** independent half attributes and basic split controls are
  accepted/exist; convenient drawing creation is missing.
- **P4e personal banks:** fixed banks exist; custom banks and favourites do not.
- **P4f workflow acceptance:** accepted selection/clipboard and save/reopen/PNG checks
  exist; combined drawing validation and published tested repertoire/rendering limits
  remain pending.

Do not reactivate CP437 shade/half-block or blink behavior. Existing coverage inspected
in `test/big5/{operations,session,session-editing,edit-row}.test.js` and
`test/electron/{editing-tests,character-bank-authentic-tests}.js` addresses aliases,
attributes, boundaries, Undo, render atomicity, storage, and PNG; it is not brush or
eyedropper proof.

### Approved bounded first P4a interaction (design only)

The user approved this narrow first click interaction in the current chat:

- Keep default Select/Text unchanged. Add opt-in Stamp; the bank chooser selects the
  visible stamp character. Current Typing fg/bg applies uniformly to both halves;
  sampled split-colour controls remain separate.
- Preserve accepted glyph-click/F-key typing. A click on the physical grid stamps
  only into consecutive spaces, including coloured spaces. ASCII occupies one cell;
  Big5 occupies two. Occupied targets or insufficient room are refused visibly, with
  no snapping, wrapping, or partial edits.
- One successful changed click is one complete-context Undo. Holding/dragging does
  not repeat stamps. Stamp is unavailable during rectangle/preview/chooser,
  composition quarantine/blocked, closed, or replacement states. Failures leave
  artwork, context, and history unchanged.

This approval is not implementation, automated verification, or artist acceptance.
Do not add a model, project, or resource change. Start with the smallest click slice,
then seek early Linux artist feedback before separately designing freehand, colour
paint, and eyedropper interactions. Tests should accompany each approved slice. For
future authentic Electron workflow checks use isolated sequential invocations of
`scripts/headless-run.sh`, pinned configuration, authentic ordinary/split fixtures,
true close/reopen, and PNG verification, followed by independent review. Historical
results remain historical and must not be reported as fresh.

## Paste-ready kickoff prompt

> Continue from the completed gap audit and approved bounded first P4a interaction in
> `docs/superpowers/plans/2026-10-11-p4a-fresh-session-handoff.md`, plus the P4 slices
> in `docs/architecture/project-spec.md`. First recheck Git status, branch, HEAD, and
> relevant source/test changes; read AGENTS.md and applicable project/research/closeout
> documents. Do not restart the completed inventory, repeat completed research, or
> re-ask approval for the recorded stamp-click design. That approval is design only,
> not implementation, test evidence, or artist acceptance. Continue only the approved
> narrow click slice under the existing workflow; obtain any needed implementation
> authorization through the supervising session. Keep remaining P4a interactions
> separate and unsettled; audit legacy algorithms and avoid CP437 behavior.
> Each slice needs its own tests/review/Linux feedback. Preserve P1–P3 and P5 scope;
> do not repeat evidence acquisition, claim old test results are fresh, stage, commit,
> or push without specific authorization. Follow AGENTS.md's delegation/model rules.
