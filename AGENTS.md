# LunaGlyph — Agent Guide

## Purpose and scope

LunaGlyph is a pre-alpha fork of Moebius for Taiwanese Big5-family artwork.
Use `LunaGlyph` as the canonical product name and `lunaglyph` as its package
slug. `月紋` can accompany the name in artwork or decorative headings. Historical
MoeB5ius records and compatibility identifiers may retain their original names.
The near-term priority is drawing, split-colour editing, editable save/reopen,
and PNG export against a documented converter-aligned visual baseline.
It is not a generic Unicode terminal editor with Chinese font support.

Real PTT/PCMan compatibility and faithful BBS ANSI export are deferred, not
abandoned. Do not block the PNG-first experiment on reference-client access or
describe converter-baseline agreement as proven BBS compatibility.

Preserve Moebius's useful workflow and UI while developing an independently
testable Big5 core. Upstream SBCS internals must not dictate Big5 behavior.
Validate that integration direction at the fork viability checkpoint.

The intended artist-ready release for English-speaking artists drawing Taiwanese
Big5-style artwork includes essential drawing tools, Big5 character-bank drawing,
dual-colour / 雙色字 creation/editing, lossless editable save/reopen, and PNG export.
OS-level Traditional Chinese IME is optional future work, not a mandatory release
requirement; incidental IME behavior has not been validated or supported.
Big5-UAO `.ans` is the only editable artwork format. The user retired `.mb5`
from the app and excluded handling existing `.mb5` artwork. PNG is an export.
Linux is the development platform;
a public release requires Windows and macOS validation too.
Collaboration and unrelated legacy formats are deferred. Half-block drawing is
a research item, not a first-release requirement.

P5 is product refinement and polish; screen licensing and editable-project
portability constraints early, before committing to font or storage features. P6
is the final first-release readiness milestone, not public release approval.
P7 collaboration and P8 solo browser drawing are v2 targets. Public release
requires the user's explicit approval after P6.

## Repository changes and commits

- Create and edit repository files as needed for the user's requested task,
  including new documentation, plans, tests, and source files. New files do not
  need separate permission merely because they are in the repository.
- Respect active harness restrictions such as Plan mode and keep changes within
  the requested scope. Preserve unrelated user work.
- Save Superpowers plans and handoffs under `.local-docs/superpowers/plans/`
  and design specs under `.local-docs/superpowers/specs/`. These paths are
  ignored by Git. If Plan mode requires a temporary external location, move
  the authoritative copy into `.local-docs/` when file edits are permitted.
- Keep user documentation and public contributor runbooks in `docs/`.
  Clean clones do not contain the private archive; normal builds and public
  tests must work without it. If a planning decision requires a missing
  record, ask for that record instead of assuming its contents.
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
- For a request to add an idea to final polish, append a short faithful description
  directly to [the P5 backlog](.local-docs/final-polish.md), without extra approval,
  brainstorming, or planning just to record it. Respect Plan-mode edit restrictions;
  recording an idea does not authorize implementation or change release requirements.
- Before reporting all remaining P5 work, reconcile the [P5 backlog](.local-docs/final-polish.md)
  with the [living project specification](.local-docs/architecture/project-spec.md), linked
  follow-ups, and explicit user closures. Track each open P5 roadmap obligation in
  the backlog as a linked checklist item, not only in prose or a handoff. Include
  those obligations in the main list, label deferred or dependent items, and keep
  P6-only work separate. Report any status conflict rather than silently dropping
  an item or treating every unchecked idea as approved.

## Delegation and model choice

- Delegate small, clearly specified implementation tasks and scoped fixes to
  the latest available **Luna** model; trivial coordination/status bookkeeping
  may stay inline. Batch related mechanical or documentation edits into one
  narrow Luna task. Sol owns architecture, coordination, and final review;
  assign complex/shared validation, compatibility or clipboard trust boundaries,
  lifecycle/history, and cross-layer integration to Sol upfront. Isolated,
  settled implementation is Luna/medium; mechanical or documentation work is
  Luna/low; specs, complex integration, and debugging are Sol/medium; use high
  only for a specific unresolved coupled problem. Sol/low suits review of small,
  settled deltas; Sol/medium suits integration and trust-boundary review.
- Before dispatch, explicitly resolve available model IDs and variants. Select
  the model and requested effort explicitly; use an explicit variant when the
  harness supports it. Otherwise record requested effort and that effective
  effort is unknown—never assume the default is medium or change global config.
- Keep briefs narrow, with exact contracts and verification commands, and
  preserve independent review. A Luna implementer must not dispatch helpers or
  reviewers. Escalate unclear scope, missing coverage, or unexpectedly coupled
  behavior to Sol early; do not guess or repeatedly retry weaker models.
- Active Plan-mode restrictions still apply: do not delegate file modifications
  while edits are prohibited. Model preferences never authorize extra scope,
  Git actions, publication or changes to unrelated user work.

## Agent efficiency pilot

This project-local workflow pilot links the [reusable task brief](.local-docs/superpowers/plans/2026-10-10-agent-efficiency-task-brief-template.md)
and [six-task pilot ledger](.local-docs/superpowers/plans/2026-10-10-agent-efficiency-pilot.md).
These explicit preferences override conflicting generic skill-process defaults,
but never higher-priority harness restrictions, authorization, product invariants,
provenance, or required verification. Architectural work still needs an approved
spec and separate plan; bounded existing flows use short approved chat design.
Do not add repetitive spec/plan ceremony for narrow fixes. Dispatched implementers
follow the approved brief without top-level replanning or reloading supplied
skills; the using-superpowers subagent exemption applies, while applicable
implementation and verification skills still do. Combine spec/quality review
with scoped correction review; retain independent Sol review for meaningful
product or trust-boundary changes. Batch tiny documentation changes and use a
scoped Sol check, not a fresh seat per trivial change.

Continue approved execution to completion or a genuine blocker; do not ask to
proceed after each task. New scope, semantics, or restrictions still need
authorization. Use compact briefs with relevant authoritative references and
sections plus exact tests—not unrelated history. Coordinators doing architectural
work must complete required reading; this does not bypass explicit user-mandated
reading. Read changed authoritative sections; fresh-session handoff and Git
rules remain. For unfamiliar artist interactions, get early human feedback on
concrete examples in an approved narrow slice before full integration; prototype
feedback is not final acceptance.

Run focused tests during work and the relevant final matrix for the tested
state. Keep full logs locally; report concise exit/count/config/path/hash/failure
evidence. Reuse unchanged evidence only after checking source, test, configuration,
and resource identity and confirming policy permits; rerun affected checks after
changes. Public/configured/authentic/desktop checks are distinct. Never weaken
assertions or relax resource/timeout rules. Do not claim product RED/GREEN from
documentation checks. The six-task pilot is prospective; no trial runs or token
savings are claimed.

## Session handoffs

- Before a planned fresh session, leave a concise handoff under
  `.local-docs/superpowers/plans/` and provide its path to the user.
- Include accepted outcomes, verification results, pending work, constraints,
  essential documents and local resources, and the next action. Distinguish
  user acceptance from automated verification and approved work from proposals.
- New sessions must read the relevant handoff and recheck Git status, branch,
  and log; never assume commits, merges, or branch creation occurred.
- In Plan mode, respect the active harness restrictions and use the permitted
  external location temporarily when authorized. Move the authoritative note
  into the repository once file edits are allowed.

## Required reading and document status

Before architectural work, consult these local records when available:

- [Living project specification](.local-docs/architecture/project-spec.md): product scope,
  foundation tasks, milestones, and acceptance gates. Approved by the user as the
  initial living roadmap, with PNG-first priorities subsequently agreed; its document
  status still says draft. Roadmap approval
  does not approve every future implementation or settle provisional designs.
- [Big5 architecture research](.local-docs/architecture/big5-design.md): detailed rationale,
  candidate designs, and open questions. Draft proposals are not settled APIs.

When present in a full checkout, also read the [PNG-first handoff](.local-docs/superpowers/plans/2026-10-04-png-first-handoff.md),
[completed intake](.local-docs/architecture/test-corpus.md), and
[converter research](.local-docs/architecture/converter-research.md) for the next task.
For P4 work, when the local archive is available, read the [P4 gap audit and P4a handoff](.local-docs/superpowers/plans/2026-10-11-p4a-fresh-session-handoff.md)
before starting research; its inventory is authoritative context, not implementation
or test evidence.

When the local archive is available, use the completed supplementary intakes
when relevant; do not repeat acquisition:

- Character picker and split-colour workflow:
  [web-drawer research](.local-docs/architecture/web-drawer-research.md).
- Symbol/byte identities, mapping conflicts, palettes and font/rights evidence:
  [AAC data research](.local-docs/architecture/aac-data-research.md).
- Big5 variant differences, list-versus-grid interpretation and byte aliases:
  [FileFormat.Info research](.local-docs/architecture/fileformat-big5-research.md).
- For later font/rendering, split-colour clipping, or exact-file rights and
  attribution work, follow the task-scoped reading order and limits in the
  [AAC and ansi.azure supplied handoff references](.local-docs/architecture/aac-azure-handoff-references.md).

These reports are research observations, not approved mapping/rendering profiles
or proven BBS behavior. Original materials and detailed analysis remain ignored
under `.local-corpus/` and are absent from clones; consult report provenance and
rights limits before acquiring or reusing assets. Read by task, not all by default.

Read relevant subsystem specifications and compatibility evidence when available.
`.local-docs/architecture/big5-compatibility.md` remains planned, not an existing authority.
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
- If optional IME composition is implemented, treat it as committed text input,
  not individual key presses. Check representability in the target profile; never
  route Big5 input through CP437 conversion or silently substitute unsupported
  characters. Ordinary text input, Big5 character-bank drawing, import/preservation,
  and unsupported-input safeguards remain required independently of IME.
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
→ import/render → safe editing → editable save/reopen and PNG → artist tools
→ cross-platform readiness. The narrow proof includes minimal storage/PNG early;
later milestones harden that workflow. BBS validation/faithful ANSI export are a
separate later workstream, not prerequisites for PNG-first work.
Plan and review work per milestone; do not polish UI around an unvalidated model.

Reuse canvas/UI infrastructure, palettes, tool algorithms, history, and ANSI concepts
where their assumptions remain valid. Centralize document operations and invariants
instead of adding encoding exceptions throughout tools. Keep core behavior testable
without Electron; avoid unrelated refactoring or expanding deferred scope.

## Verification

### Opt-in desktop selection timing diagnostic

The user reproduced the desktop missing-outline symptom: trusted pointerdown/up and
capture worked, but no pointermove reached window/document/artwork while held mousemoves
reached all three. Active primary mouse drags now use a guarded artwork mousemove
fallback, and the user confirmed the live outline “works great now” on normal desktop
launch. The user also explicitly accepted all four scoped P2c Linux desktop checks
(selection/live outline, black source clearing with exact character/colour Undo, clipped
shaped Copy/Paste, and clipped overlapping Move with Undo/Redo). This is user-reported
acceptance, not automated proof or screenshot evidence. It completes only scoped P2c
Linux interaction acceptance. The user subsequently accepted P2d/P2e, including the
plain-launch/reopen check; P2's revised Linux scope is accepted. IME is optional
future work. Windows/macOS and BBS/export validation remain pending. Why native Electron desktop event streams differ
is unknown; the diagnostic does not establish compositor visibility. The opt-in observer
below remains diagnostic only; it does not fix selection, add animation, change layout,
or log outside diagnostic launches.

1. Quit prior app instances. From a terminal at the repository root, launch
   `npm start -- --diagnose-selection` using the existing valid local configuration.
2. Open `503.ans`, make the first artwork drag, hold still for two seconds, then
   release. Each window automatically records only its first eligible drag.
3. Paste only the terminal block between `=== SELECTION TIMING START ===` and
   `=== SELECTION TIMING END ===`, including those markers. No DevTools is needed.
4. Quit and relaunch with normal `npm start` to disable. The flag is not saved in
   preferences and is not a file argument; normal launches have no trace observer,
   frame loop or report. New windows inherit the launch's opt-in setting.

The bounded report contains renderer-relative monotonic milliseconds (`t`), safe
event/reason/mode enums, geometry, boolean flags and observed/dropped counts only.
Pointer/outline/frame geometry is in viewport CSS pixels; publication geometry is
in artwork pixels (10×20 per cell). Compare publication, outline mutation and frame
samples with `pointerup` to distinguish updates while held from release-only updates.
`frame` means a requestAnimationFrame callback, **not** proof that desktop compositor
pixels were visible. Outline visibility means the DOM `hidden` attribute, not an
occlusion/desktop visibility test. Timing/geometry reads can perturb timing slightly.

Storage retains at most 192 ordinary non-frame samples, 32 route-observer samples
and 32 frame samples, plus reserved pointerup/cancel and end samples (at most 258
total). Route samples distinguish capture-phase window/document pointermove and
mousemove from movement reaching the artwork container; one physical movement can
be counted at multiple boundaries, so boundary counts are observations, not unique
movement totals. They are installed only for diagnostic windows; route observations
are recorded only while the first eligible drag is active.
Unchanged frame samples use
a 250 ms heartbeat; frame count and every other event kind count every observation,
including sparse-sampling omissions and budget drops. Exact per-kind `counts` sum to
`observed`; `observed = samples.length + dropped`, and `truncated` discloses any
omissions. This distinguishes events never observed from events observed but not
retained without exporting artwork content. Release/cancel ends the trace;
capture loss, window blur, document activation or disposal can end it early. A
consumed trace is not rearmed after opening another document. To collect another
drag, use a fresh window or diagnostic launch. No trace is written to disk. Main
accepts one strict, size-bounded report only from its opted-in window's main frame.
Sample arrays must be dense with no extra own fields, including named fields that
would disappear from JSON. The 64 KiB cap bounds serialized accepted report output,
not transport allocation before IPC reception. Successful close ends collection,
disposes synchronously and emits any held trace on closed publication before
close-ready; canceled close keeps an unconsumed recorder available.
No artwork bytes/text, snapshots, clipboard, font/profile data, file paths,
preferences or credentials are included; unrelated terminal messages are not part
of the report and should not be pasted. Logging failure must not fail artwork edits.
This does not replace real desktop or Windows/macOS validation. IME is optional
future work and has not been validated or supported.

Focused automated diagnostic check (real production startup and trusted CDP input):
`timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/selection-diagnostic-process-tests.js`.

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
- The wrapper unsets `ELECTRON_RUN_AS_NODE` and supplies the packaged ANSI
  configuration as `MOEB5_LOCAL_CONFIG` for mandatory authentic checks.
  Historical converter comparisons can select their documented configuration
  with `MOEB5_HEADLESS_CONFIG`. Retain the pinned software-rendering setup.
  Record the exact
  headless invocation and resource configuration in the execution ledger and
  pass them explicitly to implementer/reviewer subagents that need Electron.
- Missing-display startup is an invocation/prerequisite failure, not a product
  defect or passing test. A timeout on a functioning headless display requires
  focused diagnosis; do not raise timeouts or weaken assertions blindly.
- Xvfb verification does not replace real desktop interaction testing or
  Windows/macOS release validation; optional IME needs native validation if implemented.

- Use authentic raw Big5 files; synthetic tests supplement rather than replace them.
- For future PTT/BBS rendering and ANSI compatibility tests, reuse the completed
  offline [`ptt-term` replay pipeline](docs/development/ptt-term-replay.md) for
  chosen authentic samples and targeted fixtures within the supported scope.
  Use its mapped-repertoire sweep or focused fixture when relevant mapping,
  font, or renderer resources change. Extend the same pipeline to replay
  original and exported artwork when those inputs are supported; do not imply
  that arbitrary `.ANS` files are already accepted. Record the pinned
  environment and cell/PNG evidence. Keep full ANSI/corpus coverage, desktop
  client checks, and live validation distinct.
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
- Validate fonts, rendering, and packaging on all three release platforms. If IME
  is later implemented, validate it on supported platforms before claiming support.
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
