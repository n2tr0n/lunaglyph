# Draw Blink — approved implementation handoff

Date: 2026-11-10. Repository: `/home/me/repo/moeB5ius`.

**Subsequent execution update:** the user confirmed inline Sol implementation /
independent Sol review in this checkout (`proceed`). Implementation and final
automated verification are recorded in the
[execution ledger](2026-11-10-draw-blink-execution.md). The user subsequently
confirmed scoped Linux Blink desktop checks passed on 2026-11-10; this is
user-reported acceptance, not new automated/platform evidence. Read that ledger
before resuming; the original
pre-implementation observations below are historical, not a request to rebuild.
All changes remain unstaged; no commit or branch change was made. Preserve the
two baseline Fill failures and earlier unreproduced native Right assertion in
the evidence record rather than claiming all tests green.

## Approval and next action

The user selected a separate **Draw-only Blink** slice, received the written spec
and implementation plan and their summary, then replied **“approved.”** Both
documents are approved; implementation has not started. Do not re-ask scope or
spec/plan approval, redesign Half Block, or restart the completed research intake.

Read `AGENTS.md`, freshly inspect Git status/branch/log, then read:

1. [Approved Blink spec](2026-11-10-blink-design.md).
2. [Approved implementation plan](2026-11-10-draw-blink-implementation.md).
3. Its task-scoped architectural/research references, plus AGENTS-required reading.

Only execution method and workspace choice remain unconfirmed. Recommendation
presented: **Sol implements inline in the new session, followed by independent
Sol review**, because schema, history, clipboard and renderer/input lifecycle
boundaries are coupled. Ask one compact confirmation of that method and whether
to use the existing checkout or an isolated worktree. Do not infer permission to
create branches, move sessions or discard files. After confirmation, follow the
applicable execution/worktree/TDD skills and execute the approved plan to
completion or a genuine blocker, without asking after each task.

## Accepted scope

- Independent Boolean blink on every physical cell, including either Big5 half;
  FG0–15/BG0–7 remain unchanged, not an iCE/background-bit representation.
- Hidden phase removes only foreground ink; each half retains its own background.
- Visible/hidden cadence: 500/500 ms, window-synchronized; ticks do not edit state,
  dirty/history, rerasterize the grid or restart on every artwork publication.
- Draw mode only: left drag applies, right drag removes, physical-cell targeting,
  one Undo per changed stroke. Preserve glyph/bytes/colours/other-half attributes.
- ANSI import adds 5/25/reset with lead-attribute snapshot through inter-byte SGR.
- Preserve flags through colour edits, movement, shaped clipboard, history and
  `.mb5` save/reopen. New glyph placements default false; low-level same-width
  attribute-preserving replacement retains flags.
- Project v2 writes, strict v1 migration; clipboard v3 writes, strict dense-v1 and
  shaped-v2 migration. Recognized bad metadata must not fall back to plain text.
- Fill must preserve flags and unselected pixels in both phases, including helper
  conversions. Preserve accepted nonblinking Fill; no new conversion or bright-to-
  dark fallback belongs here. PNG/previews remain static visible phase.

**Deferred:** shape Blink, genuine ANSI exporter, Half Block, colour Replace.
Their disabled controls remain disabled. The future exporter must support blink;
that requirement is not complete after this Draw slice. Reset/reconstruct colours
for future blink-off output; accepting 25 on input is a deliberate broader policy.
No PTT/PCMan, cross-platform, whole-P5 or release claim.

The user's Half Block approach and exact colour clarification are preserved in
[Half Block deferred-design notes](2026-11-10-half-block-deferred-design-notes.md),
including normal unsplit horizontal/vertical halves, quarter/three-quarter
patterns and localized bright-to-dark substitution. Link that record into the
later Half Block design/plan; do not implement it during Blink or ask the user
to explain the same approach again.

## Preserve accepted work

Preserve Line/Rectangle/Ellipse Split/Right and shape Colorize's whole-owner
targeting, Draw Colorize's distinct Split-OFF physical-cell behavior, exact-byte
Eyedropper readout/two-half sampling/previous-tool return/Fill-plus cursor, Fill,
bar sizing/wrapping, pinned resources and source retention. Blink does not expand
to a whole glyph simply because shape Colorize does. Do not implement standalone
Colorize retirement or unrelated UI/refactoring.

## Fresh Git observations — not assumptions for the next session

Read-only recheck immediately before handoff:

- Branch `p5.1.a`, aligned with local tracking ref `origin/p5.1.a`; no fetch.
- HEAD `41d4f3d` — `Add accepted Line and shape Split colour controls`.
- Prior commits: `37a5a6f` Eyedropper hover/Fill-plus cursor; `760a0a5` handoff command;
  `bc8e505` two-half sampling; `b6ecabd` colourizer cleanup.
- Starting checkout was clean. This session adds the spec, plan, this handoff and
  the later-requested Half Block deferred-design note, all untracked/unstaged.
  No product/test/resource changes or Git writes.
- User manages commits through VS Code. Do not stage/commit/amend/push or alter
  staged user work. Do not assume the user has committed these files since.

## Research provenance

Two new AI-authored reports were pasted by the user, not independently rerun here:

- AAC1.8.1.0: reports shipped-library parser/export/explicit-phase raster and
  direct undo-command evidence of independent half blink, background-only hidden
  halves, 5 on, 25 ignored, reset off. Native temporal timing/gestures untested.
- Original Azure client1.0.0.25102: recovered original paths establish split-byte
  colours, **not implemented blink**. Its recreation's blink/5/25 support was added
  deliberately; it is not a second original-app blink confirmation.

Artifact identities and substantive findings are in the spec. No linked new probe
outputs/CIL/images were supplied or independently inspected locally in this
session. Older local AAC/Azure handoff entry points, full relevant documents and
limits were read via `docs/architecture/aac-azure-handoff-references.md`; avoid
misreading their recreation policies as original Azure blink evidence. No fonts,
tables, artwork or recovered code were copied. Do not reacquire or execute foreign
probes without authorization.

## Verification and known failures

This session made documentation changes only. Checked local Markdown links,
referenced existing core-test paths and whitespace; `git diff --check` passed.
No product tests, RED/GREEN, desktop animation or performance evidence exist yet.

Historical [shape Split execution](2026-11-09-shape-split-execution.md) records two
baseline-reproduced separate fixture failures:

- `test/electron/fill-process-tests.js` / `fill-tests.js:26`: first Fill leaves
  the region unchanged.
- `test/electron/split-drawing-harness.js`: Fill BG0 versus expected4.

These were not rerun here or repaired. The aggregate's historical pass did not
close them. Follow plan Task6 to distinguish baseline results from regressions;
do not weaken assertions or claim all tests green by omitting them.

Use isolated Xvfb via `scripts/headless-run.sh`, never the user's desktop display.
Default wrapper supplies the existing local profile-v1 configuration; explicitly
select shipped `app/big5/data/default-config.json` after the wrapper for its cases.
Preserve software runtime, mapping, UMing face, palette and 10×20 geometry.
Focused checks use `timeout --kill-after=5s 120s bash scripts/headless-run.sh ...`;
`npm run test:big5-all` retains its own 240s per-stage bounds, not a smaller outer
timeout. Record full logs/config/resource identities locally under
`/tmp/opencode/draw-blink/`; no such implementation evidence exists yet. Missing
display/config/resources are prerequisite failures, not product failures or passes.

## Paste-ready kickoff

> In `/home/me/repo/moeB5ius`, read `AGENTS.md` and
> `docs/superpowers/plans/2026-11-10-draw-blink-fresh-session-handoff.md`, then recheck
> Git and preserve existing work. The Draw-only Blink spec and implementation plan
> are approved. Confirm only execution method/workspace, then implement test-first
> with independent review. Preserve accepted tools; no shape Blink, ANSI exporter,
> Half Block or colour Replace in this slice. Do not stage or commit.
