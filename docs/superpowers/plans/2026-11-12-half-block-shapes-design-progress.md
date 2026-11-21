# Half Block shapes — design progress

Status: Written design and separate implementation plan/execution setup approved.
Early artist checkpoint confirmed by user (“works great”); execution resumed after
the overnight pause. Native/authentic checks, independent correction review and
full corrected-state final matrix are complete. The user subsequently reported
“all test ok” for the final six-item Linux checklist; scoped user acceptance is
recorded. See the execution ledger for evidence, known Fill failures and limits.

## Intent and constraints

Design Half Block for Line, Rectangle and Ellipse/circle, building on accepted
Draw-only Half Block without reopening its settled representation/colour rules.
Confirm scope and shape interaction semantics with the user before drafting the
written design. Written-design approval, separate implementation-plan approval,
and execution-method/workspace confirmation are required before product coding.
No staging or commits. Known Fill failures remain outside this follow-up.

## Checklist

- [x] Read AGENTS.md, Half Block execution/spec and required architecture/intake/
  converter references; inspect current shape commands/coordinator/controls/input.
- [x] Recheck Git: clean `p5.1.a`, HEAD `66647a6`, local tracking ref aligned.
  Historical handoffs at `b1dcf4f` are superseded by this observed checkout.
- [x] Confirm intended scope and interaction semantics, one question at a time.
- [x] Assess visual companion need: no concrete visual comparison required so far.
- [x] Compare approaches and recommend one.
- [x] Present design sections and obtain conversational agreement.
- [x] Write and self-review the design; obtain explicit written-design approval.
- [x] Prepare a separate implementation plan only after design approval.
- [x] Obtain plan approval and execution-method/workspace confirmation before coding.

## Confirmed conversational decisions

- Include Line plus both Outline and Filled Rectangle/Ellipse. Filled shapes do
  not authorize changes to the separate flood Fill tool.
- Use 10×10 half-cell coordinates. Held movement replaces the live candidate;
  release commits the final shape as one Undo step. Escape/interruption cancels
  the whole candidate, leaving artwork unchanged rather than retaining Draw-style
  published prefixes. User confirmed both scope and this interaction direction.
- Written design, implementation plan and execution/workspace gates remain open.
- Keep Ellipse centre-out dragging: horizontal/vertical radii use the square
  10×10 grid; equal radii produce a circle. No new Shift constraint.
- Evaluate all current shape targets within each source Big5 pair together,
  independently of target order. A pair either accepts its full target set or
  stays unchanged; safe pairs elsewhere still draw. Preview actual results with
  skips/approximations marked. User selected this recommendation.
- User approved the interaction section: start/end one-half-cell-thick Line;
  opposite-corner Rectangle with one-half-cell outline; centre-out Ellipse;
  Outline/Filled styles; captured left sidebar FG/right sidebar BG; unchanged
  Draw pairing, protected-artwork/Blink and bright approximation rules; remembered
  but inactive glyph/Split/Right/Colorize settings in Half Block mode.
- Recommended architecture presented: reuse representation solving with whole-pair
  shape planning and existing replaceable-preview lifecycle, rather than sequential
  Draw replay or a separate duplicated solver. Detailed architecture was approved below.
- User approved architecture/safety: group complete target sets using gesture-start
  ownership, rebuild every candidate from the gesture-start snapshot, share solving
  without changing Draw stroke semantics, publish only fully rendered current
  previews, wait for final candidate on release and commit once. Stale results cannot
  publish; interruption/cancellation/resource or render failure discards the candidate.
  Entirely skipped/visually unchanged results preserve history/Redo/dirty state.
  Existing storage/clipboard/PNG formats remain unchanged with no preview leakage.
- User approved the final boundaries/verification section and authorized drafting:
  outside-artwork cancellation, centre-out ellipse clipping without recentering,
  click/degenerate geometry, actual-result feedback and final counts, focused/core/
  native/authentic/history/I/O regression coverage, isolated Xvfb and separate
  Linux artist acceptance. Known Fill failures remain separate.
- Written draft: [Half Block shapes design](2026-11-12-half-block-shapes-design.md).
  Self-review complete. After receiving the linked draft and requested summary,
  the user replied “proceed; approved,” approving this written design and
  authorizing preparation of a separate implementation plan. Plan approval and
  execution-method/workspace confirmation remain pending; no product edits.
- Separate [implementation plan](2026-11-12-half-block-shapes-implementation.md)
  written/self-reviewed: five dependent tasks, exact shared interfaces, focused
  RED/GREEN checks, early artist checkpoint and final local/shipped/native matrix.
  Plan approval/execution selection remain pending. Recommended: inline Sol,
  independent resolved Sol/medium review, existing checkout; not yet authorized.

- User subsequently requested the plan summary, received its five stages and
  pending execution setup, then replied “approved.” This approves the plan and
  presented inline Sol/independent Sol-medium review/existing-checkout setup.
  Execution ledger: [progress](2026-11-12-half-block-shapes-execution.md).

- Task1/2 pure contracts implemented/verified; Task3 controls/input/presentation
  implemented with corrected-state checkpoint public1234pass/3 optional skips and
  nine native runs passing. Local/shipped shape controls-only checks are not the
  complete pending shape native/authentic matrix. Await early normal-launch artist
  feedback before Task4 broad integration; independent Sol review remains Task5.

- User supplied early feedback “works great,” then requested an overnight pause.
  This is not final acceptance. Resume from
  [the overnight handoff](2026-11-13-half-block-shapes-resume-handoff.md).

## Initial observations, not approved decisions

- Shape Half Block controls are currently disabled.
- Existing shapes use replaceable endpoint candidates from the gesture-start state,
  with commit on release and cancellation rollback; Draw Half Block instead retains
  safely published prefixes on interruption.
- Rectangle/Ellipse already offer outline and filled styles. Their filled style is
  distinct from the separate flood Fill tool and its known failures.
- No product edits or test runs have been performed in this design session.
