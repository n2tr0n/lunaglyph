# P2c acceptance handoff — 2026-10-09

> **Current revision handoff:** [P2c selection revision](2026-10-09-p2c-selection-revision-handoff.md).
> The original automation, reviews and manual guide below are historical, not
> current revision evidence. Corrected selection/black-clear/clipping integration
> has fresh final-fix product verification. Scoped and whole-revision reviews are
> and final-fix re-review are complete, SPEC/QUALITY PASS; human acceptance remains pending. The supplemental
> inventory gate is accepted; the unchanged whole-tree helper still exits1, not green.

## Status and next gate

### Subsequent desktop feedback and revision

The user has now completed the manual tests, but P2c is not accepted as-is. On
503.ans they reported missing live drag feedback, awkward cascading glyph-edge
expansion, retained coloured patterns after Delete/Move, and unwanted rejection of
out-of-grid placement. No suitable form textbox exists (not applicable); the
save/reopen/PNG checks passed. These user observations do not invalidate or rewrite
the original automated evidence below, which exercised the previous contracts.

The user approved the assembled revised behavior and authorized documenting it:
see [selection revision design](2026-10-09-p2c-selection-revision-design.md).
The corrected written design and separate implementation plan were subsequently
approved and executed; independent reviews/verification are complete.
The user specifically requires seeing partially clipped Move during acceptance.
Current next action is the revised four-check human guide, not rerunning the old guide
or claiming Linux acceptance complete. The following original status/guide is
retained as historical context; conflicting selection/clear/clipping instructions
are superseded by the approved corrected revision design.

Approved P2c scope is implemented locally. Task reviews, independent whole-change
review and independent scoped re-review of its consolidated corrections are complete:
**SPEC/QUALITY PASS**. Final fresh Linux automation passes. **Explicit human Linux
acceptance remains pending**.
Do not mark P2c accepted or full P2 complete. No Git writes were performed by this
task; the controller/user must inspect current status rather than infer a commit.

Read the approved [design](2026-10-09-p2c-selection-clipboard-design.md) and
[implementation plan](2026-10-09-p2c-selection-clipboard-implementation.md), living
specification, AGENTS.md and [P2b handoff](2026-10-09-p2b-acceptance-handoff.md).
Local execution evidence/report is retained under
`.superpowers/sdd/2026-10-09-p2c-selection-clipboard-implementation/`:
`final-fix-report.md`, `final-review.md`, `final-fix-review.md`, `progress.md`, finalfix-prefixed exclusive
logs/manifests and `finalfix-audit.js` are the current evidence. `task-6-report.md`,
task6-prefixed logs and inventory/audit retain the historical sequence. These ignored
artifacts/private resources are not in clones.

Next action: perform and report the manual checks below. Independent scoped
re-review accepted R1/R2 corrections and M1 reconciliation with no new findings;
see `final-fix-review.md`. Automation/review are not user acceptance. Fresh sessions should recheck Git status,
branch and log; do not infer staging/commits/merges from this document.

## Verified scope

- Public suite: 426 tests, 425 pass, zero failures; only its existing labelled
  optional-local skip. Headless wrapper: 6/6. Full registered aggregate passes,
  including unchanged P2b panel/input/authentic/tall/chunk coverage.
- `test:big5-selection` runs native interaction/cross-window transport, then authentic
  B5-0021/B5-0012/B5-0030. Independent whole-row cell transformations cover 80×2
  rectangles, copy overwrite, real internal clipboard paste, split attributes,
  overlapping move, warned external substitution/padding/final empty row, complete
  context Undo/Redo, editable save, six genuine clean closed events, fresh reopen,
  continued block editing/Undo and every PNG RGBA byte without overlays.
- Supplemental pure F2 tests retain preview/full snapshot and actual Undo/Redo
  targets through canceled/failed Revert and failed Close save/confirmation.
- Core/config/startup/corpus/compare checks pass. All 31 accepted outcomes, 28
  renders, three exclusions and original snapshots remain unchanged. Inventory
  verifies 726 original private/config/font files; legacy verifier retains 62 raw
  entries, 12 resources and 393 observed pairs. No resources/baselines were changed.
- Native runs are sequential, authenticated isolated Xvfb, 120s harness watchdog,
  outer 240s timeout and pinned Linux Electron 28/Chrome 120 software rendering.
  No functioning-display timeout/modal stall occurred; none was retried or hidden.
- Final-fix automation reproduces and corrects native Paste received during real
  Open preparation (success/failure/cancel), focus/IME receipt denial, a previously
  received action crossing later activation, and Arrow deselect activation/failure.
  Old actions read no clipboard, create no preview and perform no follow-up move.
  Fresh actions after the lifecycle settles still work. Ordered Open/setup delivery,
  including a legitimate pre-boot edit before initial Open, remains verified.

Current full fresh exact Task 6 matrix labels are `finalfix-public-complete`,
`finalfix-headless-complete`, `finalfix-all-complete`, `finalfix-authentic-complete`,
`finalfix-edit-core-complete`, `finalfix-config-complete`, `finalfix-startup-complete`,
`finalfix-corpus-complete`, `finalfix-compare-complete`, `finalfix-resources-complete`
and `finalfix-diff-complete`; inventory and marker/hash audits are recorded separately.
Aggregate core is 426/426 with no skip; public is 425/426 with only the existing skip.
Aggregate elapsed 199.1s under the unchanged 240s outer bound. The first aggregate
attempt caught the pre-boot edit regression; its assertion was preserved and the
receipt stamp corrected before this final matrix. It was not a timeout or blind retry.

After final independent re-review and status-only documentation updates, the
controller freshly ran `timeout --kill-after=5s 240s bash scripts/headless-run.sh
npm run test:big5-all`: exit 0, configured core 426/426 with no skips, P2b/P2c native
and authentic completion, six P2c genuine closes, unchanged prior tall/chunk checks.
`controller-all.json/.log` retain exact argv/timestamps and full-log SHA-256
`848df2f0a806922102c560db074168ba398110b84c2a614a71efa4932d22c030`.
Controller inventory/evidence-hash audits and whitespace checks also pass. This
adds fresh verification, not user acceptance or a resolution of the known CSP warning.

RED evidence is deliberately classified: the new authentic oracle failed when
placement was omitted in a test-only calibration, then passed with actual placement.
This is not a new pre-fix production defect/RED. The scoped Task 6/controller ruling
accepted the calibration with missing independent authentic pre-product RED retained
as provenance debt. Existing Task 5 RED and **`finalfix-production-red`** are genuine
production defects reproduced before their respective corrections; they do not repair
or relabel the authentic calibration debt.

## Execution decisions

The local ledger records each decision and its trade-off: use the prepared p2c
checkout (no new worktree/Git writes); retain ignored evidence (disk cost); use the
plan-specific skill workspace (path length); reuse dependencies/resources (missing
prerequisites would block, no install); keep preview spill metadata outside strict
history results (small adapter); verify strict semantic metadata plus exact text
(HTML-prefix tolerance, not malformed-data tolerance); preserve no-fit context
(rejected edits keep valid selection); escalate clipboard boundary fixes to Sol
(additional model cost); share bounded Block validation (narrow helper extraction);
and classify authentic omitted-placement RED as test-only oracle calibration
(missing independent authentic pre-product RED remains explicit provenance debt).

No branch/worktree/staging/commit/merge/push occurred. HEAD remains b28ea04; the
user owns Git integration. Keep ignored evidence and authentic resources intact.

## Manual Linux acceptance guide (pending)

Launch normal **`npm start`**, without `MOEB5_LOCAL_CONFIG`; keep the valid remembered
configuration. Do not use the headless wrapper for this human check. If setup is
required, use the existing pointer-only
`.local-corpus/moebius-experiment/p1b-resource-setup/config.json`; report a different
remembered default before changing it. Do not acquire mappings/fonts or write into
the corpus. Save projects/PNGs only to new scratch/personal output paths.

1. Open a supported authentic drawing (B5-0021 or B5-0012). Drag a rectangle across
   staggered two-cell glyph edges on several rows; confirm the visible selection
   expands to whole glyphs, and shrinks when dragging back. Check Shift+arrows,
   Select All, Escape and Delete-clear/Undo. Typing and sampled artwork-colour
   application should not silently replace the rectangle.
2. Use Copy block and Move block. Position with pointer/arrows, Escape to cancel,
   Enter/click to place once. Try an overlapping move and an out-of-grid destination:
   reject without clipping, retain a repositionable/cancelable preview. Check visible
   destination/spill effects and exact split colours; Undo/Redo should restore both
   artwork and selection/cursor context. Try the actual working/narrow window size
   and report confusing overlays, controls or warning/artwork separation.
3. Copy/Cut/Paste a multirow selection, including spaces and split colours, between
   two Big5 windows; check byte-preserving visual identities/half colours and one
   history step per placement/Cut. Paste ordinary external text containing multiple
   rows, a short row, a final newline and an unsupported emoji: confirm warned `?`,
   typing-colour padding and captured preview content before placement. Confirm
   ordinary form Copy/Paste remains ordinary text. OS clipboard contents are not
   undoable; primary-selection/middle-click is outside scope.
4. Save As a new `.mb5`, genuinely Close and reopen it, continue editing and Undo,
   then export PNG. Verify layout, identities, independent colours, source warnings
   and artwork-only PNG (no cursor/selection/preview/guide/reference overlays).
   Save/PNG during preview should use committed artwork. Cancel dirty Close first
   and verify the preview remains. Report any modal/Close stall immediately; do not
   retry to manufacture acceptance. Report each step explicitly as pass/fail.

Typing colours remain distinct from sampled Split colours/Apply colours. Historical
P2b user acceptance does not accept these new P2c interactions. Real IME/composition
remains quarantined and is not requested by this guide.

## Remaining limitations and evidence debt

The authentic oracle deliberately uses full-width multirow rectangles; cascading
partial-edge expansion and horizontal destination spill are covered by the separate
pure/native synthetic tests, not claimed as authentic partial-rectangle coverage.
Authentic workflows use the real production controller/session/clipboard/rendering;
native accelerator exactly-once and cross-window transport are separately exercised
by the interaction stage. Existing profiles contain no duplicate-Unicode byte aliases:
native alias-fixture evidence remains unavailable, although pure alias tests pass.

Carry forward corpus/provenance/rights, mapping/font/reference-client/control and
malformed-input gaps, CSP warnings/harness debt, P2a pre-implementation behavioral-RED
debt and historical Close/modal-stall risk. P2b adapter/control-order/history-peek,
independent sixth-edit oracle and measured narrow-window/colour-clarity follow-ups
remain; new P2c native Redo evidence does not rewrite historical P2b results.
No P2d/IME/full-P2/public-release, Windows/macOS, faithful BBS or ANSI-export claim.
