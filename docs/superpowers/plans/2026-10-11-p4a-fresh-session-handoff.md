# P4a Drawing Basics — Fresh-Session Handoff

Date: 2026-10-11

## Subsequent Colorize execution update

The user approved the bounded physical-cell Colorize design and
[implementation plan](2026-10-11-p4a-colorize-implementation.md), then chose the
current `P4a` checkout for execution. Implementation, independent correction and
whole-change review, and all eleven final automated commands are complete. Public
Node: 767 pass/one optional skip; configured: 768/768; original reviewed corpus:
28 exact supported renders/three exclusions. Consult the
[execution ledger](2026-10-11-p4a-colorize-execution.md) for current evidence;
do not restart brainstorming or repeat plan/workspace approval. Colorize uses
independent FG/BG toggles, FG-only by default, with exact physical-half attribute
painting and one Undo per stroke. No eyedropper, shapes or larger brushes were
added. The user subsequently reported scoped Linux Colorize acceptance on
2026-10-11 (“all tests passed”), in response to the requested desktop checks.
This is user-reported acceptance, not screenshots or independent per-case/native
evidence. Eyedropper remains unimplemented and needs separate design/authorization;
no P4a completion, Windows/macOS or BBS acceptance is claimed. The older unapproved-colour wording
below is historical and superseded only for this approved slice.

## Subsequent Freehand execution update

The user subsequently approved the overwriting Freehand
[design](2026-10-11-p4a-freehand-design.md),
[implementation plan](2026-10-11-p4a-freehand-implementation.md), mixed Luna/Sol
ownership and Build execution in the current P4a checkout. Implementation,
independent correction review and the refreshed final automated matrix are complete;
the user reported scoped Linux Freehand functional acceptance on 2026-10-11 (“all works
great, whats next?”). This is not per-case attestation or screenshot/native proof. See the
[execution record](2026-10-11-p4a-freehand-execution.md) for current evidence.
The dated audit and pending-design wording below are historical and superseded on
Freehand status by this update; do not redesign or rebuild the accepted scope from them.
Click-Stamp remains spaces-only.
Colour painting and eyedropper remain separately unimplemented/unapproved.
No staging, commits or pushes were performed. Recheck Git before resuming.

## Subsequent Eyedropper execution update

The bounded chat design was approved and Build enabled. The one-shot dropdown returns
to the previous tool after a successful click; Escape cancels. Sampling preserves exact
owner bytes and uses the physical-click half for Typing FG/BG. Brush and legacy character
choices update, while banks, Split controls, context, and history remain unchanged. See
the [execution ledger](2026-10-11-p4a-eyedropper-execution.md). Implementation and
focused tests and the final verification matrix are complete. All 13 sequential
commands exited 0 with hashes independently recomputed; public Node: 771 total, 770
pass/one optional skip; configured: 771/771; Eyedropper default/original UI: 11/10
PASS groups. Independent review passed with no findings. See the [execution
ledger](2026-10-11-p4a-eyedropper-execution.md) and its linked results/identity records
for exact commands, durations, hashes, preserved RED/GREEN evidence and resource
identities. The user reported “it works” after the scoped Linux manual checks. This is
user-reported functional acceptance, not per-case attestation, screenshot evidence, or
independent native-platform proof. Stamp, Freehand, Colorize and Eyedropper now have
scoped Linux user-reported acceptance, completing the remaining scoped P4a drawing
basics; this does not complete all P4, Windows/macOS readiness, or BBS acceptance.
The user also requested a polish-later idea: make the Eyedropper pointer look like an
eyedropper. It is recorded in the P6 backlog only, with no implementation authorized.
Historical missing/unapproved wording elsewhere is superseded only for this eyedropper
slice.

## Accepted direction and status

The user approved a high-level P4 delivery breakdown recorded in the [living
specification](../../architecture/project-spec.md#p4-delivery-slices). A subsequent
bounded first-interaction design was approved in the current chat (details below).
This newer approval was followed by explicit user authorization to build the bounded
click-stamp slice, which is implemented and recorded in the
[execution record](2026-10-11-p4a-click-stamp-execution.md). Automated checks and
independent review are recorded there; the user has since reported scoped Linux
acceptance of the functional click-stamp slice (2026-10-11; see execution record).
This does not complete P4a or P4. P4a is
drawing basics: character stamping/freehand drawing, foreground/background colour
painting, and character/colour sampling (eyedropper). The remaining freehand, colour
painting, and eyedropper interactions are not approved by the click-stamp slice. P4
remains the artist-ready workflow umbrella; P4 is not complete. Each slice needs an appropriately scoped
reviewed design, automated checks, independent review, and Linux artist feedback.
Architectural changes also need a reviewed written implementation plan; bounded
existing-flow work follows AGENTS.md's approved short chat-design workflow.
Do not defer testing to P4f.

The whole-P4 gap inventory and focused source/test audit are complete and recorded
below as historical source/test inspection only. The bounded click-stamp slice is
now implemented; do not assume it is missing, restart the inventory, repeat completed
research, or re-ask for its design/implementation authorization or user acceptance.
The execution record's manual checklist is historical feedback-request context, not
per-check evidence. The subsequent Freehand slice is implemented and its scoped Linux
functional acceptance is user-reported above; its checklist remains request context,
not per-case evidence. Next action is not authorized by this acceptance. The user
prefers immediate raw/core function; optional
behavior refinements may be revisited in P6 polish, with no specific adjustment
requested or authorized now. Remaining P4a interactions and every other slice still
need their own design/authorization; do not extend scope
or assume choices for general brush gestures, stroke history, fill criteria, UI, or
storage.

## Fresh-session context and constraints

Recheck `git status`, branch, and HEAD. The audit baseline was a clean P4a tree at
`d2acf0b`; compared with `8e30530` (`Merge PR16 p3`), only specification/handoff
documentation had changed. The implementation baseline was clean P4a documentation
commit `412b187`. Both are historical baselines, not claims about the current checkout.
Do not assume commits,
merges, or branch changes. Preserve user work. No staging, commits or pushes without
the user's specific authorization. The explicit implementation authorization was
limited to the click-stamp slice. Follow AGENTS.md's delegation/model rules for any
subsequent work.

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

### Approved bounded first P4a interaction (implemented; scoped Linux acceptance reported)

The user approved this narrow first click interaction in chat, then explicitly
authorized “Build proceed.” The slice is implemented; see the
[execution record](2026-10-11-p4a-click-stamp-execution.md) for automated evidence,
review, and the separately recorded user-reported Linux acceptance. The accepted
interaction is:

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

This bounded slice did not add a model, project, or resource change. Its scoped Linux
functional acceptance is reported; it does not complete P4a. Next, design a narrow
freehand interaction building on the accepted stamp behavior. Detailed design and
implementation authorization remain pending; do not infer stroke semantics from the
stamp slice. Colour-paint and eyedropper interactions also need separate design and
authorization. Tests should accompany each approved slice. For future
authentic Electron workflow checks use isolated sequential invocations of
`scripts/headless-run.sh`, pinned configuration, authentic ordinary/split fixtures,
true close/reopen, and PNG verification, followed by independent review. Historical
results remain historical and must not be reported as fresh.

## Paste-ready kickoff prompt

> Continue from the completed gap audit and approved bounded first P4a interaction in
> `docs/superpowers/plans/2026-10-11-p4a-fresh-session-handoff.md`, plus the P4 slices
> in `docs/architecture/project-spec.md`. First recheck Git status, branch, HEAD, and
> relevant source/test changes; read AGENTS.md and applicable project/research/closeout
> documents. Do not restart the completed inventory, repeat completed research, or
> re-ask approval for the recorded stamp-click design or its implementation. That
> bounded slice is implemented and its scoped Linux functional acceptance was reported
> on 2026-10-11; do not re-ask for stamp acceptance or imply full P4a completion. The
> execution record's checklist is historical request context, not per-check evidence.
> Next design a narrow freehand slice building on the accepted stamp, without assuming
> stroke semantics; detailed design and implementation authorization are pending.
> The user's preference is immediate raw/core function; optional behavior refinement
> may be revisited at P6 polish, with no specific change requested or authorized now.
> Keep remaining P4a interactions
> separate and unsettled; audit legacy algorithms and avoid CP437 behavior.
> Each slice needs its own tests/review/Linux feedback. Preserve P1–P3 and P5 scope;
> do not repeat evidence acquisition, claim old test results are fresh, stage, commit,
> or push without specific authorization. Follow AGENTS.md's delegation/model rules.
