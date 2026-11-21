# Favorites manager: Copy/Cut to new favorite

**Status:** User authorized implementation after receiving the design and plan.
The [handoff](../plans/2026-11-18-favorites-transfer-handoff.md) records the
approved artist behavior. Automated verification and desktop acceptance are
separate from that approval.

## Artist flow

In **Favorites manager**, select **Favorites** to see **Copy to new favorite**
and **Cut to new favorite** with the collection's actions. Either opens an inline
name form: **Favorite name**, the same action label to submit, and **Cancel**.
While naming, only the transfer name is editable; keep other drafts intact.
There is no count, item selector, Paste, or ellipsis on either action. Enter
submits; Escape and Cancel dismiss the name form without saving and return focus
to the initiating button. Closing the manager before submitting also cancels the
form. Stay in Favorites after saving; the new named entry appears in the manager
list without activating it for drawing.

| Source at the start of the action | New favorite | Source after confirmed Cut |
| --- | --- | --- |
| 13 or more entries | Old #1–#12 in F1–F12, in order | Old #13 onward, in order |
| 1–11 entries | Same entries in the same positions, then empty slots | Empty |
| Empty | Twelve empty slots | Empty |

Copy leaves the source unchanged. An unavailable entry occupies its original
slot as its exact byte key, not an empty slot. It remains unavailable for
choosing, assigning normally, or drawing. A confirmed failed save changes
neither collection on behalf of the transfer; independent peer edits are not
undone. Manager operations never affect artwork, artwork history, or drawing
colors. No changes to Kana paging, fonts, character mappings, document or
preference formats, or other chooser/manager behavior.

## Approaches

- **Proposed: one operation with a captured source and confirmed publication.**
  Reuse the main-owned revision check, atomic preference replacement, subscription
  ownership and request deduplication. The revision fences the attempted write;
  the captured source fences user intent if the revision changes before submit
  or between attempts.
- **Revision alone:** a retry could silently retarget the current first twelve,
  or it could reject even an unrelated edit past #12. Do not use revision alone.
- **Multiple existing operations or a renderer-built replacement state:** a
  sequence can leave a partially populated destination or partially cut source;
  a full replacement grants unnecessary write scope. Neither fits. A persistent
  operation journal is unnecessary for same-subscription retry and would
  introduce migration/retention scope.

## Source, transaction, and publication

1. When the action is chosen, capture the first twelve Favorites positions
   (independent of the active toolbar page or any chooser filter) as a
   dense twelve-element array of exact hex keys or explicit trailing `null`s.
   The source list is dense today; do not filter for usable glyphs or add a
   sparse Favorites representation. Do not recapture while the name form is
   open or on Retry. A new, explicitly started action captures anew.
2. Submit one `transferFavourites` operation: `{type, mode, name, sourceSlots}`,
   with mode `"copy"` or `"cut"`. Main validates wire shape and uses the array
   only as an equality precondition against the current canonical first twelve.
   It derives destination slots and any deletion from its own saved Favorites,
   not from the renderer's keys. Same syntax, limits, name uniqueness and
   generated IDs as ordinary new favorites. A mismatched source returns
   `PERSONAL_BANK_CONFLICT`; the artist must cancel/discard and start again to
   choose a changed source. A later revision with the same twelve positions permits an
   explicit known-failure Retry; later entries are kept in their current order.
3. Append one custom bank and, only for Cut, remove the first twelve source
   entries (or all entries if shorter). Clamp out-of-range Favorites navigation
   with existing rules without switching collection. The result advances the
   profile revision once and uses one store transaction and one replacement.
   This uses the current atomic replacement guarantee, not a new power-loss
   guarantee. Keep the allocated bank ID stable across the store's repeated
   evaluation of the same transaction. No change to ordinary add/assign
   availability guards.
4. The initiating client displays neither proposed change until it has an owned
   success response. Buffer newer canonical publications while that transfer is
   saving or uncertain; a broadcast cannot prove which request succeeded. Peers
   can see the committed state through the existing main broadcast after the
   replacement. After confirmation, publish the latest canonical revision,
   never roll back a newer peer revision to an older cached acknowledgement.
   After a confirmed failure, display saved canonical state, not a proposal.

## Recovery and lifecycle

- **Confirmed failure:** an owned, correlated failure from the main attempt
  before persistence succeeded, or a local preflight refusal. The existing
  bottom recovery area remains the place for an admitted save's actual error and
  Retry/Discard. Retry after confirmed failure preflights the original capture
  against latest canonical state; if equal, send a fresh ID with that revision.
  If not equal, no write is sent. Discard clears only the local pending attempt.
- **Uncertain acknowledgement:** a rejected transport, absent/malformed reply,
  or uncorrelated response is not proof of failure. Retry sends exactly the same
  frozen request to the same subscription, with the original revision and
  request ID. Main joins a pending attempt or returns its cached terminal result;
  if the original never arrived, the same request can be admitted once, still
  fenced by original revision and slots. Reserve and deduplicate before any
  persistence. Correlate transfer attempt failures as well as success, but
  never label an error after persistence (or a subscription-level error) as
  proof no write occurred. No retry by matching a bank name, no automatic replay
  in a new subscription, and no fresh attempt while the result is uncertain.
- Disable Discard for an uncertain transfer: dropping the retry is not
  cancellation or rollback. While the manager owns focus, show a short direction
  to close it to reach the existing recovery controls; closing the manager
  doesn't cancel an admitted request. Keep the relevant controls usable once
  it closes, and reject a direct discard of an uncertain transfer at the client.
- Document/resource departure still waits for admitted work. For an unresolved
  transfer, use **Stay** (default) or **Leave without resolving**, warning that
  it may already have saved. Do not discard or replay from this path. If the
  client survives the departure, retain its recovery state; when it is retired,
  a new subscription or process reads saved preferences and never submits the
  old request. This is live-subscription reconciliation and persisted-state
  reload, not a cross-restart receipt protocol.

## Acceptance evidence

Verify exact F slots and source order for full, short and empty transfers;
unavailable bytes retained but not drawable; no optimistic change, partial save
or artwork effects; stale source and safe explicit retry; real disk failure;
lost/malformed acknowledgement without duplicate creation or second cut; and
stored state after real app restart. Run the existing focused production
workflows on both profiles and the aggregate. Headless automation is separate
from normal-launch Linux user acceptance and is not platform or BBS validation.
