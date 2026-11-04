# P5 Product refinement and polish

P5 is product refinement and polish: improve practical workflows, UI, Fill, missing
capabilities, and performance before the final project name is settled at the end
of this milestone. P6 is platform and distribution readiness; P7 is collaboration
and P8 is a solo browser drawer. Public release follows P8 only if the user
explicitly decides it is ready. No milestone automatically authorizes publication.

Screen licensing and editable-project portability constraints early in P5, before
committing to font or storage features; complete readiness evidence in P6. Prioritize
the backlog with the user. Substantial new features such as local agent API/MCP,
hybrid character mode, or ANSI serialization need separate design and are not
automatic prerequisites for each UI or workflow fix. Checks affected by later P7/P8
changes must be revalidated.

For later font/rendering or exact-file rights and attribution work, follow the
task-scoped reading route in [AAC and ansi.azure supplied handoff references](architecture/aac-azure-handoff-references.md).

When the user asks to add an idea to final polish, append a short, faithful
description below without extra approval, brainstorming, or planning just to
record it. Recording is not authorization to implement or a change to release
requirements.

When reaching P5, review the backlog with the user and agree its scope. Complete
the accepted items with relevant verification/user acceptance, or explicitly defer
them with the user. OS-level Traditional Chinese IME is optional future work, not a
mandatory release gate; platform readiness, licensing, and BBS compatibility/export
work remain in their separate milestones/workstreams. P6 readiness is required
before any permitted distribution; publication remains a separate user decision after P8.

P6 readiness checklist items moved from this backlog: [Bundled fonts and clean
release repository](platform-readiness.md). These remain tracked, not dropped.

## P5.1 UI refinement workflow

Use the [P5.1 UI refinement workflow](superpowers/plans/2026-10-19-p5-1-ui-refinement-workflow.md)
for the user-guided layout/control-bank track (A) and original Moebius menu/
shortcut comparison (B). It defines a design gate and process, not selected UI
changes or authorization to implement backlog ideas.

## Ideas

- [ ] **Split-colour Colorize — later P5, after the upper-bars UI pass:** combine Draw's Colorize and Split color controls to recolour existing characters, using sidebar colours for the left half and separate right-half colours; fg./bg. choose affected channels. Separate functional design and approval required for targeting, Big5 boundaries, untouched attributes, history, editable save/reopen and PNG. Not part of the current mockup sprint.
- [ ] **Two-half Eyedropper sampling — later P5, alongside split-colour Colorize:** pick up both halves' foreground/background colours from an existing split-colour character and load the appropriate drawing controls. Define sidebar/Split color and single-cell interactions without changing artwork or bytes. Separate design and implementation approval required; not part of the current mockup sprint.
- [ ] **Retire standalone Colorize — later P5, after the upper-bars UI pass and replacement functionality:** once Draw's Colorize/fg./bg., split-colour recolouring and two-half Eyedropper sampling are implemented and verified, fully remove the standalone Colorize sidebar entry/icon, old bar, redundant Apply colours workflow and tool-specific state/routes/handlers/dead code. Audit dependencies and update tests/docs/shortcuts as applicable; retain shared colour-painting logic and shape Colorize modes. Removal is selected as a follow-up project item, not authorization to delete production code during this design sprint.
- [ ] **Improve Manage banks screen:** refine the personal character-bank management screen.
- [ ] **Curated character set:** provide a curated character set for drawing.
- [ ] **Reset settings to default:** provide an option to restore application settings to their defaults.
- [ ] **16-colour backgrounds:** investigate and support all 16 background colours for PNG-first drawing, reviewing model/editing, editable save/reopen and rendering constraints. Distinguish this from historical Taiwanese BBS support and iCE/blink interpretation; separate design and approval required before implementation.
- [x] **Settings panel — glyph preview borders (Linux user acceptance recorded 2026-10-28):** **Edit → Settings…** opens a panel with an immediately persisted app-wide **Show glyph preview borders** checkbox and an indented **Border color** swatch/**Choose border color…** button. The picker supports colour field/brightness/hex/reset controls; Apply/Cancel returns to Settings, and Close/Escape returns to artwork. Borders default off without overwriting saved choices. Fill foreground/background swatches have no cyan decorative frames. The user explicitly accepted the picker feature after this refinement. Applicable automated checks are recorded separately; extra-bank matrix exceptions remain. See the [design](superpowers/plans/2026-10-25-glyph-border-settings-design.md) and [execution record](superpowers/plans/2026-10-25-glyph-border-settings-execution.md). This is scoped feature acceptance, not whole-P5 completion, Windows/macOS validation or release approval.
- [ ] **General UI tuning:** refine UI element placement, spacing, layout and appearance based on use.
  - [x] **Compact bottom status (user accepted: “all is well, we are moving on”):** removed long cyan tool instructions and the normal Big5/dirty/selected-half line. Bottom strip shows Saved/Unsaved/Saving… and a read-only selected-width graphic: one-cell characters show a selected half plus dark unused neighbor; two-cell characters show a solid selected double-width block, independent of internal half focus. Regions retain physical-cell dimensions (two Big5 characters across one row count4×1); previews stay truthful. Earlier broad compact-status aggregate1086/1086, notifications, accepted Fill and banks passed; latest display correction has fresh both-profile pixel/theme/150%-zoom checks and public1085 pass/one optional skip. Actual errors, warnings and blocked-resource notices remain. No editing or selection semantics changed. Acceptance is scoped to this UI slice, not broader P5/platform/release readiness.
    - Visual follow-up accepted: unselected cells use dark charcoal, selected cells medium gray with cyan outline; save-state text matches other status items. Dividers lead each information text with uniform8px clearance, including dimensions and cursor; Selection has no divider before it. Latest correction supersedes the original half-focus graphic and trailing-divider placement.
    - Aspect-ratio follow-up accepted: each half-cell is9×18px and a full two-cell graphic18×18px, matching real cell proportions while preserving strip height. Fresh both-profile pixel/150%-zoom and public1085 pass/one optional skip checks verified separately from user acceptance.
    - Area graphic growth accepted: grows/shrinks with horizontal selection width through2–5 narrow cells (maximum45px); numeric physical-cell dimensions remain exact and uncapped. Held-drag, five-segment pixel, reset, both-profile/max-width150%-zoom and public1085 pass/one optional skip checks verified separately from user acceptance.
  - [x] **Clipboard-button cleanup:** removed only the Copy, Cut, Paste, Select All and Clear selection buttons; retained underlying functions, mouse/keyboard shortcuts, Copy block, Move block and preview Place/Cancel. User accepted this scoped cleanup (“looks good - accepted”, 2026-10-24). Automated verification: `npm run test:big5-all` passed, separately from user acceptance; no broader platform or release approval implied.
  - [x] **Centre-out ellipse dragging:** the user accepted the Outline/Filled ellipse follow-up (2026-10-31); rectangles retain corner-to-corner dragging. Sidebar migration and right-click style controls are documented with this scoped acceptance in the [execution record](superpowers/plans/2026-10-30-shape-sidebar-execution.md). This does not close the remaining banks/top-bar work or establish whole-P5/platform readiness.
- [ ] **Menus and keyboard shortcuts:** give menu actions and shortcuts a one-to-one correspondence; revise bindings and add specific shortcuts as needs emerge. Add Ctrl+Y for Redo; keep the working Ctrl+Z Undo binding.
  - [ ] **Ctrl+Y Redo (implemented and verified; user acceptance pending):** Windows/Linux display Ctrl+Y for Redo and retain Ctrl+Shift+Z as an alternate. Ctrl+Z Undo is unchanged. macOS retains Cmd+Z/Cmd+Shift+Z without a new Cmd+Y binding. Aggregate1086/1086 and expanded shortcut/menu checks pass. Main-handler policy simulation and trusted renderer input are distinct evidence; native desktop/platform validation remains separate.
  - [x] **Brush-favourites button cleanup (user accepted: “looks good”):** removed Add brush to favourites and its Remove brush from favourites state from the panel in all tools. Favourites bank, saved data and character-chooser ★/☆ controls remain unchanged. Aggregate1083/1083, production favourites interaction/persistence/authentic workflows and six-stage character-bank checks passed. An extra standalone personal-view assertion fails identically on the starting commit and remains untouched. This is button cleanup, not removal of favourites.
  - [x] **Selection Copy/Move cleanup (user accepted: “perfect”):** removed the Copy block/Move block buttons and added Selection after Edit with Move selection (M) and Copy selection (C). Plain unmodified C/M act only on an existing selection; normal text entry, Ctrl/Cmd+C clipboard copy, preview placement/cancel and Undo/Redo stay unchanged. Letter hints are not global accelerators. Configured aggregate1083/1083 and focused menu/selection/notification checks passed; a separate Settings swatch-border assertion fails identically on the starting commit and remains outside this change. See the execution record. This does not approve unrelated menu restoration or shortcut changes.
- [ ] **Selection dragbox aesthetics:** improve the drag-selection outline with marching ants or a different colour/style, without changing selection semantics.
- [ ] **Upper character-bank appearance:** refine layout, spacing and colours. The obsolete standalone glyph row removal was accepted by the user (2026-10-31); see the [scoped cleanup record](superpowers/plans/2026-10-19-p5-1-ui-refinement-workflow.md). The coordinated upper-bars design now retains native glyph previews and F-key labels beside their glyphs, superseding the earlier underneath-label proposal. Production adoption proceeds one approved bar at a time; the initial row removal itself did not include toolbar resizing or bank restyling.
- [ ] **Local agent API/MCP:** allow agents to perform everything a UI user can do through the same editing, history, save and export rules. This is a new feature requiring its own design before implementation, not merely cosmetic polish.
- [ ] **Welcome screen:** provide New, Open and Recent files actions, rather than only a branded loading screen.
- [ ] **Big5 ANSI serialization:** serialize edited artwork back to genuine Big5 `.ans`, not renamed `.mb5` JSON. Review byte/split-colour preservation and handling of rendering metadata or state ANSI cannot represent; independently verified BBS fidelity remains a separate gate.
- [ ] **Full ANS collection validation:** run a validation pass over all approximately 7,000 locally held `.ans` files (user-reported collection size), preserving originals and reporting supported cases, failures and exclusions under the documented working profile. This expands beyond the existing selected-fixture coverage; it does not by itself establish BBS fidelity.
- [ ] **Eyedropper cursor:** use an eyedropper-shaped mouse pointer in Eyedropper mode so active sampling is recognizable.
- [ ] **PNG-only hybrid character mode:** explore mixing CP437 ANSI-art characters, especially shade blocks, with Big5 artwork. Restrict artwork export to PNG; do not assume mixed character sets can be represented faithfully in Big5 ANSI. This is a future design idea, not a change to the current Big5-only scope or authorization to implement.
- [ ] **Historical colour accuracy pass:** verify that all shades displayed and saved are historically accurate against documented reference palettes and behaviour; distinguish converter-baseline agreement from independently verified BBS fidelity.
- [ ] **Refined keyboard drawing controls:** refine keyboard controls for drawing workflows.
- [ ] **Half-block drawing:** the user reports having figured out an approach. Capture their method and explore/validate it in a separately approved drawing-workflow slice; recording this idea does not authorize implementation or change first-release requirements.
- [ ] **Performance pass:** revisit typing/F-key typing, selection Move and general editing responsiveness. Current Windows performance is fast enough to use for now, not fully optimized; profile remaining costs and pursue measured improvements while preserving editing, history, save and rendering correctness.
- [ ] **Stamp-bar workflow review (partially complete):** Stamp into Spaces, Replace Unit and the separate Stamp character display were removed; lower-bank glyph clicks now select/highlight and overwrite at the cursor with width-aware, non-wrapping advance. The user accepted this scoped tweak (“looks great”, 2026-10-24); see the [execution and acceptance record](superpowers/plans/2026-10-23-bank-click-stamping-execution.md). Apply Colours remains. Moving its colour selection to Typing Colours and any further overall workflow refinement remain pending.
- [x] **Fill-tool colour problems — accepted 2026-10-30:** the user explicitly accepted the current Fill feature and said it is done for now. The implemented converter-aligned scope includes colour-region filling, protected hidden non-space glyphs, colour-preserving partial edits or whole-block skips when unrepresentable, and safe work continuing elsewhere. Known bright-space representation limits remain documented. See the [acceptance record](superpowers/plans/2026-10-30-fill-colour-preservation-checkpoint.md). This closes the current feature work, not deferred chooser/sampling enhancements, Windows/macOS or BBS validation, whole-P5 completion or release approval.
- [ ] **Original Moebius control/workflow comparison:** assess which useful original controls or capabilities are missing and needed in MoeB5ius, including canvas resizing. Review findings with the user before selecting additions.
- [ ] **Final project name:** apply the user-chosen final project name consistently across the application, documentation and release metadata, preserving required upstream attribution. Confirm the name before implementation.
- [ ] **Top-bar sameness across all tool tabs:** establish shared conventions through the coordinated upper-bars mockup, then adopt the agreed typography, centering, spacing, glyph previews, colour-swatch styling and bar heights one separately approved slice at a time. Select/Text is the selected first rollout slice; do not prematurely shrink or restyle tabs whose controls have not yet been migrated. See the [rollout checklist](superpowers/plans/2026-11-01-upper-bars-rollout-checklist.md).
- [x] **Error-message placement (user accepted):** transient errors and actionable warnings stack above the status bar, with 30-second expiry paused during reading, individual ×/Dismiss all and bounded scrolling; persistent blockers/dialog validation stay contextual. At the user's request, the Test messages button and tester construction are absent from normal startup; the automated Electron fixture constructs it explicitly for isolated tester checks. The notification catalogue remains for production input explanations. See the [testing guide](development/notifications.md) and [execution record](superpowers/plans/2026-10-19-p5-1-ui-refinement-workflow.md). This is scoped acceptance, not whole-P5/platform readiness or release approval.
- [ ] **Fill Escape colour/attribute chooser:** add Moebius-style Escape access to the colour/attribute chooser while Fill is active. Track this separately from matching Fill's bucket behaviour.
- [ ] **Fill Alt colour sampling:** deferred from the visible-colour Fill implementation. Consider Alt+left to sample foreground and Alt+right to sample background while staying in Fill, without changing artwork; design separately before implementation.
- [ ] **Character-picker overhaul — separate later stage after the current UI-polish/upper-bars pass:** revisit the character picker's layout, appearance and browsing workflow, building on the unified collection dropdown. The current functional menu change does not complete this overhaul; agree its design and scope separately before implementation.
- [ ] **Draw performance assessment — after the current UI-polish/upper-bars pass:** the user reports that Draw feels slow. Measure click/drag responsiveness, stroke processing and rendering to identify the bottleneck before proposing optimizations; preserve exact drawing, split colours, history and save/export correctness.

Missing-character/font coverage is tracked as explicit task **F5.6** in the
[project specification](architecture/project-spec.md): audit unavailable identities,
select a licensed coverage approach during P5, implement/test the approved remedy,
and record remaining exclusions. Original bytes and character identities must be
preserved. P6 owns final distribution and cross-platform validation; the existing
P4 repertoire/rendering limits remain in force until affected coverage is verified.
