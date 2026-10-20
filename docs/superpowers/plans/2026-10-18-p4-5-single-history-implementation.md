# Single-authority editor history Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove duplicate history ownership and meet the approved commit-performance gates without changing Big5 editing or persistence behavior.

**Architecture:** `createEditHistory` owns current, undo/redo snapshots and saved identity directly. Private weak caches reuse only instance-owned immutable data. A pure internal identity helper preserves the existing state-only history algorithm and API.

**Tech Stack:** Existing CommonJS JavaScript, Node test runner, Electron 28, existing Canvas renderer and authenticated Xvfb wrapper. No dependency changes.

**Spec:** [Approved single-history design](2026-10-18-p4-5-single-history-design.md), approved by the user's subsequent “proceed” after its summary.

**Execution status (2026-10-19):** Plan approved after its summary; native inline
execution plus independent Sol review selected. Automated Tasks 1–3 complete; the
[execution ledger](2026-10-18-p4-5-single-history-execution.md) records per-step
evidence and rulings. The checkboxes below preserve the original execution recipe;
the ledger is the authoritative completed-work record. P4.5 has since been closed
against the agreed usable-performance scope; see the [closeout and P5 handoff](2026-10-19-p4-5-closeout-p5-handoff.md).

## Global constraints

- Preserve the public editor-history API, transaction format, complete context/order, bytes/aliases, per-half attributes, diagnostics, storage and exact rendering/PNG output.
- External snapshot admission retains validate-before-clone and validate-after-clone, descriptor/clone-stability rejection and current error codes. Arbitrary frozen/foreign snapshots are not trusted.
- No planners, renderer, session API, input scheduling, Move-preview, runtime/GPU, dependency, upstream or resource changes.
- Commit gate: at least **30% lower median actual commit duration**, p95 no worse than baseline, for both warmed 80×23 ASCII and supported two-byte typing.
- Full-session regression ceilings: median **5%**, p95 **10%**. A repeatable settled retained-heap increase above **10%** requires investigation and review.
- Existing 15 dirty-cache tests remain. Failed operations must preserve current, both stacks, checkpoint and valid dirty-cache answers.
- Linux Electron uses `scripts/headless-run.sh`: isolated authenticated Xvfb 1280×1024×24, no TCP, pinned software rendering, original mandatory `MOEB5_LOCAL_CONFIG`. Do not use the user's display or extend existing deadlines.
- No staging, commits, pushes or destructive Git actions. Leave changes unstaged and preserve earlier analysis documents. Recheck workspace before execution; no new worktree/branch is assumed authorized.
- History ownership/lifecycle and performance validation are Sol work; independent Sol whole-change review is required. (Historical plan constraint; current acceptance/exit are recorded in the closeout.)

## Review focus

1. Navigation after Undo followed by a new edit: Undo restores the exact edit-start context, not the prior artwork entry's context (Task 2).
2. The same mutable external snapshot reused across calls: admission is repeated and detects later mutation, despite within-call alias reuse (Task 2).
3. A save of an old snapshot completes after newer edits: dirty state follows saved content, including after another edit recreates it (Task 2).
4. Distinct-equal after/snapshot objects with reordered metadata: accepted without changing canonical saved identity, but inconsistent context still rejects (Tasks 1–2).
5. Failure late in admission while undo and redo are populated: peeks, identity, checkpoint and availability all remain unchanged (Task 2).

## File responsibilities

| File | Responsibility |
| --- | --- |
| `app/big5/state-identity.js` (new) | Pure existing canonical JSON/SHA-256 algorithm; no cache, validation or trust registry |
| `app/big5/history.js` | Mechanical identity-helper import only; standalone behavior unchanged |
| `app/big5/edit-history.js` | Single history authority, admission, private ownership, saved-state caches |
| `test/big5/state-identity.test.js` (new) | Identity compatibility/key order/content sensitivity |
| `test/big5/edit-history-ownership.test.js` (new) | Snapshot reuse, admission, atomicity and navigation/save regressions |
| `.superpowers/sdd/2026-10-18-p4-5-single-history/` (local, ignored) | Frozen baseline modules, probes, hashes, JSON and full logs |
| `docs/superpowers/plans/2026-10-18-p4-5-single-history-execution.md` (new) | Execution checklist, exact evidence and unresolved acceptance |

---

### Task 1: Freeze evidence and extract unchanged document identity

**Files:** create the local evidence directory, `state-identity.js`, its test and execution ledger; modify only the identity import in `history.js`.

**Interfaces:** `stateIdentity(state) -> string` exported from `./state-identity`; same canonicalization/hash as current `history.js:4–9`. It is deliberately not an input validator. Existing `createHistory(initial)` is unchanged.

- [ ] Recheck `git status --short --branch`, `git log -3 --oneline` and the approved spec. Record chosen execution/workspace method. Read the required references listed in the design-progress note if this is a fresh implementer session; do not repeat intake acquisition.
- [ ] Freeze baseline `edit-history.js` and `history.js` from `dcc73aac808f7162c1f057b667577794ea917f0b` using read-only `git show`, retaining original module-resolution paths in the diagnostic loader. Assert working product files match those baseline contents before any product edit. Capture all `app/big5`, relevant test/probe, package/config/resource identities and exact environment versions. Hash the probes after writing them. Never swap working source to run a baseline.
- [ ] Write the probes defined below and run the baseline-only mode before product edits. Record result JSON and logs. Check all intended edits are changed transactions, peeks/Undo/Redo restore expected content, and diagnostic loader baseline outputs agree with the real baseline module. No performance claim yet.
- [ ] Add `state-identity.test.js`: require the new helper (expected RED: missing module). Build a blank fixture; assert result equals SHA-256 of the original canonical algorithm; reverse top-level and rendering key order and assert equal identity; change byte identity, one half's attributes and supported metadata independently and assert different identities; assert input deep-equals its captured copy. No normalization or mutation.
- [ ] Run `node --test test/big5/state-identity.test.js` and retain the expected RED log. Move the exact existing algorithm into `state-identity.js`, export `{stateIdentity}`, and replace the local algorithm/unused `hash` import in `history.js` with its import. Do not alter standalone history validation or behavior.
- [ ] Run `node --test test/big5/state-identity.test.js test/big5/history.test.js`; require exit 0, no failures/skips. Review the mechanical diff and record identity-helper evidence. Leave changes unstaged.

#### Frozen probes (Task 1 writes; Task 3 compares)

Local files: `probe-main.js` (Electron launcher), `probe-renderer.js` (paired commit/session measurements), `heap-probe.js` (Node parent/child retained heap), `compare.js` (gates/identities). Export `run({baselineHistorySource, baselineStateHistorySource, mode}) -> Promise<object>` from the renderer probe. Baseline diagnostic compilation overrides only `./edit-history` in a freshly compiled production `session.js` and `./history` in the baseline editor-history module. Resolve other imports from their original production paths, as in the prior paired probe, without rewriting production modules or poisoning shared `require.cache`.

- Use the existing production window/resource initialization pattern in `.superpowers/sdd/2026-10-17-p4-5-performance/dirty-cache/paired-main.js` and `paired.js`. Explicitly select `app/big5/data/default-config.json`, record its mapping/font/rendering hashes and the wrapper's mandatory authentic config identity. Configure the pinned software runtime before readiness, isolate userData beneath `/tmp/opencode`, and destroy only probe-owned windows/processes.
- Commit-only: real configured profile/rendering, blank 80×23 state, two cases: alternating `[65]`/`[66]` and alternating `[0xa2,0x69]`/`[0xa2,0xcc]`. Assert all mappings exist; absence is a prerequisite failure, not permission to substitute. Fresh history per round/case/mode. Move to `(0,0)` and plan each overwrite outside timing; time only `history.commit(result)` with monotonic `performance.now()`. Assert non-null transaction and exact committed outcome after timing. **16 warmups + 64 measured changed commits**, **6 rounds**, AB/BA order alternating each round. Dirty-check once after each commit outside timing, equally for both modes. After each round Undo to initial and Redo to final, comparing full values. No mock validators, hash or renderer.
- Full-session: same real resource bundle and fresh production `createSession` per round/case/mode. ASCII and two-byte cases as above; **8 warmups + 32 measured commands**, **6 alternating AB/BA rounds**. Begin at `(0,0)` and dispatch `typeEncoded` with current `documentEpoch` and `profileHash`. Read context before timing; time awaited command plus two explicit post-command snapshot reads. Use the prior probe's equal notification pressure (`notify` reads snapshot once). All 40 two-byte inputs fit the 80-cell row. Assert each command changed content; compare baseline/current full outcomes and Undo/Redo outside timing. This is an encoded F-key-equivalent session path, not physical key/controller or native presentation timing.
- Report all per-round raw durations and pooled median/p95 by case/mode. Median is the middle value (mean of middle two for even count); p95 is sorted index `ceil(0.95*n)-1`. Gate each case separately, never average ASCII and two-byte results together. Baseline-only captures six baseline rounds with the same warmups/counts; final comparison repeats baseline paired with current, retaining both evidence sets.
- Heap: `node --expose-gc heap-probe.js` launches separate fresh Node child processes for each mode, alternating baseline/current order across **5 pairs**. Use the synthetic test helper profile/rendering with blank 80×23 state; this supplements authentic checks, not a native/full-mapping heap claim. Each child performs 16 changed alternating ASCII warmups and drops that history; collect five times with an intervening `setImmediate`, then record `heapUsed`. Construct a fresh history, perform 128 changed alternating ASCII edits at `(0,0)`, Undo 64, Redo 32, then branch with 64 changed edits. Drop loop/planner/peek references, retain only the final history and common resources, collect five times identically, and record incremental retained heap. Assert final state, undo count 160 and empty redo by draining after measurement. Log raw heap values and medians; compare median positive incremental bytes. If GC unavailable, nonpositive deltas or excessive pair variation make evidence unusable, diagnose rather than claim the gate passed. `--expose-gc` is Node-only diagnostic tooling, not an Electron/product runtime change.
- Preserve a 110-second Electron probe watchdog and invoke with `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron .superpowers/sdd/2026-10-18-p4-5-single-history/probe-main.js baseline` (then `paired` for Task 3). Baseline heap invocation: `node --expose-gc .superpowers/sdd/2026-10-18-p4-5-single-history/heap-probe.js baseline`; final uses `paired`. If the defined workload exceeds a functioning-display deadline, diagnose and seek review instead of changing counts/timeouts to pass.

### Task 2: Make editor history the single snapshot authority

**Files:** create `test/big5/edit-history-ownership.test.js`; modify `app/big5/edit-history.js` only.

**Interfaces:** unchanged `createEditHistory(initial, profile)` and methods listed in spec §3. Consume `stateIdentity(state)` from Task 1. Internals: `admit(snapshot, memo?) -> ownedOrDetachedSnapshot`, `own(snapshot) -> immutableOwnedSnapshot`, and `identity(ownedState) -> string`; private names may follow surrounding style, but no new public methods or trust flags.

- [ ] Write ownership RED tests with these exact assertions (use `editingFixture`, `createEditorSnapshot`, `planTextEdit`, `moveCursor`, `createRectangle`):
  - Capture `start = h.snapshot()`, commit `result`, capture `end`. Assert `h.peekUndo() === start`, `h.undo() === start`, `h.peekRedo() === end`, `h.redo() === end`; repeated peeks return the same frozen object. Recursively assert returned nested data frozen and caller inputs remain unfrozen/unmodified. This pins removal of redundant entry snapshots without exposing internals.
  - Navigation-only `move` and null-transaction commit with deep-equal document: assert accepted `.state === previous.state`, context values match the supplied candidate, and caller cursor/rectangle arrays are detached. Existing code should fail the state-identity reuse assertions.
  - Instrument a real profile's lookup counter; commit with the same external after object in `result.snapshot` and `transaction.after`, then a distinct-equal after object. The alias case must perform less lookup work than distinct admission, with equal outcomes; do not assert a brittle absolute validation count or mock validation results.
- [ ] Run `node --test test/big5/edit-history-ownership.test.js`; record actual expected ownership/reuse failures before editing product code.
- [ ] Add behavioral tests before implementation (some already pass): navigation after Undo/new branch restores the edit-start preferred column/half/mask; distinct-equal after objects with reordered metadata accepted; inconsistent context rejected; reused mutable external candidate changed between calls revalidated; fresh edit recreating saved content is clean; delayed old save remains dirty for newer content; rejected late malformed after/diagnostics with both stacks populated preserves strict current and peek references, saved answer and availability. Reuse existing descriptor/frozen/foreign-profile tests rather than weakening or duplicating them wholesale.
- [ ] Implement direct current/undo/redo/checkpoint ownership. Remove `createHistory` dependency and parallel stacks. Keep existing shape/diagnostic validators and external `copySnapshot` pre/post validation. Capture references once and use a commit-local Map for admitted aliases; owned snapshots bypass copying only within their originating history. Do not persist external admission records.
- [ ] For changed commits, compare admitted full contexts and document inequality before any publication; finish freezing before modifying stacks. Store `{before: current, after: next}` once, clear redo and publish next. For context-only changes, require document equality before sharing `current.state`; retain detached admitted context. Undo/Redo transfer entries; peeks return frozen stored targets. Do not validate by hash instead of full context.
- [ ] Add weak state-identity caching for owned states only and retain weak snapshot dirty-answer caching. Owned queries reuse identity; external queries always validate full context/state and compute uncached content identity. `markSaved` admits external snapshots or reuses owned ones, computes identity before assigning saved/checkpoint, then invalidates dirty answers only on success. Keep historical identities valid across saves and no strong cache registry.
- [ ] Run `node --test test/big5/state-identity.test.js test/big5/history.test.js test/big5/edit-history.test.js test/big5/edit-history-dirty-cache.test.js test/big5/edit-history-ownership.test.js test/big5/freehand-history.test.js`; require exit 0 and no failures. Re-read the diff against spec §§4–5 and all five review-focus cases. Record RED/GREEN counts/logs; leave unstaged.

### Task 3: Verify performance, whole-change correctness and native handoff

**Files:** local probes/logs from Task 1; execution ledger and existing P4.5 plan/progress notes. Product corrections, if required, stay within Tasks 1–2's boundary and get a failing regression first.

**Interfaces:** consume frozen baseline/current probe outputs and raw samples. `compare.js` reads result JSON, verifies matching workload/resource/probe/runtime identities (only the three approved product modules may differ), calculates per-case ratios and exits nonzero on gate failure. It emits structured gate results, not a Windows acceptance statement.

- [ ] Run paired Electron and heap invocations defined in Task 1 without concurrent suites. Run `node .superpowers/sdd/2026-10-18-p4-5-single-history/compare.js`. Require exit 0 for both commit cases (median ratio ≤0.70, p95 ≤1.00), both session cases (median ≤1.05, p95 ≤1.10), and settled retained-heap ratio ≤1.10. Preserve raw data and per-round spread. Repeatable gate failure requires diagnosis/review, not changed thresholds or broader optimization. Keep probe hashes identical before/after unless a documented probe defect forces both sides to rerun.
- [ ] Run public `npm run test:big5`, saving its full output. Require exit 0, zero failures; disclose the existing optional local-fixture skip rather than claiming configured coverage.
- [ ] Resolve the latest available Sol model/variants explicitly before requesting independent read-only whole-change review at medium effort. Brief the reviewer on the approved spec/plan, exact changed files, trust boundaries, original-Moebius guidance and focused test command from Task 2; include the headless wrapper/resource invocation if they run Electron. Reviewer checks correctness/spec/quality together, including performance-probe validity and all five review-focus cases. No helper delegation by the reviewer or Git actions. Resolve substantive findings with scoped regression RED/GREEN and re-review; no fresh implementation replanning.
- [ ] Run final `npm run test:big5-all` with the outer shell-tool timeout disabled (the aggregate retains its existing three 240-second phase deadlines). Save full logs and require exit 0, zero configured-core failures/skips and all Electron/authentic-workflow groups complete. This includes real production rendering, editable reopen/continued edits, history/selection and PNG checks; do not update frozen outputs. Any corrections require rerunning affected checks and the final matrix for the tested state.
- [ ] Run `git diff --check`, syntax checks on changed/new JS, tracked-document link checks and a final source/test/probe/config/resource identity recheck. Inspect `git status --short --branch`, recording exactly what changed. Do not stage, commit or push.
- [ ] Update ledger/spec-progress/P4.5 status with measured ratios, counts, exact invocations, resource hashes, log paths/hashes, review outcome and unresolved Windows scope. Distinguish documentation verification from product RED/GREEN; original-source inspection from benchmark evidence; local automated results from user acceptance.
- [ ] Ask the user for a synced updated-build plain-launch typing/F-key/Move check and fresh native traces using the existing profiling guide. Confirm source-version attribution before comparing traces. Do not claim Move-preview latency fixed, Moebius performance parity or P4.5 complete without evidence. No new optimization starts merely because another cost remains.

## Plan review and execution selection

- [x] Self-review: spec §§1–7 map to Tasks 1–3; ownership/error/navigation/save rules to Task 2, identity compatibility to Task 1, performance/native/matrix gates to Tasks 1/3. All five review-focus cases have named assertions. No public API expansion or product code is included in this plan.
- [x] User reviews this written plan and selects execution method before implementation.

Recommendation: **Native Sol implementation in this session, followed by one fresh
independent Sol whole-change review**. The three tasks share one ownership boundary;
extra implementer handoffs add context cost without isolating meaningful product work.
The alternative is task-by-task Sol subagent implementation/review. Both retain the
same tests, performance gates, resource rules and independent final review.
