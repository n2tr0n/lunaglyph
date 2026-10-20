# P4.5 — commit ownership design progress

Status: conceptual single-authority direction approved by “proceed as planned”.
The [written specification](2026-10-18-p4-5-single-history-design.md) is approved.
The [implementation plan](2026-10-18-p4-5-single-history-implementation.md) is approved
and its automated scope implemented/verified with independent Sol review. See the
[execution ledger](2026-10-18-p4-5-single-history-execution.md) and
[P4.5 closeout/P5 handoff](2026-10-19-p4-5-closeout-p5-handoff.md). P4.5 is
closed against the agreed usable-performance scope; Move previews are unchanged.

## Intent and constraints

Reduce measured per-edit history copying/hashing to improve typing responsiveness,
not merely a repeated-query microbenchmark. Preserve byte identities, independent
half attributes, complete-context Undo/Redo/order, no-op/failed-operation atomicity,
dirty/saved identity, historical saves, rendering and editable/PNG output. Keep
Move-preview planning, rendering optimization, runtime/GPU changes, storage and
input scheduling outside this design. (Original design-time acceptance status is
superseded by the closeout linked above.)

The first dirty-query cache is retained. Pair 3 shows remaining editor-commit
stacks at 43.4% of attributed typing samples; these inclusive samples are not an
end-to-end improvement guarantee.

## Brainstorming checklist

- [x] Recheck branch/status/log and preserve existing analysis documentation work.
- [x] Read required project/research/handoff documents and relevant editing contract.
- [x] Inspect both history layers, callers, planners, and hostile/clone-unstable
  context tests. No tests run or implementation changes made in this exploration.
- [x] Establish intent from the user’s continued Windows sluggishness report and
  request to proceed with commit duplication before Move-preview work.
- [x] Present alternatives and proposed ownership/validation direction in chat.
- [x] Obtain conceptual design approval; incorporate original-Moebius guidance.
- [x] Write and self-review a focused architectural spec.
- [x] Obtain written-spec approval after the user's requested summary.
- [x] Invoke writing-plans after written-spec approval; write/self-review plan.
- [x] Obtain plan review and execution-method selection before implementation.

No visual companion is needed for this nonvisual ownership/data-flow question.
No staging, commits, pushes, or branch changes are authorized.

## Supplied original reference

The user made `/home/me/repo/moebius` available after correcting the initial
Windows path. Read-only inspection finds clean `master` at
`1f624d62654d614177635ab18a288253c3b917eb`. Five relevant typing/history/
selection/rendering files are byte-identical to this fork's retained originals;
hashes and the reference comparison are recorded in the written specification.
The user reports fast typing and Move on the same Windows PC with original
Moebius under `npm start`; no automated reference timing or runtime-parity claim
is made. No upstream files changed and no reference app was launched.

## Inspected contract facts

- `createEditHistory` is the only production caller of state-only `createHistory`;
  both retain before/after history state independently. The session uses the
  full-context editor-history API, not the lower state-only stack.
- Changed editor commits copy/validate result snapshot and transaction before/after,
  then the state-only history performs further full-state identities and a copy.
- Existing planners commonly share `transaction.after` with `result.snapshot`.
  Different-but-equal external snapshots also remain supported; identity alone
  cannot replace content/transaction consistency checks.
- Current admission rejects descriptor/accessor/inherited/symbol context fields
  and validates before and after cloning. Those guarantees must survive an
  optimization; arbitrary frozen caller data is not a trusted owned snapshot.
- Navigation can change context without an artwork/history entry. Undo must use
  the context at the start of the actual edit, not simply the last committed entry.
- Saved identity is document-content-based, including metadata, not cursor/history
  position. Metadata key order must not affect identity; historical save completion
  must not accidentally mark newer artwork clean.

## Authoritative references read

`docs/architecture/{project-spec,big5-design,test-corpus,converter-research,web-drawer-research}.md`;
the PNG-first handoff; P4a gap-audit/handoff; P3 Linux closeout;
`2026-10-08-p2a-editing-contracts-design.md`; P4.5 plan and pair-3 trace analysis.
Historical proposals/status text are not promoted to current APIs or acceptance.
