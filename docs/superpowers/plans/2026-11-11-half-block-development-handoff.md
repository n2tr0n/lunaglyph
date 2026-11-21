# Half Block — development fresh-session handoff

Date: 2026-11-11. Repository: `/home/me/repo/moeB5ius`.

## Approval and immediate next action

The **written design is approved**: the user requested its summary, received the
scope and normal-release correction, then replied “looks good.” The separate
implementation plan is written/self-reviewed but **not yet approved**. The user
also requested its summary, then asked whether development should start in a new
session. That question does not approve the plan or execution setup.

After reading this handoff and rechecking Git, confirm only:

1. Approval of the [implementation plan](2026-11-11-half-block-implementation.md).
2. Execution method/workspace. Presented recommendation: **inline Sol implementation
   with independent resolved Sol/medium review, in the existing checkout**.

Do not ask the user to repeat the artist approach, colour rule or approved design
decisions. Do not redesign from historical deferred notes. No product edits before
those remaining gates. Once approved, use the applicable execution/TDD/verification
skills and continue to completion or a genuine blocker without per-task permission
prompts. Resolve actual model IDs/variants before any dispatch; keep coupled
resolver/lifecycle/history/integration work with Sol. No Git writes authorized.

## Essential reading

Read `AGENTS.md`, then:

- [Approved Half Block spec](2026-11-11-half-block-design.md) — owns current semantics.
- [Implementation plan](2026-11-11-half-block-implementation.md) — five tasks,
  exact interfaces/files/tests and final matrix; approval still pending.
- [Conversation progress/approval record](2026-11-11-half-block-design-progress.md).
- [Probe findings and refined evidence](2026-11-11-half-block-design-probe.md).
- [Original preserved artist approach](2026-11-10-half-block-deferred-design-notes.md)
  — historical input, not a competing implementation contract.
- Completed [Draw Blink](2026-11-10-draw-blink-execution.md) and
  [Shape Blink](2026-11-10-shape-blink-execution.md) outcomes and the approved
  [Blink spec](2026-11-10-blink-design.md). Both have scoped Linux acceptance.

Follow AGENTS-required architecture/intake/converter reading as applicable. The
design session completed it; that does not bypass fresh-session required reading.
No font, clipping or geometry changes are approved; such a proposal would trigger
additional full task-scoped supplied-reference reading and scope review.

## Settled outcome

- Draw only; one10×10 physical half-cell tip. Left paints sidebar FG; right paints
  sidebar BG. Remember but deactivate glyph/Split/Right/Colorize-channel choices.
- Use supported shared two-cell Big5 rectangular blocks, not CP437 or a pixel
  layer. Preserve existing block pairs; pair independent spaces on fixed0–1,2–3,
  etc. Never consume text, shift pairs, wrap rows or adjust inward at odd edges.
- Preserve protected pixels in **both** Blink phases and retain physical-cell
  Blink flags. Unrepresentable attempts leave the pair unchanged while safe work
  continues. Text/triangles/font-rendered marks are protected even if invisible.
- Exact output wins. Only requested bright areas needing unavailable BG may use
  their corresponding dark index. Newly painted quarters are uniform; do not
  fragment a tip into thin stripes. Gray8→black0 is explicitly approved.
- Remember successful requested colours within the held stroke: earlier dark
  approximations can become bright when later accepted targets permit it. Previous
  strokes stay protected. A refused new target retains earlier accepted work.
- An invisible result changes no document bytes/attributes/history/Redo/dirty state;
  it still has feedback and transient same-stroke intent. Never serialize intent.
- One changed stroke is one exact full-context Undo/Redo. Normal release captures
  the final valid target, closes admission and drains already captured work so quick
  clicks are reliable. **Interruptions** discard unpublished work, keeping the safe
  prefix; expected post-release capture loss is not interruption. Late events cannot
  add work or revive a retired gesture. This normal-release distinction explicitly
  supersedes the earlier blanket “discard unpublished on release” chat wording.
- Actual visible-phase pair preview,10×10 target marker, amber approximation/red
  refusal plus readable status. View-only overlays never enter I/O or supersede an
  artwork render revision. Preserve Blink cadence.
- Reuse project v2, clipboard v3 and artwork-only static visible PNG. No new
  formats/resources/preferences. Colour Replace, ANSI export, shape Half Block,
  larger brushes, iCE, IME and broader platform/BBS/release work stay out of scope.

## Git and preserved work

Last read-only check: branch `p5.1.a`, HEAD
`b1dcf4f52a8de85565bf7036b6c7f076d18126a9`, tracking ref shown aligned; no fetch.
Previous commits: `cafa72d` Draw Blink, `41d4f3d` shape Split, `37a5a6f` Eyedropper
hover/Fill-plus cursor. Initial checkout was clean. This session added only the
five Half Block design/plan/report/progress/handoff Markdown files under this
directory, all unstaged/untracked at handoff. No product/test/dependency/resource
changes or staging/commit/branch/worktree actions. Recheck status/branch/log; do not
assume these files were subsequently committed or discard other user work.

## Probe evidence and limits

Throwaway scripts/artifacts/logs:
`/tmp/opencode/half-block-design-probe/`; initial counterexamples and original
source identities are preserved in `initial-v1/`. Current root sheets reflect the
approved refinements. These local resources may be ephemeral; the repository
report preserves their conclusions and limits. Recreate only a necessary probe
if absent; do not claim missing logs were inspected or reuse unbound evidence.

- Refined `verification-results-refined.json`: three commands exit0;16,384
  analytical classifications across shipped/local profiles and92 local/93 shipped
  native visible/hidden/decoded PNG cases. Pure tests additionally cover intent,
  no-op, repeated visits and refusal preserving a successful prefix.
- `reconciliation-refined.json`: all82 captured production/config/font identities
  remained unchanged; exact script/sheet/result/log hashes are retained locally.
- Probe startup corrections are documented, not hidden: absolute Electron package
  import caused the initial timeout; candidate filtering initially selected a
  shipped-only glyph for the local subset. Both were scratch-harness defects;
  production validation/resources were correct and unchanged.
- Neither probe implements production gestures, session queues, history, close/
  reopen or authentic workflows. No Half Block product RED/GREEN, production
  acceptance, native compositor, platform or BBS proof exists yet. The user
  approved the stated semantic refinements, not the complete generated sheet.
- Documentation links/whitespace and existing test-reference checks passed. No
  product suite was rerun for the documentation-only plan preparation.

Useful exact glyph evidence: `▄` A265 is lower10 rows; `█` A269 gives exact
per-cell vertical halves. `▌` A26D is8 pixels wide and absent from the original
local subset; `▋` A26E is11 pixels wide. Do not “fix” these converter masks. Actual
pinned palette14/6 is cyan/dark cyan; yellow is11/3. Earlier assistant “yellow14”
was a naming mistake, not permission to change the palette.

## Execution resources and verification

Mandatory local configuration:
`.local-corpus/moebius-experiment/profile-v1/config.json` (wrapper default).
Shipped override: `app/big5/data/default-config.json`, explicitly **after** wrapper.
Both use unchanged UMing CN face0, font SHA256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`,
`converter-shapes-v1`, baseline17,10×20 cells and pinned palette/software runtime.
Shipped mapping:
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`;
local subset:
`d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`.

Use `timeout --kill-after=5s 120s bash scripts/headless-run.sh <runner> <harness>`
for focused native checks; aggregate retains240s per stage, no shorter outer
timeout. Automated Electron must never use the user's desktop. Preserve exact
commands/resources/logs/identities under `/tmp/opencode/half-block/` when execution
is approved. The plan distinguishes direct-Electron harnesses from Node process
drivers; launching those drivers under Electron previously caused parent-process
timeouts, not product passes/failures. Do not repeat that invocation error.

Fresh execution baseline and final matrix must retain the two known separate Fill
failures (`fill-process-tests.js` and `split-drawing-harness.js`), historical
unreproduced native Right assertion and original-local B5-0022 mapping exclusion.
Do not relax caps/timeouts, silently fix unrelated failures or claim all-tests-green.
Use authentic originals read-only through existing manifest-confined helpers.

## Paste-ready kickoff

> In `/home/me/repo/moeB5ius`, read `AGENTS.md` and
> `docs/superpowers/plans/2026-11-11-half-block-development-handoff.md`, then recheck
> Git status/branch/log and preserve existing work. Half Block's written design is
> approved, including normal-release draining versus interrupted safe prefixes.
> The implementation plan is written but still needs approval, as does the proposed
> inline Sol/independent Sol review execution in the existing checkout. Confirm only
> those remaining gates before coding; do not reopen settled artist/colour decisions.
> Keep colour Replace, shape Half Block and ANSI export out of scope. Do not stage
> or commit.
