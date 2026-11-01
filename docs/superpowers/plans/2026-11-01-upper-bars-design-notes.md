# Upper-bars mockup design notes

Status: design exploration only. No production implementation is authorized by
mockup changes or approval. The accepted bottom status bar remains unchanged.

## Deferred-function convention

Amber outline/tint marks a proposed control whose functionality may be deferred.
Tooltips and an outside-the-bars legend explain the status without relying only
on colour. Keep these annotations distinct from cyan focus/selection styling.
Mockup state changes demonstrate presentation, not working drawing algorithms.

## Draw — connected Half Block / glyph control

User-requested layout, 2026-11-01:

- Replace Draw's full character-bank row with one glyph preview that opens the
  character chooser. No bank dropdown, F-key strip or bank paging in Draw.
- Put **Half Block** immediately to the left, connected to the glyph control as
  one segmented bar, using original Moebius's drawing controls as the aesthetic
  reference. Do not restore other obsolete Moebius modes.
- Highlight both segments amber. The user identifies both as likely needing
  feature work; implementation and scheduling remain separate decisions.
- Keep Split drawing controls. The earlier user-directed removal of the
  Freehand/Stamp toggle remains: Draw represents click-to-place / drag-to-draw.

| Control | Intended purpose | Pending work / limits |
| --- | --- | --- |
| Half Block | Dedicated half-block drawing mode, visually grouped as in Moebius. | Capture the user's previously mentioned approach; establish Big5 representation, gestures, colours/split interaction, boundaries, history, editable save/reopen and PNG behaviour before implementation. No CP437 algorithm or glyph identity is approved by visual resemblance. Research/proposal, not a new release requirement. |
| Single drawing glyph / chooser | Show the selected drawing character and open the character chooser without exposing the full bank in Draw. | Existing chooser infrastructure may be reusable, but selected-brush state, exact-byte identity, preview attributes, mode switching and focus/modal guards need scoped integration design and verification. The mockup only demonstrates opening the chooser; it does not establish complete selection-to-drawing behaviour. |

Current prototype for this addition:
`.superpowers/brainstorm/984298-1793567124/content/upper-bars-v22.html`.
Its glyph preview is captured from the existing app renderer. Amber styling is
a design annotation, not a final production disabled/selection-state decision.
