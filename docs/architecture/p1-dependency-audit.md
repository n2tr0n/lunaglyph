# P1 dependency and artist-tool migration audit

Date: 2026-10-06
Status: **P1c retirement independently reviewed; scoped Linux umbrella P1 accepted by the user on 2026-10-08.** Historical P1a/P1b and task entries below are retained as dated evidence; see the current acceptance addendum.
Authority: [approved P1 design](../superpowers/plans/2026-10-06-p1-big5-only-design.md), especially §§7 and 10; [living specification](project-spec.md).

## Boundaries and evidence

P1a preserves the current dual-backend proof. No routes, modules, packages or tools were removed or changed by this inventory. **Every proposed-retire entry requires P1c dependency verification and review.** Retain means preserve the useful responsibility, not freeze every current API. Preserve-for-later means keep the code available in place, not load it into the Big5 backend. P1b is a separate reviewed application/resource-lifecycle stage; P2/P4 require their own editing/tool semantics.

Inspection covered direct imports, registration sites, document HTML bootstrap, shared-helper callers and representative tool implementations. Consumers listed below are observed examples, **not exhaustive transitive reachability claims**. Side effects include import-time registrations even when a tool's `enabled` flag is false. `app/controller.js` selects the backend before loading tools; the accepted Big5 page must continue excluding unsafe modules.

## Application and workspace inventory

| path | consumers | sideEffects | classification | reusableParts | unsafeDependencies | futureStage | openQuestions |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `app/controller.js` | `app/html/document.html` script | Eagerly requires selected controller | Adapt | Pre-load isolation boundary | Missing/non-Big5 query loads legacy controller | P1b routing; P1c legacy branch proposal | Verify HTML bootstrap and all startup/file entry points together |
| `app/legacy-controller.js` | Controller legacy branch; Electron legacy regression | Loads doc, canvas, select/brush/shifter/shapes/fill/sample; registers doc/IPC callbacks and backup timer behavior | Proposed-retire activation after verification; preserve useful workflow references | Save/close UX, error prompts, tool lifecycle ideas | Legacy doc/history, one-byte serializers, network, CP437 block checks; backup writes ANSI | P1b unload normal routes; P1c reviewed retirement | Extract any necessary retained responsibilities before removing activation; helpers and tests remain live now |
| `app/moebius.js` | `package.json` main; runtime/UI harnesses | Configures software runtime; registers app/menu/IPC events; creates windows; may log into Discord | Adapt; network/legacy routes proposed-retire | Window registry, early backend registration, sender validation, dirty/close/startup queues, titles/recent files | Default legacy New; only `.mb5` selects Big5; ordinary `.ans` routes legacy; splash/network/touchbar/prefs bindings | P1b shared file classification/lifecycle; P1c retirement | Preserve sender/payload validation on every surviving handler; OS routes/macOS still need independent validation |
| `app/window.js` | Moebius main window/modal/static creation; UI harness | Initializes/enables remote; creates BrowserWindows; registers modal ownership; loads HTML | Retain infrastructure / adapt defaults | onCreated before load, closed-before-ready handling, modal/static lifecycle | Legacy default/query, remote and menu/modal links, node-enabled renderer assumptions | P1b window defaults; P1c modal/remote reachability review | Remote is also used by Big5 renderer, so not an exclusive legacy dependency |
| `app/menu.js` | Moebius/window; renderer IPC; native menu tests | Builds menus; stores backend/menu maps; registers legacy IPC listeners | Adapt; legacy-only actions proposed-retire | Supported Big5 commands, undo enablement, zoom, cleanup, native menus/help/attribution | CP437 font list, network/share entries, raw-cell editing IPC, application/dock defaults | P1b coherent working menus; P1c verified retirement | Review application/dock/modal menus as well as document menu; retain acknowledgement/licence routes |
| `app/backend-ipc.js` | Moebius/menu facades; window modal registration; sender tests | WeakMap modal ownership; wraps IPC registrations | Adapt, temporary facade proposed-retire only after equivalent validation | Sender/window ownership and parent-channel restrictions | Backend exclusion coupled to legacy facade, payload `id` checks are not full payload validation | P1b live handler validation; P1c facade decision | Map every channel and authorized sender, including static/modal windows, before changing guards |
| `app/prefs.js` | Moebius and preferences UI | Reads userData JSON5; getters can write missing defaults; setter rewrites preferences file | Adapt, preserve unrelated settings on disk | Settings persistence and usable viewport/debug options | CP437 fkeys, server/password, legacy history/backup/font settings; broadcast goes to legacy | P1b expose working settings; P1c route/dependency review | Retired UI must not erase user keys; exact resource settings are separate future design |
| `app/document/ui/workspace-view.js` | Big5 controller; legacy canvas | Factory installs scroll/resize/preview pointer listeners; swaps artwork canvases; dispose removes listeners | Retain | Fixed-canvas viewport/preview navigation, dimensions, frame | DOM element contract and canvas collection names; no doc/keyboard/serializer imports | P1a regression; P1b preserve; later tools reuse | Tall/chunked artwork and blocked-resource cleared preview need continuing tests |
| `app/document/ui/workspace-controls.js` | Big5 controller; legacy UI | Factory changes zoom and transient indicator DOM | Retain | Bounded zoom, actual-size behavior | webContents/DOM contract; no legacy doc import | P1b retain; P2/P4 reuse | Verify shortcut/form-focus and platform zoom behavior |
| `app/document/ui/{canvas,ui}.js` | Legacy controller and legacy tools/input | Loads doc/cursor/palette/input; attaches DOM/IPC listeners | Preserve-for-later selected UI ideas; legacy activation proposed-retire | Toolbar/status interaction, editing layers and shared-helper call patterns | Legacy singleton graph, fonts/block codes, cursor/network controls | P1c dependency review; P2/P4 adaptations | Shared helpers already extracted; do not retain whole legacy UI just to preserve layout |
| `app/document/input/mouse.js` | Legacy tool modules | Exported singleton attaches pointer/wheel/doc-render listeners | Preserve-for-later | Gesture phases, pointer sampling, viewport coordination | Doc font dimensions, UI/palette singleton, half-row coordinates | P2/P4 | New gestures must address fixed Big5 cells and use validated command transactions |
| `app/document/input/keyboard.js` | Legacy cursor/tools/UI | Exported singleton registers DOM keydown and IPC | Preserve-for-later navigation concepts; CP437 input proposed-retire | Shortcut/navigation vocabulary | Direct doc/libtextmode; `unicode_to_cp437` at line 318; individual key input, not committed IME text | P2 replacement input; P1c activation review | Composition, representability, focus isolation and boundary behavior need tested contracts |
| `app/document/doc.js` including embedded undo/history | Legacy controller/UI/input/tools | Singleton document, chat/network/render/IPC graph; writes files and raw cells | Legacy backend proposed-retire after audit; preserve workflow references | Transaction grouping UX and undo/redo concepts, not its cell representation | `block.code/fg/bg`, `change_data`, row/column shifts, legacy serializers; individual undo restores only code/fg/bg at lines 397–410 | P1c backend review; P2/P4 operation design | Cannot use existing undo records as Big5 transactions: byte identity, ownership and independent half attributes must be complete |
| `app/big5/{model,operations,history,session,project,project-io,renderer}.js` | Big5 controller/panel; Node/Electron tests | Session coordinates queued operations, file I/O and async rendering | Retain | Independently tested invariant/transaction, exact resource and editable/PNG boundaries | Local resource availability and pinned identities; provisional schema/profile scope | P1a coverage; P1b resource lifecycle; P2–P4 hardening | Preserve old profile identity; no claim that proof commands implement full tools |

## Artist-tool candidates (preserve in existing locations)

Common unsafe graph below: **D** = `../doc` raw cells and legacy undo; **K** = `../input/keyboard` CP437 singleton; **U** = `../ui/ui` toolbar/status singleton; **P** = `../palette`; **M** = doc-coupled mouse; **L** = `libtextmode` legacy render/serialization/transform aggregate. These labels describe dependencies, not approved Big5 interfaces. All adapters must eventually call centralized validated Big5 operations/history. No tool is approved for loading into Big5 by this audit.

| path | consumers | sideEffects | classification | reusableParts | unsafeDependencies | futureStage | openQuestions |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `app/document/tools/brush.js` | Legacy controller | Registers mode/mouse/keyboard/IPC and Tab DOM listeners | Preserve-for-later | Stroke interpolation, previous-point chaining, grouping UX, colour painting modes | D/K/U/P/M, brushes; half-block/shading/blink modes and `start_undo` | P4 | Stamp advance/overlap and whole-glyph versus per-half paint need explicit design |
| `app/document/tools/brushes.js` | Brush, line, both rectangle and ellipse tools | Functions write cells when called; imports D/U eagerly | Preserve-for-later | `line()` Bresenham coordinate generator, brush footprint loops, replace-colour ideas | D/U; `change_data`, `set_half_block`, CP437 176–178/219, blink encoded in background | P4; half-block research | Extract pure coordinates only if justified; do not translate CP437 IDs mechanically |
| `app/document/tools/line.js` | Legacy controller | Registers mode/mouse/keyboard/IPC; creates overlay on activation | Preserve-for-later | Drag-preview/commit lifecycle, line geometry via brushes | D/K/U/P/M, brushes, Overlay; raw-cell/half-row writes and legacy undo | P4 | Two-cell stamps on adjacent line samples and clipping require transaction policy |
| `app/document/tools/rectangle_outline.js` | Legacy controller | Registers gesture/mode/keyboard/IPC callbacks and overlay lifecycle | Preserve-for-later | Edge coordinate traversal and drag preview | D/K/U/P/M, brushes/Overlay, font-sized half-block/custom modes | P4 | Character-aware edge/corner placement and clipping remain unapproved |
| `app/document/tools/rectangle_filled.js` | Legacy controller | Registers gesture/mode/keyboard/IPC callbacks and overlay lifecycle | Preserve-for-later | Rectangular area traversal and preview/commit UX | D/K/U/P/M, brushes/Overlay; one-cell mutation/history | P4 | Footprint overlap, split painting and bounds need tests |
| `app/document/tools/ellipse_outline.js` | Legacy controller | Registers mode/drag/keyboard/IPC; overlay creation/destruction | Preserve-for-later | Ellipse coordinate generation and preview | D/K/U/P/M, brushes/Overlay; half-row/font/CP437 assumptions | P4 | Odd dimensions, duplicate samples and two-cell occupancy need policy |
| `app/document/tools/ellipse_filled.js` | Legacy controller | Registers mode/drag/keyboard/IPC; overlay lifecycle | Preserve-for-later | Filled ellipse spans and preview | D/K/U/P/M, brushes/Overlay; legacy cell writes/undo | P4 | Pair ownership at span edges, overlaps and history completeness |
| `app/document/tools/fill.js` | Legacy controller | Registers mode/mouse/keyboard/IPC; optional network confirmation | Preserve-for-later algorithm, not existing half-block behavior | Iterative region queue/traversal | D/K/U/P/M; half-block predicates, CP437 221/222 writes, network, legacy undo | P4; half-block research | Define region identity and attribute/glyph fill semantics before adaptation |
| `app/document/tools/sample.js` | Legacy controller | Registers mode/mouse/keyboard/IPC; mutates palette on click | Preserve-for-later | Sampling UX, return to previous tool | D/K/U/P/M; reads one cell fg/bg rather than glyph/half state | P4 | Current module samples colours only; encoded-character and left/right selection need design |
| `app/document/tools/select.js` | Legacy controller | Registers selection/mouse/keyboard/IPC; file dialogs | Preserve-for-later | Drag rectangle, select-all, cursor/overlay workflow | D/K/U/P/M, cursor, L; import/export selection uses legacy files | P2 selection; P4 tool integration | Pair-boundary expansion/snapping, move/copy and unsupported clip policy |
| `app/document/tools/cursor.js` | Select, legacy canvas/UI | Singleton constructor registers many IPC/keyboard/doc events and overlay behavior | Preserve-for-later | Selection orientation, move/copy/stamp UX, cursor display, transforms as concepts | D/K/U/P/L, clipboard; raw row/column shifts, `change_data`, `place`, network broadcasts, legacy undo | P2 basic operations; P4 transformations | Rotation/mirroring require valid transformed byte identities, not arbitrary CP437 remapping; selection damage policy unresolved |
| `app/document/tools/clipboard.js` | Cursor | Clipboard reads/writes when called; eager D/P/L imports | Preserve-for-later workflow; codec representation must change | Structured clipboard plus text interoperability idea | CP437 copy; paste counts JS string length and writes charCodeAt into `{code,fg,bg}`; loose HTML JSON validation; `doc.place` | P2 | Validate trusted format, byte aliases, independent attributes, resource compatibility and representability |
| `app/document/tools/overlay.js` | Shape/shifter tools | Constructor appends canvas to editing layer; explicit destroy | Preserve-for-later | Preview canvas/border lifecycle, hide/show/update | L import for EGA colour conversion, font palette, fixed editing-layer DOM | P2/P4; P1c helper dependency review | Separate reusable colour helper if aggregate becomes retired; exclude overlay from PNG |
| `app/document/tools/shifter.js` | Legacy controller | Registers mode/mouse/keyboard/IPC, creates overlay | Preserve-for-later research candidate, not required first-release tool | Local adjustment UX and highlight | D/K/U/P/M, Overlay; hard-coded CP437 219–223 and single-cell writes | P4 research | Not generic safe movement; only adapt if Big5-specific identity/geometry evidence warrants it |

## Deferred retirement verification checklist

- Map transitive imports, HTML inline scripts, renderer/main IPC and each sender/parent permission before route retirement. Check static windows, splash/preferences, touchbar, backend registration and close/recovery paths too.
- Trace legacy serializers/font loaders under `app/libtextmode/` separately from reusable palettes, colour helpers and geometry/transform concepts. The aggregate is imported by preserved tools; origin alone is not removal evidence.
- Inventory collaboration/chat/server/web-client, Discord/share-online and their consumers, tests, build/package scripts and package dependencies before proposing exclusive dependency removal. `package.json` still has `build-script` targeting the web client; Electron/remote and PNG infrastructure have shared/live consumers. No package is approved for removal here.
- Protect upstream acknowledgement/licence notices. Preserve unrelated on-disk preferences, local-only original assets, exact old resources and accepted snapshots.
- Later plans must record reachability evidence, retained/extracted replacements and verification for each actual retirement. This initial inventory deliberately does not finish or approve broad deletion.

## Task 1 baseline gate

Fresh Linux verification at HEAD `d139e65`: all 57 Node tests pass without skips; Electron runtime/render/UI/lifecycle suites and both authentic save/reopen/edit/PNG loops pass. B5-0021 and B5-0012 match their existing accepted snapshots exactly; original converter diagnostics remain unchanged. All 62 originals match intake before/after hashes. Detailed commands, resource hashes and logs remain in the ignored Task 1 execution workspace, not in this public document. These checks preserve the narrow proof; they do not establish corpus-wide support, BBS fidelity or cross-platform acceptance.

## P1b Task 5 live-route addendum (2026-10-07)

The inventory above remains historical P1a evidence. This addendum describes the
normal P1b application surface, **not permission to delete retained code/assets,
packages, HTML, test modules or tool algorithms**. Independent implementation and
coverage review remains required.

### Entry points and imports

| Consumer | Live behavior / evidence |
| --- | --- |
| `package.json` main → `app/moebius.js` app ready | No-file startup creates one Big5 blank document; CLI positional arguments are classified individually, including missing/unsupported/malformed paths. No startup splash or Discord login. Real subprocess tests load production main before ready with untouched CLI arguments and isolated userData. |
| `app/controller.js` → `app/big5/controller.js` | Unconditional Big5 bootstrap, including absent/obsolete backend query. Normal document require-cache assertions exclude `legacy-controller`, `document/doc`, `document/input` and `document/tools`. |
| `app/window.js:new_doc`, `moebius:new_document_window` | Backend options are ignored; shell identity is registered before `loadFile`. Big5's blank remains 80×23, independent of legacy preferences. |
| `app/file-routing.js:classifyFile`, `moebius:open_file/open` | Nonempty bounded string paths, case-insensitive `.ans`/`.mb5` only; explicit error codes. External/dialog/CLI/OS/recent requests create/focus their own windows; canonical pending/project/import-source paths deduplicate. Current-window chosen files share classification and arrive in order at the controller's serialized delivery queue. |
| `app/moebius.js` app `open-file`, Darwin `activate` | OS handler installed before ready; prevents default and retains pending requests. Activation opens Big5, not splash. Linux callback simulations are **not macOS acceptance**. |
| `app/menu.js` document/application/dock/modal | Supported New/Open/current Open, editable Save/Save As/Revert/Close, PNG, exact-resource recovery, undo/redo, zoom and acknowledgement/source-code routes only. Setup/saving/blocked/history/form-focus update enablement. Legacy menu templates remain in source, unapplied. |
| `app/moebius.js` dormant legacy functions | Retained legacy IPC registration calls use an inert registrar; legacy menu events are not subscribed. Touchbar and Discord imports are lazy inside unreachable legacy responsibilities, with normal main cache checks proving neither is eagerly loaded. |
| `app/window.js:new_modal` → `backend-ipc.js:registerModal` | Shared retained infrastructure; no normal legacy modal launcher remains. `legacyElectron` remains for retained tests/source, but is not the normal main/menu permission boundary. |
| Acknowledgements static HTML → `app/windows/acknowledgements.js` | Preserved attribution route still uses `libtextmode/libtextmode` and existing acknowledgement ANSI/font assets. This is a separate static attribution renderer, not a document backend or drawing/font-picker route. Those dependencies are **not** approved for deletion. |

**F1 ownership correction (2026-10-07):** external initial Open reserves its
canonical path with a process-unique positive safe-integer `requestId`; the
classified absolute dispatch path is unchanged. The creation promise deduplicates
window creation, then the window reservation suppresses duplicates throughout
setup and queued/in-flight candidate preparation. Setup errors are not terminal
file rejection. The controller acknowledges only after the actual queued Open
settles, including activation, rejection/cancellation and error presentation.
Matching completion releases only that window/request's temporary reservation;
active project/source identities still provide successful canonical deduplication.
Session status no longer releases the reservation. A rejected file can therefore
be retried externally, including after different artwork is opened in its prior
window, without replacing that artwork/history. Close/destroy also ends ownership.
This supersedes Task 5's historical report claim that post-creation rejection
retains ownership for indefinite duplicate focus; that report is preserved as
historical evidence, not the current contract.

### Complete application-owned live main IPC permissions

Document channels require the registered Big5 BrowserWindow's exact
`webContents`, a positive safe-integer ID, a nondestroyed owner, and the main frame
when a sender frame is supplied. Exact keys reject arrays, missing/extra fields
and malformed payloads. Static/modal/foreign/stale senders have no permission.
Config retains Task 4's separately validated and rechecked ownership contract;
the reviewed Task 6 guard additionally rejects logically closed owners and
supplied non-main sender frames before and after asynchronous validation.
The list covers application handlers, not Electron/`@electron/remote` internals;
Node-enabled trusted local renderers and remote remain shared infrastructure, not
a general untrusted-content sandbox.

| Channel | Sender / exact payload | Allowed effect |
| --- | --- | --- |
| `big5_shell_ready` | Document; `{id}` | One shell-ready transition; deferred Close is delivered even without resources. |
| `big5_ready` | Document; `{id}`; shell already ready | Usable-session readiness and menu update; distinct from shell readiness. |
| `big5_session_status` | Document; `{id,path,sourcePath,dirty,saving,canUndo,canRedo,blocked}` | Path is null or bounded `.mb5`; sourcePath null or bounded `.ans`; five booleans are mandatory. Update title/dirty state, canonical dedup identities, recents and menus. `blocked` is the explicitly authorized controller-publisher extension, not a schema/model change. |
| `big5_open_complete` | Document; exact `{id,requestId}`; positive safe-integer request ID matching the owner's current initial request; reject logically closing owners too | Release only the settled initial request's canonical reservation. No file/status/activation mutation. Foreign, supplied non-main-frame, malformed, stale, other-request, logical-close and destroyed completions cannot release ownership. |
| `big5_form_focus` | Document; `{id,focused:boolean}` | Ignore native shortcuts for forms and synchronize undo/redo menu availability. |
| `big5_close_ready` | Document; `{id}`; main Close requested | Complete owned shell/session close handshake; unsolicited/foreign acknowledgement rejected. No main dirty-session shortcut. |
| `open` | Document; `{id}` | Supported multi-file dialog, external-window ownership by default. |
| `new_document` | Document; `{id}` | Create independent Big5 blank; no legacy document payload/preferences. |
| `big5_remember_config` (`handle`) | Document; exact `{id,configPath}`; Task 4 permits number/string ID, bounded nonblank string path | Canonical path, main-validated native font/resources, ownership recheck, then remember default. Invalid/unauthorized calls return structured errors; a renderer cannot assert validation success. |

All eight `.on` channels set a prompt false sync return before validation;
normal callers are asynchronous. `big5_remember_config` is invoke/handle only.
In addition, **60 obsolete channels** have application-owned inert listeners
that return false for every sender/payload, including static no-ID calls. Their
old bodies never register. The complete deny-only names are:

```text
set_file preferences show_new_connection_window connect_to_server get_canvas_size
document_changed destroy update_prefs discord show_rendering_modal
show_connecting_modal close_modal chat_input_focus chat_input_blur set_modal_menu
set_doc_menu get_sauce_info update_sauce select_attribute fkey_prefs set_fkey ready
show_controlcharacters enable_undo disable_undo enable_redo disable_redo
enable_reference_image disable_clear_reference_image enable_selection_menu_items
disable_selection_menu_items disable_selection_menu_items_except_deselect_and_crop
enable_operation_menu_items disable_operation_menu_items disable_editing_shortcuts
enable_editing_shortcuts update_menu_checkboxes uncheck_transparent
uncheck_underneath check_underneath uncheck_over check_over check_smallscale_guide
check_square_guide check_instagram_guide check_file_id_guide check_petscii_guide
check_drawinggrid_4x2 check_drawinggrid_6x3 check_drawinggrid_8x4
check_drawinggrid_12x6 check_drawinggrid_16x8 uncheck_all_guides
enable_chat_window_toggle enable_brush_size_shortcuts disable_brush_size_shortcuts
show_editing_touchbar show_selection_touchbar show_operation_touchbar
show_brush_touchbar
```

### Replaced test coverage and remaining limits

`test/electron/ui-harness.js` no longer loads `legacy-tests.js` or `modal-tests.js`.
Their source is preserved. Legacy CP437 stamping/ANSI-save and resize/custom-block
modal assertions have no current document/menu/IPC consumer. Replacements in
`routing-tests.js`, `window-tests.js` and startup subprocess tests check supported
New/query/menu routes, external/current ownership, canonical duplicate/pending
setup requests, foreign/stale/malformed IPC, prompt obsolete sync rejection and
real setup Close. Original Big5 bootstrap, form focus, save/dirty/native undo,
exact-resource recovery, warning preservation and authentic save/reopen/edit/PNG
checks remain. The execution report enumerates each replaced assertion by source.

The scoped F1 regression helper `test/electron/request-tests.js` is invoked by
the real routing/UI stages. Scratch malformed project and unsupported ANSI initial
Open tests await actual controller rejection, retry immediately, open other artwork
in the rejected window, repair and externally reopen the first file, and assert
real activation plus unchanged prior artwork/snapshot and working Undo/Redo.
Cancellation uses actual dirty confirmation. Gated real file reads retain pending
preparation ownership; setup and completion guard tests retain duplicate suppression.
The new completion channel is included in static sync and foreign/frame/malformed/
destroyed sender coverage. No authentic exclusion or asset is repaired by these tests.

Final local/core/render/runtime and reviewed-corpus checks pass in the Task 5
ledger. Earlier full UI runs intermittently stalled during the preboot Close
stage; focused stage/event logging localized the stall but did not establish a
root cause. Passing later runs are **not a claim this is fixed**. The narrow,
reviewed Task 5 label follow-up changed the usable panel status to `Big5`; its
normal routing assertion rejects experiment branding. The earlier pending-label
paragraph is superseded, not a remaining product action. No macOS/Windows or
desktop IME acceptance is claimed.

The final scoped F1 wave reproduced the same preboot-Close stall after the second
Close event in its first configured full run. An unchanged focused startup run
and subsequent complete configured full run passed, including the final authentic
marker. This remains an undiagnosed reliability concern, not an F1 fix or a claim
that historical stalls are resolved; no deadline or assertion was relaxed.

### P1b Task 6 authentic integration evidence

`test/electron/authentic-workflow-harness.js` uses production main Open/current
Open, document controller/session, logical Close and exact resource resolution.
Original and expanded profiles intentionally retain the same ten picker entries;
their real fingerprints differ. No authentic profile is altered to fabricate
picker differences (the separate synthetic recovery tests cover differing pickers).
It covers B5-0030 warning/source retention through edit/undo/save/close/reopen under
original default with expanded auxiliary, old→expanded→old switches with continued
editing, accepted B5-0018 266-row/chunk/lower-row artwork and PNG, and all three
excluded normal Open requests preserving active history/state/paths. Rejected
controller Open errors now identify the requested path alongside reason/offset.

The supported Help menu is invoked for the real static acknowledgement renderer;
tests wait for nonempty artwork and verify Escape closes it. `Source Code` remains
the supported external link. Existing acknowledgement assets, upstream notices,
licences and shared libtextmode dependencies are preserved, not retired. This
does not authorize P1c deletion. Automated verification and remaining reliability
limits are in the [P1b handoff](../superpowers/plans/2026-10-07-p1b-acceptance-handoff.md).
Independent task/whole-branch review and user interaction acceptance remain pending.

## P1c Task 1 retirement inventory (2026-10-07)

This additive inventory supersedes neither dated findings nor their historical
acceptance boundaries. Approved authority is the [P1c retirement design](../superpowers/plans/2026-10-07-p1c-retirement-design.md).
Task 1 changes documentation/evidence only. No product source, dependency, asset,
configuration or preference is removed or changed here. Retirement and umbrella
P1 acceptance remain pending baseline completion and independent task review.
The original Task 1 baseline was **blocked**: public checks passed and configured core
passed 170/170, but the configured UI run stalled at the second preboot Close event
on functioning isolated Xvfb. Required later stages/commands were not run; partial
markers are not full verification. Failure evidence remains ignored and no retry,
timeout increase, assertion relaxation or source fix was made.
Current Task 1 evidence is complete after the separately approved/reviewed focus
callback guard/regression and explicit risk-aware resumption authorization. The
controller's final configured full suite passed 170/170 plus every Electron/local/
authentic completion marker; Task 1 reused that completed same-tree evidence rather
than launching a duplicate. Remaining standalone config, all nine startup subprocess
cases, reviewed corpus, original comparisons and original/resource verifier passed
sequentially on isolated authenticated Xvfb with bounded external watchdogs; fresh
public tests passed with the one expected optional skip. No watchdog fired or
command remains pending. All 31 outcomes/28 exact reviewed renders and both original
snapshots are unchanged. The original failure evidence remains intact; this does
not diagnose or prove a fix for the historical Close/modal stall. Independent
Task 1 review and later retirement/manual/umbrella acceptance remain pending.
The rechecked base is `p1c` at `0cbd2d6`; the only initial untracked files were
the controller-moved approved design and implementation plan.

### Exact retirement boundary and consumers

The final inventory checks tracked literal/dynamic imports, renderer script and
HTML references, CSS/font/asset paths, IPC, package scripts and builder metadata.
Ignored evidence records exact paths/lines, lock-record closures, before-hashes and
assertion dispositions; private resource identities are not published here.

| Candidate | Current consumers / side effects | Disposition and responsibility retained |
| --- | --- | --- |
| `app/legacy-controller.js` | Only obsolete `legacy-tests.js` resolves it; normal controller has no legacy branch. Eager singleton doc/UI/tools, IPC and backup activation. | Delete after review; preserve all imported tool/support source. Big5 session/controller replaces supported save/close/error/readiness/PNG workflow, not raw-cell/CP437 semantics. |
| `app/backend-ipc.js` | `window.js:new_win` registers parented-window ownership; no current `legacyElectron` caller. | Delete facade and its one hook together. Keep generic parented windows/remote setup, `rendering.html` and config modal rejection. Live Big5 guards remain authoritative. |
| `test/electron/{legacy-tests,modal-tests}.js` | No current harness imports either. Legacy stamping/ANSI-save and resize/fkey-modal permissions. | Delete only after assertion review. Retired CP437/modal features do not justify losing supported zoom, PNG or sender-rejection responsibilities. |
| Root `server.js` | Documented CLI; requires `app/server`, Express and minimist; starts servers/SIGINT hooks. | Delete network entry point and retire README instructions; minimist remains used by production main. |
| `app/server.js` | Root CLI only; WebSocket/Discord-webhook server, textmode and hourly-saver dependencies. | Delete exclusive network implementation; shared textmode/hourly-saver source remains. |
| `app/web_client/{script,web_canvas,web_doc}.js` | Browserify build entry, mutually connected browser document/canvas bootstrap, browser-native WebSocket. | Delete browser collaboration implementation; no desktop tool/support module imports it. |
| `server/{index.html,script.js,style.css}` | Root CLI serves index/static directory; index loads `/script.js` and `style.css`. Script is generated Browserify module-table output. | Delete exclusive browser assets and `build-script`; no `build/`, font or artist icon sweep. |
| `app/discord.js` | Only lazy inert main wrappers; constructs/logs into RPC client. Preferences source sends obsolete `discord` channel, not an import. | Delete dispatch wrapper/module; preserve preferences source/keys and deny-only rejection channel. |
| Dormant bodies in `app/moebius.js` | Inert IPC registrar, disabled subscriptions, impossible legacy branches, legacy launchers/helper state. | Remove in place; preserve supported lifecycle, exact-resource setup, queued Open ownership, recents/title, corrected Save/Open/Revert and Help. |
| Dormant templates/IPC in `app/menu.js` | Legacy application menu is constructed but never applied; backend forced to Big5; legacy chat/template branches unreachable. | Remove in place; preserve supported application/document/dock/static/modal/debug menus and state/form-focus enablement. |

Application rejection infrastructure is **not** obsolete implementation: preserve
all 60 deny-only sync listeners, the eight supported main `.on` channels and
separate validated configuration handle listed in the P1b addendum. Generic
parented/static window creation and renderer remote are not exclusive legacy code.

### Package and packaging closure

Verified exclusive direct declarations are Browserify, Express, `ws`,
`discord-rpc`, `discord.js`, jQuery, React and React DOM. Tracked HTML/CSS/scripts,
dynamic calls, generated bundle and builder config show no necessary consumer of
the last three beyond declarations. Browser WebSocket uses the platform API;
preserved `document/doc.js` does too, not the npm `ws` package. Preserve Linkify:
`document/ui/chat.js` eagerly imports it and doc/canvas preserve chat's source graph.

Retain Electron, electron-builder, `@electron/remote`, JSON5, minimist, UPNG and
all three Linkify declarations at unchanged versions. Read-only lockfile closure
resolves actual nested `node_modules` paths through dependencies, optional and
installed peer edges: 264 retained records and 226 exclusive candidate removals,
with no existing records outside the original root closure. Exact records live
in ignored inventory; later reconciliation must independently preserve every
retained record/version/integrity and shared transitive consumer. Missing optional
WebSocket accelerators and node-fetch encoding peer are pre-existing, not install
requests. Do not remove shared packages by name or refresh retained versions.

Builder currently declares `.ans`, `.bin`, `.xb`, `.diz`, `.nfo`, `.asc`.
Only `.ans` is supported import; unsupported declarations retire as metadata, and
`.mb5` identifies provisional editable storage. Preserve platform targets, branding,
extraResources (`build/ans`, `build/png`), icons and all assets. The pre-existing
builder Electron 18.2.0/runtime 28 mismatch is separately out of scope.

### Preservation and migration completeness

The exact unchanged inventory covers 282 tracked source/assets/tests/notices,
including all 38 tracked `build/` assets and all 70 tracked font assets. It includes
every artist-tool module, document/palette/input/UI/canvas/chat, senders, textmode,
auxiliary HTML/JS/CSS, shared workspace helpers, hourly-saver, touchbar and all
active tests. Adapt-in-place orchestration/package/docs/metadata files are excluded
from immutable-byte comparisons, not from review. All 62 intake originals,
accepted manifest/provenance/28 frozen PNGs, both original baselines and exact
original/expanded font/profile/config resources have ignored before-identities.
No accepted asset is regenerated and private artwork/paths/hashes stay ignored.
The original before-manifest remains unchanged. Current approved-deviation checking
preserves 873 identities (281 tracked plus all 592 private), with one explicit
authorized `test/electron/startup-tests.js` regression-source deviation; the main
focus guard was outside immutable inventory and independently diff-reviewed.
Accepted manifest/provenance, all 28 frozen PNG dimensions/decoded RGBA and all
62 originals remain unchanged. Do not reset preservation hashes to hide approved
source changes or describe them as unchanged assets.

The artist-tool table above remains the migration register: reusable geometry,
traversal, gesture preview/commit, selection orientation, sampling, structured
clipboard and overlay lifecycle are preserved for P2/P4. Its unsafe singleton
imports, raw-cell mutation/history, CP437 transforms and half-block assumptions
are unchanged, not approved Big5 APIs. Source preservation is not activation.

Every assertion in both obsolete test files and every legacy-controller
responsibility is mapped in ignored `assertion-disposition.md`. At inventory time
one useful assertion lacked coverage: Actual Size returns `zoomFactor` to 1. Task 2
adds a supported `window-tests.js` regression that zooms the owning document's
webContents, invokes its actual-size control, and asserts its zoomFactor is exactly
1. See the dated Task 2 execution addendum below; this does not imply legacy
renderer/tool behavior is retained.

### Pre-existing unresolved references and limits

All retained literal filesystem module imports resolve. Apparent unresolved
imports in generated `server/script.js` use Browserify's embedded module table;
test `executeJavaScript` strings resolve in document HTML to `app/big5/controller`,
not relative to the harness file. These are scanner-context false positives.
Retained HTML/CSS paths resolve. The dormant font lookup table contains 66
references to 45 absent unique font paths (unused code pages/heights and Atari);
they predate P1c. Record them, preserve existing font assets and do not acquire
fonts or fix unrelated dormant selectors. Acknowledgements' IBM VGA resource and
artwork remain present and retain dedicated real-render/Help/Escape verification.

Historical functioning-display Close/modal stalls remain unexplained. Passing
baseline runs cannot establish a fix; recurrence blocks retirement/acceptance
without retries, weaker assertions or longer deadlines. No desktop IME,
Windows/macOS, broader tools, BBS fidelity or umbrella user acceptance is claimed.

### P1c Task 2 implementation evidence (2026-10-07)

Task 2 removes dormant main/menu legacy orchestration, the inert IPC registrar and
parented-window facade hook/file. `window.new_modal` still returns its BrowserWindow;
generic Electron remote setup and parent lifecycle are unchanged. Main retains the
live Big5 ownership/frame/payload guards, config ownership handler and the exact
60 deny-only obsolete listener names (compared with the `0cbd2d6` baseline).
The config regression keeps the parented `rendering.html` modal, verifies invoke
returns `UNAUTHORIZED`, verifies obsolete `set_fkey` `sendSync` returns false, and
checks preferences and Big5 document identity remain unchanged.

Verification completed sequentially on isolated authenticated Xvfb through the
established wrapper, TCP disabled, `ELECTRON_RUN_AS_NODE` unset, pinned software
rendering and local profile-v1 `MOEB5_LOCAL_CONFIG`: corrected `npm run
test:big5-ui` passed all completion stages including focused real startup/Close,
config harness passed, and all nine production startup subprocess cases passed.
The focused retirement Node test passed; public core passed 170 with one expected
optional skip. The original UI attempt failed because its test called session
`ui.command` rather than workspace controls; that failure is retained in
`task-2-ui.log`. The diagnosed test invocation was corrected without weakening the
exact `zoomFactor === 1` assertion and verified in `task-2-ui-corrected.log`.
External watchdogs did not fire. Exact commands, exit statuses and logs are in the
ignored Task 2 report. Independent Task 2 review remains pending; no umbrella P1,
manual, desktop IME or cross-platform acceptance is claimed.

Task 2 review-fix round 1 restored the supported Acknowledgements menu ID and the
prior macOS application-menu labels, modal File submenu, and acknowledgement
`titleBarStyle: hiddenInset` options from the Task 1 snapshot. Config modal rejection
coverage now snapshots and compares document/session state (including undo/redo
availability), window title/dirty flag and preferences around the unauthorized
invoke and obsolete synchronous request. The pre-fix authentic workflow failed at
the missing menu ID; corrected UI, config and authentic workflow runs passed. Logs
and exact commands are appended to the ignored Task 2 report. Independent re-review
remains pending.

### P1c Task 3 exclusive legacy implementation retirement (2026-10-08)

Task 3 removes only the twelve approved legacy/network/browser implementation
paths: the legacy controller and two obsolete test modules, the collaboration
server entry points, Discord adapter, web-client sources and generated/server
assets. The obsolete `build-script` is removed. Artist-tool, textmode, font,
attribution, build, acknowledgement, and active test/support sources remain in
place. Routing cache assertions now cover the retained document/tool graph and
the removed server/web-client implementation; deleted test modules are no longer
described as retained. Historical assertion mappings remain unchanged.

The focused retirement and retained-source graph tests passed after an expected
pre-deletion failure of `exclusive_legacy_entrypoints_are_absent`. Literal retained
JS imports are checked for existence; this does not prove dynamic/runtime
reachability. Existing audit observations about dormant font lookups and
unresolved references remain pre-existing and are not broadened into this task.
Exact command evidence and approved preservation exceptions are recorded in the
ignored Task 3 execution report. No BBS, collaboration, full artist-tool or
cross-platform acceptance is implied.

### P1c Task 4 direct dependency and lockfile pruning (2026-10-08)

Task 4 removes the eight verified exclusive direct declarations: Browserify,
Express, `ws`, `discord-rpc`, `discord.js`, jQuery, React and React DOM. The
non-JS/dynamic/build consumer recheck found no consumers for jQuery/React/React
DOM; `app/document/doc.js` uses the browser-native `WebSocket`, not the npm
`ws` module. `minimist` remains declared for the production main process.
Electron, electron-builder, `@electron/remote`, JSON5, minimist, UPNG and all
three Linkify dependencies retain their Task 1 manifest versions.

An isolated `/tmp/opencode/p1c-task4` manifest/lock copy was reconciled with
`npm install --package-lock-only --ignore-scripts --offline --no-audit --no-fund`.
No install or network access was used. The candidate removes 226 package records
from the original 490, adds none, and retains all 264 records in the current
direct-dependency closure. Comparing each retained record to Task 1 baseline
`0cbd2d6`, all fields match except npm-derived classification flags on these 15
records: `buffer` (`optional`); `define-data-property`, `define-properties`,
`function-bind`, `get-intrinsic`, `gopd`, `has-property-descriptors`, `has-proto`,
`has-symbols`, `hasown`, `object-keys` (`devOptional`→`optional`); `fast-deep-equal`,
`lodash`, `node-addon-api` (`dev`); and `ieee754` (`optional`). All retained
versions, resolutions, integrities, and every other field are unchanged. A
durable regression compares against that baseline, allows only these three
classification keys to differ, requires exactly 226 removals, and rejects added
records. No transitive disappearance is asserted merely because a direct name
was retired. Verification commands and logs are in the ignored Task 4 report.
Public core passed 174 with one expected optional local fixtures skip;
configured core/full sequentially passed 175/175 and all runtime, render, UI,
local workflow and authentic workflow completion markers. The external
900-second watchdog did not fire. The configured UI emitted all preboot Close
stages; this passing run does not diagnose historical stalls. No clean install
is claimed. Independent Task 4 review and umbrella P1/manual acceptance remain
pending.

### P1c Task 5 routing metadata, user documentation and audit completion (2026-10-08)

The reviewed retirement design and execution plan are
[design](../superpowers/plans/2026-10-07-p1c-retirement-design.md) and
[implementation plan](../superpowers/plans/2026-10-07-p1c-retirement-implementation.md).
The builder advertises only `.ans` import and provisional `.mb5` editable-project
routing. `.ans` is not an ANSI save/export promise; exact dispatch and persistence
remain the existing classifier/session implementation. Platform targets, branding,
icons, resources and assets are unchanged. The metadata regression
`builder_associations_match_supported_file_routes` verifies the declared extension
set; its pre-change RED observed all six legacy routes and no `.mb5`.

README guidance now describes the narrow supported startup/setup, ANSI import,
editable save/reopen and artwork-only PNG workflow, and explicitly excludes full
tools, IME, clipboard, network/collaboration, ANSI export and packaged/cross-platform
readiness. The upstream download/build/server passages are identified as historical,
not fork instructions. Upstream credits, copyright, Apache link and font/artwork
acknowledgements remain verbatim.

The artist migration register is the complete table in “Artist-tool candidates”
above: every retained candidate records its reusable behavior, unsafe dependencies,
future P2/P4 or research stage and unresolved semantics. These source files remain
preserved but unloaded and unavailable as Big5 tools. `assertion-disposition.md` in
the ignored Task 1 evidence workspace maps every removed legacy/modal assertion to
replacement coverage or explicitly retired behavior. The replacement coverage and
its limits are summarized under “Replaced test coverage”; those legacy assertions
are not represented as still present.

The Task 4 lockfile comparison records exactly 15 retained package records with
npm-derived `dev`, `optional` and/or `devOptional` classification-field differences.
No retained package version or other retained record field changed; these metadata
differences do not represent package additions/upgrades. Source/assets, all 62 intake
originals and accepted resources remain covered by the preservation verification
recorded in the ignored task reports. Historical references to now-retired server,
legacy modules or old build recipes in dated findings are evidence, not active links
or supported instructions. No unexplained functioning-display stall is called fixed;
historical diagnosis and broader product acceptance remain outstanding.

### P1c Task 6 current automation status (2026-10-08)

Tasks1–5 are independently SPEC/QUALITY PASS in the execution ledger. Fresh final
automation reports public core176 pass/one optional skip (177 total), configured
core177/177 with zero skips and final runtime/render/UI/local/authentic markers,
plus clone-safe headless wrapper6/6. Native config validation/remembering/rejection,
all nine production startup cases, standalone authentic workflow, exact31 corpus
outcomes (28 unchanged supported renders,three unchanged exclusions), both original
snapshots and original62/12/393 resource identity checks passed. Whitespace passed.

The initial aggregate120-second tool invocation interrupted the orchestration
after four completed commands. Startup emitted nine PASS markers but its exit was
unknown; this evidence is retained. Controller ruled an invocation error, not a
native stall, and authorized only interrupted startup plus remaining commands.
They completed with exact exit0 using the canonical persistent authenticated
headless wrapper and unchanged240-second per-process external watchdogs; the
completed suites were not rerun. No watchdog/native stall recurred and no internal
deadline/assertion was weakened. Historical Close/modal stalls remain unexplained;
the separate approved focus guard is not a claimed root-cause solution.

The final original Task1 manifest check verified277 unchanged tracked entries,
five exact authorized test-source deviations, all592 private entries/62 originals,
38 build assets,70 font assets and28 frozen PNG dimensions/decoded RGBA. Accepted
manifest/provenance byte hashes are unchanged. Exact twelve Task3 retired paths
and the Task2 facade are accounted for separately with individual ignored size/
hash evidence, not broad preservation exceptions. Final source/asset/external-
import/lock/IPC inventory retains264 package records with226 removals/no additions,
only the15 approved npm classification deltas, unchanged retained versions/
resolutions/integrities, nine live IPC routes and all60 original deny-only names.
Pre-existing66 dormant font references to45 absent font paths remain unchanged.
Lexical import closure does not prove dynamic imports or clean installation.

Durable exact commands/logs and final-review inventory are in ignored
`task-6-report.md`; the pending-user [handoff](../superpowers/plans/2026-10-07-p1c-acceptance-handoff.md)
contains the focused manual guide. Controller broad independent review and manual
umbrella P1/P1c acceptance remain **pending**. P2–P5, full tools/IME/clipboard,
faithful BBS export and Windows/macOS/public-release validation remain deferred.

### P1c current acceptance (2026-10-08)

Superseding the pending status in the dated automation entry above: independent
whole-change review and final scoped re-review passed SPEC/QUALITY. The user
explicitly reported the human-test round all successful, accepting scoped Linux
umbrella P1/P1c. The handoff records automated evidence separately from user-reported
manual acceptance. The 31 reviewed outcomes remain unchanged (28 rendered,
three excluded); no BBS, cross-platform, full-tools or IME acceptance is implied.
Historical Close/modal stalls remain unexplained; the narrow focus fix is not
claimed to establish their cause or cure. All changes remain unstaged.

With acceptance the user required new release acknowledgements and a different
public release GitHub URL; this repository becomes private maintenance. These
follow-ups are recorded under P5 in [the project specification](project-spec.md).
The public URL is not yet supplied; no current links, artwork, repository visibility
or publication were changed. Required upstream and third-party attribution remains.
