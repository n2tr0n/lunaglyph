# Glyph-border settings

Status: **User approved; implementation planning authorized. Not an implementation plan or permission to begin product edits.**

## Intent and agreed scope

The user requested **Edit → Settings…**, with controls for the thin borders around
individual glyph previews as the first settings section. They confirmed these are
not dragged artwork-selection outlines. They approved app-wide application to all
open windows and persistence across restart, then approved the following UI design
with the button wording corrected to **Reset to default**:

- **Glyph borders** section, first in Settings.
- **Show borders**, initially on.
- Full-colour hue/saturation wheel, brightness slider and editable hex colour.
- Small glyph preview and **Reset to default**.
- **Apply** saves and updates open windows; **Cancel** discards pending edits.
- Artwork, exports, selection outlines and keyboard-focus indicators are unchanged.

The in-app picker was recommended over a system picker because its controls can
remain consistent across platforms. This design introduces only the settings
needed here, not a general plugin/settings framework or restored legacy options.

## Current integration and authority

Read-only inspection was performed at user-created HEAD `d6c0791` (`fill_final`),
with a clean working tree before this document. No staging or commits are allowed
without a separate explicit request.

- `app/menu.js` owns the active document Edit menu; it has no Settings item.
- `app/moebius.js` treats old `preferences` / `update_prefs` routes as obsolete.
  The old HTML/preferences window is not a supported settings implementation.
- `app/prefs.js` and `app/big5/preference-store.js` already own app preferences.
  The latter has serialized, authorization-aware atomic transactions preserving
  unrelated keys; extend this boundary rather than adding a second writer.
- `app/big5-bank-ipc.js` illustrates document/main-frame authorization and strict
  request validation. Reuse its security principles, not profile scoping.
- `app/big5/character-bank-view.js` creates shared glyph strips; the personal-bank
  manager provides existing modal/focus integration to inspect before wiring.
- `app/css/big5.css` currently draws pale-cyan one-pixel guides on native 10px/20px
  bank canvases and the Fill Code canvas. It separately draws focus, chosen-entry,
  Fill colour-swatch and artwork overlays; these are not interchangeable guides.

Project scope follows the living specification, Big5 design direction update,
PNG-first handoff, corpus/converter reports and P5.1 UI workflow. None of this
changes mappings, fixed-cell layout, source preservation, font/storage policy or
BBS compatibility. Original materials are not reacquired or redistributed.

## 1. User interaction

**Latest approved default:** glyph-preview borders are **off** when no valid saved
preference exists; preserve valid saved on/off choices. Pale-cyan colour and the
colour-only Reset action are unchanged. This supersedes historical default-on
wording below without changing the record schema or rewriting saved preferences.

**Latest approved layout — panel A:** the user clarified the submenu interpretation
was incorrect, selected chat sketch A and approved implementation. **Edit →
Settings…** is one native action opening a Settings panel with DISPLAY, **Show
glyph preview borders**, an indented **Border color** swatch/**Choose border
color…** button, and **Close**. The existing picker opens from that button;
Apply/Cancel/Escape returns to Settings, while Close/Escape on Settings restores
artwork focus. This supersedes the historical menu refinement below. Persistence,
validation, current field/gradient, reset and rendering scope remain unchanged.

**Historical menu refinement (2026-10-27, superseded by panel A above):** the user accepted the
current rectangular field/horizontal gradient (“the way you have it now is fine”)
and approved **Edit → Settings →** containing a checked **Show glyph preview
borders** item followed by **Choose border color…**. The first immediately saves
and applies visibility across windows; the second opens the existing colour-only
dialog without its visibility checkbox. **Reset to default**, Apply and Cancel
remain. This supersedes earlier Settings-dialog/Show borders wording and completes
the early picker layout-feedback checkpoint, not final integrated acceptance.
Keep stored RGB/visibility together with existing revision/conflict guarantees;
colour-only Apply preserves the visibility of its captured base, and concurrent
visibility changes require explicit reload rather than silent overwrite.

**Approved preview refinement (2026-10-27):** the user requested a rectangular
colour field instead of the wheel and a visual **black → selected colour → white**
brightness slider. This supersedes wheel/HSV-specific UI wording below without
changing the app-wide settings architecture, record format or Apply/Cancel rules.
The field selects hue horizontally and saturation vertically at midpoint lightness;
the gradient slider controls lightness to include white as well as black. Preserve
keyboard-equivalent controls, raw hex/draft protections and local hue/saturation
memory through the endpoints. Implementation remains isolated until preview
feedback is accepted; this is an approved bounded refinement, not new scope.

Add **Settings…** at the bottom of the document **Edit** menu after a separator.
It opens one labelled modal Settings dialog inside that document window; repeated
activation focuses the existing dialog rather than nesting dialogs. Other windows
remain usable. No new accelerator or welcome-screen Settings route is added.

The first and only section is **Glyph borders**. Show the enabled checkbox, colour
wheel, brightness slider, hex field, native-size sample and **Reset to default**.
The default is enabled with opaque sRGB `#b0e8ff`. Reset changes the draft colour
to that default; it does not toggle visibility. Keep colour controls usable while
borders are hidden, remembering that colour when borders are enabled again.

Opening Settings copies the current committed preference into a local draft.
Only the sample changes while editing. **Apply** validates and atomically saves
both values, publishes them to all live document windows, then closes the dialog.
**Cancel**, Escape and dialog dismissal discard the draft without writing.
While Apply is pending, prevent duplicate submission and dismissal until its
result is known. A write failure leaves the dialog open with the draft retained,
an accessible error, and no change to committed UI settings. App shutdown/window
closure must respect the existing lifecycle and cannot authorize a late write
from a disposed window.

Wheel position controls hue and saturation; brightness ranges from black to the
selected full-brightness colour. Provide labelled keyboard-operable hue,
saturation and brightness controls as equivalent access to the wheel. The hex
field accepts six hexadecimal digits with an optional `#`, then canonicalizes to
lowercase `#rrggbb`. No alpha, CSS expressions or named-colour strings are saved.
Retain the draft hue during black/grey adjustments so brightness/saturation can
be restored without unexpectedly switching hue. Do not overwrite partially typed
hex input; reject invalid Apply with field feedback rather than silently replacing
it. No external picker dependency, image asset or remote content is required.

## 2. Which borders change

The preference controls only the existing thin glyph guides:

- Native glyph canvases in the shared character-bank strip, including when that
  shared component appears in tools other than Select.
- The native glyph canvas after **Code:** in Fill.
- The Settings sample itself, using the draft settings.

Do not introduce new guides on chooser-grid entries or other previously unbordered
previews. Do not recolour/hide Fill foreground/background swatch outlines, chosen
bank-entry markers, focus indicators, selection/drag outlines, floating placement
previews, drawing guides or error indicators. Separate glyph-guide CSS tokens from
the existing more general Fill guide token to avoid accidental coupling.

Turning guides off must not change dimensions, spacing, native pixels, hit areas,
toolbar height or text alignment. Use presentation-only styling; do not redraw or
modify artwork canvases or include guides in renderer/export pixels. The existing
14px/12px Fill text alignment and 48px/24px group gaps remain unchanged.

## 3. Preference and synchronization boundary

Store one app-wide, versioned glyph-border record alongside current preferences,
not inside `.mb5` files, rendering profiles or bank navigation. Validate a strict
record containing only the schema version, boolean visibility and canonical
colour. Missing data uses defaults. Malformed/unsupported saved glyph-border data
falls back to those defaults without rewriting the file on read or affecting
unrelated preferences. A later explicit Apply may replace that record.

The main process owns committed state and serialized writes. Use the existing
preference transaction queue so this cannot overwrite concurrent personal-bank,
navigation or configuration writes. Reject malformed IPC and authorize the exact
live requesting document's main frame both at entry and before commit. Never
revive the obsolete arbitrary-key `update_prefs` route or allow renderer paths.

Publish only after successful persistence. All initialized windows receive the
new committed state; initializing/new windows obtain the latest snapshot. Protect
against an older asynchronous read/reply overwriting newer settings with a
monotonically increasing main-owned runtime revision. Persisted schema version
and runtime revision are separate concepts.

If another window commits while a Settings draft is open, do not silently replace
that draft or overwrite the newer state. Apply includes the revision it was based
on; reject stale revisions without a write, explain the conflict, and provide a
reload-current-settings action so the user can review and reapply deliberately.
Unmodified dialogs may refresh directly. This is a narrow conflict check, not
general preference merging or a multi-process preferences service.

## 4. Input, focus and lifecycle safety

Use the existing modal/form-focus boundaries to keep typing, wheel dragging,
arrows, F-keys, menu actions and clipboard shortcuts from editing artwork behind
the dialog. Trap keyboard focus within the modal and restore its previous valid
target on exit, otherwise return to artwork. Do not cancel a live artwork gesture
silently just to open Settings: defer/disable opening while a gesture or existing
modal is active, following the existing controller's interaction policy.

Settings access does not require valid artwork rendering resources. If the native
sample cannot render, retain the controls and show a clear sample-unavailable
message rather than substituting artwork fonts. Dispose listeners, pointer
capture and pending sample work on close/disposal; stale async results must not
reopen UI, overwrite a newer draft or mutate a replacement document.

## 5. Verification and acceptance

Implementation planning will name exact new files, APIs and focused commands.
Required evidence includes:

- Pure tests for defaults, strict validation, hex/HSV conversion and black/grey
  round trips, draft/reset/cancel/apply behavior and revision conflicts.
- Preference/IPC tests for serialized writes, failure preservation of existing
  keys, authorization loss, invalid senders/frames/payloads and stale revisions.
- Isolated-Xvfb production tests for the real Edit menu, keyboard access, wheel
  pointer interaction, focus containment, no artwork edits and dialog disposal.
- Two-window propagation, a new window initialized during a write, concurrent
  dialog conflict/reload and genuine app restart with isolated user-data storage.
- Select/shared-bank and Fill native preview checks for on/off/custom/default
  colour, unchanged geometry/pixels, independent swatch/focus/selection styling,
  and continued authentic editing, Undo/Redo, editable save/reopen and PNG equality.
- Both configured and full-UAO affected harnesses, public/core aggregate and the
  affected bank/modal matrix. Electron commands use `scripts/headless-run.sh`,
  pinned resources/software rendering and existing per-test bounds.
- Independent Sol spec/quality review. Early user feedback on the concrete picker
  slice before full integration, then final Linux desktop acceptance separately
  from automation. Windows/macOS validation remains a later platform gate.

Do not change product core invariants or relax existing pixel/history assertions.
Record exact commands, exits, counts and tested identities in an execution ledger.
No application verification is claimed for writing this design document.

## Design gate and next stage

- [x] Required project reading and current settings/menu/border inspection.
- [x] Intent clarified: glyph guides only; app-wide and persistent.
- [x] In-app versus system picker approach discussed; in-app UI proposal approved.
- [x] User-required **Reset to default** wording incorporated.
- [x] Written design and scope/ambiguity self-review.
- [x] User review and approval of this written design (summary reviewed; “proceed”).
- [x] Separate implementation plan, user review and Sol-led delegated execution selected; current branch approved.
- [ ] Implementation, verification, independent review and desktop acceptance.

Next action: review the separate implementation plan and select its execution
method. Design approval permits implementation planning, not product edits. Keep
this document unstaged; committing remains user-managed.
