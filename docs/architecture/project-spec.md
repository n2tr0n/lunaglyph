# MoeB5ius — Living Project Specification

Status: Draft for review

Date: 2026-10-04

## 1. Purpose and success

MoeB5ius is a modern, drawing-oriented editor for authentic Taiwanese Big5
ANSI/BBS artwork. It preserves the useful workflow and UI of Moebius while
replacing its single-byte assumptions with a byte-aware, terminal-cell-based core.

The first artist-ready release succeeds when an artist can:

1. Open authentic artwork within the documented compatibility profile.
2. See the intended character placement, colours, and dual-colour effects.
3. Edit Chinese and ASCII naturally, including through an OS-level IME.
4. Create artwork with the essential drawing tools and dual-colour controls.
5. Save Big5 ANSI that reproduces the intended result in the selected reference client.
6. Export an image reflecting the editor's documented rendering configuration.

Artists should not need to understand lead/trail bytes, continuation cells, or
ANSI serialization to use the ordinary editing workflow.

Linux is the initial development and validation platform. A public release must
also be validated and packaged for Windows and macOS. Internal Linux milestones
do not establish cross-platform readiness.

## 2. Scope and authority

### Confirmed requirements

- Focus on Taiwanese PTT/PCMan-style Big5 ANSI, not generic Unicode terminal editing.
- Preserve meaningful byte identity and terminal semantics; never silently normalize
  historical content through Unicode.
- The terminal grid owns placement, width, and wrapping; fonts render into that grid.
- Support dual-colour / 雙色字 import, rendering, editing, creation, and export.
- Reuse the Moebius workspace and workflow where practical, with a new independently
  testable Big5 core. Upstream internals are not authoritative for Big5 behavior.
- Establish compatibility through authentic raw files and reproducible reference output.
- Check provenance and redistribution rights before bundling third-party artwork or fonts.

### Initial working target, not yet a settled profile

PTT/PCMan-style Taiwanese ANSI, approximately 80-column terminal semantics,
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

- Collaboration and associated server/web-client changes
- Broad preservation of unrelated upstream file formats and character sets
- Every Big5 vendor extension, HKSCS, or generic Unicode ANSI
- Full terminal emulation or arbitrary browser text layout
- A richer native project format, unless a demonstrated fidelity requirement needs it
- Advanced convenience features that do not support the agreed baseline

### Documentation roles

- This document owns product scope, milestone dependencies, and acceptance gates.
- `big5-design.md` remains supporting architectural research. Its object shapes,
  helper APIs, and rendering preferences are proposals, not approved interfaces.
- Foundation work will produce focused compatibility, corpus, model, codec/I/O,
  and rendering documents, linked here when created.
- [Converter research](converter-research.md) records the source and limitations
  of supplied converter-generated PNGs and candidate dual-colour/rendering techniques.
  It is supporting research, not a compatibility profile or completed foundation gate.
- `AGENTS.md` supplies agent guidance. Shortening its repeated architectural material
  is a separate documentation task, not a prerequisite for this roadmap.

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

This milestone establishes evidence and validates candidate rules. It does not
require completing the production editor, IME integration, or serializer first.

### F1. Authentic compatibility corpus

| Task | Owner | Output / completion evidence |
| --- | --- | --- |
| F1.1 Provide existing raw Big5 artwork | User | Original byte files, source notes, and any known permissions; explicitly identify unavailable material. |
| F1.2 Provide existing dual-colour samples | User | Raw samples and notes about their intended appearance or origin. |
| F1.3 Provide available reference images | User | Images linked to the corresponding raw files and known client/font configuration. |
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

### F2. Defined compatibility profile

| Task | Owner | Output / completion evidence |
| --- | --- | --- |
| F2.1 Identify available reference-client access | User | Existing clients/environments and access constraints, or a recorded lack of access. |
| F2.2 Research and select reference client/version | Joint | Comparison of candidates and documented rationale for the initial authority. |
| F2.3 Establish reproducible reference setup | Joint | Client/version, OS, settings, fonts, capture procedure, and usable setup instructions. |
| F2.4 Investigate terminal and encoding behavior | Agent | Corpus-backed observations of mappings, SBCS behavior, controls, wrapping, boundaries, blink/brightness, and dual-colour. |
| F2.5 Publish initial compatibility profile | Joint | Versioned supported behavior, explicit exclusions, and disposition of client disagreements. |

**Gate:** expected behavior is testable against a named reference configuration.
Unresolved cases are excluded or explicitly experimental, not implicitly supported.
Choosing the client is an early research task; no client is preselected by this spec.

### F3. DBCS-aware document model

| Task | Owner | Output / completion evidence |
| --- | --- | --- |
| F3.1 Compare candidate representations | Agent | Trade-offs for byte identity, terminal addressing, dual-colour, malformed input, and partial overwrites. |
| F3.2 Define editing and attribute semantics | Joint | Ordinary character operations versus deliberate per-cell/dual-colour operations; cursor, selection, clipboard, boundary, and undo rules. |
| F3.3 Validate the candidate with focused experiments | Agent | Tests exercising authentic difficult cases and the proposed invariants. |
| F3.4 Specify model interfaces | Agent | Responsibilities, operation contracts, dependencies, and documented invariants. |

**Gate:** the candidate represents required corpus behavior without discarding
byte/cell information. Ordinary editing preserves documented integrity rules;
specialized operations can express required historical effects. Continuation cells,
whole-character deletion, and selection expansion remain proposals until validated.

### F4. Big5/CP950 codec and I/O rules

| Task | Owner | Output / completion evidence |
| --- | --- | --- |
| F4.1 Evaluate mapping sources and codec candidates | Agent | Profile fit, licensing, duplicate mappings, extensions, and encode/decode limitations. |
| F4.2 Define preservation and error policies | Joint | Original-byte retention, malformed/unmapped input, unsupported Unicode input, and explicit warning/failure rules. |
| F4.3 Investigate ANSI/DBCS interaction | Agent | Tests and observations covering control changes, pending bytes, boundaries, and dual-colour sequences. |
| F4.4 Define import/export and input contracts | Agent | Raw stream handling, IME/clipboard conversion rules, metadata policy, and exact-byte versus semantic fidelity guarantees. |
| F4.5 Validate the rules independently of UI | Agent | Codec and parser experiments using corpus cases and targeted synthetic tests. |

**Gate:** tested rules preserve required byte identity and terminal semantics.
Retention of character bytes alone is not treated as preservation of the complete
ANSI stream; control history and source retention requirements are explicitly assessed.

### F5. Reference rendering and font baseline

| Task | Owner | Output / completion evidence |
| --- | --- | --- |
| F5.1 Provide existing font research | User | Sources, notes, candidate names, and known licensing information. |
| F5.2 Evaluate fonts and redistribution options | Agent | Provenance/license assessment; bundled versus user-installed strategy. Restricted font files are not committed. |
| F5.3 Establish reference geometry and appearance | Joint | Cell dimensions, glyph placement, palette, rasterization configuration, and dual-colour reference captures. |
| F5.4 Compare rendering strategies | Agent | Evidence-based comparison of controlled canvas rendering, glyph atlases, and caching approaches. |
| F5.5 Define rendering comparison procedure | Agent | Reference fixtures, image capture conditions, measurable comparison criteria, and justified tolerances. |

**Gate:** a reproducible reference configuration and legally viable font strategy
enable meaningful comparisons. A tolerance must not hide placement, attribute,
or dual-colour errors. Cross-platform appearance remains a later release gate.

### Foundation dependencies

Begin corpus contributions, reference-client selection/setup, and font research
together. Use the resulting observations to refine the profile. Model and codec
experiments then inform each other; neither should be finalized in isolation.
Return to the corpus/reference setup whenever an experiment exposes missing evidence.

## 5. Milestone V — Fork viability checkpoint

Connect the candidate core to one narrow Moebius workflow:
display a fixture, replace a character, undo the replacement, and export.
Include a difficult dual-colour case in the feasibility assessment.

**Gate:** demonstrate clear integration boundaries and identify the required tool/UI
migration surface. Avoid dispersed encoding special cases. If adaptation requires
pervasive workarounds or cannot express validated behavior, review the architecture
with the user before proceeding. A fresh application remains an option, not an
automatic fallback.

## 6. Production delivery milestones

| Milestone | Deliverables | Acceptance gate |
| --- | --- | --- |
| P1. Reliable import and rendering | Production byte-aware import, terminal interpretation, fixed-grid rendering, source retention, and unsupported-case diagnostics. | Supported starter-corpus files match reference placement, colours, and required dual-colour behavior under the comparison procedure. Unsupported content is not silently corrupted. |
| P2. Safe basic editing | Cursor, insert/delete, selections, move/copy/paste, undo/redo, and OS-level Traditional Chinese IME; specialized dual-colour behavior kept distinct from ordinary edits. | Automated operation/invariant tests and Linux interaction tests cover ordinary and difficult cases, composition, boundaries, and unsupported input. |
| P3. Faithful export | Big5 ANSI serialization, explicit preservation guarantees, external-client verification, then semantics-preserving PTT-oriented optimization and diagnostics. | Unchanged and edited fixtures reproduce intended output in the reference client. Exact-byte guarantees are tested where promised; optimization has separate equivalence tests. |
| P4. Artist-ready workflow | All agreed essential tools, art-focused character picker, dual-colour creation/editing controls, and image export. | Tool-by-tool tests and complete artist workflows demonstrate no unintended damage to bytes, attributes, or character boundaries. Image export agrees with documented editor rendering. |
| P5. Public-release readiness | Linux/Windows/macOS packaging, IME/font/rendering validation, licensing review, user documentation, artist testing, and published compatibility limits. | The release acceptance matrix passes on all three platforms; distributions contain only permitted assets and accurately describe supported behavior. |

V depends on validated foundation candidates. P1 builds on V and the foundation
contracts; P2 builds on P1; P3 validates edited output from P2; P4 completes the
agreed artist-ready scope; P5 gates public release. Test serializers and tool probes
may be needed earlier to validate assumptions without prematurely shipping them.

## 7. Architecture direction

The following responsibility boundaries guide implementation, without fixing APIs:

- **Encoding:** byte validity, mapping, representability, and original-byte identity.
- **Terminal interpretation:** coordinated ANSI/DBCS processing, cursor/control state,
  and profile-specific effects. A rigid tokenizer-before-decoder pipeline is not assumed.
- **Document operations:** terminal-addressable state and transactional editing rules.
- **Rendering:** glyphs, per-cell appearance, geometry, caching, and image output.
- **I/O:** source retention, metadata, serialization, fidelity guarantees, and diagnostics.
- **Moebius integration:** UI actions, tools, composition input, history presentation,
  and application/file lifecycle adapted to the core contracts.

Core behavior must be testable without launching Electron. UI, rendering, and
cross-platform integration receive their own tests. Reuse undo infrastructure only
if it can preserve complete operation state; do not assume it already supports the model.

## 8. Verification and release criteria

Build tests alongside each capability, not as a final cleanup phase:

- Authentic corpus/reference comparisons; synthetic cases supplement them.
- Codec tests for valid, invalid, truncated, duplicate-mapping, and unmapped bytes.
- Terminal-state tests for controls, wrapping, boundaries, and dual-colour effects.
- Editing invariants, clipboard conversions, and undo/redo restoration.
- Import/export equivalence checked both internally and in the reference client.
- Tool behavior audited against the supported encoding repertoire.
- IME, font configuration, rendering, and packaging tests on each release platform.
- Performance checks using representative artwork; define budgets from measured
  workloads rather than speculative full-repertoire pre-rendering.

Passing the project's own parser after serialization is necessary but insufficient:
the importer and exporter may share a bug. External reference validation is required.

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

1. Review and approve or revise this top-level specification.
2. Create the foundation task tracker and begin the individual material requests.
3. Define the first bounded research effort around corpus intake and reference setup.
4. Write and review its detailed plan before execution.

No foundation is currently marked complete by this document. Existing research and
upstream code are inputs to validation, not evidence that the gates have passed.
