# Character selector and separate bank manager — approved bounded design

## Approval and intent

The user requested a clean, minimal, Moebius-like character selector and an
associated Manage banks overhaul. They chose the separate manager, accepted the
native-size preview revision (“looks nice now”), accepted the management layout
(“looks good”), and approved the chat scope and immediate left-click selection
behaviour (“sounds good”). This approves implementation, not final desktop acceptance.

Visual reference:
`.superpowers/brainstorm/280978-1794933515/content/character-workspace-v2.html`.
Its state is illustrative and nonpersistent; the mockup's extra Choose confirmation
and integrated-editor alternative are not production requirements.

## Approaches

- **Selected: compact selector + separate manager.** Focused browsing; bank editing
  remains available through Manage banks.
- **Rejected: integrated slot editor beside the grid.** Faster repeated assignment
  but wider and busier even when only browsing.

## Approved product changes

- Match the accepted charcoal/slate theme, restrained borders/blue selection and
  compact grouping. Support the application's existing light theme too.
- Keep Bank and Type dropdowns, paging, a native-size preview pane and Manage banks.
  Preserve access to all existing collections, scripts and exact-byte aliases.
- Right-click toggles the exact character's favourite status without choosing,
  drawing, closing the selector or altering artwork history.
- Favourite glyph tiles and the preview pane use inverted presentation. Selection
  remains independently indicated by a blue outline; inversion never changes bytes,
  brush colours, document attributes or saved glyph data.
- Glyphs stay at native 10×20 or 20×20 CSS pixels, including the preview pane, with
  fixed integer-sized cells and no enlargement, smoothing or browser text substitutes.
  Physical display/OS scaling remains separate; do not promise 1:1 device pixels at
  arbitrary zoom or claim to remove antialiasing already in the renderer baseline.
- Left-click immediately chooses the character and closes ordinary browsing, without
  typing it. Assignment-mode left-click assigns directly to the targeted bank slot.
- Separate manager: bank list on the left, selected bank's name/actions and twelve
  F-labelled slots on the right; favourites are a selectable visual collection rather
  than a long introductory byte-code list. Keep create, rename, reorder, delete,
  select-slot, choose/replace and clear operations.
- Preserve immediate preference saving, named delete confirmation, safe cancellation,
  nested Escape behaviour, keyboard ownership, async lifecycle protection, unavailable
  identity retention/removal and existing save-recovery feedback.
- Avoid repetitive help text, star-button clutter and ubiquitous descriptive tooltips.
  Keep accessible names, short exact-byte readout and actual errors/validation.

## Implementation calls, not additional user decisions

- Keep current catalogue, preference schema, narrow mutation operations, resource
  configuration and toolbar F-key/navigation contracts. No migration.
- Bank selects All characters, Favourites or a named personal bank. Type provides
  All types, existing drawing categories and existing script filters. For personal
  sources it filters displayed entries only, never renumbering stored F slots.
  Switching Bank resets Type to All types. Fixed category choices still navigate
  the existing corresponding fixed toolbar group after a character is chosen;
  script-filtered choices map back into All characters.
- Retain the established 96-entry page size, not the mockup's illustrative 72.
- Hover/focus updates only the preview. Guard asynchronous preview results separately
  so older hover completions cannot replace the newest character.
- Offer keyboard-equivalent favourite toggling (Shift+F10/context-menu key) on focused
  glyphs; keep non-placeable retained favourites removable in management without
  making missing glyphs selectable.
- Do not spread inversion or new modal styling into the accepted toolbar glyph strip
  or other tools. The accepted native preview rule applies to these two screens.

## Non-goals and verification boundary

No curated character set, font/remapping work, new rendering profile, toolbar
redesign, performance project, artwork-operation changes, storage/IPC redesign,
publication or BBS/platform compatibility claim. No staging or commits.

Relevant automated tests must cover exact identity, navigation/cancellation,
favourite isolation, stale callbacks, persistence/recovery and pixel/layout
behaviour. Final normal-launch Linux user acceptance is separate from the mockup
approval and automated headless results.
