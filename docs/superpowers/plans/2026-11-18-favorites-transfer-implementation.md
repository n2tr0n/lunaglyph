# Favorites Transfer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Save Favorites F1–F12 as a new named favorite via Copy or Cut without losing bytes or cutting twice.

**Architecture:** Add one revision-checked preference operation with an exact source precondition. Publish the initiating client's collections only once the transfer is confirmed, and reuse main's request receipt for reconciliation. Wire a name-only form into the existing manager.

**Tech Stack:** CommonJS JavaScript, Node test runner, Electron IPC and DOM, existing JSON5 preference store, Xvfb harnesses.

**Spec:** [Favorites transfer design](../specs/2026-11-18-favorites-transfer-design.md). User approved proceeding after reviewing the summary and receiving both documents.

## Global Constraints

- Ask only for the name; no count, item selector, Paste, or ellipses on either action.
- Transfer exactly F1–F12 at their original positions, including empty slots and unavailable exact bytes; never use #13 to fill a gap.
- Copy leaves Favorites unchanged; Cut removes the captured entries only after one atomic save, with the remainder in order.
- Cancel and confirmed failure do not change either collection on behalf of the transfer; uncertain retry must not create a duplicate favorite or cut twice.
- No change to artwork, history, drawing colors, format, ordinary character assignment, or Kana paging.
- Preserve current unstaged work. Do not switch branches, stage, commit or push. Use TDD; keep established resource and timeout rules.
- Sol owns transaction/IPC/client/lifecycle and final integration. After approval, delegate only settled isolated work to latest resolved Luna per `AGENTS.md`; retain independent Sol review of the combined change.

## Review Focus

1. A short capture gains an entry while the name form is open: the old `null` must not silently turn into a transferred entry (Tasks 1–3).
2. A known failure followed by edits beyond slot 12 can be retried without losing the new tail; changed first twelve must never be cut (Tasks 1–2).
3. A saved request loses its reply and a peer commits a newer revision: reconcile the original request without rolling back the newer publication (Task 2).
4. Closing the manager or declining departure during uncertainty must not drop the only retry path (Tasks 2–3).
5. Unavailable exact bytes must survive a genuine restart without becoming drawable (Task 3).

---

### Task 1: Make transfer a single authoritative mutation

**Files:** `app/big5/personal-banks.js`, `app/big5/preference-store.js`,
`app/big5-personal-bank-ipc.js`; tests `test/big5/personal-banks.test.js`,
`test/big5/personal-bank-preferences.test.js`, `test/big5/personal-bank-ipc.test.js`.

**Interfaces:**
- `captureFavouriteSlots(favourites: string[]): readonly (string|null)[]` takes a validated Favorites list, returns exactly 12 positions.
- `capturePersonalOperation` accepts `{type: "transferFavourites", mode: "copy"|"cut", name: string, sourceSlots: (string|null)[]}`; capture a strict dense 12-element array and normalize the name using existing rules. The reducer compares it with `captureFavouriteSlots(before.favourites)`.
- Use existing `mutate` channel. Transfer attempt failure before commit: `{ok:false, profileHash, subscriptionId, requestId, error:{code,message}, state?}`. Only the correlated attempt can return this failure; success shape unchanged. Other errors do not acquire this correlation.

- [ ] **Write failing model tests.** `transfer_preserves_exact_positions`: with Favorites `["41","8140","a440"]`, expect slots `["41","8140","a440", ...Array(9).fill(null)]` even when lookup marks `"8140"` unavailable or undeclared; Copy leaves input/source unchanged; Cut empties it. Empty transfer creates 12 nulls. With `41` through `4f`, expect `41` through `4c` and Cut remainder `["4d","4e","4f"]`; clamp Favorites page 1 to 0. Test byte-distinct stored identities are not normalized. `transfer_requires_exact_source`: forged key, reorder, or change to a formerly null position throws `PERSONAL_BANK_CONFLICT` with no state change. Reject sparse/wrong-length/malformed slot arrays, wrong mode, extra fields, duplicate name, and 65th bank. Verify ordinary add/assign rejection for an undeclared key still holds.
- [ ] **Write failing store/IPC tests.** `transfer_one_replacement`: gate a real store adapter before replacement; both collections and revision remain unchanged; on release, exactly one replacement and revision increment, same allocated ID across evaluations, both changes in the persisted file. Inject pre-rename failure and assert disk/memory unchanged. `transfer_receipt_is_owned_and_once`: concurrent and completed replays of the same ID/raw intent each return the same result with one mutation and one broadcast; changed mode/slots or revision under that ID rejected before mutation. Assert correlated precommit failures can be replayed; ownership errors and a simulated post-save response failure aren't returned as proof of noncommit. Reject forged source arrays or unowned IPC, preserving the 16 KiB envelope and existing operation validation.
- [ ] **Run RED:** `node --test test/big5/personal-banks.test.js test/big5/personal-bank-preferences.test.js test/big5/personal-bank-ipc.test.js`. Expect transfer assertions to fail, not fixture/setup errors.
- [ ] **Implement the operation and persistence.** Reuse strict plain-data capture for the bounded array at wire ingress; preserve existing wire checks and canonical signature. In the reducer compare before allocation and derive destination and remaining source from authoritative Favorites. Share the create limit/ID allocation and existing navigation clamp. The store retains the generated ID across `changes()` calls and attaches latest canonical state to source conflicts as for other edit failures.
- [ ] **Implement transfer receipts.** Keep the reservation and cache checks before persistence. Correlate only failures from the authorized precommit store call; separate result capture/broadcast/ownership after that call so a postcommit error cannot become a correlated negative result. Preserve the cached result path and ordinary operation responses.
- [ ] **Run GREEN:** same Node command; expect all passing and no skips. Record exits and counts.

### Task 2: Confirm before publication and reconcile without replay

**Files:** `app/big5/personal-bank-client.js`, `app/big5/personal-bank-lifecycle.js`,
`app/big5/controller.js`; tests `test/big5/personal-bank-client.test.js`,
`test/big5/personal-bank-lifecycle.test.js`.

**Interfaces:**
- Use existing `submit(operation)`, `retry()`, `discard()` and `idle()`. Snapshot adds `uncertainTransfer: boolean`, true for an unresolved transfer acknowledgement (including retransmission) but not ordinary failures or the first in-flight request.
- `createPersonalBankLifecycle` accepts `confirmLeaveUnresolved()` in addition to `confirmDiscard()`. The former resolves true only on **Leave without resolving**; it never calls `discard()`. Missing callback cannot authorize leaving in this state.

- [ ] **Write failing client tests.** `transfer_never_publishes_proposal`: while write is gated, source and bank list unchanged and no local draft; even an early committed broadcast stays buffered until owned success. `transfer_known_retry_rechecks_captured_slots`: correlated disk failure leaves saved collections; append beyond #12 through peer, Retry has fresh ID/revision but same operation and leaves current tail; change any captured position (including a null) and Retry makes no call. Known Discard clears local recovery only. `transfer_uncertainty_reconciles_same_request`: transport drop/non-result, wrong receipt and malformed state each count as unknown; direct discard is refused and new operations blocked. Retry sends the identical request; confirm saved result once and publish a later peer revision without rollback. Also cover first delivery missing entirely and same-ID retry receiving definitive noncommit; only a later explicit known Retry may use a new ID.
- [ ] **Write failing lifecycle test.** `uncertain_transfer_departure_never_discards`: await client work, default/Stay refuses departure, explicit Leave allows without discard or replay, retirement suppresses callbacks. Existing ordinary Stay/Discard tests still hold.
- [ ] **Run RED:** `node --test test/big5/personal-bank-client.test.js test/big5/personal-bank-lifecycle.test.js`; expect the missing transfer behavior to fail.
- [ ] **Implement client branches.** Validate transfer proposals against canonical state, with a temporary ID solely for preflight; do not assign proposed state to `effective` or let that ID affect navigation. Keep accepting revision-monotonic canonical state; expose it while ready/known-failed, but buffer collection changes once a transfer is in flight/uncertain. Validate ownership, reply kind, state (mandatory on success; optional on known failure), and outcome before publication. Do not conflate malformed/uncorrelated rejections with known failures. Retry chooses same frozen request for uncertainty, otherwise preflights the original `sourceSlots` with the latest revision and generates a new request only if valid. Handle preflight failure as known and leave `effective` canonical. Keep old operation behavior.
- [ ] **Implement guarded departure.** Branch in lifecycle after `idle()`; in the controller default to Stay and explain that the operation may already have saved. Preserve the existing epoch, leave-generation, active-client, and retirement checks. Successful explicit departure is not a discard; if the client survives it retains recovery, and a fresh one only reads preferences.
- [ ] **Run GREEN:** same Node command; expect all passing with no skips.

### Task 3: Wire the name-only manager flow and verify production

**Files:** `app/big5/personal-bank-manager.js`, `app/big5/panel.js`,
scoped rules in `app/css/big5.css`; tests `test/electron/personal-bank-manager-tests.js`,
`test/electron/personal-bank-interaction-tests.js`,
`test/electron/personal-bank-delivery-harness.js`, `test/electron/personal-bank-workflow.js`,
and shared transfer driver `test/electron/personal-bank-transfer-workflow.js`.

**Interfaces:**
- Manager receives `getTransferStatus(): {phase, pendingOperation, uncertainTransfer}` from the panel snapshot (standalone manager fixtures may default to ready). Submit through existing `mutate(operation)`.
- Hooks: `[data-personal-transfer-copy]`, `[data-personal-transfer-cut]`, `[data-personal-transfer-form]`, `[data-personal-transfer-name]`, `[data-personal-transfer-submit]`, `[data-personal-transfer-cancel]`.

- [ ] **Write failing manager checks.** `transfer_name_only_and_cancel`: actions visible only on Favorites; open yields a single editable input and correct submit/cancel labels; focus/Tab/Enter/Escape work without drawing or submitting twice. Cancel/close sends no mutation. `transfer_capture_survives_render`: changing state during naming does not change submitted `sourceSlots`; blank/duplicate name or local source conflict is actionable in-form. Opening a new action captures anew. Stale form completion cannot modify a closed/reopened manager or rename draft.
- [ ] **Write failing production checks.** In `--interaction`, seed a 13+ entry saved Favorites list with unavailable bytes among first twelve, then exercise Copy and gated Cut. Assert exact destination, unchanged source for Copy, no proposed change while held, one revision per commit and exact ordered Cut remainder. Exercise real pre-rename failure then Retry/Discard, plus dropped committed reply with same-request Retry and no second revision/cut. Check manager directs artist to bottom controls after admitted failure; closing it makes Retry reachable; uncertain Discard is disabled; Stay does not clear recovery. Verify no artwork/history/color effects or chooser-drawing access to unavailable bytes. In `--persistence` write/read phases include a short transfer with explicit nulls and an unavailable identity, then assert the saved IDs, slots, source remainder, and nondrawability after real process restart without weakening the existing calibration.
- [ ] **Run RED:** manager harness, production interaction and restart commands below; record missing-feature assertions.
- [ ] **Implement manager and panel.** Add collection-level buttons and an inline form, separate from rename/new-name state. Capture the source on opening and retain intent across renders, but invalidate on cancel, manager close, collection departure or disposal. Continue using manager modal focus ownership and scoped wrapping. Disable transfer submits until ready; validate names via client. Show local refusals in the form; for admitted failures direct the artist to close the manager for existing recovery instead of duplicating the save error. Keep Retry and Discard for known failures; disable Discard for uncertain transfer and direct keyboard focus to Retry when recovery is accessible. Restore focus after closing the form; don't navigate or activate a drawing row. Preserve the existing quiet toggle/navigation rules in the panel.
- [ ] **Run focused GREEN** sequentially with each `CONFIG`: `.local-corpus/moebius-experiment/profile-v1/config.json` and `app/big5/data/default-config.json`. The process orchestrator uses the wrapper separately for each child; do not wrap it again.

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-manager-harness.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --interaction --config "$CONFIG"
node test/electron/personal-bank-process-tests.js --config "$CONFIG"
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --authentic --config "$CONFIG"
```

- [x] **Final automated verification and review.** See execution evidence below. Normal-launch Linux acceptance is separate and pending. Leave all work unstaged.

## Execution ledger

- [x] Task 1: authoritative transfer.
- [x] Task 2: confirmation and reconciliation.
- [x] Task 3: manager and final production matrix.

- Base: `421701b`, `p5.1.a`; existing unstaged layout follow-ups and handoff preserved. Ruling: work in place and keep review/verification evidence rather than a commit-based workspace; user specified this checkout and no branch switching, staging or commits.
- Pre-flight Task 1→2: transfer schema, owned receipt, and store conflict code match client inputs. Task 1/2→3: manager captures the validated source and consumes the client phase, pending operation and uncertainty flag; panel owns recovery.
- Task 1 RED: five missing-feature failures, 29 passing. GREEN: 34/34, no skips. Logs `/tmp/opencode/favorites-transfer-core-{red,green}.log`.
- Task 2 RED: five missing-feature failures, 14 passing. GREEN: 19/19, no skips. Logs `/tmp/opencode/favorites-transfer-client-{red,green}.log`.
- Follow-up RED→GREEN: a thrown transport error with a `known` field now remains uncertain unless an owned failure reply actually reaches the client.
- Task 3: Luna `openai/gpt-6-luna#medium` handling scoped manager/form and tests; Sol owns panel, production coverage and integration.
- Production interaction RED before manager wiring: missing Copy control on the shipped configuration (`/tmp/opencode/favorites-transfer-interaction-red.log`). Restart write phase also stopped before a transfer could be submitted during manager development (`/tmp/opencode/favorites-transfer-restart-red.log`); this is not restart persistence evidence.
- Ruling: use fixture `8264` for production checks. `8140` mapped and rendered in the shipped profile; `8264` is private-use there and unmapped in the local profile. The production test asserts it is actually unavailable rather than inferring that from saved bytes.
- Independent Sol `openai/gpt-6.2-sol#medium` review: no Critical findings. RED→GREEN corrections cover strict correlated failure records, inability to confirm noncommit for an adapter that writes then throws, maintaining transfer form/pending keyboard focus, and restoring ordinary Create. The review's recovery cue assertion now targets its own element and checks visibility even after opening a custom bank; the no-op assignment to the frozen operation was removed.
- Ruling: failures from an injected replacement adapter are conservatively uncertain once replacement is attempted. The production adapter's synchronous local rename is its final operation and supports known failure before a successful return. Uncertain adapter outcomes cannot be discarded or replayed as new operations.
- Final focused core: 54/54, zero skips (`/tmp/opencode/favorites-transfer-focused-core.log`). Profile config SHA-256: local `182228fc0dbaaaaf6fb5647c08f9470002c381abbcc42bba9ecaf169167ccd5a`, shipped `91eb2e14cf37ef50da0f62b14bb1b1a17356220e3b140bb6060fcfae1d005792`. Desktop acceptance, platform/BBS behavior, and pre-existing wording/quiet-save scope were not evaluated in the independent transfer review.
- Final sequential matrix: all eight commands exited 0: manager harness (local wrapper config); production interaction, genuine quit/relaunch, and authentic workflows for shipped and local configs; direct `npm run test:big5-all`. Aggregate: 1,406 configured core passes, zero skipped or failed, plus passing Electron and workflow groups. Logs under `/tmp/opencode/favorites-transfer-*.log`; aggregate SHA-256 `a09c5976cca1e6c0e78a52029144097134cd1384b589385e64423446bef8b500`. Restart child logs: `/tmp/opencode/personal-restart-4MKXGo/` (shipped) and `/tmp/opencode/personal-restart-36KExu/` (local), both write/read exit 0. `git diff --check` passed; branch and index left unchanged.

## Normal-launch Linux acceptance (closed 2026-11-19)

The user confirmed the manual items had been tested and asked to close them.
This records scoped desktop acceptance, separate from the automated matrix.

Using expendable Favorites, open **Favorites manager → Favorites**. Try **Copy
to new favorite**, then open its named row and compare F1–F12. Use **Cancel** on
a new transfer and check that no favorite appeared. **Cut** only a row you want
to move; any old #13 should become the first entry in Favorites and should not
appear in the new row. This manual check is distinct from the gated failure and
restart checks.
