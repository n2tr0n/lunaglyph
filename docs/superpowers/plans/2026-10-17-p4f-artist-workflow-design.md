# P4f Artist Workflow Acceptance — Design

Date: 2026-10-17
Status: User approved the written design through its summary on 2026-10-17.
The user subsequently approved the implementation-plan summary and Build execution
on 2026-10-17; execution evidence remains separate from design approval.
Planning baseline: `P4f`, HEAD `2209f8f`; recheck before execution.

## 1. Intent and success

Demonstrate that the existing scoped Linux Big5 editor supports a complete artist
workflow: create/revise artwork, rearrange it safely, undo/redo, save editable
work, reopen and continue, and deliver an artwork-only PNG. Publish understandable
repertoire/rendering limits and obtain practical user-assisted web-drawer feedback.

The user approved acceptance-first work and the four scenario families below.
No additional corpus is requested. The user approved this design; the separate
implementation/verification plan remains subject to review before execution.

Success requires integrated automated checks, independent review, published limits
and user-reported Linux artist acceptance. None substitutes for another. P4 closes
only if the final inventory accounts for its essential-tool and workflow gates;
P4f completion must not silently waive an uncovered umbrella requirement.

## 2. Scope and inputs

Retain accepted P4a–P4e tools/contracts, P2 selection/history/clipboard and P3
editable storage/PNG. Reuse their existing tests rather than reconstructing them.
The audited evidence and exact source references are in the adjacent
`2026-10-17-p4f-artist-workflow-proposal.md`.

The current combined-tool Split tests already cover switching through Stamp,
Freehand, Eyedropper, shapes, typing, Colorize and Fill. The new integration target
is selection/rearrangement and continued persistence of their combined output,
not an assertion that tool switching is missing.

Use:
- A small New document under the normal full-UAO development profile.
- Existing authentic B5-0021 (ordinary) and B5-0012 (dense split-colour) fixtures.
- Existing warning, exclusion, tall/chunk and original-profile regressions.
- Existing converter and web-drawer research; supplementary mapping/identity
  research only where needed to identify chosen comparison entries.

Keep the accepted 31-piece corpus, reference images, IDs, manifests, originals and
three accepted exclusions unchanged. Broader collection validation stays in P6.

## 3. Approach and architecture

Add narrowly scoped integration coverage through real production
main/controller/session/panel/input/rendering paths. Use existing harness patterns
and helpers where their contracts fit; do not concatenate entire per-tool suites
inside one test or introduce a second interpreter or model.

The implementation plan will identify exact test files, resource routes,
coordinates, operation order, expected cells, commands and evidence locations.
No new product API, storage schema, mapping profile, rendering mode or dependency
is required by this design. If a discovered blocker needs one, return for explicit
scope/design approval rather than hiding new behavior in acceptance work.

Prefer a bounded, dedicated combined-workflow harness if extending an existing
harness would conflate its purpose or exceed its current deadline. It must retain
real production startup, trusted drawing input, isolated test-owned preferences,
owned-window IPC checks and genuine Close/reopen. Normal menus/file delivery are
retained in existing coverage and the desktop checklist; test-only controller
commands alone do not prove every native interaction route.

## 4. Acceptance scenarios

### A. Create and rearrange

Build a small motif under the normal profile with ASCII and a two-cell character.
Use fixed/personal character choices, representative shape drawing, ordinary and
Split Stamp/Freehand, Eyedropper, physical-cell Colorize and eligible-area Fill.
Include non-degenerate line/rectangle/ellipse use across the combined scenarios;
retain dedicated per-tool variants/edge tests rather than testing every combination.

Select newly drawn content, Copy/Paste it and Move it. Include independently
authored expected ownership/byte/attribute results and exact history checkpoints.
Changing banks or favourites must not introduce artwork history entries.

### B. Revise authentic work

Run a compact drawing/rearrangement sequence on both authentic fixtures. Include
a representative shape/colour operation, an ordinary or split brush edit, and a
selection cutting a newly drawn two-cell boundary followed by clipped overlapping
rearrangement. Assert whole-unit clipping and the accepted shaped-selection/source
clearing rules; omitted Move content is deliberately dropped and restored by Undo.

Expected results must include untouched artwork and displaced-unit remnants, not
just the new glyph. Preserve source bytes/hash/diagnostics and rendering metadata.

### C. Finish, resume and deliver

Carry the created/revised state through save, genuine window Close/reopen,
continued editing, a second save and genuine Close/reopen. Check exact saved state,
clean checkpoint and fresh Undo/Redo on opening. After continued editing, test
dirty/checkpoint and Undo/Redo behavior explicitly.

Export PNG at document geometry and compare decoded RGBA with committed artwork
canvases. Verify relevant visible selection/floating preview/picker/manager or
guide overlays cannot enter PNG. Retain existing file-delivery/failure regressions;
returning PNG bytes alone is not proof of successful native destination writing.

Existing tall artwork/chunk, warnings, excluded imports, unavailable resources and
preference restart/failure tests remain final regressions; they are not repeated
as new per-slice manual acceptance gates.

### D. Practical visual comparison

Select roughly 8–12 useful examples, covering horizontal/vertical blocks, triangle
orientations, frame joins, punctuation/ordinary text and independent split FG/BG.
Pin our bytes, Unicode identity, cell occupancy, colours and rendering configuration.
Use an agreed small set, not the drawer's entire repertoire.

Ask the user to compare corresponding visible examples/workflow with the drawer.
Record the date, known settings, unknown fonts/zoom/mappings, user observations and
differences. Do not infer byte identity from appearance or require cross-font
pixel equality. This comparison is an artist/reference aid, not a new encoding or
BBS oracle. Do not copy site code/assets or publish restricted screenshots.

If an example cannot be accessed or identified, record the gap and agree a
replacement or explicit deferral. Unavailable comparisons are not passing evidence.

## 5. Invariants and test oracles

- Encoded bytes, Unicode identity, cells and glyphs remain distinct. Terminal cells
  own layout; no normalization of aliases or browser-owned advance is permitted.
- Check complete expected document state and relevant cursor/selection/rectangle
  context at history checkpoints. Derive expected edited cells from literal
  fixture observations and authored coordinate changes, never production planners.
- An unchanged baseline may be copied into expected state, but changed cells,
  ownership adjustments, clears and half attributes must be independently specified.
- Each changed stroke/shape/fill/placement has its accepted history grouping;
  rejected/no-op actions must not accidentally create history or destroy Redo.
- Personal preferences remain outside artwork history and `.mb5` payloads.
- Stamp remains spaces-only; Freehand overwrites; Colorize is physical-cell
  painting; Fill remains the existing spaces/invisible-region colour bucket with
  visible barriers. Do not assume generic character-replacement flood fill.
- Split drawing controls affect Stamp/Freehand only. Typing/shapes retain their
  existing colour source. Eyedropper samples exact bytes and the clicked half's
  Typing colours, not a promise to load both Split drawing pairs.
- Saved artwork half colours persist; transient brush/Split choices and Undo
  history are not promised to survive project reopening.
- PNG/artwork pixel equality establishes export consistency, not independent
  correctness of the renderer. Keep accepted converter snapshots as a separate oracle.
- Prove sensitivity of new expected-state checks with isolated test-only oracle
  mutations or omitted operations. These are calibration failures, not product RED.
  Product fixes require an actual failing regression before the minimal correction.

## 6. Published support and limitations

Provide a concise artist-facing workflow/limits entry point and link authoritative
details rather than duplicating long execution logs. Update stale relevant status
in the roadmap and character-bank guide without rewriting historical evidence.

Distinguish:
1. Full default mapping: 19,877 encoded identities, including 95 printable ASCII.
2. Pinned font/geometric availability: recorded 19,136 available / 741 disabled;
   verify counts on the tested configuration before publishing as current evidence.
3. Corpus baseline: 393 observed pairs; 28 accepted supported images and three
   accepted exclusions under the separate pinned corpus configuration.
4. Selected artist comparisons: only the specifically checked entries and cases.

Mapping/font availability is not exhaustive visual validation. Old `.mb5` projects
retain their saved profile; opening one under a full-UAO default does not upgrade it.
Document 10×20 fixed cells, pinned mapping/font/face/palette/geometry/runtime,
resource mismatch recovery, tool scope, diagnostics, unsupported controls/bounds,
artwork-only PNG and the lack of editable `.ans` output.

No promise of complete collection support, universal Big5/UAO behavior,
Windows/macOS readiness, cross-machine/runtime project portability, validated IME,
redistribution rights or historical BBS fidelity is introduced.

## 7. Verification, review and issue triage

Run focused checks during development, then the relevant final matrix on the final
state: public/configured core, new workflows, retained fixed/personal banks,
drawing/shape/Fill and lifecycle/storage/PNG tests, and accepted corpus verification.
The separate plan must enumerate exact commands/configurations and test ownership;
an aggregate script alone must not hide missing dedicated suites.

Automated Electron runs are sequential on isolated authenticated Xvfb using
`scripts/headless-run.sh`, pinned software rendering and established deadlines.
Never use/reconfigure the user's display, weaken assertions or raise a timeout
without focused diagnosis. Keep full local logs, exit/count/config/resource and
source/test identities, failures and calibration evidence. Do not call historical
results current without permitted identity-checked reuse.

Independent Sol review covers new integration assertions/oracles, documentation
claims and meaningful corrections. Resolve model IDs/effort before delegation;
settled narrow implementation may go to Luna under project policy, but lifecycle,
clipboard trust boundaries and coupled integration remain Sol-owned.

Triage findings as:
- **P4f blocker:** accepted behavior fails, combined edits lose/corrupt state,
  history/persistence/PNG disagree, required comparison/acceptance is incomplete,
  or a support claim lacks evidence. Scope and approve the correction.
- **Documented existing limit:** preserve the supported contract and describe the
  excluded/unsupported case; no silent expansion or automatic waiver of a P4 gate.
- **Optional polish/future scope:** report separately for user prioritization;
  recording does not authorize implementation.

## 8. Human acceptance and completion

After automation/review, give the user a short normal-launch Linux checklist:
create/rearrange a motif; revise authentic ordinary/split artwork; save/reopen and
continue; export/check PNG; and review the selected drawer comparisons/limits.
This is integrated artist feedback, not a repeat of personal-bank management,
failure injection or every prior tool acceptance checklist.

Record what the user reports without claiming independent observation or per-case
attestation beyond their response. Close P4f and, only if all umbrella gates are
accounted for, scoped Linux P4. List remaining blockers otherwise. Keep P5,
P6/bulk collection and later BBS/ANSI work explicitly separate in the handoff.

## 9. Approval and operating state

No implementation has started and no product tests have run for this design.
Only permitted external planning files were edited. User manages all Git writes.
The written design is now user-approved; the separate exact implementation/
verification plan is prepared for review. Execution requires switching out of Plan mode;
move authoritative documents into `docs/superpowers/plans/` when edits are allowed.
