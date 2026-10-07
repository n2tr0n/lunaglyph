# P1 — Converter-baseline import and Big5-only consolidation

Date: 2026-10-06
Status: Consolidated written spec and P1a implementation plan approved by the user; subagent-driven execution authorized in the existing fresh branch. P1b/P1c plans remain future reviews.

## 1. Intent and authority

Turn the accepted narrow Linux Big5 proof into the sole normal MoeB5ius application workflow, and assess import/rendering coverage across all 31 existing starter files. Preserve the tested byte identities, fixed grid, independent split attributes, history, editable save/reopen, and PNG path.

At preparation time, the user had approved staged consolidation, the import/preservation policy, application workflow and dependency classifications, and verification gates in this session. Those conversational approvals permitted preparing this spec, but did not yet constitute approval of the written artifact or its future implementation plan. The subsequent written-spec/P1a approval is recorded in the status above.

The long-term goal includes as many useful Moebius artist tools as make sense for Big5 artwork. P1 must preserve useful algorithms and infrastructure for later adaptation rather than treating all upstream tool code as obsolete. Unsafe tools remain unloaded and unavailable.

The living authority is `docs/architecture/project-spec.md`. Research documents supply evidence, not universal encoding or terminal authority. The converter-aligned working visual baseline is not proven PTT/PCMan compatibility.

This file was prepared externally under Plan-mode restrictions and moved into the repository after the user approved P1a execution and left Plan mode. Do not stage, commit, or push; Git actions remain user-managed.

## 2. Context and evidence

Read-only inspection found a clean working tree on `P1-and-Big5-only-consolidation-design`, tracking its corresponding origin branch. HEAD was `d139e65`, the merged narrow-proof work. Recheck Git state before implementation; this observation is not a future-state guarantee.

Essential inputs:

- `docs/architecture/project-spec.md` and the current direction note in `big5-design.md`.
- `docs/superpowers/plans/2026-10-04-png-first-handoff.md`.
- `docs/superpowers/plans/2026-10-06-big5-integration-acceptance.md`.
- `docs/superpowers/plans/2026-10-06-big5-rendering-review.md`.
- `docs/superpowers/plans/2026-10-06-big5-only-roadmap-update.md`.
- `docs/architecture/test-corpus.md`, `converter-research.md`, `aac-data-research.md`, and `fileformat-big5-research.md` as relevant mapping/rights evidence.
- Existing Big5 core, shared workspace helpers, application lifecycle and tests.

The proof is human-accepted for B5-0021 and B5-0012 on Linux. Historical automated results are recorded in its acceptance document, not newly reproduced by this design session.

Known migration surfaces:

- `app/controller.js` selects Big5 or legacy before loading modules.
- `app/moebius.js` and `app/window.js` default new windows to legacy; `.mb5` selects Big5, while ordinary `.ans` opens select legacy.
- `app/menu.js` mixes legacy menus and IPC with the narrow Big5 workflow.
- `app/backend-ipc.js` supplies temporary backend isolation and sender checks.
- `app/legacy-controller.js` eagerly loads tools whose dependencies include the legacy document, keyboard, palette, and serializers.
- `app/big5/import.js` currently rejects unsupported mappings/controls, incomplete tails and over-80-cell physical rows.
- `app/big5/profile.js` has a proof-specific ten-choice picker requirement.
- `app/big5/project.js` pins exact profile/rendering resources; merely replacing the configured profile would block older projects.

The 31-file intake contains 393 distinct observed structural pairs, mapping disagreements, two incomplete ANSI tails, an SGR-5 case, tall documents and an over-width physical row. Existing research records AAC primary decoding agreement with Ruby UAO observations across those pairs. This informs profile expansion; it does not approve blanket UAO support.

Do not repeat material acquisition or original intake. Reuse ignored local manifests and resources, which are absent from clones. Originals, private reports, frozen snapshots, fonts and full supplied tables remain local-only pending rights review.

## 3. Scope and selected approach

Use staged consolidation within one P1 milestone:

1. Establish the complete corpus support/diagnostic matrix and dependency inventory.
2. Extend the existing tested core within the declared working profile.
3. Make Big5 the sole normal application workflow.
4. Retire verified legacy-only routes while preserving useful migration candidates.
5. Verify the resulting application and review new supported visual baselines.

Alternatives considered:

- Consolidation before coverage: smaller first change, but greater risk of removing dependencies before broader artwork exposes their value.
- Migrating full tools alongside consolidation: brings drawing earlier, but expands P1 into new editing semantics and obscures import/rendering validation.

P1 includes assessment of all 31 files, not a guarantee that all become editable or visually accepted. Blocked files receive explicit outcomes and reasons.

Out of scope: full basic editing and IME (P2), broader storage/PNG hardening (P3), full artist tools/picker (P4), public-release packaging and cross-platform acceptance (P5), collaboration, and faithful BBS ANSI export. Genuine Big5 `.ans` saving remains the eventual goal and needs a separate serialization/preservation design; JSON must not be renamed to `.ans`.

## 4. Responsibility boundaries and data flow

Preserve the independently testable core boundaries:

- Mapping/profile: byte validity, identity lookup, explicit supported repertoire and resource identity.
- Import: coordinated ANSI/DBCS interpretation under the physical-row visual profile, immutable source retention and diagnostics.
- Model/operations/history: fixed terminal-cell ownership, complete transactions and validated atomic edits.
- Renderer: fixed geometry, per-cell appearance, strict clipping and artwork-only PNG output.
- Project I/O: editable-state validation/restoration, source integrity and exact resource resolution.
- Application integration: startup, file routing, menus, window lifecycle, user-visible diagnostics and validated IPC.

Opening follows raw bytes/project data -> validated candidate -> required-resource resolution and rendering -> session activation. Failed candidates never replace the active document. Preserve the existing distinction for structurally valid projects with unavailable exact resources: they may activate in an explicitly blocked recovery state, with editing/export disabled until resources resolve. User actions flow through the supported session command boundary, not legacy raw cell writes.

No generic plugin system, speculative full terminal emulator, or wholesale core rewrite is required. Concrete helper names and file decomposition belong in the reviewed implementation plan.

## 5. Import, profile and preservation contract

### Mapping and resource identity

Prepare a versioned corpus working profile targeting the 393 observed pairs, using existing AAC/Ruby-UAO agreement as evidence. Verify identity and selected-font coverage for additions. Unresolved mappings or missing glyphs remain explicit limitations rather than invented substitutions.

Preserve printable ASCII as one-byte, one-cell content within Big5 documents. Preserve exact two-byte identities and aliases; Unicode is lookup metadata, not a normalization authority. Repertoire expansion does not automatically expand the proof picker or implement P4's artist picker.

Existing projects must reopen with their original exact profile/font/rendering resources. Preserve access to the old profile identity alongside the new identity; do not reinterpret an old project using a new profile or silently rewrite its metadata. Retaining old Big5 profiles does not retain a CP437 backend.

### Layout and rendering

Retain the 80-cell physical-row interpretation for ANSI import, existing supported LF/CRLF handling, independent half attributes and fixed geometry. Keep Canvas strict cell clipping and the approved rendering configuration. No speculative wrapping or browser-determined advance.

Validate tall documents within the existing bounded resource model. The current 300-row bound includes the intake's recorded 266-line maximum, but actual import dimensions and trailing-line behavior still require tests. Resource limits remain explicit; changes require evidence rather than unbounded allocation.

### Supported and unsupported cases

- Supported content imports into a validated editable document with exact original source bytes retained separately from edited cells.
- An incomplete final ESC or ESC-[ may open with a warning if the preceding content is otherwise supported and no DBCS pair remains incomplete. Preserve the exact tail in source bytes; it produces no invented cells or attributes. This exception does not authorize ignoring arbitrary truncated controls elsewhere.
- SGR 5, row overflow, unsupported controls, malformed pairs, unresolved mappings and other unsupported visual behavior block editable import initially, with precise diagnostics.
- Do not silently repair, normalize, replace, clip, wrap, or partially activate a rejected import.
- For blocked imports, leave the source file unchanged and the existing session intact. Report its path and diagnostic; do not describe it as an editable document or assume `.mb5` archival support for a failed import.

Each diagnostic identifies a stable reason and byte offset where meaningful. User-visible warnings must also survive editable save/reopen. The current project schema stores diagnostic strings; if structured persisted diagnostics require a schema change, specify versioning and old-project compatibility in the implementation plan rather than altering version 1 silently.

## 6. Big5-only application workflow

- Startup without a file opens a blank Big5 document. New creates another Big5 document.
- Open routes `.ans` to Big5 source import and `.mb5` to editable-project loading through the same supported workflow. Dialog, command-line and OS file-open routes share the classification rules. Unsupported formats fail explicitly rather than selecting legacy.
- Opening within an existing window respects its dirty-state confirmation and candidate preparation. Newly opened files do not bypass session validation.
- Save/Save As use provisional editable `.mb5`; PNG export remains available. No `.ans` Save option until a real serializer exists.
- Missing or mismatched profile/font resources display a clear setup/recovery state. No CP437 fallback or silent system-font substitution. P1 need not bundle assets or establish release-ready first-run installation.
- Preserve existing safe close, save/revert, undo/redo and resource recovery behavior.
- Menus and controls expose only implemented Big5 actions. Remove misleading legacy/network entries and experiment-specific routing labels without presenting unfinished tools as available.

Sender/window validation survives removal of the temporary dual-backend facade. Each live IPC handler must validate its sender and relevant payload; removing legacy guards is not permission to accept arbitrary renderer IDs.

## 7. Dependency and artist-tool migration audit

Every proposed removal needs a recorded dependency decision, including indirect imports, HTML/script references, IPC routes, tests, build scripts and package dependencies. No deletion solely because a module originated in Moebius.

| Classification | Intended treatment |
| --- | --- |
| Retain | Workspace layout, viewport/preview/zoom, window infrastructure, Big5 core/history/I/O, attribution and required licences |
| Adapt | Startup/controller routing, menus, file lifecycle, relevant preferences, diagnostics/status and validated IPC |
| Preserve for later migration | Useful brush, line, rectangle, ellipse, fill, sampling, selection, clipboard, overlay and transformation algorithms/infrastructure |
| Retire after dependency verification | CP437 backend activation and legacy-only serializers/font menus; collaboration/chat/server routes; unrelated online integrations and exclusive dependencies |

For each artist-tool candidate, record reusable code, unsafe dependencies, intended later milestone and unresolved semantics. Preserve useful code in its existing location unless targeted extraction is justified by a dependency being retired. Preservation does not require retaining an executable legacy document/backend or loading these modules at startup.

Future adaptations must use centralized validated Big5 document operations. Legacy `block.code`, raw shifts, CP437 input and incomplete undo records are not acceptable integration interfaces.

Transforms such as rotation/mirroring require character-aware design; do not assume every glyph has a valid transformed byte identity. Half-block drawing remains research. Long-term tool reuse is a goal, not a promise to reproduce every CP437-specific action.

Preferences must expose only working behavior. Preserve unrelated existing user settings on disk rather than destructively rewriting them merely because their UI routes are retired. Package/dependency removal follows reachability evidence, not a blanket list.

## 8. Corpus coverage and visual review

For every starter file, record:

- Stable corpus ID and local source/reference identity.
- Selected profile, font and rendering configuration.
- Import outcome: supported, supported with diagnostics, or blocked.
- Mapping/font coverage and every known exclusion.
- Relevant dimensions, placement, colours, half attributes and geometric checks.
- Visual-review status, comparison evidence and acceptance decision, distinct from parse success.

Keep public reports within existing provenance/rights limits. Original names, hashes, artwork and private derived tables remain local where publication is not permitted.

The original two approved snapshots remain unchanged and exact. For additional supported fixtures, compare against the supplied converter images under documented settings, investigate differences, and obtain review before freezing new working snapshots. Do not hide placement/attribute errors behind global tolerances or automatically regenerate baselines on failure.

The accepted Canvas profile deliberately differs from converter font bleed/rasterization. New comparisons must retain that distinction and account for unexplained differences rather than claiming literal converter equality or BBS fidelity.

## 9. Verification and completion gates

### Independently testable checks

- Profile additions, encoded aliases, ASCII, unresolved mappings and exact old/new resource selection.
- ANSI/DBCS interaction, interbyte SGR, retained incomplete tails and precise failure offsets.
- Unsupported SGR/controls, malformed/truncated pairs, overflow and row/resource bounds.
- Fixed-grid ownership and per-half attributes; original-source integrity.
- Warning persistence, editable save/reopen equality and continued editing.
- Candidate activation: failed/cancelled Open leaves state/history unchanged.
- Existing edit/history invariants and explicit rejection of unsupported commands.

### Electron/Linux checks

- Startup/New/Open through dialog, command-line and applicable OS routes never activate legacy.
- Missing resources, recovery, form focus/menu shortcuts and sender-validated IPC.
- Dirty-close prompts, save cancellation/failure, revert, actual close/reopen and continued editing.
- Supported tall artwork, chunk boundaries, preview/zoom and fixed-cell rendering.
- Exported decoded PNG equals artwork pixels and excludes selection/UI overlays.
- Exact regression checks against both existing accepted snapshots and any newly reviewed baselines.
- Retired routes and backend/tool modules are not loaded; shared retained infrastructure still works.

### Evidence boundary

Public synthetic tests remain runnable without private assets. Mandatory local acceptance requires authentic inputs, pinned profiles/font/runtime and reviewed snapshots; missing assets cannot count as passing acceptance. Synthetic tests supplement rather than replace authentic coverage.

P1 is complete only when all 31 files have reviewed outcomes, supported files meet their documented visual criteria, preservation/lifecycle checks pass, the application has one Big5 workflow, and the dependency audit demonstrates that retired routes have no necessary live consumers and useful tool candidates remain available for later adaptation.

Blocked cases stay visible and do not count as supported. Linux P1 acceptance is not cross-platform release readiness, completion of P2–P4, universal Big5 support or BBS fidelity. No third-party assets are bundled without rights review.

## 10. Review and implementation handoff

### Execution granularity update

The user approved splitting the oversized implementation batch while retaining this umbrella design: P1a covers corpus import/rendering and begins a non-destructive dependency inventory; P1b delivers the sole Big5 application workflow and exact-resource lifecycle; P1c performs reviewed retirement and final umbrella acceptance. Each stage requires a separate reviewed implementation plan and leaves a working application. No legacy deletion or application routing change belongs in P1a. Completion of P1a alone is not completion of P1.

Current checklist:

- [x] Inspect context, branch/status/log and relevant integration/core surfaces.
- [x] Confirm 31-file scope and long-term useful artist-tool reuse intent.
- [x] Compare approaches and obtain staged-boundary approval.
- [x] Obtain conversational approval for import/preservation, application consolidation and verification sections.
- [x] Write consolidated spec in the explicitly permitted Plan-mode location.
- [x] Self-review the written spec for placeholders, consistency, scope and ambiguity; clarify failed imports versus valid resource-blocked projects.
- [x] Obtain user review/approval of this written spec.
- [x] Invoke writing-plans, prepare/review the P1a implementation plan and select subagent-driven execution.
- [x] Switch out of Plan mode before repository modifications or implementation; user approved the current checkout.

The implementation plan must make the dependency audit actionable, identify exact affected files/tests, define profile/resource compatibility and any diagnostic schema changes, and sequence work so the accepted proof remains protected. Discoveries that require different interpretation semantics or a broader model must return to design review rather than silently expanding P1.

No implementation, new test run, package installation, asset modification or Git mutation is claimed by this spec.
