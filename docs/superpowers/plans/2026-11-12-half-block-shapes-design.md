# Half Block — Line, Rectangle and Ellipse design

Date: 2026-11-12.

Status: **User-approved written design — 2026-11-12.** After this document was
linked and summarized, the user replied “proceed; approved.” This approves the
written design and authorizes preparing the separate implementation plan, not
product implementation. Obtain implementation-plan approval and execution-method/
workspace confirmation before coding.
No staging, commits, branch/worktree changes or publication are authorized.

## 1. Intent, scope and authority

Extend accepted Draw Half Block painting to **Line**, **Outline/Filled Rectangle**
and **Outline/Filled Ellipse**, allowing artists to construct shapes on the same
10×10 half-cell grid without choosing encoded block characters. Circle is an
equal-radius ellipse, not a new tool or modifier mode.

This design supplements the accepted
[Draw Half Block design](2026-11-11-half-block-design.md) and its
[execution/acceptance record](2026-11-11-half-block-execution.md). Preserve their
representation, source-pair eligibility, exact-byte preference, colour approximation,
both-phase protection and resource rules. Shape interaction deliberately differs:
replaceable held candidates, commit on release and whole-candidate cancellation,
not Draw's retained published prefixes or sequential first-visit intent.

User-confirmed conversational decisions are recorded in the
[design progress](2026-11-12-half-block-shapes-design-progress.md).
AGENTS.md, the living project specification, Big5 architecture research, PNG-first
handoff, completed corpus intake and converter research were read. Historical
research does not override accepted current contracts.

Fresh Git inspection found clean `p5.1.a`, HEAD `66647a6` (`Add accepted Draw Half
Block painting`), aligned with the local tracking ref without fetching. Older
handoffs describing uncommitted Draw work at `b1dcf4f` are historical. This session
adds only design documentation; no product tests or new automated product evidence
are claimed.

### Exclusions

No flood Fill fix, colour Replace, larger brushes, new Shift constraint, CP437,
raster-paint layer, arbitrary Unicode substitution, bright backgrounds/iCE,
renderer-mask/font/mapping/geometry changes, new storage versions, persistent
preferences, ANSI export, IME, cross-platform or BBS compatibility work. Outline/
Filled styles are not the separate flood Fill tool. The two known Fill fixture
failures remain explicitly outstanding. No release/publication approval follows.

## 2. Approaches and selected direction

1. **Selected: shared representation solving with whole-pair shape planning.**
   Generate shape targets, group complete target sets by source pair, solve once
   per pair, then use replaceable shape previews. This preserves common colour/
   protection rules while eliminating target-order dependence.
2. **Not selected: replay targets through Draw's sequential planner.** Earlier
   refusals can depend on visit order and intermediate representability. That is
   accepted for Draw gestures, not the intended semantics of a complete shape.
3. **Not selected: a separate representation solver.** It would duplicate subtle
   geometry, Blink and approximation rules and risk divergence.

Share narrowly scoped pure solving logic; do not refactor unrelated drawing modes
or alter Draw's established per-target admission/refusal semantics.

## 3. Interaction and shape geometry

Half Block becomes a mutually exclusive mode in each existing shape bar. Preserve
current layout, tool-entry memory and existing Outline/Filled controls. Glyph,
Split/Right and Colorize channel settings remain remembered but inactive in this
mode. Blink remains a separate mode, not a Half Block option.

- Left button captures sidebar FG; right button captures sidebar BG as the paint
  colour. Right paints a colour, not an erase/history operation.
- Capture colour, style, tool, button, primary pointer, resources and artwork
  geometry for the gesture. No chord/modifier/opposite button reinterprets it.
- Use physical column `x` and doubled row `hy`: one 10×10 square at native scale.
  This changes interaction resolution, not canonical document geometry or rows.
- **Line:** press at the start, drag to the endpoint; one half-cell thick. Preserve
  the current integer-line stepping/tie convention adapted to the half grid.
- **Rectangle:** press and drag opposite corners. Bounds are inclusive. Outline
  is one half-cell thick; Filled includes every half-cell inside the bounds.
- **Ellipse:** press at the centre, drag to set absolute horizontal/vertical radii.
  Preserve existing centre-out rasterization, symmetry, outward midpoint ties and
  full-shape-before-clipping behavior, adapted to square half cells. Equal radii
  produce a circle. No new Shift-to-circle behavior.
- A click is one target. A zero-width or zero-height shape collapses to its
  corresponding line; outline and filled then have the same coverage.
- Reverse drags use the same bounds/radii conventions, without anchor shifts.
- An in-artwork endpoint may define an ellipse extending beyond the document;
  clip its target set without recentering. Leaving artwork cancels the gesture,
  as existing shapes do. Do not clamp an outside pointer into a valid endpoint.
- Existing rectangular selection/floating-paste admission blocks remain. Never
  silently deselect or reshape a selection to start Half Block.

Use existing trusted primary-pointer/capture protections and guarded mousemove
fallback. Normal release captures its final valid endpoint and closes admission
synchronously; expected post-release capture loss does not cancel completion.

## 4. Whole-pair planning and preservation

Every candidate starts from the immutable gesture-start editor snapshot. Generate
its complete deduplicated in-grid targets, then group them by **source ownership**:

- Eligible existing two-cell rectangular Big5 blocks keep their original pair,
  including odd-origin owners.
- Independently owned ASCII spaces pair only on fixed columns 0–1, 2–3, etc., with
  both positions eligible in that source row. Never borrow text or cross owners,
  shift inward, wrap rows or consume an isolated final column.
- Text, triangles, font-rendered marks, unsupported/malformed content and other
  protected units remain ineligible regardless of apparent colour/invisibility.

For each eligible pair, union **all** the current shape's targeted quarters before
solving. Solve against that source pair's original pixels and attributes, not an
earlier preview or a sequence of accepted subtargets. Deduplication, enumeration
order and internal batching cannot change the result.

Each pair either accepts its complete target set or remains exactly unchanged.
If the complete set is unrepresentable, do not search for a representable subset.
Other pairs may succeed, so a shape can have explicitly reported gaps. Ineligible
targets likewise remain unchanged without blocking safe pairs elsewhere.

Inherit the accepted Draw solver contract:

- Enumerate only the active profile's supported rectangular candidates; preserve
  exact original aliases when equally accurate. Require available half/full blocks
  and explain disabled controls when the repertoire/resource gate fails.
- Retain 10×20 cells, `converter-shapes-v1`, existing masks/palette/resources and
  FG0–15/BG0–7 limits. No profile fallback or Unicode reencoding.
- Preserve every untargeted pixel in both visible and hidden Blink phases and
  every physical-cell Blink flag. Eligible helper-space representation may change
  only under the same appearance/flag-preservation rules as Draw.
- Paint each target uniformly in the requested colour; only requested bright
  areas requiring unavailable bright BG may approximate to index minus8, including
  gray8→black0. Do not approximate protected pixels or fragment target squares.
- Rank valid representations by least approximation, original-byte preference,
  fewest attribute changes and ascending encoded bytes, as in Draw.
- If a successful result changes neither phase's pixels for a pair, retain that
  pair's exact original bytes and attributes. Invisible intent is transient only.

Normalize cursor/unit-selection context only for a changed pair creation, using
the existing accepted rules. Undo restores the exact full original context.

## 5. Candidate lifecycle, history and failures

Held movement replaces the entire candidate. Shrinking/reversing the shape must
restore areas outside the new target set from the gesture-start snapshot, not
leave painted residue, historical refusals or cumulative approximation intent.

Plan/validate/render the complete candidate before exposing it as the current
preview. Never show a mixture of old/new shape batches or commit a partial render.
Version candidate work against endpoint, gesture, source/document epoch, resources,
renderer and tool ownership. After every asynchronous boundary, reject stale work.
If an older preview remains visible while a new one renders, its artwork and
feedback must remain consistently associated with that older candidate; it cannot
be committed as the final endpoint's result.

Normal release waits for the final captured candidate to finish, then commits
one full-context transaction if changed. Quick clicks/final release tips must not
be lost to pending rendering. No later movement extends a released gesture.
Undo/Redo restore exact snapshots, not a rerun of representation solving. Entirely
skipped or visually unchanged candidates preserve Redo, dirty/checkpoint state and
cursor/selection context, with no history transaction.

Escape, tool/mode/style/colour change, chooser/modal entry, focus loss, unexpected
capture loss, leaving artwork, geometry change or document/resource retirement
cancel the whole candidate synchronously. Late work cannot resurrect it, including
after restoring the same controls/resources. Cancellation during release completion
also prevents the pending commit. Never retain Draw-style safe prefixes.

Undo, Save/Save As, PNG, selection operations and file/lifecycle actions stop held
input and discard its uncommitted candidate before operating on committed artwork.
Ordered non-destructive commands arriving after normal release wait for final
completion; document/resource replacement can retire it instead. Canceled dialogs
or close prompts never resume a canceled gesture. Existing save-failure contracts
remain unchanged.

Ordinary pair refusal is feedback, not a fatal render/resource error. Validation,
resource or render failure cancels the whole candidate with explicit feedback;
committed artwork/history remain unchanged. Retain the existing blocked-resource
recovery path and never save/export unrendered preview state.

## 6. Preview, controls and feedback

Show actual resolved visible-phase artwork for the whole held candidate, not an
idealized outline that hides representation gaps. Use a half-cell target marker
when idle; any idle single-tip pair preview must use the same complete-singleton
decision as an equivalent click. During dragging, feedback describes the current
shape candidate, not an independent Draw stroke.

Mark approximated target quarters in amber and skipped target quarters in red,
with readable/accessibility status describing requested→actual colours, counts
and safe refusal reasons. Do not rely on colour alone, especially gray→black.
Count distinct target quarters: all targets in a refused pair count as skipped;
only actually approximated quarters of successful pairs count as approximated.
Replace counts with each candidate; do not accumulate obsolete preview warnings.
Emit one final completion summary, not notifications for each target. Canceled
previews must not be reported as completed edits.

Keep overlays view-only, event-transparent and layout-neutral. Bound pending
preview work and invalidate it on movement/ownership/resource changes and disposal.
Actual-result previews must not supersede artwork renderer revisions or reset
Blink cadence. Preview/feedback work must participate in the relevant idle contract.
No preview pixels, markers, transient intents or diagnostics enter artwork state,
project data, clipboard, history payloads or PNG.

## 7. Architecture boundaries, limits and existing I/O

- **Pure geometry:** bounded half-grid Line/Rectangle/Ellipse target generation,
  independently testable; do not relax ordinary shape geometry validation to
  accommodate doubled rows.
- **Pure representation planning:** shared pair eligibility/solving with separate
  whole-pair shape aggregation. Preserve the existing Draw planner API/behavior.
- **Shape session coordination:** integrate the new mode with replaceable-candidate
  ordering, render-before-publication, ownership/cancellation and history.
- **Input/presentation:** strict local commands, half-grid hit testing, captured
  both-button colours, controls and actual-result feedback. Reject proxies,
  accessors, extra fields and malformed data without untrusted property traversal;
  retain no mutable caller-owned command records.

Maximum document size remains 80×300 physical cells / 80×600 half-cell positions
(48,000 distinct in-grid targets). Keep public command/target batches bounded at
128 where batching applies. Pair aggregation must complete before solving even
when one pair's targets straddle batch boundaries. Retain current resource caps;
do not allocate unbounded endpoint queues or render a whole image per pair.
The implementation plan must specify bounded ellipse scratch storage, coalescing
and exact interfaces without weakening existing validation or timeout limits.

Output remains ordinary canonical Big5 ownership, exact bytes, attributes and
Blink. Reuse project v2/strict legacy reads, clipboard v3 and whole-unit shaped
clipping/Move rules. Save/reopen restores editable state and rendering identity;
continued editing starts from the reopened canonical artwork, not inferred intent.
PNG stays artwork-only static visible phase, regardless of the editor's display
phase when export begins. No format/resource/dependency change is needed.

## 8. Verification and artist acceptance requirements

The separate implementation plan must name exact files/interfaces, commands,
ownership and resource configurations. Required coverage includes:

- Pure geometry: both directions/octants, ties, outline/filled, degenerate shapes,
  centre-out circles/ellipses, clipping without recentering, maximum grid and zoomed
  half-grid hit testing. Preserve ordinary shape output outside the new mode.
- Whole-pair results: all quarter masks, target permutations/duplicates and batching
  boundaries; complete-set refusal despite a representable subset; cases where
  solving together succeeds despite a refused intermediate sequential target.
- Both active profiles, actual repertoire/aliases, both captured button colours,
  exact/bright/gray/no-op output, odd owners, fixed-space pairing/edges, protected
  content, unused attributes and literal visible/hidden Blink preservation.
- Candidate shrink/reverse/replacement from the original snapshot; actual-preview/
  final-output equality, refusal/approximation counts and no overlay leakage.
- Trusted production input and delayed real-render races: quick click, final endpoint,
  coalesced moves, both buttons, guarded mouse fallback, expected/unexpected capture
  loss, every interruption path, released versus held Save/Undo, canceled dialogs/
  close, successful disposal, resource recovery and no stale publication.
- Exact full-context Undo/Redo; no-op/refusal retaining Redo/dirty/checkpoints;
  canceled candidate restoring the unchanged committed view/context.
- Authentic read-only originals plus authored shape strips: all three tools/styles,
  revision, shaped clipboard/clipped overlapping Move, true save/Close/reopen,
  continued Half Block drawing and static PNG begun in either Blink phase. Preserve
  original hashes and configuration-specific B5-0022 exclusions; no new frozen
  pixel-baseline approval is implied.
- Public core, configured aggregate and affected native checks for Draw Half Block,
  existing shape character/Colorize/Split/Blink modes, bars, Eyedropper, Fill and I/O.
  Run the two known separate Fill failures and compare baseline/final signatures;
  do not omit them or claim all-tests-green.
- Keep exact commands, source/test/config/resource identities and full logs locally.
  Use isolated authenticated Xvfb through `scripts/headless-run.sh`, pinned software
  rendering, explicit local/shipped configurations, existing focused120s bounds
  and aggregate240s per-stage limits. No desktop automation or timeout relaxation.
- Independent Sol integration review under AGENTS model-resolution rules; scoped
  Linux artist feedback on concrete shape interactions early in approved execution,
  then final acceptance covering previews, cancellation, both colours, protected/
  approximated/skipped output, history and editable/PNG workflow. Prototype feedback
  is not final acceptance; automation is not native compositor/platform evidence.

## 9. Approval gates

- [x] Conversational scope, interaction, architecture/safety and verification sections
  approved; drafting authorized.
- [x] Written draft self-reviewed for scope, contradictions, placeholders and ambiguity.
- [x] User explicitly approves this written design after its requested summary
  (2026-11-12: “proceed; approved”).
- [x] Separate implementation plan written and approved after its requested summary.
- [x] Execution method/workspace confirmed: inline Sol, independent Sol-medium review,
  existing checkout (2026-11-12: “approved”). Execution is now at the early artist
  checkpoint; full integration/review/final acceptance remain pending.
- [ ] Approved execution, verification/review and separate scoped Linux acceptance.

Windows/macOS, BBS/ANSI, rights/portability and broader release gates remain separate.
