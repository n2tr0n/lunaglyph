# MoeB5ius — Agent Guide

## Purpose and scope

MoeB5ius is a pre-alpha fork of Moebius for creating, editing, loading,
rendering, and saving authentic Taiwanese Big5 ANSI/BBS artwork.
It is not a generic Unicode terminal editor with Chinese font support.

Preserve Moebius's useful workflow and UI while developing an independently
testable Big5 core. Upstream SBCS internals must not dictate Big5 behavior.
Validate that integration direction at the fork viability checkpoint.

The intended artist-ready release includes essential drawing tools, Chinese IME,
and dual-colour / 雙色字 creation and editing. Linux is the development platform;
a public release requires Windows and macOS validation too.
Collaboration and unrelated legacy formats are deferred. Half-block drawing is
a research item, not a first-release requirement.

## Repository changes and commits

- Create and edit repository files as needed for the user's requested task,
  including new documentation, plans, tests, and source files. New files do not
  need separate permission merely because they are in the repository.
- Respect active harness restrictions such as Plan mode and keep changes within
  the requested scope. Preserve unrelated user work.
- Keep project plans in the repository under `docs/superpowers/plans/`.
  If Plan mode requires a temporary external plan location, move the plan into
  the repository once file edits are permitted; do not leave the authoritative
  plan outside the repository.
- The user manages commits through VS Code.
- Do not stage changes, create or amend commits, or push changes unless the user
  explicitly requests the specific Git action. Approval to edit files is not approval
  to stage or commit them.
- Leave agent changes unstaged for user review. Do not unstage or alter existing
  user-staged changes.
- Skill workflows that request staging or committing do not override this rule.
- Read-only Git inspection is allowed.
- Completion summaries should identify changed files and verification results;
  leave committing to the user.

## Required reading and document status

Before architectural work, read:

- [Living project specification](docs/architecture/project-spec.md): product scope,
  foundation tasks, milestones, and acceptance gates. Approved by the user as the
  initial living roadmap; its document status still says draft. Roadmap approval
  does not approve every future implementation or settle provisional designs.
- [Big5 architecture research](docs/architecture/big5-design.md): detailed rationale,
  candidate designs, and open questions. Draft proposals are not settled APIs.

Read relevant subsystem specifications and compatibility evidence when available.
`docs/architecture/big5-compatibility.md` and
`docs/architecture/test-corpus.md` are planned documents, not existing authorities.
Do not treat code, unchecked tasks, or illustrative object shapes as validation.
If documents conflict, surface the conflict rather than silently choosing a rule.

## Non-negotiable rules

- **Bytes, characters, cells, and glyphs are distinct.** ASCII normally occupies
  one byte/cell; a valid Big5 character normally occupies two bytes/cells.
- **The terminal grid owns layout.** Fonts render into fixed cells; browser text
  layout must not determine advance, occupancy, or wrapping.
- **Preserve original encoding information.** Unicode is useful for identity and
  input, but must not be the sole representation when it loses byte semantics.
  Never silently normalize byte sequences that map to the same Unicode character.
- **Coordinate ANSI and DBCS interpretation.** Do not process a potential lead byte
  as an independent glyph or let control parsing destroy encoded content.
- **Do not finalize dual-colour behavior speculatively.** A two-cell glyph may need
  per-cell attributes or more detailed history; one shared fg/bg pair is not assumed.
- **Keep editing semantics evidence-based.** Continuation cells, cursor snapping,
  whole-character edits, and selection expansion remain candidate rules until
  validated. Ordinary edits must preserve the agreed integrity invariants;
  deliberate dual-colour/cell operations must retain required historical effects.
- **Treat IME composition as committed text input, not individual key presses.**
  Check representability in the target profile; never route Big5 input through
  CP437 conversion or silently substitute unsupported characters.
- **Preserve malformed and unsupported content.** Retain source bytes and document
  limitations instead of inventing a normalization rule or silently discarding data.
- **Optimize only after correctness.** ANSI optimization and PTT line-byte reduction
  must not change terminal behavior. State exact-byte versus semantic guarantees.
- **Verify redistribution rights.** Check provenance and licensing before committing
  third-party artwork, fonts, or derived font assets. Restricted material stays local;
  record permissible hashes, source links, and notes instead.

## Compatibility target and unknowns

The working target is PTT/PCMan-style Taiwanese ANSI, approximately 80 columns,
with Big5/CP950-compatible encoding and traditional ANSI colours.
An 80-column row has exactly 80 terminal cells, not 80 logical characters.

The reference client/version, exact encoding mappings, font/geometry, wrapping,
boundary behavior, blink/brightness, and dual-colour semantics require research.
Do not broaden the target to every Big5 extension or modern Unicode terminal.

When behavior is unknown: preserve bytes, find an authentic example, compare
reference clients, document the observation, add a regression case, then implement.
Record client disagreements explicitly rather than assuming all clients agree.

## Development priorities

Start with the five foundations, each backed by documented evidence:

1. Authentic raw-file corpus with provenance and reference output
2. Defined compatibility profile and reproducible reference-client setup
3. Validated DBCS-aware document model and editing semantics
4. Tested codec and I/O rules, including preservation and error policies
5. Reference rendering geometry and legally viable font baseline

These are validation workstreams, not a requirement to build the whole editor first.
Corpus collection, client selection, and font research inform model/codec experiments.
Track each user material contribution separately; unavailable material opens a
specific acquisition task rather than making an evidence gap disappear.

Follow the project roadmap: foundations → fork viability → import/render → safe
editing and IME → faithful export → artist tools → cross-platform release readiness.
Plan and review work per milestone; do not polish UI around an unvalidated model.

Reuse canvas/UI infrastructure, palettes, tool algorithms, history, and ANSI concepts
where their assumptions remain valid. Centralize document operations and invariants
instead of adding encoding exceptions throughout tools. Keep core behavior testable
without Electron; avoid unrelated refactoring or expanding deferred scope.

## Verification

- Use authentic raw Big5 files; synthetic tests supplement rather than replace them.
- Compare placement, colours, glyph geometry, and dual-colour effects with documented
  reference configurations. Tolerances must not conceal semantic errors.
- Test codecs, control/DBCS interaction, malformed input, boundaries, editing,
  clipboard, undo/redo, and unsupported input independently where practical.
- Verify unchanged and edited exports in the reference client. Internal parse/save/
  reparse alone is insufficient because importer and exporter may share a bug.
- Validate IME, fonts, rendering, and packaging on all three release platforms.
- Run relevant checks before claiming success; report untested behavior and gaps.

## Upstream hotspots

Audit one-byte `block.code`, 256-glyph fonts, CP437 input, raw cell shifts,
and one-byte serialization assumptions in:

- `app/libtextmode/{ansi,encodings,font,textmode,libtextmode}.js`
- `app/document/doc.js`
- `app/document/input/keyboard.js`
- `app/document/tools/{cursor,select,clipboard,brushes,shifter}.js`

The goal is authentic terminal-art creation without exposing encoding complexity
to artists—not merely displaying recognizable Chinese characters.
