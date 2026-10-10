# P2c Selection and Clipboard Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development sequentially with independent Sol review gates. Steps use checkboxes. No staging, commits, merge, push or discard; repository rules override skill Git steps.

**Goal:** Add whole-character-safe rectangular selection and lossless move/copy/paste while preserving accepted P2b workflows.

**Architecture:** Pure selection, block-operation and clipboard-codec modules feed the existing serialized session and complete-context history. Electron/input/menu adapters handle transport/interaction; preview never becomes committed artwork until placement.

**Tech stack:** Existing CommonJS JavaScript, Node test runner, Electron 28, fixed-grid canvas renderer and authenticated Xvfb. No dependency changes.

**Spec:** [Approved P2c design](2026-10-09-p2c-selection-clipboard-design.md).

**Status:** Separately approved by the user, with recommended sequential subagent-driven implementation and independent Sol review authorized. Build mode enabled; both documents written before product implementation. Prepared p2c checkout; no Git writes authorized.

**Execution outcome:** Tasks 1–6, scoped task reviews, independent whole-change
review and scoped final-fix re-review complete, SPEC/QUALITY PASS. Fresh verification
and remaining Linux human-acceptance gate are in the
[P2c acceptance handoff](2026-10-09-p2c-acceptance-handoff.md). Detailed step/evidence
completion is tracked in the ignored plan-specific progress ledger; checklists below
retain the approved task instructions. No Git actions occurred.

## Global Constraints

- Preserve exact encoded bytes, aliases, independent attributes, source retention and rendering-resource identities.
- Expand selection boundaries; reject out-of-grid placement without clipping.
- Clear without shifting rows or changing cleared cells' colours.
- Validate and render before committing artwork/history.
- `.mb5` stays document-only; PNG contains committed artwork only.
- Exclude real IME, raw ANSI clipboard, BBS export, unrelated tools and primary-selection paste.
- Preserve P2b outside rectangle/preview modes. No dependency changes or resource acquisition/rebaselines.
- Native suites sequentially through scripts/headless-run.sh, never desktop; stop on functioning-display timeouts or Close/modal stalls. No retries to manufacture passes.
- Leave all changes unstaged; no Git writes. Retain execution evidence instead of deleting it on skill completion.

## Review Focus

| Failure mode | Required test |
| --- | --- |
| Cascading expansion cannot shrink | Task 1 recomputes from requested endpoints |
| Overlapping move clears pasted content | Task 2 captures original block, clears source first, then places |
| Clipboard changes after preview creation | Task 4 uses detached captured payload |
| Native shortcut and browser paste both dispatch | Task 5 checks one preview/transaction per action |
| Preview races artwork/history/PNG rendering | Tasks 4–6 serialize rendering and reject stale publication |

## File responsibilities

New app/big5/selection.js: expansion/context validation; block-edit.js: extraction,
clear/place/move planning; clipboard-codec.js: envelope/text conversion;
clipboard.js: injected Electron transport/verification; preview.js: overlay/spill
indicators. Modify edit-cursor.js/text-edit.js/edit-history.js for complete context;
session.js for serialized commands; input.js/controller.js/panel.js and app/css/big5.css
for interaction; app/menu.js/app/moebius.js for validated focus-aware capabilities.
Add focused pure tests and test/electron/selection-{harness,tests}.js; register in
package.json and adapt only affected existing assertions.

## Execution preflight and evidence

- [ ] Recheck status/branch/log; assess isolation without unapproved Git writes.
- [ ] Document approved design/plan before product implementation.
- [ ] Resolve this plan's ignored workspace with the SDD skill script; maintain progress.md with task identity, briefs, reports, review packages and rulings.
- [ ] Record inventories/configuration paths/hashes, runtime, exact argv, timestamps, exit/signal and full logs using exclusive-create evidence labels.
- [ ] Reuse authentic local fixtures, configurations and persistent headless tools; acquire nothing/rebaseline nothing.
- [ ] For every task: tests → genuine recorded behavioral RED → minimal implementation → GREEN/public suite → scoped independent review. Missing modules alone are not behavioral RED.
- [ ] Native prefix H: `timeout --kill-after=5s 240s bash scripts/headless-run.sh`; keep existing 120-second harness deadlines, authenticated display, mandatory original/expanded local configs and pinned software runtime. Shell evidence orchestration timeout 0.

### Task 1: Rectangular selection and editor context

**Create:** app/big5/selection.js; test/big5/selection.test.js.
**Modify:** edit-cursor.js, text-edit.js, session.js snapshot constructors/wrappers; affected context/history tests.

**Interfaces:** `expandRectangle(state, anchor, focus) -> Rect`;
`validateRectangle(state, rectangle) -> void`; `Rect={x,y,columns,rows}`.
Editor snapshot adds `rectangle:null|{anchor,focus,bounds:Rect}`. Anchor/focus are
physical grid points; cursor and unit/half target stay owner-valid. Accept existing
callers without rectangle as absent; new snapshots explicitly include it. Bounds
contain endpoints and have whole-unit-safe edges. Creation computes minimal closure;
clearing may retain already-expanded bounds.

- [ ] Write expands_staggered_edges_to_fixed_point, shrinks_from_requested_endpoints, reverse_drag_matches_forward_bounds, history_restores_rectangle_and_half_target.
- [ ] Pin editingFixture closure: `expandRectangle(state,{x:1,y:0},{x:1,y:1})` equals `{x:0,y:0,columns:3,rows:2}`.
- [ ] Test invalid points/context, final-column units, Select All, clone stability and multi-row cascade.
- [ ] RED: `node --test test/big5/selection.test.js test/big5/edit-cursor.test.js test/big5/edit-history.test.js`.
- [ ] Implement expansion/context propagation; GREEN same command, then `env -u MOEB5_LOCAL_CONFIG npm run test:big5`.
- [ ] Scoped review: P2b text operations must not retain stale rectangles; no parallel context/history authority.

### Task 2: Lossless block operations

**Create:** app/big5/block-edit.js; test/big5/block-edit.test.js.
**Consumes:** Task 1 rectangles and existing profile/model/history.
**Interfaces:** `extractBlock(state,rect,profile)->Block`;
`planBlockEdit(snapshot,command,profile)->EditResult`.
`Block={columns,rows,profileId,profileHash,cells}` uses block-relative owners,
exact owner bytes/null continuation bytes and independent attributes.
Commands: clearRectangle; placeBlock `{block,x,y}`; moveRectangle `{source,block,x,y}`.
EditResult keeps `{snapshot,transaction,diagnostics}` with full contexts; expose
read-only affected spill coordinates for preview, not artwork/project storage.

- [ ] Literal assertions for both aliases and independent half fg/bg through extract/place.
- [ ] Test clear attributes, partial destination overlap, both overlap directions, same-source destination, bottom/right rejection, untouched-cell equality.
- [ ] Assert invalid placement unchanged; Clear retains rectangle; placement selects destination; no-op transaction suppressed; complete Undo/Redo.
- [ ] RED: `node --test test/big5/block-edit.test.js test/big5/edit-history.test.js`.
- [ ] Implement capture → clear source → resolve destination overlaps → place; GREEN same and public suite.
- [ ] Review no truncating text-batch/shared-colour reuse.

### Task 3: Clipboard codec and Electron 28 transport

**Create:** app/big5/clipboard-codec.js, clipboard.js; test/big5/clipboard-codec.test.js, clipboard.test.js.
**Consumes:** Block, exact profile lookup/encodeExact and typing colour pair.
**Interfaces:** `encodeClipboard(block,profile)->{text,html}`;
`decodeClipboard({text,html},profile,typingColors)->{block,diagnostics,originalText?}|null`;
`createClipboardAdapter(electronClipboard)->{read(),write(representations)}`.
Payload `{format:"moeb5ius-clipboard",version:1,block}` in dedicated
data-moeb5-clipboard marker and base64 UTF-8 JSON attribute. Recognize marker before
version/content validation; ordinary HTML is external. Limits: 80×300/24,000 cells,
2 MiB decoded JSON/plain text, 4 MiB HTML; check sizes before parsing/conversion.
One clipboard.write({text,html}), verify readback; no chained independent writes.

- [ ] Test tagged round trip, detached data, aliases, split attrs, documented Chromium HTML prefix.
- [ ] Test unsupported versions, malformed base64/JSON, mismatch, extra fields, broken ownership, oversized data; recognized invalid payload never falls back.
- [ ] Pin `A十\r\nB`: 3×2; B+two coloured spaces on row 2; exact active input encoding for 十.
- [ ] Test unsupported/combining/lone-surrogate scalars; empty/final-empty rows; CR/tab/control rejection; width overflow; injected transport failure and ordinary HTML fallback.
- [ ] RED: `node --test test/big5/clipboard-codec.test.js test/big5/clipboard.test.js test/big5/text-input.test.js`.
- [ ] Implement; GREEN same and public suite; review parsing/size/Electron 28 boundaries.

### Task 4: Session preview and transaction coordination

**Modify:** session.js; edit-history.js only as required.
**Create:** test/big5/session-selection.test.js.
**Consumes:** Tasks 1–3 and existing serialized render-before-commit history.
**Commands:** selectRectangle, selectAll, deselect, copySelection, cutSelection,
clearSelection, beginCopyBlock, beginMoveBlock, beginPaste, positionPreview,
placePreview, cancelPreview.
Preview owns detached block, pre-preview editor snapshot, optional source rectangle,
document epoch, physical position and validity. Position changes no committed
context/artwork/history. Begin/position rendering joins edit queue; placement
revalidates current state; render failure retains preview. Copy/Cut require rectangle;
nested previews fail visibly. Prohibited edits and Undo/Redo fail without mutation.
Successful activation/Close clears preview; failed/canceled lifecycle retains.
Clear/Cut retain rectangle; Cancel restores exact pre-preview context.

- [ ] Test preview lifecycle/no-op redo, captured clipboard/settings, overlap, stale activation.
- [ ] Pin Cut ordering: plan/render → clipboard write/verify → artwork/history commit.
- [ ] Inject render/clipboard failure, compare entire snapshots/checkpoints/peek targets.
- [ ] Test Save/PNG while previewing, failed/canceled activation, typing setting retention, full placement Undo/Redo, external warning before placement and lifetime.
- [ ] RED: `node --test test/big5/session-selection.test.js test/big5/session-editing.test.js test/big5/session.test.js`.
- [ ] Implement; GREEN same and public suite; independent integration review before UI activation.

### Task 5: Workspace interaction and native clipboard proof

**Modify:** input/controller/panel/CSS/menu/main capabilities.
**Create:** app/big5/preview.js; test/electron/selection-harness.js, selection-tests.js.
**Consumes:** session commands, snapshot rectangle/preview and destination renderer.
Pointer capture for dragging; clean release/cancel on blur/activation. Raw endpoints
drive closure; preview arrows move by cells. Menu-owned Ctrl/Cmd+C/X/V/A/Undo/Redo
respect ordinary forms. Browser paste uses same single command route, not typing.
Escape/Enter artwork modes only; composition stays quarantined. Destination-resource
preview outside exports. Validated rectangle/preview capability flags in main status.
Colour artwork controls disabled in special modes; broader clarity follow-up retained.

- [ ] Native RED tests for drag closure/shrink, Shift movement/Select All, preview positioning/invalid placement/Enter/Escape.
- [ ] Two production windows: write both representations and preserve internal bytes/attrs on paste.
- [ ] External text/malformed metadata/captured clipboard/focus/composition tests.
- [ ] Exactly one preview/transaction per native C/X/V; native Undo and Redo exactly once each.
- [ ] Preview pixels/spill indicators/scroll/zoom alignment/stale-publication assertions.
- [ ] RED/GREEN: `timeout --kill-after=5s 240s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/selection-harness.js --interaction`.
- [ ] Implement, public regression suite, scoped review; use isolated userData/scratch under /tmp/opencode, stop on stalls.

### Task 6: Authentic workflows, full verification and acceptance handoff

**Modify:** selection harness/tests, package.json, scoped documentation after execution.
**Consumes:** production Task 5 workflow, original/expanded local profiles and acceptance manifest.

- [ ] Add test:big5-selection and register in test:big5-all.
- [ ] Test B5-0021/B5-0012/B5-0030 selection/internal copy/overlapping move/external paste/history/save/genuine Close/reopen/continued edit/PNG equality; independent literal or hand-checked cell oracle, not planner-derived expected results.
- [ ] Record authentic behavioral RED before completing authentic harness behavior; preserve original inventories; retain P2b tall/chunk coverage.
- [ ] Run all fresh commands sequentially through exclusive-create evidence runner:

```bash
env -u MOEB5_LOCAL_CONFIG npm run test:big5
node --test test/headless-run.test.js
timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-all
timeout --kill-after=5s 240s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/selection-harness.js --authentic
timeout --kill-after=5s 240s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/edit-core-harness.js
timeout --kill-after=5s 240s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/config-harness.js
timeout --kill-after=5s 240s bash scripts/headless-run.sh node test/electron/startup-process-tests.js
timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-corpus -- --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json
timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run compare:big5
node .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-verify-resources.js
git diff --check
```

- [ ] Require zero failures/all named P2c markers/genuine closed events/unchanged 31 outcomes, 28 renders, three exclusions/exact original snapshots and resources. Only public suite's existing labelled optional-local skip permitted.
- [ ] Independent whole-change Sol review; one consolidated fix wave with genuine regression RED/GREEN and scoped re-review; retain per-task fix gates.
- [ ] Linux manual guide: cascading expansion usability, move/cancel/overlap, internal vs external paste, save/reopen/PNG. Record automation separately from explicit user acceptance.
- [ ] Carry forward historical/control/malformed/provenance/rights evidence gaps, CSP/P2a RED debt, P2b hardening/colour-clarity notes. No P2d/full-P2/platform/BBS claim.

## Execution method and approval

Approved recommendation: sequential task implementation, narrow clearly specified
tasks delegated to latest verified Luna; complex session/UI integration handled by
Sol, with independent Sol review gates and final whole-change review. Resolve IDs
per dispatch; never change global OpenCode configuration. Luna workers must not
spawn helpers/reviewers. Stop/escalate unclear complex work rather than guessing.

User approved this separate plan and method and requested both documents in the
usual repository location after switching to Build. No further implementation
permission is needed within this scope. Human Linux acceptance remains pending
until explicitly reported; automated results cannot stand in for it.
