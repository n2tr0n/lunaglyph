# MoeB5ius — Agent Guide

## Purpose and scope

MoeB5ius is a pre-alpha fork of Moebius for Taiwanese Big5-family artwork.
The near-term priority is drawing, split-colour editing, editable save/reopen,
and PNG export against a documented converter-aligned visual baseline.
It is not a generic Unicode terminal editor with Chinese font support.

Real PTT/PCMan compatibility and faithful BBS ANSI export are deferred, not
abandoned. Do not block the PNG-first experiment on reference-client access or
describe converter-baseline agreement as proven BBS compatibility.

Preserve Moebius's useful workflow and UI while developing an independently
testable Big5 core. Upstream SBCS internals must not dictate Big5 behavior.
Validate that integration direction at the fork viability checkpoint.

The intended artist-ready release includes essential drawing tools, Chinese IME,
dual-colour / 雙色字 creation/editing, lossless editable save/reopen, and PNG export.
The editable file format remains a design decision; PNG alone is not editable storage.
Linux is the development platform;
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

## Delegation and model choice

- Delegate small, clearly defined implementation tasks and scoped fixes to the
  latest available **Luna** model. Keep planning, coordination, architectural
  judgment and final review with **Sol**. Use Sol for complex integration work
  or when a task is not sufficiently specified for Luna.
- Resolve available model IDs before dispatching; select the model explicitly
  per subagent rather than changing global OpenCode configuration. The current
  Luna ID is `openai/gpt-6-luna`; verify the latest available version rather than
  assuming this ID remains newest forever.
- Keep task briefs narrow, include exact contracts and verification commands,
  and preserve independent review. A Luna implementer must not dispatch its own
  helper/reviewer agents. Escalate unclear or unexpectedly complex work to Sol
  rather than guessing or repeatedly retrying a smaller model.
- Active Plan-mode restrictions still apply: do not delegate file modifications
  while edits are prohibited. Model preferences never authorize extra scope,
  Git actions, publication or changes to unrelated user work.

## Session handoffs

- Before a planned fresh session, leave a concise handoff under
  `docs/superpowers/plans/` and provide its path to the user.
- Include accepted outcomes, verification results, pending work, constraints,
  essential documents and local resources, and the next action. Distinguish
  user acceptance from automated verification and approved work from proposals.
- New sessions must read the relevant handoff and recheck Git status, branch,
  and log; never assume commits, merges, or branch creation occurred.
- In Plan mode, respect the active harness restrictions and use the permitted
  external location temporarily when authorized. Move the authoritative note
  into the repository once file edits are allowed.

## Required reading and document status

Before architectural work, read:

- [Living project specification](docs/architecture/project-spec.md): product scope,
  foundation tasks, milestones, and acceptance gates. Approved by the user as the
  initial living roadmap, with PNG-first priorities subsequently agreed; its document
  status still says draft. Roadmap approval
  does not approve every future implementation or settle provisional designs.
- [Big5 architecture research](docs/architecture/big5-design.md): detailed rationale,
  candidate designs, and open questions. Draft proposals are not settled APIs.

Also read the [PNG-first handoff](docs/superpowers/plans/2026-10-04-png-first-handoff.md),
[completed intake](docs/architecture/test-corpus.md), and
[converter research](docs/architecture/converter-research.md) for the next task.

Use the completed supplementary intakes when relevant; do not repeat acquisition:

- Character picker and split-colour workflow:
  [web-drawer research](docs/architecture/web-drawer-research.md).
- Symbol/byte identities, mapping conflicts, palettes and font/rights evidence:
  [AAC data research](docs/architecture/aac-data-research.md).
- Big5 variant differences, list-versus-grid interpretation and byte aliases:
  [FileFormat.Info research](docs/architecture/fileformat-big5-research.md).

These reports are research observations, not approved mapping/rendering profiles
or proven BBS behavior. Original materials and detailed analysis remain ignored
under `.local-corpus/` and are absent from clones; consult report provenance and
rights limits before acquiring or reusing assets. Read by task, not all by default.

Read relevant subsystem specifications and compatibility evidence when available.
`docs/architecture/big5-compatibility.md` remains planned, not an existing authority.
The intake records observations, not settled encoding or terminal rules.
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
  Converter/corpus experiments can validate a working visual/editing profile;
  historical BBS behavior remains separate until independently tested.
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

The current visual target is the local Big5 ANSI converter's useful rendering
abilities, with explicit mapping/font/geometry/palette settings and limitations.
The user will help compare useful characters and drawing workflow against
https://ansi.azurewebsites.net/ . Do not treat that site as encoding/terminal
authority or copy its code/assets without a rights review.

CP950 and Big5-UAO mappings differ in the corpus; successful CP950 decoding is
not proof of character identity. Select/test an explicit working profile rather
than silently freezing CP950 or adopting every UAO extension. Retain encoded bytes.

The later BBS target remains PTT/PCMan-style Taiwanese ANSI, approximately 80
columns and traditional ANSI colours, with exact mappings still under research.
An 80-column row has exactly 80 terminal cells, not 80 logical characters.

The reference client/version, exact encoding mappings, font/geometry, wrapping,
boundary behavior, blink/brightness, and dual-colour semantics require research.
Do not broaden the target to every Big5 extension or modern Unicode terminal.

When working behavior is unknown: preserve bytes, use corpus/converter evidence,
document a provisional choice and its limits, and add tests before implementation.
For BBS compatibility claims, compare reference clients before settling their behavior.
Record client disagreements explicitly rather than assuming all clients agree.

## Development priorities

Use the completed starter intake and converter research; do not repeat acquisition
or require client setup before the next PNG-first task. The immediate next step is
to design a narrow Moebius integration proof: ordinary and split-colour examples,
one supported character/colour edit, undo/redo, editable save/reopen, and PNG export.
Inspect the existing code and review the written milestone design/implementation
plan before building it. Detailed representations and file formats are not approved.

Develop the relevant foundation contracts together, backed by documented evidence:

1. Authentic raw-file corpus with provenance and reference output
2. Explicit converter-aligned working profile; reference-client setup later
3. Validated DBCS-aware document model and editing semantics
4. Tested mappings, editable storage, and I/O preservation/error rules
5. Reproducible working rendering geometry and legally viable font baseline

These are validation workstreams, not an all-or-nothing precondition for integration.
Candidate behavior must be tested for each milestone's supported scope; not every
historical terminal question must be answered before that milestone can proceed.
Track each user material contribution separately; unavailable material opens a
specific acquisition task rather than making an evidence gap disappear.

Follow the PNG-first roadmap: working-profile experiments → narrow fork viability
→ import/render → safe editing/IME → editable save/reopen and PNG → artist tools
→ cross-platform readiness. The narrow proof includes minimal storage/PNG early;
later milestones harden that workflow. BBS validation/faithful ANSI export are a
separate later workstream, not prerequisites for PNG-first work.
Plan and review work per milestone; do not polish UI around an unvalidated model.

Reuse canvas/UI infrastructure, palettes, tool algorithms, history, and ANSI concepts
where their assumptions remain valid. Centralize document operations and invariants
instead of adding encoding exceptions throughout tools. Keep core behavior testable
without Electron; avoid unrelated refactoring or expanding deferred scope.

## Verification

### Core Linux test tool: headless display

- Run automated Electron rendering, UI, lifecycle and authentic-workflow checks
  on an isolated **Xvfb headless display**, not the user's desktop display.
  Reuse the established headless setup; do not rediscover desktop Xwayland as
  the default or rely on inherited `DISPLAY`/`XAUTHORITY` values.
- Use the tracked `scripts/headless-run.sh COMMAND [ARG ...]` wrapper. It prefers
  an installed Xvfb/xvfb-run pair; when unavailable it uses the persistent
  user-owned extraction at `$HOME/.local/share/moeb5ius/headless/usr/bin`.
  `MOEB5_HEADLESS_TOOLS` overrides that fallback root only; an
  installed pair remains preferred. The former `/tmp/opencode/moeb5-xvfb`
  extraction was ephemeral and is retained only as historical recovery context.
  Clones need their own locally authorized tooling; see
  `docs/development/headless-testing.md`. Do not install system packages or alter
  the user's display to work around a missing prerequisite.
- Use a free virtual display with authentication and TCP listening disabled.
  Scope its environment to test processes and stop only agent-owned servers.
  Never terminate or reconfigure the user's desktop X server.
- The wrapper unsets `ELECTRON_RUN_AS_NODE` and supplies `MOEB5_LOCAL_CONFIG`
  for mandatory authentic checks. Retain the pinned software-rendering setup.
  Record the exact
  headless invocation and resource configuration in the execution ledger and
  pass them explicitly to implementer/reviewer subagents that need Electron.
- Missing-display startup is an invocation/prerequisite failure, not a product
  defect or passing test. A timeout on a functioning headless display requires
  focused diagnosis; do not raise timeouts or weaken assertions blindly.
- Xvfb verification does not replace real desktop IME/interaction testing or
  Windows/macOS release validation.

- Use authentic raw Big5 files; synthetic tests supplement rather than replace them.
- Compare placement, colours, glyph geometry, and dual-colour effects with documented
  converter-aligned configurations now; compare independent clients when pursuing
  BBS fidelity. Tolerances must not conceal placement or attribute errors.
- Test codecs, control/DBCS interaction, malformed input, boundaries, editing,
  clipboard, undo/redo, and unsupported input independently where practical.
- Test editable save/reopen and continued editing without lost layout, encoded
  identities, per-cell/split attributes, or necessary rendering configuration.
- Verify PNG output against the editor's documented rendering path.
- For later BBS exports, verify unchanged and edited files in the reference client.
  Internal parse/save/reparse alone is insufficient for that compatibility claim.
- Validate IME, fonts, rendering, and packaging on all three release platforms.
- Run relevant checks before claiming success; report untested behavior and gaps.

## Upstream hotspots

Audit one-byte `block.code`, 256-glyph fonts, CP437 input, raw cell shifts,
and one-byte serialization assumptions in:

- `app/libtextmode/{ansi,encodings,font,textmode,libtextmode}.js`
- `app/document/doc.js`
- `app/document/input/keyboard.js`
- `app/document/tools/{cursor,select,clipboard,brushes,shifter}.js`

The near-term goal is usable Big5-family drawing and editable/PNG output without
exposing encoding complexity to artists—not merely recognizable Chinese text.
Keep the core suitable for later BBS fidelity work without making that work an
early blocker.
