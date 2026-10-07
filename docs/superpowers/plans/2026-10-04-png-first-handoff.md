# PNG-first Direction and Fresh-Session Handoff

Date: 2026-10-04

## Current handoff — after the narrow proof

The narrow integration proof is implemented and human-accepted for both selected
Linux fixtures; see [the acceptance checkpoint](2026-10-06-big5-integration-acceptance.md).
The user manages commits/merge to main and a fresh branch/session for the next
milestone. Preserve ignored local resources and the execution ledger; do not
repeat the completed intake or rebuild the accepted proof.

The next task is reviewed **P1 import/rendering and Big5-only consolidation design**.
MoeB5ius is a focused Big5 editor, not a permanent hybrid CP437/Big5 editor. Treat
the experimental dual backend as temporary scaffolding. Inventory dependencies in
`app/controller.js`, `app/legacy-controller.js`, `app/moebius.js`, `app/menu.js`,
`app/window.js`, shared workspace helpers, and their tests; classify retain/adapt/
retire before proposing removals. Make Big5 the normal startup/New/Open workflow,
retire unrelated legacy-specific routes, and preserve reusable infrastructure,
ASCII-in-Big5 support, upstream attribution, and required licence notices.

Read the updated living specification and acceptance report first. Review the
milestone design and implementation plan before product edits; this handoff does
not authorize broad code deletion. Genuine Big5 `.ans` saving is the eventual goal,
not renaming `.mb5` JSON; storage/serialization guarantees require reviewed design.
P2–P5 and later BBS validation remain outstanding. The dated sections below record
the earlier pre-proof handoff, not the current execution status.

Status: User-agreed product priorities; repository direction amendments applied
for user review. Milestone design remains pending. This is a handoff, not an
approved executable implementation plan.

**Goal:** Let an artist draw Big5-family artwork in the Moebius workflow, including
split-colour characters, save/reopen editable work, and export a faithful PNG of
the editor's documented rendering baseline.

**Architecture direction:** Retain a fixed terminal-cell grid and a separately
testable Big5-aware core. Use the existing converter as the initial visual target,
not a proven BBS emulator. Keep unknown BBS behavior separate from artist-facing
drawing, editable storage, and PNG rendering.

**Stack direction:** Existing JavaScript/Electron/Moebius infrastructure. The Ruby
converter remains a research comparison tool, not a selected application dependency.
Model, renderer, mappings, and editable file format are not selected by this handoff.

**Context documents:** `docs/architecture/project-spec.md`,
`docs/architecture/test-corpus.md`, `docs/architecture/converter-research.md`,
`docs/superpowers/plans/2026-10-04-corpus-intake.md`, and `AGENTS.md`.

## Confirmed intent

- User does not want real BBS compatibility to block early development; it can be
  established later. Do not restart the next session by requiring PTT/PCMan setup.
- Near-term purpose: effectively reproduce the converter's useful visual abilities
  while enabling drawing in Moebius, appropriate character choices, split colours,
  and PNG export.
- User explicitly confirmed **editable save and reopen** as part of the first usable
  milestone. PNG export alone is insufficient. The storage format is still open;
  faithful BBS ANSI export is not its acceptance criterion.
- User will help check the useful character repertoire and drawing workflow against
  https://ansi.azurewebsites.net/ . This is an artist/reference aid, not established
  encoding or terminal authority, and not permission to copy its code/assets.
- BBS compatibility is deferred, not abandoned. A converter-matching milestone must
  not be described as verified PTT/PCMan compatibility.

## Current completed work: do not repeat

- First batch: 31 raw files and 31 paired converter-generated PNGs, kept ignored
  under `.local-corpus/intake/ANS/` and `.local-corpus/intake/PNG/`.
- Baseline/final hashes, stable IDs, pair links, byte diagnostics, and PNG/visual
  overview notes are in `.local-corpus/intake-manifest.json` and related local files.
- All 62 originals unchanged; all PNG structure checks and 10 local inspection
  tests pass. No application tests/build or reference-client validation is claimed.
- Public report: `docs/architecture/test-corpus.md`. It contains safe IDs and
  observations; original names/hashes/provenance remain local. All asset rights
  are unknown. Do not stage/publish the corpus.
- 30 raw files have interbyte-SGR candidates. Ten files have CP950/Big5-UAO mapping
  discrepancies; successful CP950 decoding alone is not a sufficient character test.
- Two files have incomplete ANSI tails; retain them, do not repair them silently.
- Converter findings were imported as documentation only: no source/font/assets
  vendored. The sibling `big5-ansiart-png-converter` remains locally available.
- The local inspection helper is first-batch-only; do not reuse its baseline-order
  IDs for another batch. No additional batch is needed for this next step.
- Supplementary intakes completed on 2026-10-05; reuse their findings when relevant:
  - [Web-drawer research](../../architecture/web-drawer-research.md): character
    picker categories and drawing/split-colour workflow evidence.
  - [AAC data research](../../architecture/aac-data-research.md): explicit
    symbol/byte candidates, mapping conflicts, palettes and font/rights leads.
  - [FileFormat.Info research](../../architecture/fileformat-big5-research.md):
    Java-labelled list/grid differences, variant identities and byte aliases.
  These are research reports, not approved profiles or BBS validation. Originals
  and detailed analysis remain ignored under `.local-corpus/`, absent from clones;
  consult each report's provenance/rights limits. Do not repeat completed acquisition
  or analysis unless a specific evidence gap requires it. The converter remains
  the initial visual comparison target; narrow integration design is still pending.

## Scope boundaries and safeguards

- The grid owns character occupancy and advance; browser text layout must not.
- Retain encoded byte identity where available. Avoid CP437 conversion, silent
  Unicode normalization, and shared-attribute assumptions for split-colour glyphs.
- A provisional converter-aligned profile can be used without finalizing a
  universal Big5/CP950/UAO promise. Explicitly document the mapping used and limits.
- Choose rendering/editor behavior deliberately; do not automatically adopt
  converter substitution, ignored controls, clipping, or malformed-input behavior.
- Editable save must preserve the state needed to reopen and continue editing,
  including grid layout, encoded identities, per-cell/half attributes, and relevant
  rendering configuration. No requirement to persist the undo stack is added here.
- Distinguish the first usable artist milestone from the narrow next experiment.
  The experiment does not require migrating every drawing tool or implementing IME.
- Do not bundle fonts or website assets without provenance/licensing review.
- Linux is the development platform. Cross-platform readiness remains separate;
  user has not waived release-platform or asset licensing requirements.
- All plans belong in `docs/superpowers/plans/`. This handoff was temporarily
  drafted externally under Plan mode restrictions and moved here in Build mode;
  no authoritative external copy remains.
- No staging, committing, or pushing without the user's specific authorization.

## Repository document amendments

These direction amendments have been applied for user review. They do not approve
specific mappings, APIs, a renderer/font strategy, or an editable file format.

| Document | Required change |
| --- | --- |
| `docs/architecture/project-spec.md` | Define PNG-first artist workflow and editable save/reopen as the near-term success target; move independent terminal validation and faithful BBS export to later compatibility milestones; revise foundation/viability dependencies so incomplete client access does not block converter-baseline experiments; distinguish visual-baseline acceptance from BBS acceptance |
| `AGENTS.md` | Align purpose, development order, compatibility unknowns, and verification gates with PNG-first work; preserve byte/grid/rights safeguards; remove instructions that force reference-client validation before every early experiment |
| `docs/architecture/big5-design.md` | Add a status/direction note that older BBS-first roadmap assumptions are superseded by the revised living spec; retain useful research and provisional-design warnings rather than rewriting historical proposals into settled APIs |
| `docs/architecture/test-corpus.md` | Preserve completed intake and evidence gaps; update next-priority text to converter-baseline model/rendering/integration work, with client captures deferred rather than blocking |
| `docs/architecture/converter-research.md` | Record the converter as the chosen initial visual comparison target, with its known limitations intact; note web-drawer character/workflow comparison as user-assisted research |
| `docs/superpowers/plans/2026-10-04-corpus-intake.md` | Add a completion handoff link to the PNG-first direction; do not redo or uncheck completed intake |

The revised living spec and agent guide now define PNG-first ordering. The older
architecture research carries an explicit supersession note rather than treating
its BBS-first proposals as current instructions. The priority change does not
promote any research hypothesis into known BBS behavior.

## Proposed next milestone: narrow integration proof

Demonstrate one Moebius-backed workflow before broad tool migration:

1. Display an ordinary-attribute example and a split-colour/pattern example using
   a documented converter-aligned rendering configuration.
2. Place/replace one supported character; change its colour and deliberately adjust
   a split-colour case; undo/redo without losing the affected document state.
3. Save editable work, close/reopen it, and continue editing without loss of layout,
   encoded identities, or split-colour state. The exact project format needs design.
4. Export PNG through the same rendering path and compare with the displayed grid.
   For unchanged imported examples, assess the documented converter baseline.

Candidate raw IDs: B5-0021 (ordinary attributes/prose) and B5-0012 (dense greyscale
tiling with interbyte SGR). Use B5-0001/B5-0019 separately for mapping discrepancies
before selecting character mappings; choose final fixtures in the milestone design.

Success is a viable core/UI boundary and reproducible visual/editable-state tests,
not complete corpus support or verified BBS export. Report known unsupported cases
and disagreements instead of making the converter an unquestionable oracle.

## User-assisted character comparison

Start with characters actually used in the selected corpus and the user’s drawing
needs. Ask the user for web-drawer examples/screenshots or selected characters,
then record identity, mapping/encoded bytes where known, occupancy, shapes, and
split-colour expectations. A matching glyph name or Unicode value alone may not
prove matching bytes/geometry.

The site's initial page was fetched read-only: it identifies itself as
“PTT ANSI共繪” and lists drawing tools, but the fetched content also contains an
unhandled-error notice. Interactive behavior, character palette, mappings, font,
export behavior, and licensing were **not verified**. Do not claim the site’s
repertoire has already been imported or audited.

## Fresh-session checklist

- [ ] Read this handoff and the context documents; inspect current Git status and
  preserve existing unstaged work. Do not restart corpus intake.
- [ ] If still in Plan mode, discuss only; enable Build mode before repository edits.
- [ ] Review the already-applied direction documents with the user; do not repeat
  the handoff move or roadmap edits. Resolve any user revisions before treating
  the direction as the milestone design brief.
- [ ] Inspect the relevant Moebius document, font/rendering, input/history, and
  file-lifecycle code before proposing concrete interfaces or an editable format.
- [ ] Develop a focused written milestone design for the narrow proof; resolve
  model, mapping, renderer/font strategy, editable storage, and comparison tests.
  Keep client emulation and wholesale tool migration out of that first design.
- [ ] Obtain user review of that written design; then write/review the implementation
  plan and choose execution method before building product code.

## Suggested first message for the next session

“Continue the PNG-first handoff in
`docs/superpowers/plans/2026-10-04-png-first-handoff.md`. Prioritize Moebius
drawing, appropriate characters, split colours, editable save/reopen, and PNG export.
BBS compatibility is deferred. Review the updated direction documents, then design
the small integration proof. Do not redo intake or stage/commit changes.”

## Documentation preparation record

- Scope: move the handoff and align the six listed repository documents only;
  no product code, assets, dependencies, or local intake records changed.
- Ruling: interpret the user's approval as a priority/storage requirement change,
  not blanket approval of a concrete model, mapping, project format, or implementation.
  If too conservative, the user can explicitly approve the milestone design later;
  it avoids freezing unreviewed APIs during a documentation task.
- Next stage remains a written, reviewed narrow-milestone design, then implementation
  planning and execution-method selection. Do not build the prototype from this handoff.
- Verification: all seven changed documents have valid local Markdown links and
  clean whitespace; `git diff --check` passes. Repository handoff exists and the
  temporary external copy is gone. No application tests/build are claimed for
  this documentation-only task; all changes remain unstaged.
- Independent read-only review found no critical/important contradictions or
  blockers. It confirmed editable storage in the narrow proof and usable workflow,
  deferred client prerequisites, later BBS validation gates, and unapproved APIs.
- Deferred minor: optional local reminders in the corpus's client-evidence-gap
  wording could emphasize later BBS validation; current direction notes already
  permit converter-backed experiments without client access.
- Deferred minor: a local historical-status reminder beside the old native-storage
  research section would help deep-link readers; the document's front supersession
  note and living spec already establish that editable save/reopen is required now.
