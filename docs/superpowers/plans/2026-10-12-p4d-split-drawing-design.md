# P4d — Split-colour Stamp and Freehand design

Date: 2026-10-12

Status: Chat design, written spec, and separate implementation plan approved by the user on 2026-10-12. Sol-led native implementation, final automated verification and independent review are complete. The user reported scoped Linux artist acceptance on 2026-10-13 for the first P4d Stamp/Freehand drawing slice only; this does not complete whole P4 or establish cross-platform, IME, or BBS/ANSI validation. See the [execution record](2026-10-12-p4d-split-drawing-execution.md).

## Intent and scope

Enable artists to create split-colour Big5 artwork directly with pointer Stamp and Freehand. Provide deliberate independent left/right foreground and background choices with an accurate brush preview, while leaving ordinary typing distinct.

The user selected split-colour drawing as the first P4d interaction and approved dedicated drawing controls and the behavior below. This slice does not complete all P4 or establish BBS compatibility.

Authorities and context:

- [Living specification, P4 slices](../../architecture/project-spec.md#p4-delivery-slices)
- [P4 gap audit and handoff](2026-10-11-p4a-fresh-session-handoff.md)
- [P4c closeout](2026-10-12-p4c-colour-fill-execution.md)
- [Web-drawer research](../../architecture/web-drawer-research.md), especially independent per-half FG/BG; research observations are not approved terminal semantics.
- [Converter research](../../architecture/converter-research.md) and existing accepted working-profile rendering.
- [P3 Linux storage contract](2026-10-10-p3-linux-closeout.md)

## Artist interaction

1. Show an opt-in **Split drawing** checkbox beside the brush preview for pointer Stamp and Freehand only.
2. When enabled, expose dedicated **Left FG**, **Left BG**, **Right FG**, and **Right BG** controls. Use the existing working-profile ranges: FG 0–15 and BG 0–7.
3. Split drawing starts off. Dedicated left/right pairs start at FG 7 / BG 0. These controls are separate from Typing colours and the existing selected-character Split / Apply colours controls.
4. With split off, Stamp and Freehand continue using current Typing FG/BG uniformly. With split on, Big5 drawings use the left pair on the first occupied cell and the right pair on the second. ASCII uses only the left pair; clearly mark Right unused for a one-cell brush.
5. The brush preview must depict exactly the attributes used for the active Stamp/Freehand choice. For character shapes, continue previewing the uniform Typing-colour brush rather than suggesting split drawing applies.
6. Artwork selection changes and Eyedropper sampling do not overwrite the dedicated split colours or toggle. Eyedropper retains its existing character and Typing-colour behavior.
7. Preserve dedicated choices while switching tools in the same document. Reset split off and both pairs to defaults on New/Open/document activation. Do not add saved preferences or project metadata for these controls.
8. Capture the exact character bytes and effective colours synchronously at click/stroke start, before queued edits. A stroke keeps that immutable choice throughout its lifetime. Changing a drawing control finishes the current Freehand stroke before a subsequent stroke uses new settings.

## Editing, history, and lifecycle contracts

- Stamp remains click-once and spaces-only, including its existing occupied-target and row-boundary refusal rules. A changed stamp is one Undo; a refusal or no-op adds no history.
- Freehand retains current anchored placement, interpolation, overwrite, no-wrap, whole-character integrity, and no-fit behavior. Only newly drawn cells receive the captured left/right pairs; existing cleanup semantics for displaced units remain unchanged.
- A changed Freehand stroke remains one complete-context Undo. Undo/Redo restores exact encoded identity, per-cell attributes, layout, cursor and selection under existing history rules.
- Retain existing availability guards for selection/preview, chooser, blocked resources, composition quarantine, closure, and document replacement. Captured work must not apply to another document/profile.
- Preserve existing failure behavior: refused Stamp leaves artwork unchanged; failed Freehand rendering retains only previously successful rendered work, which Undo removes. Do not publish an unrendered candidate.
- Drawing-control updates must not mutate an already captured command or active stroke. Late brush previews must not replace previews for newer choices or another document.

## Implementation boundaries

### Panel and input

`app/big5/panel.js` owns dedicated transient UI controls, visibility, initialization/reset, effective brush preview and drawing-choice capture. Selection-sampled controls remain separate.

`app/big5/input.js` captures and routes split-aware choices only for pointer Stamp and Freehand. Its shared brush access currently also feeds character shapes: maintain an explicit uniform shape route so no split state leaks into Line/Rectangle/Ellipse.

### Commands, session, and planning

Extend drawing command capture and planning to carry validated immutable per-cell attribute pairs. Relevant boundaries include `app/big5/freehand-command.js`, the Stamp command ingress, `app/big5/session.js`, `app/big5/session-freehand.js`, and `app/big5/stroke-edit.js`. Concrete payload shapes and any internal backwards-compatible uniform adapter belong in the implementation plan.

Validation must reject invalid ranges, incorrect attribute counts, accessors, unexpected fields, sparse/named arrays and stale identities without executing caller accessors or retaining caller-owned mutable data. Match the existing strict command-boundary conventions rather than passing DOM-owned arrays through the edit queue.

The existing `app/big5/operations.js` placement path already supports one attribute pair per cell. Reuse it for Stamp; extend Freehand's uniform assignment without changing placement or displaced-owner cleanup semantics. Do not scatter split exceptions across unrelated tools.

### Reused state and output

Reuse the existing per-half document representation, glyph renderer, history, `.mb5` v1 storage and artwork-only PNG rendering path. No project migration, mapping/profile change, resource substitution, new font asset or renderer algorithm is included. Saved artwork naturally retains its existing per-cell attribute state; transient brush choices are not persisted.

## Unchanged and excluded behavior

- Ordinary committed typing, keyboard/F-key and glyph-click placement retain Typing colours.
- Character Line/Rectangle/Ellipse retain uniform Typing colours.
- Colorize, colour shapes and Fill retain their current contracts and colour channels.
- Eyedropper retains its existing one-shot sampling and return behavior.
- Existing selected-character Split / Apply colours and legacy panel Stamp into spaces retain their current contracts; they are not repurposed as drawing settings.
- Faster editing of existing split characters, split shapes, split sampling, custom banks, shortcuts and broader UI polish are outside this slice.
- No ANSI serialization, BBS fidelity, IME support, platform-release acceptance or third-party asset acquisition is added.

## Verification and acceptance

### Core and command boundaries

Add focused tests for independent foreground/background on both Big5 halves, ASCII left-only drawing, uniform split-off behavior, exact byte aliases, no-fit and overwrite boundaries, displaced-owner cleanup, no-ops, complete-context Undo/Redo and one history entry per changed stroke. Exercise invalid/malformed attribute payloads, caller mutation after capture, stale document/profile identities and render failure atomicity.

### Input and headless UI

Verify controls and preview agree with actual Stamp/Freehand output; selection and Eyedropper leave dedicated settings intact; tool switching retains choices; New/Open resets them; control changes finish the captured stroke; stale asynchronous previews cannot win. Regress uniform typing/F-key placement, all character shapes, Colorize and Fill, including split-enabled settings retained while using those tools.

Run Electron checks only through `scripts/headless-run.sh` on isolated Xvfb, using the established pinned software-rendering/resource configurations. Determine exact focused commands and relevant final matrix in the implementation plan; record exits, counts, configuration/resource identities and full local logs in the execution ledger. Prior P4c results are historical, not fresh P4d evidence.

### Authentic combined workflow

Use existing authentic ordinary/split fixtures and supported characters to create split Stamp and Freehand artwork, Undo/Redo, save `.mb5`, genuinely Close/reopen, continue editing and export artwork-only PNG. Confirm exact encoded identities, per-half attributes and layout survive, and PNG agrees with the editor's documented rendering path. Retain originals unchanged; restricted artwork/fonts stay local.

### Review and human acceptance

Require independent Sol review of meaningful integration/command/history changes and scoped Linux artist feedback on concrete Stamp/Freehand creation, preview and colours, Undo/Redo, unchanged ordinary behavior, and save/reopen/PNG. Automated evidence and user-reported acceptance remain distinct. Neither completes whole P4, cross-platform release readiness, or BBS validation.

## Process and Git constraints

Obtain user review of this written spec, then write and review the separate implementation plan and select execution method before product edits. Sol owns architecture, integration/trust-boundary work and final review; delegate only settled isolated tasks under project model rules. Leave changes unstaged; no stage, commit, amend or push without explicit authorization.
