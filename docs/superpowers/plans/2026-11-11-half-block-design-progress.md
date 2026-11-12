# Half Block — design progress

Status: research and conversation checklist only; **not an approved design or
implementation plan**. No product coding authorized. Date: 2026-11-11.

## Intent and constraints

Continue the artist's approach in
[preserved notes](2026-11-10-half-block-deferred-design-notes.md): shared two-cell
Big5 block identities with independent left/right colours, including ordinary
unsplit halves and quarter/three-quarter appearances. Keep requested bright FG;
use its dark counterpart only where the chosen pattern requires unavailable
bright BG. No blanket darkening, iCE, CP437 or image-paint layer. Partial approvals
are recorded below; probe-discovered refinements and the written-design/plan
gates remain open. Colour Replace and ANSI export are outside this slice.

## Checklist and approval gates

- [x] Read AGENTS and deferred notes; recheck Git branch/status/log.
- [x] Read required project/architecture, PNG-first, intake and converter context;
  inspect completed Draw/Shape Blink specs, outcomes and relevant current code.
- [x] Inspect active-profile byte identities and unchanged geometric masks.
- [x] Resolve initial artist gestures through concrete examples.
- [x] Resolve initial pairing, edges, eligibility, colour and preservation policy.
- [x] Compare direct painting versus pattern stamping and obtain section feedback.
- [x] Obtain approval for the throwaway analytical/native example probe.
- [x] Run the probe; record evidence, invocation corrections and remaining questions.
- [ ] Resolve probe-discovered refinements and obtain artist example feedback.
- [x] Write and self-review the design, surfacing the normal-release correction.
- [x] Obtain explicit written-design approval, including that correction.
- [x] Use writing-plans to create and self-review the separate implementation plan.
- [ ] Obtain implementation-plan approval and execution-method/workspace choice.
- [ ] Only after those gates: implement and verify the approved scope.

No stage, commit, branch/worktree change or publication is authorized.

## Fresh repository observations

Initial checkout clean, branch `p5.1.a`, HEAD `b1dcf4f` (accepted Shape Blink),
preceded by `cafa72d` (Draw Blink). Tracking ref shown aligned; no fetch performed.
Historical handoffs' statements that work was unstaged are not current Git facts.
This progress note is a new unstaged documentation change.

## Current contract findings

- Cells require `{owner, bytes, fg, bg, blink}`; FG0–15, BG0–7. Two-cell
  ownership stays intact. Document attributes include blink; colour choices do not.
- Blink hidden phase makes each marked physical 10×20 cell its own BG, independently
  of its neighbour. Conversion must consider untouched pixels in **both** phases,
  never whichever phase happens to be displayed.
- New character drawing currently clears blink; low-level same-width replacement
  preserves attributes. Neither rule automatically settles Half Block conversions.
- Draw strokes publish guarded rendered prefixes and produce one Undo; shapes
  instead replace held candidates and commit on release. Gesture reuse must be an
  explicit design choice, not an assumption that these lifecycles are identical.
- Project v2 and clipboard v3 preserve blink with strict legacy migration. PNG is
  artwork-only static visible phase. No new storage format is currently proposed.
- Draw and Shape Blink have user-reported scoped Linux acceptance. Their ledgers
  retain two separate baseline Fill fixture failures; no new test matrix or
  all-tests-green claim is made here.

## Read-only repertoire and mask probe

Inspected current `profile.js`, `geometry.js`, `renderer.js`, model, stroke and
Blink planners/coordinator, Draw controls, accepted split-drawing examples and
Fill preservation correction. No geometry, clipping, font or mapping change is
proposed or authorized by this inspection. Any later such change triggers the
task-scoped full supplied-reference reading in the AAC/Azure routing note.

Node inspection of the shipped Ruby-UAO profile and existing local profile-v1:

- `▄` = `A2 65`, exact lower ten rows of a 20×20 footprint in both profiles.
- `█` = `A2 69`, exact full footprint in both profiles. Independent foregrounds
  give an exact left/right 10×20 colour division without relying on `▌`.
- Shipped `▌` = `A2 6D` covers x0–7, **not** x0–9; absent from local profile-v1.
- `▋` = `A2 6E` covers x0–10, **not** x0–9, in both profiles.
- Lower blocks `A2 62`–`A2 69` have heights 3,5,8,10,13,15,18,20 pixels.
- Left blocks `A2 6A`–`A2 70` have widths 1,3,6,8,11,13,16 pixels; the
  8-pixel entry is absent from local profile-v1. Inclusive edges are intentional
  existing converter geometry, not a defect to repair in this slice.
- No mapped `▀`, `▐` or Unicode quadrant-block characters were found in either
  inspected profile. Mapped `▓`, `▔`, `▕` are not geometric masks in this renderer
  (`▓` is also absent from local profile-v1); names do not prove useful coverage.

A read-only analytical Node probe compared every pixel: all **16 binary 2×2
patterns** are exactly expressible using `▄` and per-half FG/BG when the two
colours are BG-representable. This includes opposite diagonal quarters; it is
new analytical evidence, not a reinterpretation of the artist's earlier “two
quarters” phrase. It does not establish arbitrary multicolour representability.

A second enumeration restricted to `▄`/`█`, black and requested yellow14 with
allowed local substitution6 confirms that some patterns require localized dark
pixels. It is not a search over every supported glyph or an approved candidate
selection algorithm. Native renderer/prototype, gesture, history and I/O
validation remain pending. No Half Block product tests were added or run.

## Next conversation

Review the [implementation plan](2026-11-11-half-block-implementation.md), then
choose execution method/workspace. The [written spec](2026-11-11-half-block-design.md)
is approved, including the normal-release exception. Product coding remains gated.
The user asked about starting development in a fresh session; use the
[development handoff](2026-11-11-half-block-development-handoff.md). That question
does not itself approve the plan or execution setup.

## Conversation decisions — partial design approval

The user replied “as you recommend” to each of these concrete recommendations:

1. Direct 10×10 physical half-cell painting, not selectable-pattern stamping.
   The tool chooses encoded block representations; untargeted artwork is preserved
   or the target is refused when preservation is impossible. Localized bright-BG
   approximation remains as recorded in the original notes.
2. Keep existing supported two-cell block pairs. For blank-space creation, use
   fixed zero-based column pairs 0–1, 2–3, etc.; preserve the untargeted partner's
   appearance. Never wrap pairs across rows or consume neighbouring text. A blank
   target whose required partner is `A` is skipped with feedback, as is an
   isolated final column.

These approve only the decisions actually presented, not a complete written spec,
implementation plan or product coding. Later decisions below supersede earlier
open-question wording for their specific topics.

3. Colour gestures approved by “as you recommend”: left drag paints sidebar FG;
   right drag paints sidebar BG (not restoration of a remembered previous colour).
   Undo provides restoration. Split/Right settings remain remembered but inactive;
   Half Block chooses representation attributes. Example: FG14/BG4 paints yellow
   on left drag, using6 only where bright BG is unavoidable, and blue4 on right
   drag. This does not settle candidate minimization, gray/black or feedback UI.

4. Preservation policy approved by “as you recommend”: preserve untargeted colours
   and pixels, including the partner cell, in both visible and hidden Blink phases;
   retain physical-cell Blink flags. If no representation can do so, skip the whole
   affected pair and continue other safe targets. The approved example changes a
   blue-top/red-bottom cell's bottom to green without changing its blue top.
   Conversions that would damage untouched hidden-phase areas are refused too.
   Bright-to-dark approximation is confined to painted areas, never preserved art.

5. Gray8 follows the same localized approximation rule, approved by “as you
   recommend”: retain8 in FG where expressible; use black0 only where bright BG is
   unavoidable. On black artwork an approximated portion can disappear. The preview
   must clearly identify the approximation before painting. Exact indication and
   candidate-selection policy remain to be specified.

6. User explicitly approved the first-slice scope (“yes”): Draw only, one 10×10
   tip, continuous drag interpolation on that grid, actual-result footprint preview
   identifying approximated/refused targets, one Undo per changed stroke and
   idempotent repeat visits. Larger brushes and Line/Rectangle/Ellipse Half Block
   are deferred, not implicitly approved follow-ups.

7. User explicitly approved conversion/refusal policy (“yes”): prefer exact output,
   otherwise minimize only painted pixels needing permitted dark substitution;
   prefer original bytes when equally accurate. Only spaces and supported
   rectangular block glyphs are conversion candidates, not text or triangles.
   Validate actual masks and both phases. A refused later attempt leaves earlier
   successful painting in the same stroke intact; it makes no change to that
   attempted pair. Undo restores the whole stroke. This clarifies “whole affected
   pair” as atomicity of the attempted edit, not rollback of earlier safe edits.

8. User explicitly approved a throwaway validation probe (“yes”): unchanged
   mappings/masks/renderer; analytical patterns, mixed colours, approximation,
   pairing/edges, preservation in both Blink phases and a native-rendered example
   sheet. No Half Block controls or product implementation. Probe outputs and
   limits are recorded separately; their existence is not artist acceptance.

9. After reviewing the first probe finding, the user approved retained same-stroke
   colour intent (“sounds good”): successful targets retain their requested colour
   within the stroke, so earlier dark approximations can become exact bright areas
   when later successful targets permit it. Previous strokes remain protected; a
   refused new target retains earlier successful painting. This approves that
   refinement only, not the remaining findings, sheet acceptance or written spec.

10. The user approved uniform painted quarters (“sounds good”): every newly painted
    10×10 area must be entirely the requested colour or its permitted dark
    counterpart. Minimize substitution among those clean-quarter results, not
    narrow bright/dark fragments within a tip. Untargeted existing partial artwork
    remains pixel-exact and is not rounded to the quarter grid. This addresses
    probe row15 without authorizing any mask/geometry change.

11. The user approved invisible-result no-op handling (“sounds good”): when the
    accepted approximation changes no pixels in either phase, preserve bytes,
    attributes, Undo/Redo and dirty state, while still showing approximation
    feedback. Retain the requested colour transiently within that held stroke so
    a later successful target can make it representable. This is requested intent,
    not a hidden document edit or persisted project metadata.

12. User approved Draw-style safe-prefix lifecycle (“yes”): publish safe painting
    during the drag; release, Escape, tool change or focus loss ends the stroke
    while keeping successfully published work. One Undo restores the entire
    changed stroke. Unpublished work is discarded on termination and late events
    cannot resume or commit the ended gesture. Do not inherit shape cancellation
    semantics that roll back a held candidate.

13. User approved the remaining preview/architecture/delivery direction and writing
    the spec (“looks good”): actual visible pair preview/10×10 target indication,
    amber approximation/red refusal plus readable status, overlays excluded from
    I/O, remembered inactive glyph/Split/Right/channel settings, pure resolver plus
    dedicated intent/history coordinator, existing v2/v3/static-PNG contracts,
    core/trusted-input/authentic workflows and separate Linux artist acceptance.
    That authorizes drafting, not approval of the written document or coding.

14. **Pending explicit written approval:** self-review found that literal discard
    of all unpublished work at normal release could lose quick clicks and final
    admitted tips. The written draft explicitly proposes a normal-release drain
    of already admitted work, while interruptions still discard unpublished work
    and keep the safe prefix. No late event can admit more work. This is a surfaced
    proposed correction to decision12, not an assumed user-approved override.

15. **Written-spec approval received:** after the draft was linked, the user asked
    for a summary, received its scope and the normal-release correction, then
    replied “looks good.” This approves the summarized written spec and supersedes
    decision14's pending status. It permits writing the separate implementation
    plan only; product coding and execution-method/workspace selection remain
    unapproved.

Refined probe verification after decisions9–11: all three commands exit0;
16,384 analytical classifications and92 local/93 shipped native pixel/PNG cases.
Same-stroke intent, clean quarters, invisible no-op, repeat visits and safe-prefix
refusal checks pass in throwaway code only. Both initial and refined source/log/
sheet identities are retained; all82 captured production/config/font identities
remain unchanged. See the report and `reconciliation-refined.json` locally.

Correction to earlier conversational examples: the pinned palette's14/6 pair is
cyan/dark cyan, not yellow. Yellow is11/dark yellow3. The approved semantic rule
is corresponding-dark substitution (index minus8), not a palette change. Original
deferred notes remain intact; this corrects the assistant's colour names only.

Process note: writing-plans was invoked prematurely after probe approval; no
implementation plan was written or authorized at that checkpoint. Decision15
subsequently completed written-design approval; writing-plans was then invoked
again at the correct gate to produce the separate reviewable plan.
