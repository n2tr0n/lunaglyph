# P4.5 — single-authority editor history

Date: 2026-10-18
Status: written specification approved by the user's “proceed” after its summary.
The conceptual direction was previously approved with “proceed as planned”. The
separate plan was subsequently approved after its summary, with native inline
execution and independent Sol review. See the
[execution ledger](2026-10-18-p4-5-single-history-execution.md) for local automated
results. P4.5 has since been closed against its agreed usable-performance scope.
See the [closeout and P5 handoff](2026-10-19-p4-5-closeout-p5-handoff.md);
broader native profiling and Moebius parity are not claimed.

## 1. Outcome and scope

Reduce per-edit history work to improve ordinary and F-key typing responsiveness.
The user reports that original Moebius is very fast for typing and selection Move
on the same Windows PC under normal `npm start`, while MoeB5ius remains slow.
Comparable perceived responsiveness is the overall P4.5 goal, not an established
measurement or a promise that this first slice alone will reach it.

This slice removes duplicate state-only/editor-context history ownership. It keeps
the editor's full-snapshot transaction model, public API and editing semantics.
Move-preview planning and rendering are separate measured costs and separate
follow-up designs. This slice may reduce the cost of placing a Move, but does not
claim to fix moving its preview.

Non-goals: delta/row history, incremental rendering, input coalescing or scheduling,
preview overlays, new transaction formats, GPU/runtime changes, dependency updates,
storage migrations, IME, BBS compatibility, asset acquisition and upstream changes.

## 2. Evidence and original-Moebius guidance

The [pair-3 Windows investigation](2026-10-18-p4-5-windows-post-cache-analysis.md)
finds edit-history commit stacks in 43.4% of attributed typing samples. Rendering
accounts for 20.7%. Inclusive sample shares overlap; neither is a stopwatch budget.
The existing dirty-query cache reduced status-query work but did not obtain user
responsiveness acceptance.

The user supplied `/home/me/repo/moebius`, inspected read-only at clean `master`,
HEAD `1f624d62654d614177635ab18a288253c3b917eb`. Its package reports Moebius
1.0.29 with Electron 28.0 declared. No reference app was launched, dependencies
installed, or native reference timings collected by the agent. The same-PC speed
comparison is user-reported, not an automated benchmark.

The following source files match this fork's retained originals byte-for-byte:

| Reference path | SHA-256 |
| --- | --- |
| `app/document/doc.js` | `c4b15154481b5cc578561bb584c1702ad2af9834edcc70adfb01c24c449c02d7` |
| `app/document/tools/cursor.js` | `0f8e51290d55795f7f400a3c01915e491739ccbc8f68a069a57323a17b412f3b` |
| `app/document/tools/select.js` | `dfcfeca068bd89372f9ebff77e93cda96196069c0cda65ca4b112b2d71ff1857` |
| `app/document/input/keyboard.js` | `53642bf7189b2a3ea3d05ad7024473109f3987f959ba7849720ef39d6c8a5326` |
| `app/libtextmode/libtextmode.js` | `9191b1140908e23de8682566f0c9032b55f3972ebc9b222bab960923926493b5` |

Reference behavior:

- `cursor.js:356–373`: ordinary typing and F-key typing share `key_typed`.
  Insert mode shifts affected row cells; ordinary typing changes one cell.
- `doc.js:386–415,616–622,780–803`: history records changed cells within a chunk;
  `change_data` changes a cell and invokes cell-local `render_at`.
- `cursor.js:140–170,232–258`: normal operation-mode movement repositions an
  already-rendered block canvas. Underneath mode additionally redraws a merged
  block-sized area; it is not always a position-only operation.
- Original Move clears source artwork on entering operation mode, and cancellation
  calls Undo. Our noncommitting previews must not adopt that behavior.

Guidance: avoid redundant work and separate preview motion from document mutation.
Do not transplant mutable one-byte cell operations into the Big5 model. This slice
only takes the first step: one history authority. Localized rendering/preview work
remains necessary to explore if responsiveness is still inadequate.

## 3. Selected architecture

`createEditHistory(initial, profile)` owns:

- one current immutable full editor snapshot;
- undo and redo stacks containing `{before, after}` full editor snapshots;
- one saved document-content identity;
- instance-private weak ownership/identity caches.

It no longer constructs or delegates to `createHistory`. There is no parallel
document-only stack. Session, planners and tools continue using the existing API:
`snapshot`, `peekUndo`, `peekRedo`, `canUndo`, `canRedo`, `move`, `commit`,
`undo`, `redo`, `isDirty`, and `markSaved`.

`createHistory` remains available with unchanged state-only behavior for existing
consumers/tests. A small internal `state-identity.js` helper supplies its existing
canonical-key-order JSON/SHA-256 algorithm to both histories. The helper neither
validates nor establishes trust; callers retain those responsibilities. Do not
change the identity representation or normalize bytes, metadata or attributes.

This is preferred over retaining two histories with a trusted-transfer API, which
adds a cross-layer trust contract and duplicate bookkeeping. Row/delta history is
deferred because it broadens correctness and representation changes unnecessarily.

## 4. Admission, ownership and commit flow

An owned snapshot is a detached copy admitted, validated and deeply frozen by this
history instance. Ownership is private provenance, not `Object.isFrozen`, a caller
flag, profile hash alone, or membership in another history. No global trust cache.

External snapshot admission preserves the existing validate-before-clone and
validate-after-clone behavior, missing-rectangle normalization, diagnostics rules
and existing error codes. Descriptor/accessor/inherited/symbol context rejection
and clone-stability checks must not be removed. Do not freeze caller-owned input.

Within one commit, capture the snapshot references needed for admission. A local
memo may reuse the admitted copy when multiple fields reference the exact same
snapshot object (commonly `result.snapshot === transaction.after`). No admission
result for external objects survives the call. Distinct but content-equal objects
remain valid and are admitted independently. Same-instance owned snapshots can be
reused directly; no first-party planner output is trusted merely for being frozen.

Changed commit:

1. Check result/transaction shape and diagnostics; admit candidate snapshots.
2. Verify full-context `before` equals current, full-context `after` equals the
   result snapshot, and the before/after document contents differ. Preserve existing
   deep-equality rules; do not replace context equality with document hash equality.
3. Finish all potentially failing admission, comparisons and freezing before
   changing observable current/history/checkpoint state.
4. Store one pair `{before: current, after: acceptedNext}` in undo, clear redo,
   and set current to that exact accepted after snapshot. Do not retain redundant
   transaction-before/after copies after consistency checks.

For a null transaction, require document equality with current, then accept the
candidate context without adding an entry or clearing redo. Rejected edits leave
current, undo/redo availability and saved identity unchanged. No changed edit may
be accepted without its valid transaction. Do not drop, merge or reorder edits.

`move` admits a context snapshot and requires document equality. For both `move`
and null-transaction commits, the accepted context may share the existing owned
document state after equality has been checked; callers' context objects remain
detached. This permits identity reuse without trusting an external wrapper.

## 5. Navigation, Undo/Redo and saved identity

- Every entry's before snapshot is the actual current context immediately before
  that edit, including navigation since the previous artwork edit. Preserve cursor,
  preferred column, half target, rectangle bounds and shaped footprint masks.
- Undo/Redo transfer the same immutable entry between stacks and select its
  before/after snapshot. Empty operations return current. Peeks may return the
  stored immutable target directly; callers must not gain mutable access.
- Document identity remains canonical content-based, including source/import and
  rendering metadata. It is not cursor position, undo depth, revision count or
  reference identity. An independently edited return to saved content is clean;
  JSON object-key ordering alone does not make a document dirty.
- Cache canonical identity only for instance-owned immutable document states,
  using weak keys. Compute lazily and reuse across navigation, Undo/Redo, queries
  and saves. Full document hashes are not needed to repeat already-verified
  transaction equality checks at a second history layer.
- Retain the existing owned-snapshot dirty-answer shortcut and successful-save
  invalidation. External candidates, including arbitrary frozen snapshots,
  foreign-history snapshots and wrappers around owned states, still undergo full
  context/state validation on every query. They gain no persistent cached admission.
- `markSaved` validates/detaches external input or reuses an owned snapshot, then
  establishes that snapshot's document identity. A delayed save of older content
  must not mark newer content clean. Failed saves leave checkpoint/cache intact.
  Content identities themselves remain valid when the checkpoint changes.
- Weak caches must not retain discarded branches or add a second strong history.
  Accepted profile/resource changes continue constructing a new history instance.

## 6. Correctness and performance acceptance

All existing history/dirty-cache contracts remain, with focused regressions for:

1. Single stored current/entry snapshots, direct immutable peeks, alias and
   distinct-equal transaction inputs, no mutation/freeze of external inputs.
2. Stale context and stale document transactions, inconsistent after/snapshot,
   changed null transactions, unchanged non-null transactions, invalid diagnostics,
   clone-unstable/accessor context, and failure atomicity with both stacks populated.
3. Navigation between edits and after Undo, complete-context restoration, branching,
   no-op/rejected edits preserving redo, bytes/aliases and independent half colours.
4. Initial/current/historical save checkpoints, failed saves, content reversion by
   a new edit, metadata key reordering, foreign profiles, invalid external wrappers,
   and cross-instance ownership isolation. Existing 15 dirty-cache tests remain.
5. Authentic edits, selection/Move placement, save/reopen/continued editing and PNG
   equality against frozen existing references. No visual baseline updates.

Approved slice-level performance gates:

- At least **30% lower median actual commit duration**, with commit p95 no worse
  than baseline, for warmed 80×23 ASCII and supported two-byte typing sequences.
  Prepare planner results outside the commit-only timing; assert real history
  outcomes. Benchmark setup, peeks and repeated dirty queries are not substitutes.
- Also measure full-session ASCII and F-key-equivalent encoded typing through the
  production renderer, separately from commit-only timing. Full-session median
  must not regress over 5%, nor p95 over 10%, against paired same-workload baseline.
  These are regression ceilings, not evidence of acceptable Windows latency.
- Record retained-heap comparison after equal long edit/Undo/Redo/branch workloads
  and settled collection. A repeatable increase above 10% requires investigation
  and review, not silently accepting it. Report allocation/heap noise separately.

The implementation plan must freeze exact probes, repetitions, warmup, percentile
calculation, baseline source identities and resource/configuration identity before
production edits. Use paired/interleaved runs without concurrent suites or tracing.
If gates fail, report the failure and investigate; do not widen scope or relax them.

After automated correctness and these local gates, obtain updated native Windows
typing/F-key and Move recordings and user feedback. Keep plain-launch subjective
feedback separate from trace handler timings and Linux command elapsed time.
The original Moebius is a reference for interaction goals, not a Big5 output oracle;
its font/rendering behavior cannot validate Big5 identities or split colours.
No numeric upstream parity claim without matched workloads/environment evidence.

## 7. Implementation boundary and review

Expected product files: `app/big5/edit-history.js`, a small internal
`app/big5/state-identity.js`, and a mechanical import change in
`app/big5/history.js`. Add focused history/identity tests and local performance
probes/evidence; do not modify planners, session APIs, renderers or upstream files.

Run focused history checks, public core, configured core and the aggregate Electron/
authentic-workflow matrix. Linux Electron checks use `scripts/headless-run.sh` on
isolated authenticated Xvfb, retaining pinned software rendering, original mandatory
`MOEB5_LOCAL_CONFIG`, existing deadlines and frozen authentic resources. Public,
configured, authentic and native desktop evidence remain distinct. Exact commands
and logs belong in the implementation plan/execution ledger.

History lifecycle, ownership and saved-state trust boundaries are Sol work, not a
mechanical Luna assignment. Meaningful implementation requires independent Sol
review. No application changes begin before written-spec approval, separate written
plan review and execution-method selection. No staging, commits or pushes.
