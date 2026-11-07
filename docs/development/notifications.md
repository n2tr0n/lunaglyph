# Bottom notifications

Status: user accepted the notification workflow, including 30-second unpaused
expiry. The in-app message tester was subsequently removed from normal startup at
the user's request. It remains constructed explicitly by the automated Electron
notification fixture only. The catalogue remains production data for real input
explanations; synthetic examples are not user-facing controls.

## What moves to the bottom

Transient artwork-command errors and actionable input/drawing warnings appear
above the status bar. The panel overlays the workspace: it does not change canvas
coordinates, document dimensions or toolbar height. Errors and warnings are
labelled separately. Newest messages appear at the bottom; the bounded-height
list scrolls. New arrivals follow the bottom only when you were already there,
not while reading older messages.

Each message expires after **30 seconds of unpaused time**. Hovering or focusing
the notification panel pauses expiry; leaving it resumes the remaining lifetime.
Each × dismisses one message; **Dismiss all** hides the panel when empty. Successful
commands do not clear earlier messages. Dismissal/expiry do not undo work, change
files or delete the session's underlying input diagnostics.

The UI retains at most **100 messages**, evicting the oldest on overflow. Messages
longer than **16,384 JavaScript UTF-16 code units** are explicitly truncated. This
is a transient display, not a durable error log or artwork storage.

Source diagnostics use the same bottom warning stack once per actual document
open/import/reopen, with normal 30-second expiry and dismissal. Routine edits,
Undo/Redo and resource-only panel refreshes must not replay them. Dismissal or
expiry changes only their display: original source bytes and diagnostics remain
in the document and editable `.mb5` project. A genuine reopen shows them again.
The legacy top-toolbar source-warning list is retired by this separately approved
[routing cleanup](../superpowers/plans/2026-11-06-source-warning-routing-execution.md);
see that record for implementation/verification and desktop-acceptance status.

Persistent resource-blocked indicators remain in their original context. Setup,
Settings and personal-bank dialog validation keep their contextual UI; they are
not all routed into this transient stack.

## Current catalogue: 33 examples

The authoritative examples and source-route metadata live in
[`notification-catalog.js`](../../app/big5/notification-catalog.js). This is an
inventory of current **feeding routes and diagnostic families**, not a claim that
every core exception or possible OS message is individually enumerated. Dynamic
routes preserve actual runtime details; future/unlisted messages still display.
Synthetic examples do not establish that a genuine failure route works: automated
real-route checks are separate.

| Group | Types offered | What they mean |
| --- | --- | --- |
| Commands, dynamic | `COMMAND_FAILURE`, `COMMAND_DRAIN`, `FUTURE_DETAIL` | A command rejected a request, queued controller work threw, or an unlisted detail reached an existing route. Read the actual code/detail before retrying. |
| Files/resources, dynamic | `OPEN_FAILURE`, `SAVE_FAILURE`, `RESOURCE_RESOLUTION` | A read/decode/write failed, or exact project resources could not be resolved. Paths, codes and byte offsets can vary. Retain originals and choose compatible resources/writable destinations. |
| PNG, dynamic | `PNG_WRITE`, `PNG_CLEANUP` | Export destination/write failed, or PNG succeeded but temporary-file cleanup failed. A cleanup warning does not mean the saved PNG failed. |
| Input | `CONTROL_INPUT_REJECTED`, `SUBSTITUTED_INPUT` | Committed control characters were rejected, or a scalar was not exactly representable and was explicitly substituted with a warning. Inspect the result; Undo if unwanted. |
| Input boundaries | `ROW_END`, `BOTTOM_TRUNCATION`, `CHARACTER_WONT_FIT` | Text ran out of row/document space or a two-cell character could not fit. Reposition rather than assuming wrapping or partial characters. |
| Input admission | `IME_NOT_ENABLED`, `INPUT_ROUTE_DISABLED` | Composition is unsupported or a focus/interaction guard refused input. Return to the appropriate context and use supported input. |
| Drawing fit | `FREEHAND_NO_FIT`, `LINE_NO_FIT`, `RECTANGLE_NO_FIT`, `ELLIPSE_NO_FIT` | Some character anchors were skipped where a whole character could not fit; drawing does not wrap. |
| Drawing failures | `FREEHAND_FAILED`, `COLORIZE_FAILED`, `LINE_FAILED`, `RECTANGLE_FAILED`, `ELLIPSE_FAILED` | Freehand/Colorize may retain the last rendered work, removable with Undo. Shape failure discards its preview and leaves committed artwork/history unchanged. |
| Fill | `FILL_BARRIER`, `FILL_NOT_REPRESENTABLE`, `FILL_BLOCK_UNAVAILABLE` | The clicked region is unsupported, the result cannot be represented safely, or a required supported two-cell block is unavailable. These are not permission to alter other colours or encoded identities. |
| Partial Fill | `FILL_SKIPPED_PARTIAL`, `FILL_SKIPPED_NONE` | Some safe work applied while cells were skipped, or nothing could safely change. The runtime skipped-cell count varies. |
| Palette/preview | `BRIGHT_BACKGROUND`, `GLYPH_PREVIEW` | Background colours8–15 are unavailable under the current profile, or a glyph preview could not render. The latter does not disable artwork editing. |
| Tool/colour transition | `TOOL_DRAIN`, `TYPING_PALETTE` | Drawing could not finish for a tool transition, or a queued colour update rejected. Review the message; rejected transitions must not silently change the tool or colours. |

## Hands-on acceptance

A drawing failure can produce both a retained-work/preview diagnostic and a
separate underlying error detail. Those are distinct messages, not a replay on
every UI update. Diagnostic-bearing input results appear once per actual event,
including concurrent requests. Generic errors do not borrow the most recent
unrelated input warning's identity. Notification observer failures must not turn
an already committed artwork edit into a falsely reported rejection.

1. Trigger a harmless real warning and check automatic expiry after 30 seconds
   of unpaused time.
2. Hover or keyboard-focus the stack longer than 30 seconds; it should stay,
   then resume its remaining lifetime after you leave.
3. Add several genuine messages; scroll upward, then trigger another message.
   Reading position should not jump to the newest item. Try individual × and
   Dismiss all.
4. Confirm a successful later action does not clear an earlier message.

Automated evidence, remaining limits and user acceptance status are tracked in
the [P5.1 UI workflow record](../superpowers/plans/2026-10-19-p5-1-ui-refinement-workflow.md).
Desktop acceptance is separate from isolated-Xvfb checks and platform readiness.
