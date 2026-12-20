# LunaGlyph — Living Project Specification

Status: Draft for review

Date: 2026-10-04

Direction update: PNG-first priorities agreed by the user on 2026-10-04.
Direction update: the user has confirmed the narrow Linux proof and a Big5-only
product direction. The approved narrow experiment does not settle broader production
model, mapping, renderer, or storage designs.
Direction update (2026-10-10): OS-level Traditional Chinese IME is optional future
work, not a mandatory editing or platform-readiness requirement. The audience is
English-speaking artists drawing Taiwanese Big5-style artwork; incidental IME
behavior is unvalidated and unsupported. Ordinary text input, Big5 character-bank
drawing, and Chinese-character/byte-preserving import remain in scope.
Release sequencing clarification (2026-10-19): P5 is product refinement and polish;
P6 is platform and distribution readiness, not publication approval. Public release
follows P5 through P8 only when the user explicitly decides it is ready.

## 1. Purpose and success

LunaGlyph is a modern, drawing-oriented editor for Taiwanese Big5-family artwork.
Its near-term goal is drawing, editable save/reopen, and PNG export against a
documented converter-aligned visual baseline. It preserves the useful workflow
and UI of Moebius while
replacing its single-byte assumptions with a byte-aware, terminal-cell-based core.

This is a focused Big5 editor, not a permanent hybrid CP437/Big5 editor. The
dual-backend experiment is temporary fork-viability scaffolding. Retain useful
Moebius infrastructure, attribution, and required licence notices, but retire
CP437-specific editing and unrelated legacy features through reviewed dependency
audits. ASCII remains part of Big5 documents; removing CP437 mode does not remove ASCII.

The first artist-ready release succeeds when an artist can:

1. Open selected authentic artwork within the documented working profile, with
   unsupported content preserved and limitations explicit.
2. See character placement, colours, and split-colour effects consistent with
   the documented visual baseline; this is not a verified BBS rendering claim.
3. Edit ASCII and supported artwork naturally through ordinary text input and
   Big5 character-bank drawing. OS-level Traditional Chinese IME is optional future
   work and is not currently validated or supported.
4. Create artwork with the essential drawing tools and dual-colour controls.
5. Save and reopen editable artwork without losing layout, encoded identities,
   per-cell/split-colour attributes, or the rendering configuration needed to continue.
6. Export a PNG reflecting the same documented rendering configuration as the editor.

Faithful BBS ANSI export and real PTT/PCMan compatibility remain later goals.
Reference-client access is not a prerequisite for the next experiment or this
PNG-first workflow. A milestone may claim converter-baseline agreement only;
independent client evidence is required before claiming faithful BBS compatibility.
Editable storage is required throughout the transition. The original
single-byte ANSI serializer does not define the Big5 save contract.

The user confirmed genuine Big5 `.ans` as the eventual only editable artwork
format. `.mb5` is provisional during the transition. Authored artwork must be
representable in the supported Big5 ANSI target. Treat missing writer/importer
behavior as implementation work; bring artwork capabilities the target genuinely
cannot represent back for removal instead of silently approximating them.
The [first save slice](../development/ptt-term-replay.md#verify-an-edited-ansi-round-trip)
proves a scoped round trip. The `.mb5` cutover and broader BBS acceptance are
separate decisions.

Artists should not need to understand lead/trail bytes, continuation cells, or
ANSI serialization to use the ordinary editing workflow.

Linux is the initial development and validation platform. A public release must
also be validated and packaged for Windows and macOS. Internal Linux milestones
do not establish cross-platform readiness.

## 2. Scope and authority

### Confirmed requirements

- Focus on Taiwanese Big5-family drawing and converter-aligned PNG output, not
  generic Unicode terminal editing. PTT/PCMan compatibility is deferred.
- Preserve meaningful byte identity and declared grid/interpretation semantics;
  never silently normalize historical content through Unicode.
- The terminal grid owns placement, width, and wrapping; fonts render into that grid.
- Support dual-colour / 雙色字 import, rendering, editing, creation, and export.
- Reuse the Moebius workspace and workflow where practical, with a new independently
  testable Big5 core. Upstream internals are not authoritative for Big5 behavior.
- Use authentic raw files and reproducible converter comparisons for the working
  visual baseline. Establish BBS compatibility independently when that work begins.
- Provide editable save/reopen as well as PNG export; an image is not editable storage.
- Preserve Chinese-character identity and original byte semantics on import; provide
  ordinary text input and Big5 character-bank drawing without requiring OS-level IME.
- Use user-assisted character/workflow comparisons with the web drawer at
  https://ansi.azurewebsites.net/ . It is not established terminal or encoding authority.
- Check provenance and redistribution rights before bundling third-party artwork or fonts.

### Initial visual target and later compatibility target

The [converter](converter-research.md) is the chosen initial visual comparison
target. Document a reproducible mapping, font, geometry, palette, and split-colour
configuration before claiming a match. Do not silently inherit its replacement
decoding, ignored controls, clipping, or Unicode-based width heuristic.

The corpus contains CP950/Big5-UAO differences. Choose and test an explicit
converter-aligned mapping profile for the supported examples; CP950 acceptance
alone does not establish the intended character. This is not blanket approval
to support every UAO or Big5 extension. The user can help check useful characters
against the web drawer; identity, encoded bytes, and glyph geometry remain distinct.

The later compatibility research target remains PTT/PCMan-style Taiwanese ANSI,
approximately 80-column terminal semantics,
Big5/CP950-compatible encoding, and traditional ANSI colour behavior.
The exact client/version, encoding mappings, geometry, and control semantics are
research outputs, not defaults to silently freeze into code.

### Essential artist tools

- Character stamping and freehand drawing
- Foreground/background colour painting
- Lines, rectangles, ellipses, and flood fill
- Rectangular selection, move, copy, and paste
- Character and colour sampling
- An art-focused Big5 character picker
- Dual-colour creation and editing

Half-block drawing is a research item, not a first-release requirement. Preserving
a tool's convenience does not mean exporting CP437 characters into Big5 files.

### Deferred scope

- Full collaboration/server and browser-drawer extensions are deferred beyond the
  desktop milestones to P7 and P8 respectively; they are not discarded. P8 is a
  solo browser drawer, not a collaboration client. Delivery and hosting details
  remain to be designed.
- Broad preservation of unrelated upstream file formats and character sets
- Every Big5 vendor extension, HKSCS, or generic Unicode ANSI
- Full terminal emulation or arbitrary browser text layout
- Independent PTT/PCMan validation and faithful BBS ANSI export are outside the
  initial PNG-first scope and scheduled for P5.11. PTT-oriented serialization
  optimization follows validation.
- Advanced project-format features beyond the required lossless editable save/reopen
- Advanced convenience features that do not support the agreed baseline
- OS-level Traditional Chinese IME; optional future work, not an editing or platform-readiness gate.

### Documentation roles

- This document owns product scope, milestone dependencies, and acceptance gates.
- `big5-design.md` remains supporting architectural research. Its object shapes,
  helper APIs, and rendering preferences are proposals, not approved interfaces.
- Foundation work will produce focused compatibility, corpus, model, codec/I/O,
  and rendering documents, linked here when created.
- [First corpus intake](test-corpus.md) records local starter-material coverage,
  preservation checks, converter-image limitations, and owned evidence gaps.
  Intake completion is not foundation or reference-client validation.
- [Converter research](converter-research.md) records the source and limitations
  of supplied converter-generated PNGs and candidate dual-colour/rendering techniques.
  It is supporting research, not a compatibility profile or completed foundation gate.
- [Web-drawer research](web-drawer-research.md) records supplied character-picker
  screenshots and drawing/split-colour controls; consult for picker/workflow design,
  not verified character mappings or terminal behavior.
- [AAC data research](aac-data-research.md) records symbol/byte declarations,
  mapping conflicts, palettes and font/rights evidence; consult for profile,
  repertoire and rendering experiments, not an approved AAC-derived profile.
- [AAC and ansi.azure supplied handoff references](aac-azure-handoff-references.md)
  routes later task-scoped reading of a distinct, user-supplied local bundle;
  it is preliminary registration, not completed intake or approved design.
- [FileFormat.Info research](fileformat-big5-research.md) records Java-labelled
  list/grid comparisons, variant identity differences and byte aliases; consult
  for codec/preservation experiments, not universal Big5 authority.
- These supplementary intakes are complete as research, not foundation validation.
  Originals and full derived analysis remain ignored under `.local-corpus/` and
  are absent from clones; each report documents provenance, rights and evidence limits.
- `AGENTS.md` supplies agent guidance. Shortening its repeated architectural material
  is a separate documentation task, not a prerequisite for this roadmap.
- [PNG-first handoff](../superpowers/plans/2026-10-04-png-first-handoff.md) records
  the direction change and next-session design task; it is not an implementation plan.

## 3. Working method

Each task has an ID, owner, output, dependency, and evidence-based completion gate.
Owners below are **User**, **Agent**, or **Joint**; agent investigation does not
imply access to the user's private files, external software, or release credentials.

Material contributions are individual tasks. If material is unavailable, record
that outcome and open a specific search/replacement task; do not mark the underlying
coverage requirement complete. Split contributions further when distinct sources or
examples need separate tracking.

The initial corpus is a starter set, not proof of universal compatibility. Publish
its coverage and gaps. Every newly discovered compatibility case can expand it.

## 4. Milestone F — Five foundations

These workstreams establish evidence and validate candidate rules. They are not
an all-or-nothing barrier to the PNG-first experiment. Each milestone needs tested
candidate contracts for its supported scope, not every historical compatibility
question resolved. Unavailable client access remains a deferred research gap, not
a reason to halt model, rendering, editable-storage, or Moebius integration work.

### F1. Authentic compatibility corpus

| Task | Owner | Output / completion evidence |
| --- | --- | --- |
| F1.1 Provide existing raw Big5 artwork | User | Original byte files, source notes, and any known permissions; explicitly identify unavailable material. |
| F1.2 Provide existing dual-colour samples | User | Raw samples and notes about their intended appearance or origin. |
| F1.3 Provide available reference images | User | Images linked to raw files, distinguishing converter generation/settings from independent client captures; unknown settings explicit. |
| F1.4 Inventory and inspect supplied material | Agent | Hashes, provenance, permission status, observed features, and encoding hypotheses; originals retained unchanged. |
| F1.5 Find missing corpus coverage | Joint | Individually tracked acquisition tasks for uncovered cases, with lawful sources or locally held references. |
| F1.6 Define fixture metadata and storage | Agent | Reproducible corpus inventory, public/local-only separation, and fixture acquisition instructions. |

Coverage includes ASCII-only ANSI, ordinary Chinese, mixed content, graphical
characters, punctuation, colour-heavy art, cursor/erase controls, backgrounds,
line boundaries, malformed/incomplete bytes, historical artwork, and dual-colour.

**Gate:** a documented starter corpus covers these categories, with original bytes
and reference evidence where available. Missing evidence is explicit and blocks
claims about the corresponding behavior. Restricted files remain local; hashes
and source notes may be recorded where permitted.

### F2. Working profile now; BBS compatibility profile later

| Task | Owner | Output / completion evidence |
| --- | --- | --- |
| F2.1 Identify available reference-client access (later) | User | Existing clients/environments and access constraints, or a recorded lack of access; not a PNG-first blocker. |
| F2.2 Research and select reference client/version (later) | Joint | Comparison of candidates and documented rationale for BBS compatibility authority. |
| F2.3 Establish reproducible reference setup (later) | Joint | Client/version, OS, settings, fonts, capture procedure, and usable setup instructions. |
| F2.4 Define working interpretation and investigate mappings | Agent | Corpus/converter-backed mapping and split-colour observations; explicit limits for controls, boundaries, and blink; independent terminal investigation later. |
| F2.5 Publish working profile; compatibility profile later | Joint | Versioned visual/mapping behavior and exclusions now; named-client support and disagreements when BBS work begins. |

**PNG-first gate:** working behavior is testable against a documented converter-aligned
configuration. Unresolved cases are excluded or explicitly experimental, not implicitly
supported. **Later BBS gate:** expected behavior is independently testable against a
named client configuration. No client is preselected or required before the next experiment.

### F3. DBCS-aware document model

| Task | Owner | Output / completion evidence |
| --- | --- | --- |
| F3.1 Compare candidate representations | Agent | Trade-offs for byte identity, terminal addressing, dual-colour, malformed input, and partial overwrites. |
| F3.2 Define editing and attribute semantics | Joint | Ordinary character operations versus deliberate per-cell/dual-colour operations; cursor, selection, clipboard, boundary, and undo rules. |
| F3.3 Validate the candidate with focused experiments | Agent | Tests exercising authentic difficult cases and the proposed invariants. |
| F3.4 Specify model interfaces | Agent | Responsibilities, operation contracts, dependencies, and documented invariants. |

**Gate:** the candidate represents required working-profile corpus behavior without discarding
byte/cell information. Ordinary editing preserves documented integrity rules;
specialized operations can express required split-colour effects. Historical BBS
effects are validated later. Continuation cells,
whole-character deletion, and selection expansion remain proposals until validated.

### F4. Big5-family mappings, editable storage, and I/O rules

| Task | Owner | Output / completion evidence |
| --- | --- | --- |
| F4.1 Evaluate mapping sources and codec candidates | Agent | Profile fit, licensing, duplicate mappings, extensions, and encode/decode limitations. |
| F4.2 Define preservation and error policies | Joint | Original-byte retention, malformed/unmapped input, unsupported Unicode input, and explicit warning/failure rules. |
| F4.3 Investigate ANSI/DBCS interaction | Agent | Tests and observations covering control changes, pending bytes, boundaries, and dual-colour sequences. |
| F4.4 Define import, editable-storage, PNG, and input contracts | Agent | Source retention, lossless editable save/reopen, rendering metadata, ordinary input/clipboard conversion rules; optional IME contracts if pursued; BBS serialization contracts later. |
| F4.5 Validate the rules independently of UI | Agent | Codec and parser experiments using corpus cases and targeted synthetic tests. |

**Gate:** tested rules preserve required byte identity and the declared working
interpretation; editable saves restore the state needed to continue editing.
Retention of character bytes alone is not treated as preservation of the complete
ANSI stream; control history and source retention requirements are explicitly assessed.

### F5. Working rendering and font baseline

Before font selection, font-face or geometric-rendering changes, consult the
task-scoped [AAC and ansi.azure handoff references](aac-azure-handoff-references.md)
and read the full relevant local documents. This routing note does not establish
font evidence, licensing, or a rendering choice.

| Task | Owner | Output / completion evidence |
| --- | --- | --- |
| F5.1 Provide existing font research | User | Sources, notes, candidate names, and known licensing information. |
| F5.2 Evaluate fonts and redistribution options | Agent | Complete for the five pinned source-checkout fonts: [provenance and license audit](pinned-font-attribution-audit.md), with unchanged files and notices tracked together. Installer bundling and release-package obligations remain in P6. Restricted font files are not committed. |
| F5.3 Establish working geometry and appearance | Joint | Reproducible cell dimensions, glyph placement, palette, rasterization, and split-colour converter comparisons; independent client captures later. |
| F5.4 Compare rendering strategies | Agent | Evidence-based comparison of controlled canvas rendering, glyph atlases, and caching approaches. |
| F5.5 Define rendering comparison procedure | Agent | Reference fixtures, image capture conditions, measurable comparison criteria, and justified tolerances. |
| F5.6 Resolve missing-character rendering coverage | Joint | The user accepted the [source-checkout glyph coverage baseline](../final-polish.md#completed-roadmap-follow-ups) and the [P5.8 residual coverage limit](../final-polish.md#p58--canvas-and-project-foundations): keep 151 private-use slots intentionally blank but placeable, preserving exact bytes. Further glyph work and font import are deferred. Document the limit in the user guide and compare downstream rendering in P5.11. Distribution and cross-platform font validation remain P6 work. |

**Gate:** a reproducible working visual configuration and legally viable font strategy
enable meaningful comparisons. A tolerance must not hide placement, attribute,
or dual-colour errors. Cross-platform appearance remains a later release gate.

### Foundation dependencies

Use the completed starter intake and converter research to refine a bounded working
profile. Model, mapping, font/rendering, and editable-storage experiments inform
each other and feed the narrow Moebius integration proof. Do not finalize them in
isolation. Missing evidence limits claims and creates follow-ups; it need not block
unrelated PNG-first capabilities. Client selection/setup and historical terminal
coverage remain in the later BBS workstream.

## 5. Milestone V — Fork viability checkpoint

Connect the candidate core to one narrow Moebius workflow: display an ordinary
example and a split-colour/pattern example; place/replace a supported character,
change colours deliberately, undo/redo, save editable work, close/reopen it, and
export PNG using the editor's rendering path. Compare unchanged examples against
the documented converter baseline. Final fixtures and format/interfaces need a
reviewed milestone design; complete tool migration and IME are not required here.

**Gate:** demonstrate reproducible visual comparisons and lossless editable-state
restoration, clear integration boundaries, and the required tool/UI
migration surface. Avoid dispersed encoding special cases. If adaptation requires
pervasive workarounds or cannot express validated behavior, review the architecture
with the user before proceeding. A fresh application remains an option, not an
automatic fallback.

V requires tested candidate behavior for selected examples, not completion of all
F1–F5 compatibility gates. It is a PNG-first viability experiment, not proof of
faithful BBS export or corpus-wide support.

## 6. Production delivery milestones

The narrow viability proof has passed user testing for both selected Linux fixtures.
It demonstrates small pieces of editing/storage/PNG early, not completion of P2/P3.
Before implementing P1, review a Big5-only consolidation design and implementation
plan: inventory dependencies, classify retain/adapt/retire, and preserve tested
Big5 invariants while removing CP437-specific backend, legacy formats/font choices,
and unrelated network routes. Do not delete shared tools solely because they came
from Moebius. P2–P8 remain the broader production milestones below.

| Milestone | Deliverables | Acceptance gate |
| --- | --- | --- |
| P1. Converter-baseline import/rendering and Big5-only consolidation | Byte-aware import under a declared working profile, fixed-grid rendering, source retention, and unsupported-case diagnostics; make Big5 the normal startup/New/Open workflow and retire legacy-specific routes after a dependency audit. | Supported examples match documented converter-baseline placement/colours/split effects within reviewed criteria; unsupported content is retained and limitations explicit. One Big5 product workflow, reusable infrastructure preserved, obsolete routes retired under reviewed design. No BBS fidelity claim. |
| P2. Safe basic editing | Cursor, insert/delete, selections, move/copy/paste, undo/redo, ordinary text input, and Big5 character-bank drawing; specialized dual-colour behavior kept distinct from ordinary edits. OS-level Traditional Chinese IME is optional future work. | Automated operation/invariant tests and Linux interaction tests cover ordinary and difficult cases, boundaries, and unsupported input. IME composition is not a required acceptance case. |
| P3. Editable projects and PNG delivery | Lossless editable save/reopen with necessary grid, encoded identity, per-cell/split-colour state, and rendering configuration; PNG export through the editor rendering path. The existing `.mb5` v1 JSON format is accepted for scoped Linux P3 only; this is not blanket approval of future storage architecture or portability. | Save, close, reopen, and continue editing without lost state; exported PNG agrees with the documented displayed artwork. Faithful BBS ANSI is not required. |
| P4. Artist-ready drawing workflow | All agreed essential tools, art-focused character picker, dual-colour creation/editing controls, user-assisted web-drawer comparisons, and the P3 editable/PNG workflow. | Tool tests and complete artist workflows demonstrate no unintended damage to bytes, attributes, or character boundaries. Supported repertoire and rendering limits are published. |
| P4.5. Performance and responsiveness | Measure and improve drawing/editing responsiveness, especially on Windows, with Linux regression checks; see the [P4.5 plan](../superpowers/plans/2026-10-17-p4-5-performance-plan.md). | Reproducible baselines and profiles are recorded; agreed workload budgets are met; Big5, history, save/reopen and PNG correctness are unchanged; the user confirms improved Windows interaction. No timing targets are assumed before measurement. |
| P5. Product refinement and polish | User-prioritized practical workflow/UI refinement, Fill and missing-capability investigation, and measured performance follow-up; see [P5 backlog](../final-polish.md). Screen licensing and editable-project portability constraints early before committing to font/storage features. The user confirmed LunaGlyph as the final project name. Substantial new features such as ANSI serialization need separate design and are not automatic prerequisites for individual UI fixes. | Agree P5 scope with the user, complete accepted items with relevant checks/user acceptance or explicitly defer them. Recording ideas does not authorize implementation. Early rights/portability screening informs choices; full platform/distribution readiness is P6. |
| P6. Platform and distribution readiness | Linux/Windows/macOS packaging, font/rendering validation, exact-file licensing/redistribution review, documentation, artist testing, and published working-profile limits; see [P6 readiness checklist](../platform-readiness.md). OS-level Traditional Chinese IME is optional future work, not a release requirement. | Readiness evidence: the platform matrix passes on all three platforms; exact-file provenance, licenses and obligations (including notices for derived/extracted/converted assets) are satisfied and reviewed; distribution contents contain only permitted assets and accurately distinguish PNG-first support from unverified BBS behavior. This gate is not publication approval. Revalidate affected checks after P7/P8 changes. |
| P7. Big5 collaboration | Full Moebius-style collaboration server and shared live drawing, chat, participant visibility, and cursor visibility. | Shared sessions preserve Big5 byte identities, per-cell/split-colour attributes, and editing/history integrity across participants, with the agreed collaboration workflow validated. Details require a separate reviewed design. |
| P8. Solo browser drawer | Simple browser-based, single-user drawing in this repository, accessible through Google Sites: default settings only; draw, load/download editable `.mb5`, import raw Big5 `.ans`, and export/download PNG. No full desktop feature parity, collaboration, accounts, recent files, remembered settings, or session persistence. | Validate solo import/edit/download/reload/PNG workflows, browser resource licensing, and fixed-grid geometry. Hosting and Google Sites delivery details remain to be designed; implementation requires a separate reviewed design. P8 is not P7's collaboration web client. |

P1 builds on V and the working-profile contracts; P2 builds on P1; P3 delivers
editable storage and PNGs from P2; P4 completes the PNG-first artist scope; P4.5
measures and improves responsiveness before P5 product refinement and polish.
Screen rights and portability constraints early in P5; complete P6 platform and
distribution readiness under the LunaGlyph name. The sequence is
P5 refinement → P6 readiness → P7 collaboration → P8 solo browser drawer → separate,
user-controlled public release. Completing P6 or P8 does not automatically authorize
publication. P6 readiness remains necessary before any permitted distribution;
content changed later needs relevant checks revalidated. V demonstrates minimal save/reopen
and PNG early; P3 hardens them for the usable workflow. P5.11 closes the scoped
offline and desktop BBS checks before P6. Live PTT validation is deferred to
alpha or very late in the project and does not block P5. IME remains
optional future work. Detailed milestones still need
design/plan review before implementation; this sequence does not approve their APIs.

### Remaining P5 work

The [last P5 documentation item](../final-polish.md#p5-documentation-follow-up) is complete.

### Resolved P5 scope

- [**LunaGlyph user guide**](../user-guide.md): covers drawing, editable `.ans` and `.mb5` save/reopen, PNG export, and format limits, including the 151 blank-but-placeable private-use slots.

- [**P5.11 — Big5 ANSI and PTT/BBS acceptance**](../final-polish.md#p511--big5-ansi-and-pttbbs-acceptance) is complete for `.ans` saving, full-corpus offline replay, and the scoped PCManX check. The user deferred live PTT validation to alpha or very late in the project; it remains tracked under [later ANSI follow-ups](../final-polish.md#later-ansi-follow-ups). Any later PTT optimization must preserve validated behavior.
- [**P6.1 — Encoding scope**](../platform-readiness.md#readiness-checklist) is permanently closed. Big5-UAO is LunaGlyph's only supported encoding profile; Big5-2003 and Big5-HKSCS interchange are permanently out of scope.
- [**P5.11 — UMing HK glyph retirement**](../final-polish.md#p511--big5-ansi-and-pttbbs-acceptance) is resolved. The 129 glyphs, their picker category and their rendering policies were removed. The shared UMing collection remains for its base face; raw ANSI import retains the bytes and independent cell backgrounds of the retired pairs. This closes the HK-specific item only.
- [**P5.8 — Canvas and project foundations**](../final-polish.md#p58--canvas-and-project-foundations) is complete within its P5 scope: the user accepted the 200 × 800 canvas limit on Linux desktop, `.mb5` portability constraints were screened, and the residual glyph coverage limit was accepted. Installer checks and cross-computer and upgrade portability validation remain in [P6](../platform-readiness.md).
- [**P5.9 — PNG-first drawing capabilities**](../final-polish.md#p59--png-first-drawing-capabilities) is closed. The user dropped true 16-colour backgrounds and PNG-only CP437/Big5 hybrid drawing.
- [**P5.10 — Local agent MCP**](../v2-features.md#p510--local-agent-mcp) moved to the v2 backlog.

### P5.1 delivery tracks

The agreed [P5.1 UI refinement workflow](../superpowers/plans/2026-10-19-p5-1-ui-refinement-workflow.md)
coordinates layout/control-bank refinement (A) with an original Moebius
menu/shortcut comparison (B). This records an approved user-guided process only;
individual UI slices remain unselected and unapproved until separately designed
with the user. B informs A but is not a prerequisite for starting a bounded A
slice. Other P5 backlog items are not authorized by this workflow.

#### Later P5 functionality — after the current upper-bars UI pass

Schedule the following as a separately designed functional follow-up, not as
implementation within the design/HTML-mockup sprint and not as P6 packaging work:

- **Split-colour Colorize:** combine Draw's Colorize and Split color settings to
  recolour existing characters without replacing their bytes/glyph identities.
  On 2026-11-05 the user approved a bounded Draw integration: Split off paints
  crossed physical cells with sidebar colours; Split on targets the existing
  character from either half, using sidebar colours on the left and Right colours
  on the right. One-cell characters use sidebar colours only, independent of the
  selected brush width. FG/BG select changed channels; neither selected means no
  edit/history. Preserve exact bytes, untouched attributes, stroke Undo/Redo,
  editable save/reopen and PNG. See the [execution record](../superpowers/plans/2026-11-05-draw-colorize-execution.md)
  for implementation, verification and separate desktop-acceptance status.
- **Two-half Eyedropper sampling:** extend sampling of an existing split-colour
  character to capture both halves' foreground/background pairs and populate the
  appropriate Draw controls. The bounded design approved 2026-11-07 maps physical
  left colours to sidebar FG/BG and physical right colours to Draw Right FG/BG,
  independently of the clicked half. Split is on only for unequal pairs; single-cell
  sampling duplicates colours and turns Split off. Preserve exact bytes, artwork,
  history, previous-tool return and Colorize channel masks. See the [execution
  record](../superpowers/plans/2026-11-07-two-half-eyedropper-execution.md) for
  implementation/verification and separate desktop-feedback status. Readout wiring
  and standalone Colorize retirement remain outside this slice.

- **Retire standalone Colorize:** the user selected full removal as a later-P5
  follow-up after this UI pass and after the replacement Draw colour-editing and
  Eyedropper functionality is implemented and verified. Audit/remove the separate
  sidebar entry/icon, old toolbar, redundant Apply colours workflow and obsolete
  tool-specific code/routes/state, updating affected tests/docs and shortcuts as
  applicable. Preserve shared painting operations and shape Colorize modes.

  On 2026-11-14 the user approved staged execution: slice 1 removes standalone
  Colorize and its exclusive controls/routes, replacing hidden checkbox-backed
  shared channel state without changing Draw/shape painting semantics. Independent
  Apply colours controls were retained in slice 1, as was the core `colors`
  operation. See the
  [slice-1 execution record](../superpowers/plans/2026-11-14-standalone-colorize-retirement-execution.md)
  for verification/review and separately reported scoped Linux desktop acceptance
  (“looks good, all ofit”). The separately approved slice 2 removes only redundant
  Apply colours UI/exclusive state/CSS; retained Draw/shape controls and core
  `colors` remain. Its [execution record](../superpowers/plans/2026-11-15-apply-colours-retirement-execution.md)
  records completed automation/independent review separately from user-reported
  scoped Linux desktop acceptance on 2026-11-15 (“accepted”). Both retirement
  slices are accepted within that scope.
  Obsolete shape-control cleanup is excluded; no broader release/platform approval
  follows from either slice.

Record the detailed tasks in [the P5 backlog](../final-polish.md). This schedules
retirement; it does not authorize production deletions in the mockup sprint.

### P2 delivery slices

High-level breakdown agreed with the user on 2026-10-08. These slices refine P2,
not its overall acceptance gate; each needs its own reviewed design and plan.

| Slice | Focus | Completion evidence |
| --- | --- | --- |
| P2a — Editing contracts | Whole-character cursor boundaries, overwrite/insert/delete, row-edge loss, colours, unsupported input and transactional invariants. | User-approved [design](../superpowers/plans/2026-10-08-p2a-editing-contracts-design.md)/implementation plan; verified pure-core evidence after overwrite correction and final-review clone-stable context/clipped-fallback corrections with genuine regression RED/GREEN. Fresh public 294 tests (293 pass, one optional skip); configured headless 294/294 and three authentic core fixtures. Independent whole-change review and scoped fix re-review complete, SPEC/QUALITY PASS; scoped user outcome acceptance explicitly confirmed 2026-10-09. Initial Task 4 RED gap/CSP harness debt retained. [Evidence handoff](../superpowers/plans/2026-10-08-p2a-acceptance-handoff.md). No P2a live typing activation or P2 completion. |
| P2b — Basic editing integration | Cursor, committed representable text input, overwrite/Insert modes, Delete/Backspace and complete undo/redo. | Fresh automation verified 2026-10-09: public 316 tests (315 pass, 1 labelled optional local skip); configured aggregate 316/316, no skips; native core/config/startup/authentic editing and save/reopen/PNG checks pass; 31 reviewed corpus outcomes, 28 exact supported renders, three unchanged exclusions; original resource preservation and exact accepted snapshots verified. Whole-change independent review and scoped documentation re-review complete, SPEC/QUALITY PASS; three nonblocking test-hardening notes deferred. Scoped Linux user acceptance confirmed 2026-10-09: all four manual checks reported passing; initial confusion between sampled Split colours / Apply colours and Typing colours was resolved, with no confirmed colour-state defect. This user report does not change automated evidence. Limitations and manual handoff: [P2b acceptance handoff](../superpowers/plans/2026-10-09-p2b-acceptance-handoff.md). |
| P2c — Selection and clipboard | Approved revision integrates requested row-shaped selection, black full-source clearing, shaped/reference-aware v2 clipboard and whole-unit clipping. Move drops omitted content, including overlap/off-grid; Undo restores it. Scoped task reviews, independent whole-change review and scoped final-fix re-review complete, SPEC/QUALITY PASS. The floating omitted-half finding was corrected via planner placed occupancy with genuine native pixel RED/GREEN. | Fresh final-fix matrix/controller aggregate: public627/626pass/one optional skip, configured627/627, native clipped preview/chunk pixels, authentic503/376 clipped overlap and genuine Close/reopen/PNG; corpus31/28/3 unchanged. Later mouse-fallback evidence: public643pass/one optional local skip, configured aggregate644/644. On 2026-10-10 the user explicitly accepted all four scoped Linux desktop checks, including live outline after guarded held-mousemove fallback; this is reported manual acceptance, not automated proof. Supplemental inventory gate accepted:759 originals unchanged,30 exact comparison additions pinned. Unchanged whole-tree helper still exits1, not green. See [handoff/four manual checks](../superpowers/plans/2026-10-09-p2c-selection-revision-handoff.md). Prior RED-provenance/native-alias/rights/platform/BBS and exact shrink/reverse/zoom bitmap-registration limits remain; no full-P2/IME completion. |
| P2d — Big5 character banks and selector grid | Six fixed drawing categories plus complete All characters, a paged selector grid, F1–F12/glyph-click exact-byte placement, and profile-scoped remembered navigation. The specifically approved pinned Ruby 3.3.8 Big5-UAO repertoire contains 19,877 byte identities (19,782 pairs plus 95 printable ASCII); 741 identities unavailable in the pinned font/rendering coverage remain visible and disabled. | Follow the approved [P2d design](../superpowers/plans/2026-10-10-p2d-character-banks-design.md) and [implementation plan](../superpowers/plans/2026-10-10-p2d-character-banks-implementation.md). User reported passing all earlier Linux desktop checks and explicitly accepted the three [script-filter, oriented Blocks-bank and black-surround refinements](../superpowers/plans/2026-10-10-p2d-desktop-refinement.md). This is user-reported Linux acceptance, not new automation/screenshots or full P2/P2e acceptance. OS-level IME is optional future work, not an acceptance requirement. |
| P2e — Integration acceptance | Authentic combined edit/history/save/reopen/PNG workflows and independent review. | Existing native bank stage now covers authentic full-UAO503/376 combined bank/ordinary/split-colour edits, shaped clipped clipboard/overlapping Move, full-context history, two genuine save/Close/reopen cycles with continued bank editing, and exact artwork-only PNG despite visible UI overlays. Other four authentic original/diagnostic workflows retained; independent Sol review approved with no remaining findings. Final configured690/690 and all six focused bank stages pass; public689 pass/one optional skip. Five scoped Linux desktop workflows are user-reported accepted; the user subsequently confirmed plain-start banks and reopen/continued editing. See [closeout evidence](../superpowers/plans/2026-10-10-p2e-normal-launch-closeout.md) for calibration/failure history and final hashes. IME is optional future work; Windows/macOS, rights clearance and BBS fidelity remain unvalidated. |

P2's revised Linux scope is accepted: the user confirmed the remaining P2e
plain-launch/reopen check, alongside prior scoped desktop acceptance and automated
evidence. This is not cross-platform release acceptance or validated IME support.

P2d replaces the former P2d IME slice. The user subsequently removed OS-level IME
from mandatory P2/P5 requirements; composition is not a current acceptance gate.
This scope update supersedes earlier IME-mandatory wording in archived plans and
research, without implying incidental IME behavior works. The historical P5
reference here denotes platform readiness, now P6. Build tests alongside each
slice; P2e is not a deferred testing phase. Later-slice
interfaces and detailed semantics remain provisional. Preserve P1 accepted
profiles/resources/source bytes and deferred malformed-input limitations.

### P4 delivery slices

High-level breakdown agreed with the user on 2026-10-11. These slices refine the
P4 umbrella and do not change its overall acceptance gate. Current scoped outcomes
are recorded below; scoped Linux P4/P4f are accepted as of 2026-10-17 (see the
[gate inventory and handoff](../superpowers/plans/2026-10-17-p4-accepted-p5-handoff.md)). Each slice needs an
appropriately scoped reviewed design before coding. Architectural
changes also need a reviewed implementation plan; bounded existing-flow changes may
use the approved short chat-design workflow described in `AGENTS.md`.
Testing and review belong to each slice, not only the final acceptance slice.
See the [P4a fresh-session handoff](../superpowers/plans/2026-10-11-p4a-fresh-session-handoff.md).
That handoff contains the completed historical source/test-inspection gap audit and
the implemented bounded click-stamp slice; see its
[execution record](../superpowers/plans/2026-10-11-p4a-click-stamp-execution.md) for
automated evidence and scoped user-reported Linux acceptance. Consult the handoff before
re-auditing or designing P4 work.

| Slice | Focus | Completion gate |
| --- | --- | --- |
| P4a — Drawing basics | Character stamping and freehand drawing; foreground/background colour painting; character and colour sampling (eyedropper). | **Scoped Linux drawing basics accepted:** bounded spaces-only click-stamp, overwriting Freehand, physical-cell Colorize, and Eyedropper have automation/review and user-reported functional acceptance. Prior evidence remains in the [Stamp execution record](../superpowers/plans/2026-10-11-p4a-click-stamp-execution.md), [Freehand execution record](../superpowers/plans/2026-10-11-p4a-freehand-execution.md), and [Colorize execution ledger](../superpowers/plans/2026-10-11-p4a-colorize-execution.md), including its two nonblocking coverage notes. Click-Stamp remains spaces-only. Eyedropper final verification: all 13 sequential commands passed; public Node 770 passed/one optional skip, configured 771/771; corpus 28 supported renders/three exclusions. See the [Eyedropper execution ledger](../superpowers/plans/2026-10-11-p4a-eyedropper-execution.md). User acceptance is not per-case attestation, screenshot evidence, or independent native-platform proof. This completes scoped Linux P4a, not all P4. Windows/macOS readiness and BBS fidelity remain separate open gates. Eyedropper cursor styling is recorded as a P6 idea only. |
| P4b — Shape tools | Lines, rectangles, and ellipses. | Scoped Linux shapes accepted: Lines/Rectangle/Ellipse automation and review are recorded separately from user-reported desktop acceptance. The [Ellipse closeout](../superpowers/plans/2026-10-12-p4b-ellipses-execution.md#scoped-linux-acceptance-and-p4b-outcome) records completion of scoped P4b, not maximum rendered performance or cross-platform/BBS readiness. |
| P4c — Flood fill | Fill regions without corrupting two-cell characters. | Bounded first colour-bucket slice accepted: connected spaces/invisible flat-colour regions using Typing BG, visible/split barriers, preserved byte/owner integrity and history. See the [Fill acceptance](../superpowers/plans/2026-10-12-p4c-colour-fill-execution.md#scoped-linux-artist-acceptance); automation/review and user-reported Linux feedback are distinct. This does not establish general character/half-block fill or whole-P4 completion. |
| P4d — Split-colour workflow | Convenient, deliberate left/right split-colour creation and editing building on existing controls and validated behavior; keep ordinary-edit behavior distinct. | First Stamp/Freehand drawing slice accepted: dedicated split FG/BG, preview, stroke history, unchanged typing/shapes, and scoped `.mb5` save/reopen/continued drawing/PNG workflow. User reported “1-6 passed” on 2026-10-13; see the [execution evidence and six desktop checks](../superpowers/plans/2026-10-12-p4d-split-drawing-execution.md). This is user-reported scoped Linux acceptance, not independent observation, screenshots, or automation. It does not complete whole P4, future existing-character convenience work, cross-platform/IME validation, or BBS/ANSI fidelity. Automated evidence remains separately documented in the execution record. |
| P4e — Personal character banks | Favourites and custom F-key banks, distinct from ANSI colour palettes and P2d's fixed drawing banks. | Approved Tasks 1–5/Linux scope complete. Production integration, restart/authentic checks and independent correction review complete. Final automated matrix: all 27 commands exit 0, public core 893 pass/one optional skip, configured core 894/894, 509 identities unchanged. On 2026-10-16 the user reported all six integrated Linux desktop checks passed; this is manual acceptance, not automated proof. See the [execution record](../superpowers/plans/2026-10-13-p4e-personal-character-banks-execution.md). P4f/overall P4 and platform/rights/BBS gates remain separate. |
| P4f — Artist workflow acceptance | Combine drawing tools, selection/move/copy/paste, editable save/reopen, and PNG export; user-assisted web-drawer comparisons; publish supported repertoire and rendering limits. | Scoped Linux P4f/P4 accepted; see the [gate inventory](../superpowers/plans/2026-10-17-p4-accepted-p5-handoff.md). User reported “all five passed” on 2026-10-17 for create/rearrange, revise, history, save/reopen/continued editing and PNG. Separate automation: all 31 matrix commands exit 0; independent review found no blocking issues. Drawer feedback is limited/tentative, not exact twelve-case equivalence. See the [execution record](../superpowers/plans/2026-10-17-p4f-artist-workflow-execution.md) and [artist workflow guide](../development/artist-workflow.md). |

The P4 umbrella remains in force. Each slice's design must audit legacy algorithms
before reuse and must not reactivate CP437-specific behavior. Existing fixed character
banks, basic split-colour editing, selection/clipboard/history, and accepted storage/PNG
workflow are inputs to evaluate, not blanket approval of new behavior or APIs. This
decomposition does not settle general brush gestures, stroke history, fill criteria, UI design,
or persistence format. The handoff records the bounded implemented and user-accepted
click-stamp slice; it does not settle or authorize remaining P4a behavior. The
previously planned next-Freehand action is superseded by completed scoped P4a/P4d/P4e
work and accepted P4f integrated Linux workflows. Half-block drawing remains
research, not a first-release requirement; IME is optional. ANSI serialization,
the supplied corpus round-trip, and independent client acceptance are tracked
under P5.11. Cross-platform readiness and editable-project portability across computers/app
upgrades remain required before any permitted distribution under P6; rights and BBS
validation remain separate gates, with rights/portability constraints screened early in P5.

P4e now follows its separately approved personal-bank design and implementation
plan, covering exact byte/profile identity, naming, organization, persistence and
interaction with unchanged fixed banks. The earlier design-only follow-up is
superseded for that approved scope. Final integrated Linux acceptance was reported
by the user on 2026-10-16 and is recorded separately from automated evidence in
the P4e execution record linked above. P4f subsequently supplied the integrated
workflow checks and user acceptance; the final gate inventory closes scoped Linux
P4, not P6 platform/distribution readiness or universal rendering/BBS compatibility.

### P4.5 performance and responsiveness

P4.5 was closed on 2026-10-19 against the agreed usable-performance scope. The
user reports Windows is “fast enough to use for now,” covering typing/F-key
typing and selection Move. Approved local gates and automated checks passed;
broader native matched/cold and input-to-visible/frame/full-app-memory profiling
were not completed or claimed. This does not establish Moebius parity, Windows/
macOS release readiness, or P5 completion. Further optimization is deferred to
the P5 backlog. See the [P4.5 closeout and P5 handoff](../superpowers/plans/2026-10-19-p4-5-closeout-p5-handoff.md)
and [performance plan](../superpowers/plans/2026-10-17-p4-5-performance-plan.md).

The historical P4a status table above called eyedropper cursor styling a P6
idea; it is now a P5 refinement backlog item under the revised sequence.

### P6 readiness identity and acknowledgements follow-up

Release-preparation work is tracked in the [P6 readiness checklist](../platform-readiness.md#readiness-checklist):

- [ ] Create a new LunaGlyph acknowledgements presentation/artwork for the release,
  preserving required upstream credits, copyright/licence notices and third-party
  font/artwork attribution. Verify rights for any new or reused assets.
- [ ] Update the public project URL and release-facing links/metadata to the final
  release GitHub repository, once the user supplies its address. This current
  repository will become the private maintenance GitHub repository, not the public
  release destination. Repoint Help → Source Code and audit other Help links,
  README, package/build metadata and acknowledgements for links that need
  updating; keep genuine upstream credit links distinct from the LunaGlyph project link.
- [ ] Credit Paul Lopez as the author of LunaGlyph. Audit project-facing
  copyright notices for LunaGlyph's own work and preserve required Andy/Moebius
  and third-party notices for inherited work.

The final public repository URL is not yet specified. These P6 readiness
follow-ups do not authorize repository creation, publication, or visibility changes.

### P6 exact-file licensing and redistribution review (screen constraints early in P5)

The [exact-file attribution audit](pinned-font-attribution-audit.md) and
[notices](../../assets/fonts/NOTICES.md) are complete for the five unchanged
default fonts in the private development checkout. The user accepted this
source-checkout integration and attribution scope on 2026-11-23 and deferred
Windows installer bundling to P6.

Before public release, verify what the actual packages distribute and confirm
that each included mapping, font and derived asset meets its provenance,
notice, modification and availability obligations. Carry the completed audit
forward for unchanged files rather than repeating it. Close the open
public-package questions about AR PL UMing's in-memory face conversion and
the inherited material in WenKai, and review Ruby Big5-UAO source notices for
any derived mapping asset separately. This is not public release approval.

### P6 editable-project portability follow-up (screen constraints early in P5)

- [ ] Before public release, define and test editable-project portability across
  computers and application/runtime upgrades. Review a compatibility and resource
  restoration strategy, including behavior when required rendering resources are
  unavailable or differ. P3's accepted Linux workflow does not settle whether
  resources should be bundled, how migrations should work, or whether exact hashes
  remain the policy; those choices need a separate reviewed design and tests.
- [ ] Target `.mb5` retirement toward the end of v1, after P5.11 validates genuine
  PTT ANSI and the ANSI workflow can replace it for editing. Use the
  [P6 readiness checklist](../platform-readiness.md#readiness-checklist) to track
  the transition for existing projects, ANSI representation limits, and P8's
  `.mb5` workflow. Portability remains a requirement while `.mb5` is supported.

### P3 scoped Linux closeout

The user reported the requested P3 desktop check complete with all checks passing:
open artwork and change a character/split colours; save `.mb5`, close and reopen;
confirm appearance is unchanged and continue editing; export to a new PNG filename
and confirm it contains artwork only, without selection, guides, or previews. This
is scoped Linux desktop acceptance reported by the user, not automation, screenshots,
named-file or per-fixture proof. It does not establish full-corpus, cross-platform,
font-rights, BBS/ANSI, or IME acceptance.

The accepted scoped workflow uses the existing `.mb5` v1 UTF-8 JSON
`{format: 'moeB5ius-experiment', version: 1, state}` representation, retained without
migration. It preserves encoded identities, grid, per-half foreground/background,
source bytes/hash and import diagnostics, and rendering metadata. Font/mapping assets and
Undo history are not embedded; reopening starts with fresh history. Rendering and
editing require the exact mapping, font, face, geometry, palette, and OS/Electron/
Chrome software-rendering runtime. If required resources are unavailable or mismatch,
the valid project state is retained, while render/edit/save/export are blocked with
the existing recovery path; there is no silent substitution or automatic upgrade.
This contract is accepted for the current Linux setup only. Portability across
computers and application/runtime upgrades is P6 readiness work required before
any permitted distribution; see
the P6 follow-up above. At P3 closeout, `.ans` was read-only import. P5.11 later
added a scoped `.ans` copy save; broader editable ANSI serialization,
independent BBS fidelity and the supplied corpus round-trip remain tracked there.

Automation and independent review for P3a/P3b remain distinct from this manual
acceptance. Their execution records document commands, hashes, and limitations:
[P3a PNG delivery](../superpowers/plans/2026-10-10-p3a-png-delivery-execution.md)
and [P3b save-failure coverage](../superpowers/plans/2026-10-10-p3b-save-failure-execution.md).
Final P3b automation reported public 716 total (715 pass, one optional skip),
configured 716/716, and all six bank stages including authentic workflows and two
second true Close/reopen cycles. A subsequent identity recheck verified all 1,125
captured source/test/script/config/resource/font identities and final log hashes;
see `/tmp/opencode/p3-closeout-identity-recheck.json`. These reused results do not
claim P3 user acceptance from automation or extend coverage beyond their documented
scope. The closeout record is [here](../superpowers/plans/2026-10-10-p3-linux-closeout.md).

## 7. Architecture direction

The following responsibility boundaries guide implementation, without fixing APIs:

- **Encoding:** byte validity, mapping, representability, and original-byte identity.
- **Terminal interpretation:** coordinated ANSI/DBCS processing, cursor/control state,
  and profile-specific effects. A rigid tokenizer-before-decoder pipeline is not assumed.
- **Document operations:** terminal-addressable state and transactional editing rules.
- **Rendering:** glyphs, per-cell appearance, geometry, caching, and image output.
- **I/O:** source retention, editable-project storage and restoration, rendering metadata,
  PNG output coordination, later ANSI serialization, fidelity guarantees, and diagnostics.
- **Moebius integration:** UI actions, tools, composition input, history presentation,
  and application/file lifecycle adapted to the core contracts.

Core behavior must be testable without launching Electron. UI, rendering, and
cross-platform integration receive their own tests. Reuse undo infrastructure only
if it can preserve complete operation state; do not assume it already supports the model.

## 8. Verification and release criteria

Build tests alongside each capability, not as a final cleanup phase:

- Authentic corpus/converter-baseline comparisons now; independent reference-client
  comparisons for later BBS claims. Synthetic cases supplement real material.
- Codec tests for valid, invalid, truncated, duplicate-mapping, and unmapped bytes.
- Working-profile tests for supported controls, boundaries, and split-colour effects;
  actual terminal wrapping/control fidelity is validated in P5.11.
- Editing invariants, clipboard conversions, and undo/redo restoration.
- Editable save/reopen equality and continued editing; exported PNG versus the
  editor's documented rendering. BBS ANSI export equivalence is checked externally in P5.11.
- Tool behavior audited against the supported encoding repertoire.
- Font configuration, rendering, and packaging tests on each release platform. If
  optional IME is later implemented, test it on supported platforms before claiming
  support.
- Performance checks using representative artwork; define budgets from measured
  workloads rather than speculative full-repertoire pre-rendering.

For faithful BBS ANSI export, passing the project's own parser after serialization
is necessary but insufficient: importer/exporter may share a bug, so independent
  reference-client validation is required in P5.11. For PNG-first work, test declared
visual comparisons, edit invariants, save/reopen state, and PNG/display agreement;
do not demand client access or mark BBS validation complete by assumption.

## 9. Evolving the specification

Maintain three decision states: **confirmed requirement**, **provisional design**,
and **open research question**. Do not promote a design merely because code exists.

For each compatibility decision, record the question, evidence/fixture IDs, selected
behavior, alternatives, affected tests, and profile/spec version. Resolve conflicts
between clients explicitly; never silently redefine the reference target.

When new evidence changes behavior, preserve the original bytes, add the case to
the corpus, revise the relevant contracts and tests, and reassess affected milestones.
Scope changes require user agreement. Research gaps become owned tasks with a
validation method, rather than speculative implementation requirements.

Detailed subsystem specs and implementation plans follow milestone by milestone
after the relevant design review. Approval of this roadmap does not authorize every
future implementation or settle its unresolved technical choices.

## 10. Next review and planning handoff

1. Review this PNG-first revision and the
   [fresh-session handoff](../superpowers/plans/2026-10-04-png-first-handoff.md).
2. Do not repeat completed first-batch intake; keep source/rights gaps individually tracked.
3. Inspect Moebius integration hotspots and design the narrow V workflow, including
   explicit mappings, split-colour state, renderer/font strategy, and editable storage.
4. Review the written milestone design, then write/review its implementation plan
   and select execution method before product implementation.

No foundation is currently marked complete by this document. Existing research and
upstream code are inputs to validation, not evidence that the gates have passed.
