# P2c selection revision — implementation handoff

## Current status

The corrected design and four-task plan were approved, then execution authorized
with `execute` in Build. Revision integration and fresh Linux product checks pass.
All scoped reviews, independent whole-change review and scoped re-review of its
consolidated correction are complete: **SPEC/QUALITY PASS**. The whole review's
floating omitted-half finding was corrected using planner placement metadata, with
genuine native pixel RED/GREEN; `final-fix-findings.md` independently accepts the
correction with no new blocking findings. **Explicit human acceptance remains
pending.** Historical FAIL findings are retained, not erased. Do not mark P2c or
full P2 accepted.

The original [P2c handoff](2026-10-09-p2c-acceptance-handoff.md) is historical evidence
for its previous contracts, not current revision verification or a current manual
guide. Read the [corrected design](2026-10-09-p2c-selection-revision-design.md),
[approved plan](2026-10-09-p2c-selection-revision-implementation.md) and AGENTS.md.
Recheck Git status/branch/log in a fresh session; no agent staging/commits/push or
worktree operations were authorized. Existing unstaged work remains for user review.

## Implemented semantics

- Requested physical rectangle plus independent per-row whole-glyph extensions;
  no cascading expansion. Cached exact footprint survives clear/history operations.
- Delete/Cut/Move clear every selected source cell to independent ASCII spaces,
  fg7/bg0. Ordinary P2b text editing and external-text padding are unchanged.
- Blocks carry null holes and an explicit reference. Floating holes are transparent,
  not black covers; placement is requested position minus reference. The floating
  layer now also masks all pixels of omitted units using the planner's placed mask,
  including both halves, no-fit Copy/Move and chunk offsets; no duplicate clip rules.
- Copy/Paste overwrite only fitting whole units. A bisected pair is omitted;
  destination whole-glyph cleanup can still spill into a hole with prior colours.
  No-fit Copy retains a cancelable preview with existing feedback.
- Move captures first, clears the **entire** selected source, then places what fits.
  Overlapping and completely off-grid placement do not protect/retain omitted source.
  Dropped content is recovered exactly by Undo, and dropped again by Redo.
- Render-before-commit, Cut render/write/readback/commit ordering, strict v1/v2
  clipboard validation, epoch/native exactly-once/form/composition gates and
  committed-only save/PNG remain in force. No storage migration or preview redesign.

## Fresh verification and resource caveat

Local exclusive-create evidence is under
`.superpowers/sdd/2026-10-09-p2c-selection-revision-implementation/` (W), particularly
`final-fix-report.md`, `finalfix-*.{json,log}`, `finalfix-resource-audit.json` and
the historical `task-4-report.md`/Task4 evidence. These ignored resources are absent in
clones. Each sidecar retains exact argv/cwd/time/exit/full-log SHA-256.

- Focused session/text/lifecycle:107/107. Public:627 total,626 pass, only the existing
  labelled optional-local skip, zero failures. Headless wrapper:6/6.
- Registered aggregate:627/627 configured core tests, no skips; existing runtime,
  P2b input/panel/native/tall/chunk and P2c interaction/authentic stages pass.
  Final-fix elapsed227.7s under the unchanged240s bound;120s native watchdog unchanged.
  Literal native composite pixels cover left/right omitted halves, no-fit Copy/Move,
  selected spaces/holes, complete fitting glyphs and chunk rows99/100/102.
- Real held-pointer requested/extension paint, shrink/reverse, trusted cancellation,
  native v2 cross-window shape/reference/half-colour transfer, exactly-once Undo/Redo,
  no-fit Copy and off-grid/clipped overlapping Move production routes pass.
- Authentic503/B5-0021 and376/B5-0012 have hand-checked partial-edge shaped oracles,
  black Delete/Cut and clipped overlapping Move with dropped-glyph Undo recovery.
  B5-0030 warning preservation, six genuine closes, reopen/continued editing and
  every PNG RGBA byte remain verified. Corpus31 outcomes/28 exact renders/3 unchanged
  exclusions; core/config/startup/compare product checks pass.
- **Accepted supplemental preservation gate:** controller ruling accepted exact
  original-entry hashes plus individually pinned generated comparison manifests.
  The unchanged `node W/snapshot.js verify-inventory` still exits1, **not green**:
  required comparison commands added15 diagnostic files per wave. Final-fix audit
  verifies **all759 originals and the earlier15 hashes unchanged**, then whitelists
  only the exact new15 paths/hashes in its separate manifest (30 additions total).
  No blanket permission for resource additions or baseline mutation. The original
  helper/inventory and both generated directories remain intact.

Controller fresh post-review aggregate (2026-10-10): exit0 in223.4s, configured
627/627, no skips/failures, revised native/clipped-preview/authentic and original
P2b/tall/chunk markers, six genuine P2c closed events. `controller-all.json/.log`
retain full-log SHA-256 `4ee28de81b6e34dc00d8c6335af419f68b61289a1ff705e25adbdc988f01d455`.
Fresh read-only `controller-preservation-check` confirms759 unchanged originals and
only30 exact previously pinned comparison additions. The first controller audit
invocation hit EEXIST when reusing a one-shot manifest writer; its failure is retained,
no manifest was overwritten, and the separate read-only audit passes. This is distinct
from the original whole-tree helper's documented additions mismatch.

All native checks ran sequentially on authenticated isolated Xvfb via
`timeout --kill-after=5s 240s bash scripts/headless-run.sh ...`, with the original and
expanded local configurations and pinned Linux Electron28/Chrome120 software
renderer. No functioning-display timeout, modal stall or Close stall occurred.

## Live-outline evidence limitation

The user-reported missing drag outline was **not reproduced**: the old production
route already published and painted during a held pointer on a small fixture and
on503.ans under rapid trusted movements without per-move idle waits, including
focus/capture/scroll/zoom. New geometry/extension paint passes native guarantees,
but this does **not** establish the desktop symptom's root cause or resolution.
No speculative render-queue/coalescing fix was made: selection does not render full
artwork. The user's next live-outline recheck is essential; if it still fails, record
conditions and diagnose narrowly rather than interpreting automation as acceptance.
Exact bitmap registration after every shrink/reverse/zoom remains parked nonblocking
hardening: those cases check published context/capture/nonzero paint, not exhaustive
pixel-edge registration. This is distinct from the new literal clipped-preview pixels.

## Current manual guide — only four checks

Launch normal `npm start` with the existing valid remembered configuration; do not
change resources or use Xvfb for human acceptance. Open503.ans and use new personal
output paths if needed; never write into the corpus. Report each check pass/fail.

1. **Held-pointer selection:** watch the requested outline and per-row whole-glyph
   extensions before releasing. Drag back/reverse; unrelated rows must not widen.
   Specifically recheck the previously reported missing live outline.
2. **Black source clearing:** Delete/Cut/Move across coloured/split artwork must
   leave selected source cells black; Undo restores exact characters and half colours.
3. **Clipped shaped Copy/Paste:** position partly beyond each grid edge. Only whole
   fitting characters place; incomplete pairs are omitted and holes preserve artwork
   except necessary whole-destination-glyph cleanup. No-fit Copy stays cancelable.
4. **See clipped overlapping Move:** using the familiar preview, move mixed
   one/two-cell selected content across an edge with overlap. The entire selected
   source becomes black except fitting content pasted back over it; omitted content
   is dropped, not retained/protected. Undo restores everything, including dropped
   glyphs; Redo drops it again. Explicitly report and approve this observed result.

Save/reopen/PNG and ordinary textboxes are regression coverage, **not additional
manual requirements**. Textbox check remains not applicable if no suitable field
exists. Composition/IME remains quarantined; no P2d work is requested.

## Next action and carried limits

Next: obtain explicit user acceptance of the four checks. Independent final-fix
re-review accepted Important I1/status correction with no new blocking findings;
see `final-fix-findings.md`. The accepted supplemental resource gate needs no reset.
Do not modify other workers' ledgers or
infer Git integration. The report distinguishes pre-fix behavioral RED from later
supplemental coverage; authentic/native alias limitations and earlier RED-provenance
debt remain. Carry CSP warnings, rights/mapping/font/control/malformed-input and
reference-client gaps, P2b hardening notes and desktop/platform limits. No full-P2,
Windows/macOS release, faithful BBS or ANSI-export claim.
