# P5.1.A — Contextual toolbox, first slice

Date: 2026-10-25

Status: **Approved for scoped implementation.** After reviewing the summary of
both written documents, the user said “sounds good, proceed” on 2026-10-25.
Execute this first slice in the current checkout using the recommended Sol/Luna
arrangement. Automated verification and desktop acceptance remain separate gates.
No staging, commits, or publication are authorized.

## 1. Intent and agreed outcomes

Replace the experimental all-in-one tool presentation incrementally with the
Moebius workflow: persistent tools below the left colour swatches, with relevant
options in the top bar. Reuse our tested Big5 operations, not Moebius's SBCS tool
backend.

The agreed first slice is:

- Two sidebar buttons: **Select/Text** and **Draw**.
- One Draw tool, with **Freehand / Stamp** chosen in its top-bar context.
- New documents remain in Select/Text. The first activation of Draw defaults to
  Freehand; a new document does not start drawing automatically.
- Switching away from Draw and back remembers its selected mode and drawing
  settings within that document.
- Select/Text presents character-bank and selection controls; Draw presents
  character choice, Freehand/Stamp, and the existing split-drawing controls.
- Toolbar height stays stable when switching contexts.
- Existing editing semantics, encoded identities, history, editable storage, and
  PNG output remain unchanged.

The details below make that direction implementable and are proposed for review.

## 2. Evidence and current structure

Inspection baseline: clean `p5.1.a` at `37c691f` (`fixed insert`). Recheck at
execution; do not infer a future commit or branch action from this baseline.

| Source | Relevant finding |
| --- | --- |
| `app/big5/panel.js` | `#big5-tool-mode` currently owns effective tool state through its DOM value. It contains Select/Text, Stamp, Freehand, Colorize, Fill, Eyedropper, and six shape modes. `updateToolControls()` already hides some irrelevant options. |
| `app/big5/panel.js` | Character banks, chooser, personal-bank manager, sampled existing-character colours, split-drawing colours, and block controls share one panel lifecycle. Eyedropper remembers and returns to the previous effective tool. |
| `app/big5/controller.js` | Rebuilds/disposes panels on resource changes and supplies input with `panel.getTool()` and captured choices. `documentEpoch` distinguishes successful document replacement from canceled/failed Open. |
| `app/big5/input.js` | `finishFreehand()` drains the captured stroke and cancels any uncommitted shape preview. Pointer mapping uses artwork bounds, not sidebar dimensions. Existing input gates protect selections, modals, composition quarantine, and document departure. |
| `app/css/big5.css` | Sidebar is 48px; toolbar allocation is 264px, with the current panel 248px high. The sidebar hides every direct child except `#big5-typing-palette`. |
| `app/html/document.html` | Legacy tool elements/panels remain in the markup, but are hidden in the Big5 UI. They must not be reactivated wholesale. |
| `/home/me/repo/moebius/app/document/ui/ui.js` | Original `Tools.start()` coordinates active tool styling and tool events; `Toolbar.show_select/show_brush/show_sample` switch top-bar contexts. This is workflow evidence, not Big5 semantics. |
| `test/electron/` | Many existing tests directly set/read `#big5-tool-mode`; their UI drivers must migrate with the three moved effective tools rather than retain a hidden duplicate controller for tests. |

Relevant authorities: [P5.1 workflow](2026-10-19-p5-1-ui-refinement-workflow.md),
[project specification](../../architecture/project-spec.md), and
[artist workflow](../../development/artist-workflow.md). Earlier research and
handoffs were read for scope; their historical missing-tool descriptions do not
override completed P4 work.

## 3. Scope and alternatives

**Selected:** one explicit renderer-local tool state, two sidebar buttons, and
contextual top-bar groups over existing operations. Migrate a complete vertical
slice, get early artist feedback, then consider the next group separately.

Rejected alternatives:

- Merely mirror the dropdown value with new buttons: cheap initially, but leaves
  competing state owners and makes remembered Draw mode/eyedropper return fragile.
- Restore all legacy controls/backend at once: brings unsupported CP437 behavior
  and an unnecessarily large UI/interaction change.

Not included: remaining sidebar tools, new shortcuts/menu actions, brush sizes,
half-block/shading/blink tools, new Stamp behavior, new split-colour semantics,
font/storage changes, persisted tool preferences, or a compact toolbar redesign.

## 4. Presentation and transitional access

Create a Big5-owned `#big5-toolbox` immediately after `#big5-typing-palette` in
the sidebar. It contains native buttons `#big5-tool-select` and
`#big5-tool-draw`, each 48px wide and 48px high, with accessible names, tooltips,
visible keyboard focus, and `aria-pressed`. Use text/locally authored CSS in this
slice, not newly acquired icons or assets. Exact final icon artwork is separate
polish; do not reactivate legacy tool event handlers.

Organize the top bar into stable DOM groups, without recreating banks or colour
controls on each switch:

| Group | Select/Text | Draw | Other existing tools |
| --- | --- | --- | --- |
| Existing character banks/chooser and personal-bank access | Visible | Visible | Retain availability |
| Existing sampled-character colour editing / Apply colours | Visible | Hidden | Retain existing availability |
| Draw mode (`#big5-draw-mode`, Freehand/Stamp) and Split drawing | Hidden | Visible | Hidden |
| Selection block actions | Visible, subject to existing selection rules | Hidden during ordinary drawing | Visible when rectangle/placement context requires them |
| Existing Colorize/shape-specific options | Hidden | Hidden | Existing contextual rules |
| Errors, source/input warnings, document information | Visible when applicable in every context | Same | Same |

The character-bank instance remains shared: changing context must not reset its
navigation, chosen character, favourites, or pending preference writes. Existing
glyph-click/F-key placement remains unchanged; do not repurpose it as brush-only
selection. The chooser's existing selection action still chooses the brush.

Keep `#big5-tool-mode`, relabelled **Other tools**, for Colorize, Fill,
Eyedropper, and shape modes only. It has a disabled neutral option with value
`""`, displayed when Select/Text or Draw is active. It is not hidden and is not
the state owner. Remove its Select/Text, Freehand, and Stamp options. Neither
sidebar button is pressed while another tool is active. This temporary access
route is removed only after later tools receive separately approved migration.

Preserve 48px sidebar width and 264px toolbar allocation. Context groups use
`hidden` with reliable scoped CSS; do not change artwork cell size, zoom,
coordinate mapping, or toolbar height on tool activation. Preserve scrolling so
warnings and controls remain reachable in short windows. If the sidebar cannot
fit vertically, make its content scrollable rather than overlaying artwork or
clipping the new tools.

## 5. State and transition contract

Add `app/big5/tool-state.js`, a DOM/Electron-independent state owner:

```js
createToolState() => {
    snapshot(),              // frozen {tool, drawMode}
    selectTool(tool),        // validates; returns the new snapshot
    selectDraw(),            // activates remembered drawMode
    reset()                  // restores {tool: "select", drawMode: "freehand"}
}
```

`tool` retains the existing input vocabulary: `select`, `stamp`, `freehand`,
`colorize`, `fill`, `eyedropper`, `line-character`, `line-colorize`,
`rectangle-character`, `rectangle-colorize`, `ellipse-character`,
`ellipse-colorize`. `drawMode` is `freehand` or `stamp`. Invalid values throw
without changing either field. Selecting Stamp/Freehand updates remembered
`drawMode`; selecting any other tool does not. State is transient per panel /
document and never enters `.mb5`, artwork Undo, or personal-bank persistence.

`panel.getTool()` reads this owner. DOM values, pressed states, visibility,
guidance and captured choices derive from it. The panel owns one production
`requestTool(tool)` transition path for sidebar and dropdown changes, plus Draw
mode changes; `selectDraw` resolves the remembered effective mode through that
same transition. No synthetic DOM `change` events drive product state.

For a genuine tool change:

1. Validate the request and check current authorization. Disable Draw and Draw
   mode changes during rectangle selection or floating block preview; require
   explicit deselection/placement/cancellation first. Selecting Select/Text must
   not discard a rectangle or floating block. Preserve placement controls.
2. Capture the panel identity, document epoch, and a monotonically increasing
   transition generation. Mark switching busy and call existing
   `finishFreehand()` immediately: it drains captured stroke work and cancels
   uncommitted shape previews using the existing paths.
3. Await that work before publishing a new effective tool. While switching, do
   not admit a new artwork gesture. Recheck authorization, identity, epoch and
   generation; stale/retired requests cannot change state or steal focus.
   Latest still-authorized request wins if requests overlap.
4. Update the state owner and all derived controls together. Return focus to
   artwork only if the request is still current and no modal/document departure
   or window blur has superseded it. A drain failure retains the prior tool and
   existing artwork/history outcome, reports the error, and releases busy state.

Selecting the already active effective tool is a no-op, not an extra stroke or
state reset. Disabled controls are also guarded in handlers; programmatic clicks
must not bypass the restrictions. Switching tool never clears composition
quarantine or commits composition text.

Expose `panel.toolChangeBusy()` and `panel.idle()` for controller integration.
Include busy state in the existing `artworkInputBlocked` predicate and panel
transition work in `ui.idle()`. These are production lifecycle contracts, not
test-only APIs. Controller supplies an `isToolChangeAllowed()` predicate covering
current panel/window lifetime, saving, pending document departure/replacement,
and input quarantine. Panel adds its own modal/blocked/closed checks. Preserve
the current line/stroke ownership boundaries; do not add commands to the core.

Eyedropper's synchronous return/Escape path uses the same state owner and
derived rendering, with its existing generation invalidation and previous
effective tool. It must not schedule a new focus-stealing transition inside the
session's sample-admission callback. Returning to Stamp restores Draw + Stamp;
returning to Freehand restores Draw + Freehand.

## 6. Reset, availability, and preservation

- Successful New/Open/Revert activation selects Select/Text and resets remembered
  Draw mode to Freehand. Preserve existing reset behavior for transient brush and
  split settings. Failed/canceled Open does not reset those settings.
- Normal Select/Text ↔ Draw switches retain mode, chosen character, split toggle,
  and left/right pairs. Typing FG/BG remain shared and are not copied into Split.
- Blocked resources, closed documents, chooser/manager modals, saving and document
  departure prevent unsafe tool requests. Successful resource/panel replacement
  retires old listeners, toolbox DOM, and pending transitions; never leave two
  toolboxes or allow old requests to activate the replacement panel.
- Existing-character colour editing stays distinct from Split drawing. Stamp
  remains spaces-only; Freehand remains overwriting and one Undo per stroke.
- Tool-only changes leave document bytes, attributes, cursor/selection, dirty state,
  and Undo/Redo unchanged. Finishing an already active stroke may publish that
  stroke's existing result/history; do not count that as a tool-only edit.
- The accepted Insert menu/key/status behavior is unaffected.

## 7. Verification and acceptance

Write tests before implementation and preserve expected RED/GREEN evidence.
Pure state tests cover defaults, remembered mode, other-tool round trips,
invalid requests and resets. Production Electron tests exercise real buttons,
visibility/keyboard focus, dropdown access to unmigrated tools, and exact
no-artwork-change snapshots for idle switches.

Native-input tests must cover: Freehand/Stamp resulting edits; a gated stroke
finishing once before a switch; rapid requests; stale completion after document
replacement/disposal/blur; rectangle/preview restrictions; modal/saving/blocked
states; eyedropper return and Escape; same-cell pointer placement before/after
context switches; equal toolbar/artwork bounds at unchanged zoom; short-window
reachability. Do not replace these with pure-state assertions.

Retain authentic ordinary/split drawing, history, real save/Close/reopen, continued
editing and PNG checks using the established local resources. Migrate tests that
use moved dropdown options to public controls; no hidden legacy selector or
production test-only setters. Existing tests for other tools still exercise their
visible transitional dropdown.

Get early user feedback after the first complete Select/Text ↔ Draw interaction,
before final regression closeout. Ask the user to verify sidebar placement,
Freehand/Stamp memory, contextual options, uninterrupted selection/typing, a
split stroke with Undo/Redo, and stable artwork positioning. Record feedback
separately from automated evidence. No Windows/macOS or BBS fidelity claim.

## 8. Review checklist and next action

- [x] Agreed intent and first-slice boundary captured.
- [x] Current source and original Moebius workflow inspected read-only.
- [x] Self-review: explicit defaults, reset rules, transitional access, ownership,
  lifecycle gates, tests and deferred scope; no unresolved placeholders.
- [x] User reviews this written design and the companion plan (via summary).
- [x] User approves execution and the recommended execution arrangement.
- [ ] Implement, obtain early feedback, verify and record acceptance separately.

Companion: [implementation plan](2026-10-25-contextual-toolbox-implementation.md).
