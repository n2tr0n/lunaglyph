# P4e — Personal character banks

Date: 2026-10-13
Status: Written specification approved by the user on 2026-10-13. Implementation plan and Sol-led execution in the current p4e checkout subsequently approved.

This repository copy supersedes the temporary Plan-mode copy. No staging,
committing, or pushing is authorized. Execution follows the separately approved
implementation plan; its early artist-feedback gate remains in force.

## 1. Intent and approved behaviour

Reduce the cognitive load of repeatedly browsing thousands of characters while
drawing Taiwanese Big5-family artwork. Preserve the familiar twelve-slot F-key
workflow and all existing drawing, typing, history, storage, and PNG semantics.

The user approved the following behaviour in chat:

- Personal banks are application-wide preferences, remembered across restarts,
  separated by exact encoding-profile fingerprint; `.mb5` storage is unchanged.
- Favourites form one collection, paged automatically into groups of twelve.
- Custom banks have names and twelve explicitly assigned F1–F12 slots. Empty
  slots are allowed.
- Existing fixed banks remain unchanged.
- Add to favourites is available in the character chooser and beside the current
  brush character.
- Manage banks supports creating, renaming, deleting, and reordering named banks,
  and choosing, replacing, or clearing individual slot assignments.
- Banks contain characters, not colours. Typing and dedicated Split drawing
  colours retain their existing separate roles.
- Exact encoded identities are retained, including distinct byte aliases.
- Favourites retain addition order and can be removed.
- Deleting a custom bank requires confirmation.
- Changes are shared across open windows using the same profile.
- Missing/unavailable entries stay visible and disabled rather than substituted.
- Management does not edit artwork, mark it dirty, or create artwork Undo entries.
- Persistence failures are visible; unsaved choices remain available in-session.

The detailed mechanisms and bounds below are proposals submitted for written-spec
approval, not additional requirements already approved by those chat replies.

## 2. Authority and inspected baseline

Baseline: clean `p4e` tracking `origin/p4e`, HEAD `0ec1fcb`. Its log includes the
P4d merge and acceptance. Recheck Git before execution; no Git writes were made.

Read the living project specification, Big5 architecture research, PNG-first
handoff, corpus and converter reports, P4a gap-audit handoff, web-drawer research,
P2d bank design, P3 closeout, and P4d execution/acceptance record. Historical
next-action text in older handoffs does not supersede current slice status.

Inspected active paths:

- `app/big5/character-banks.js`: immutable profile inventory, fixed categories,
  exact byte keys, rendering availability, bank/grid pagination.
- `app/big5/character-bank-view.js`: twelve slots, chooser, fixed-bank navigation,
  placement callbacks, focus ownership and asynchronous preview protection.
- `app/big5/{panel,controller}.js`: brush selection, exact-byte placement,
  profile activation, chooser gating, navigation persistence lifecycle.
- `app/big5/{bank-preferences,bank-navigation,preference-store}.js` and
  `app/big5-bank-ipc.js`: strict records, profile scoping, serialized preference
  writes, authorization at commit, read/write failure feedback.
- Existing bank core/Electron tests and package verification scripts.

P2d intentionally excluded custom assignments. Its fixed navigation record must
not be reinterpreted as personal-bank data. Existing Big5 routes are the reuse
boundary; do not revive upstream CP437 bank assignment or one-byte placement.
No tests were run during this design task; previous results remain historical.

## 3. Approach and alternatives

**Selected: personal collections alongside immutable fixed banks.** Add a small
profile-scoped personal-bank model, main-owned preference service, and dedicated
management view. Resolve assignments against the existing catalogue and reuse
existing exact-byte input and renderer-backed previews.

Alternatives considered:

1. Make fixed banks editable. This blurs authored defaults and personal data,
   changes accepted fixed-bank behaviour, and requires reset/default semantics.
2. Embed banks inside each `.mb5`. This conflicts with the approved application-wide
   workflow and unnecessarily changes accepted project storage and portability.

Neither alternative is included. No new dependency, font, mapping, renderer
algorithm, third-party asset, or document-model change is required.

## 4. Artist interaction

### Bank browsing and drawing

Keep existing fixed categories and their chooser behaviour. Add Favourites and
named personal-bank choices, clearly distinguished from fixed categories. A named
custom bank is exactly one twelve-slot page; favourites use twelve-entry pages.
Custom-bank order follows Manage banks order. Remember personal navigation per
profile without changing the existing fixed-navigation record's meaning.

Personal slots follow the same activation rules as fixed slots: glyph click or
F-key places the exact encoded character using Typing colours and current editing
mode; choosing a character without placement updates the brush through the
existing selection route. Split Stamp/Freehand uses the existing dedicated split
settings, not attributes stored in the bank. Switching banks alone does not
replace the currently selected brush character.

Opening an ordinary chooser from a bank label continues to browse/select; it
must not silently edit an assignment. Assignment editing is explicit in Manage
banks. Empty personal slots are disabled for placement but editable in management.
An empty collection shows a clear empty state and access to management/fixed banks,
not an implicit space or invalid page.

### Favourites

The chooser offers an explicit favourite action for an entry without placing it
or closing the chooser. Beside the brush preview, favourite/unfavourite applies to
the exact current brush character. Existing unavailable entries can be removed;
new additions must resolve to a currently available profile entry.

Adding an existing favourite is idempotent. Removing then adding appends it to the
end. No automatic recents or favourite sorting/reordering is added in this slice.

### Manage banks

Open one focus-owning management dialog per window. It lists favourites and named
banks, provides bank creation/rename/delete and Up/Down reordering, and displays
the selected bank's twelve labelled slots. Select a slot, invoke Choose character,
then use the existing renderer-backed catalogue in explicit assignment mode.
Choosing assigns without drawing; cancellation leaves the slot unchanged.
Replacing an occupied slot is explicit; Clear makes it empty without shifting
other slots. Repeated characters in different custom slots are permitted.

Each explicit management action is an immediate preference operation; closing the
dialog is not a deferred Save or a rollback. Escape cancels the current nested
chooser or closes management. Delete confirmation identifies the bank. Losing
focus, changing profiles, closing a window, or canceling a deletion must never
perform the pending destructive action.

Management/assignment chooser owns form focus and blocks artwork F-keys, menu
typing, and drawing activation. Opening it finishes an eligible active stroke
through the established lifecycle route; no new stroke history semantics apply.
Profile/document activation retires stale callbacks, chooser state and previews.

## 5. Identity, model and bounds

Use a versioned personal-bank preference record separate from existing fixed
navigation. Each exact profile fingerprint owns a revision, ordered favourites,
ordered named banks, and personal navigation. Stable opaque bank IDs distinguish
rename/reorder from delete/recreate; names are labels, never object keys or paths.

Store encoded byte identities only (one printable ASCII byte or a declared
two-byte identity), not Unicode-derived canonical replacements, cached glyphs,
colours, source artwork, or rendering resources. Resolve width, Unicode display,
and availability from the active profile/catalogue. Byte aliases remain distinct.

Proposed bounded limits: 32 stored profiles, 64 custom banks per profile, exactly
12 slots per bank, 1,024 favourites per profile, bank names of 1–64 Unicode scalar
values and at most 256 UTF-8 bytes after trimming outer whitespace. Reject control
characters and duplicate trimmed names within a profile using exact string
comparison; do not normalize character identities or bank names. Reject malformed
surrogates. IDs are main-generated and bounded; revisions are safe integers with
explicit refusal at exhaustion, not wraparound. Mutating IPC payloads are capped
at 16 KiB serialized data and whole saved personal-bank data at 4 MiB UTF-8.
Exceeding limits gives visible feedback without truncation or eviction.

Malformed saved records are reported and preserved, not overwritten by defaults.
Unaffected fixed banks remain usable. Invalid structure is distinct from a
well-formed retained byte identity unavailable under the current resources: the
latter remains visible with its bytes/reason and can be removed or replaced.
There is no profile migration, silent remapping, font substitution, or automatic
transfer of banks between profiles.

## 6. Persistence, concurrency and lifecycle

Main owns canonical personal-bank state. Extend the existing serialized preference
transaction queue so personal edits, fixed-navigation saves, configuration saves,
and unrelated preferences cannot lose one another's keys. Reuse exclusive temporary
files and atomic replacement; acknowledge saved only after successful replacement.

Use narrow mutation operations, not renderer-supplied whole-record replacement.
An operation carries the profile, expected revision, stable target IDs and captured
values. Main validates exact fields, plain data/no accessors, lengths, dense arrays,
bytes and limits. Identity membership is checked against trusted application profile
data where available; renderer catalogue validation remains mandatory before any
preview or placement. Unresolved identities must never become placeable merely
because a preference request was accepted.

Authorize only the owning live Big5 window's main frame; recheck ownership at the
durable commit boundary and before replying. Scope reads/subscriptions/publication
to authorized windows. Profile switching retires subscription ownership so old
notifications cannot populate the new profile's UI.

Successful mutations increment the profile revision and publish canonical state
to same-profile windows. Do not force another window's active bank or brush choice
when its collection data changes. Deleted active banks fall back to Favourites,
with an explicit empty state if needed. Removed favourites clamp pagination.

Concurrent stale mutations are rejected with the latest canonical revision/state,
not silently rebased or used to overwrite newer edits. Keep the proposed local
change visibly marked as unsaved; the user can review and explicitly retry against
the refreshed state or discard it. Retry must revalidate target existence; a
deleted bank is not recreated implicitly. Initial reads and older publications
cannot replace newer revisions or local unsaved work.

On disk failure, retain the local proposed choices in that window, visibly labelled
unsaved, for browsing/drawing until retry/discard, window close, or profile departure.
Do not broadcast them as saved or allow additional management mutations until that
pending change is resolved. Other windows retain the last canonical saved state.
Leaving that profile/window with unresolved unsaved changes requires an explicit
discard-or-stay decision; do not serialize unsaved data into artwork. The same
rules apply to stale-revision conflicts. Successful retry clears the warning.

Captured authorized writes use the existing close/drain lifecycle; no pending
operation may apply to a replacement profile or keep listeners on disposed panels.
Unsubscribe on disposal and ignore late UI publication. Quitting/restarting does
not promise persistence for operations that failed or were explicitly discarded.

## 7. Boundaries and error behaviour

Keep the pure personal-bank model/validation separate from DOM, Electron and disk.
Keep management UI separate from the fixed catalogue and artwork operations.
Share glyph previews and encoded activation routes rather than duplicate codecs,
rendering or history. Extend the preference/IPC boundary narrowly and test it
independently. Avoid growing `panel.js` into the collection editor implementation.

Capture chosen bytes, target slot/bank, profile and lifecycle ownership at action
receipt. Later selection changes or asynchronous rendering cannot change the
submitted assignment or F-key placement. Gated/stale actions fail without artwork,
history or unrelated-preference mutation. Preview failure disables that entry and
reports it; no replacement glyph is drawn.

Save errors, conflicts, limits, invalid names and unavailable characters receive
specific visible messages. Labels use text nodes, never HTML interpolation.
No import/export of bank files, drag-and-drop management, bank colours, favourites
search, profile upgrade, OS-level IME, or ANSI serialization is included.

## 8. Verification and acceptance

The implementation plan must provide genuine failing behavioural tests before
implementation, exact commands, local logs and resource identities. Relevant gates:

- Pure model: exact aliases, membership/availability, idempotent favourites,
  addition/removal order, empty states, twelve-slot stability, replacement/clear,
  named-bank ordering/rename/delete, all bounds and strict hostile input validation.
- Preferences/IPC: durable restart reconstruction, unrelated keys retained,
  fixed navigation unchanged, serialized config/navigation/personal writes,
  failures and cleanup, malformed-record preservation, authorization revocation,
  revision conflicts, two-window publication and no lost concurrent edits.
- UI/input: explicit favourite actions and assignment mode, keyboard/focus/Escape,
  deletion confirmation, bank selection versus brush selection, empty/unavailable
  slots, renderer-backed previews, stale async callbacks, exact F-key/glyph input,
  current Typing/Split colours, and no management artwork/history changes.
- Lifecycle: Open/New/profile switching, disposal and genuine restart, pending
  write draining, unsaved discard-or-stay, retry/conflict recovery, and no stale
  profile publication or silent data loss.
- Authentic workflows: existing ordinary/split fixtures, personal-bank edits,
  complete-context Undo/Redo, genuine editable save/Close/reopen with continued
  drawing, exact artwork-only PNG, unchanged source/resources and accepted corpus
  outcomes. No baseline refresh or weaker assertions.

Run Electron checks only on isolated authenticated Xvfb through
`scripts/headless-run.sh`, with pinned software rendering and existing valid local
resources. Public, configured, authentic, and user desktop evidence stay distinct.
Retain existing bank, drawing, selection and split interaction regressions;
the plan selects the final matrix using established harnesses and deadlines.

Get early Linux artist feedback on a concrete favourite/custom-slot interaction
before full integration. Final normal-launch checks cover favourite add/remove,
named bank management and empty slots, exact F-key drawing/colours/history,
restart persistence, two-window sharing, and editable reopen/PNG. Prototype
feedback is not final acceptance. Independent Sol review is required for the
preference/IPC, concurrency and lifecycle changes.

Windows/macOS readiness, public-release asset rights, project portability, optional
IME and BBS/faithful ANSI compatibility remain separate gates. P4e does not complete
P4f or the whole P4 milestone.

## 9. Next gate

Review this written specification, including the proposed bounds, conflict/unsaved
recovery, and explicit chooser/assignment behaviour. After approval, write a separate
implementation plan and obtain plan/execution-method approval. In Plan mode only
the explicitly authorized temporary documents may be edited. Move approved artifacts
into the repository when Build allows it; leave changes unstaged for user review.
