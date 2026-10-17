# P4f Artist Workflow Acceptance — Proposed Plan

Status: Historical planning proposal/audit. The adjacent approved design and
implementation plan now govern Build execution authorized 2026-10-17.
Date: 2026-10-17
Baseline inspected: clean `P4f` tracking `origin/P4f`, HEAD `2209f8f`.

## Goal and agreed direction

Demonstrate that the existing Linux Big5 drawing, selection/history, editable
save/reopen and artwork-only PNG capabilities form a reliable artist workflow.
Use acceptance-first validation and make only separately scoped, approved fixes
for concrete blockers. Publish the tested repertoire and rendering limitations.

This proposal defines the investigation and acceptance design. Exact test changes,
fixtures, assertions and commands must follow the evidence inventory and an
approved P4f design; they are not invented here.

## Constraints

- P4a–P4e scoped Linux acceptance is an input, not a request to rebuild those slices.
- Retain exact encoded/profile identities, grid layout, per-cell/split attributes,
  source preservation and the existing editing/storage/resource contracts.
- Ordinary and deliberate split-colour edits remain distinct. Personal-bank
  preferences remain outside artwork history and `.mb5` content.
- Keep the current 31-piece reference corpus and accepted exclusions unchanged.
- Full ~7,000-file collection validation remains P6 unless explicitly rescheduled.
- No new tools, rendering-profile expansion, ANSI serialization, IME, half-block
  implementation, broad polish or storage redesign is implied.
- Windows/macOS, project portability, exact-file redistribution rights and BBS
  fidelity remain separate gates. Converter agreement is not BBS compatibility.
- Keep restricted artwork, screenshots, fonts and detailed private metadata local.
- Electron automation uses isolated Xvfb through `scripts/headless-run.sh`, sequentially
  with established resource settings and deadlines; never the desktop display.
- Do not stage, commit, push or modify unrelated work. In Plan mode, only this
  permitted external planning location may be edited. Move the authoritative plan
  into `docs/superpowers/plans/` after repository edits become permitted.

## Work sequence

### 1. Produce a bounded evidence/gap inventory

- [ ] Read the current P4e execution closeout and relevant approved contracts.
- [ ] Cross-reference accepted P4a–P4e and P2/P3 outcomes with current production
  routes and tests; inspect only relevant changed/authoritative sections.
- [ ] Record a matrix of workflow step, existing automated evidence, manual
  acceptance, remaining integration gap and proposed action.
- [ ] Account for shape/Fill acceptance in their own execution records rather
  than treating generic roadmap table wording as pending work.
- [ ] Identify missing combined-workflow assertions, not merely missing test names.

Deliverable: a concise evidence matrix distinguishing historical results, current
source inspection and checks still needed. Reconcile stale roadmap status during
authorized repository documentation work, preserving historical records.

### 2. Select representative fixtures and comparison cases

- [ ] Start with existing authentic ordinary, dense split-colour and long-artwork
  fixtures and the existing pinned default/original/corpus configurations.
- [ ] Identify a small explicit web-drawer comparison set: useful blocks/triangles,
  frames, ordinary glyphs and independent split foreground/background examples.
- [ ] Verify encoded identity, occupancy and renderability separately from visual
  similarity; consult existing web-drawer/AAC/FileFormat.Info research as relevant.
- [ ] If the larger collection is offered, agree its authorized local location,
  provenance and permitted use before inspection. Keep this an optional targeted
  sample, not a prerequisite or an implicit full-collection validation task.
- [ ] For any approved new batch, preserve bytes/paths, hash before and after,
  retain duplicate path/provenance records while grouping identical content for
  analysis, preserve existing fixture IDs and report unreadable/unsupported entries.

Deliverable: a justified small fixture/comparison list with resource identities,
rights restrictions and expected evidence. New examples do not inherit support.

### 3. Review the P4f acceptance design

- [ ] Define a few end-to-end scenarios that collectively cover:
  - New artwork using fixed/personal banks, Stamp/Freehand, shapes, Fill,
    Colorize/Eyedropper, and ordinary versus Split drawing controls.
  - Authentic imported art with mixed ASCII/DBCS and split colours: select,
    copy/paste and overlapping/clipped Move after drawing, then Undo/Redo.
  - Genuine save, Close/reopen, continued editing, second save/reopen and
    artwork-only PNG export despite visible UI overlays.
- [ ] Pin exact state/history/resource and pixel expectations for each scenario;
  no-crash or self-round-trip assertions alone do not prove visual correctness.
- [ ] Define focused user-assisted web-drawer comparisons and how disagreements,
  unavailable settings or inaccessible references limit claims.
- [ ] Define blocker versus documented-limit versus deferred-polish triage.
- [ ] Obtain approval of the written design before detailed implementation planning.

Deliverable: reviewed P4f design, followed by a separate test/fix implementation
plan with exact files, interfaces, fixtures, commands and review ownership.

### 4. Execute approved validation and scoped corrections

- [ ] Extend existing harnesses where practical; add only genuine coverage gaps.
- [ ] Confirm test sensitivity, and use regression RED/GREEN for product defects.
- [ ] Stop for design approval if a finding requires new semantics, a new profile,
  new subsystem or other work outside the approved P4f scope.
- [ ] Run focused checks during changes and the relevant final regression matrix
  for the final state; retain full local logs and source/test/config/resource IDs.
- [ ] Obtain independent Sol review of meaningful integration/test-oracle changes
  and scoped corrections. Resolve model IDs/effort before approved delegation.

Deliverable: verified combined workflows and reviewed fixes, with explicit
failures/exclusions. Historical evidence is reused only after required identity
checks and only where policy permits; source inspection is not a passing test.

### 5. Publish limits and obtain integrated Linux artist acceptance

- [ ] Publish the pinned mapping/font/geometry/palette/runtime, selectable versus
  disabled repertoire, tested examples, import exclusions and rendering limits.
- [ ] Distinguish mapping availability, font coverage, tested rendering and useful
  artist comparisons; do not claim every selectable glyph is visually validated.
- [ ] Document current Stamp/Freehand, shape/Fill and split-colour scope and the
  `.mb5` resource/portability limitations in an artist-readable workflow guide.
- [ ] Give the user a short combined-workflow checklist rather than repeating the
  completed per-slice acceptance gates. Record feedback accurately as user-reported.
- [ ] Close P4f/overall P4 only if the inventory confirms the agreed umbrella
  requirements are satisfied, required review/automation passes, and the user
  accepts the scoped Linux workflow. Otherwise name remaining blockers.

Deliverable: acceptance report, supported-scope documentation and next-session
handoff; keep P5/P6/BBS follow-ups separate.

## Immediate decision

Recommended: keep bulk collection validation in P6; optionally draw a small,
feature-targeted P4f sample from the larger collection after approved local intake.
User clarification: no additional files are requested now. Use the existing 31
pieces first; ask for specific examples only if a concrete gap emerges. Do not
request the full collection's location or begin intake. Unknown provenance is
recordable, not permission to publish assets. No new corpus has been accessed.

## Planning verification

Read-only document/source-entry inspection only. No product tests run and no
fresh passing evidence claimed. No repository files changed.

## Read-only kickoff audit — 2026-10-17

This is source/document inspection, not a verification run or evidence that old
results remain valid on the current checkout. Recorded historical results below
remain attributed to their execution records; source/resource identities have not
been comprehensively reverified for test-result reuse.

| Area | Existing evidence inspected | P4f action |
| --- | --- | --- |
| Fixed banks + ordinary/split edits + shaped clipped Paste/overlapping Move + complete history + two reopen cycles | `test/electron/character-bank-authentic-tests.js:18-95,143-255`; P2e acceptance recorded in roadmap/closeout | Retain this regression; do not rebuild clipboard tests. Add rearrangement of newly tool-drawn content. |
| Personal banks + Typing + Split Stamp/Freehand + history + two reopen cycles + clean PNG | `test/electron/personal-bank-authentic-tests.js:4-80`; P4e execution final sections record automation/review/user acceptance | Reuse preference setup and identity assertions; extend the artist workflow, not P4e failure/restart acceptance. |
| Multi-tool colour separation | `test/electron/split-drawing-tests.js:40-80` already switches Stamp, Freehand, Eyedropper, all three character shapes, typing, Colorize and Fill | Not a missing tool-switching subsystem. Add post-drawing selection/rearrangement and cross-tool history/persistence coverage. |
| Shape geometry, candidate cancellation and authentic continued editing | `test/electron/{lines,rectangles,ellipses}-tests.js`; individual P4b execution acceptance records | Keep dedicated edge/race regressions; use a small representative shape sequence in integrated checks. |
| Fill | `test/electron/fill-tests.js:13-84`, `fill-harness.js:25-28`; P4c execution user acceptance | Document existing colour-bucket semantics, including spaces/invisible same-background regions and visible barriers; do not assume arbitrary character replacement fill. |
| Eyedropper | `test/electron/eyedropper-tests.js:14-54,57-80` covers physical-half colours, exact aliases, following drawing, authentic samples and stroke drain | Include sampling newly drawn split content, followed by a deliberate ordinary edit in the combined flow. |
| Colour painting and Freehand | `test/electron/{colorize,freehand}-tests.js` include authentic full-state/history/save/PNG checks | Integrate their outputs into selection/copy/Move; retain existing failure/drain checks. |
| Tall art, warnings and exclusions | `authentic-workflow-harness.js:50-106`; P1a profile and accepted local manifest | Existing 266-row chunk and diagnostic/exclusion regression remains relevant. Do not manufacture new exclusions or repeat visual acceptance of 28 pieces. |
| Repertoire and resource limits | `docs/development/character-banks.md:32-79`, `test/electron/character-bank-renderer-tests.js:17-19`, `docs/architecture/p1a-working-profile.md:24-66` | Consolidate/link current facts: 19,877 mapped identities, 19,136 available and 741 disabled under the pinned baseline; these counts are not exhaustive visual acceptance. Keep 393-pair corpus baseline distinct from full-UAO default. |
| Web-drawer comparison | Existing research is static source/screenshots, not controlled runtime visual acceptance | Agree a small practical comparison sheet with user feedback; record unknown font/settings and differences without forcing pixel equality or profile expansion. |
| Artist-facing documentation | Existing character-bank guide still describes custom banks as future work; roadmap has stale surrounding prose | Update relevant status and provide one concise integrated guide/limits entry point during authorized edits. Historical counts remain labelled historical. |

### Recommended acceptance scenarios for design review

1. **Create and rearrange a small drawing.** Begin with New under the normal full
   profile. Use fixed/personal choices, ASCII and a two-cell brush; draw a shape,
   add ordinary/Split Stamp and Freehand, sample and recolour, Fill an enclosed
   eligible area, then select/copy/paste/Move the newly drawn motif. Pin exact
   bytes, owners and half colours; walk the edit history backward and forward.
   Keep dimensions/operation count small enough for independent expected states.
2. **Revise authentic artwork.** Use B5-0021 and B5-0012 for ordinary/dense split
   cases. Mix a representative character/colour shape and brush edit, then exercise
   a selection crossing a newly drawn two-cell boundary and clipped overlapping
   rearrangement. Assert unaffected artwork, source and rendering metadata remain
   intact. Do not derive expected results from production edit/selection planners.
3. **Finish, resume and deliver.** Continue scenarios 1/2 through two genuine
   Close/reopen cycles, a further edit and save, then decoded PNG/artwork RGBA
   equality with visible relevant overlays. Reopening has fresh history; transient
   Split controls are not promised to persist. Existing preference restart and
   full tall/warning/exclusion checks remain regressions, not new manual gates.
4. **Practical visual comparison.** Agree roughly 8–12 examples covering block
   orientations, triangles, frame joins, punctuation/ordinary text and split FG/BG.
   Record known encoded identities and fixed-cell examples in our editor. Ask the
   user to compare selected equivalents with the drawer, separating useful visual
   agreement from unknown byte mappings/font differences. No site assets copied.

### Alternatives and recommendation

- Documentation-only closeout is cheapest, but does not directly cover arranging
  outputs from multiple drawing tools in one continued-edit workflow.
- **Recommended:** a narrow combined-workflow addition plus consolidated limits and
  targeted visual feedback, retaining dedicated tool regressions.
- Broad corpus sweeps or exhaustive tool permutations would enlarge cost/scope
  without replacing independent expectations; retain bulk validation for P6.

Next gate: user review of these scenarios/approach, then a written P4f design for
review followed by an exact implementation/verification plan. No product edits,
tests, delegation or new material acquisition were performed in this audit.
