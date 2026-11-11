# Big5 Blink — Draw-only first slice

Date: 2026-11-10

Status: **User-approved written spec — 2026-11-10.** After receiving links and a
summary of the narrowed spec and implementation plan, the user replied
“approved.” The selected first slice is model/preservation, import, editor
animation and Draw apply/remove only. Shape Blink, ANSI export, Half Block and
colour Replace are deferred. Proposed first-slice details below are accepted by
that approval; deferred context is not implementation scope. The user subsequently
confirmed inline Sol execution with independent Sol review in the existing
checkout (`proceed`). Implementation, automated verification and independent
review are recorded in the
[execution ledger](2026-11-10-draw-blink-execution.md). The user confirmed scoped
Linux Blink desktop checks passed on 2026-11-10; this is user-reported acceptance,
not new automated or cross-platform evidence. No staging, commits, or publication.

## 1. Intent and agreed direction

Artists must be able to make artwork visibly blink in the editor, preserve that
state in editable projects, and retain blink in eventual genuine Big5 ANSI output.
PNG cannot animate; no animated PNG, GIF, video, or PNG blink controls are wanted.

The agreed design direction is:

- Blink is an independent Boolean on each physical terminal cell, including each
  half of one two-cell Big5 character; it is not background intensity.
- The hidden phase suppresses only the marked cell's foreground contribution.
  Its own background remains visible, and an unmarked half is unchanged.
- Editing, Undo/Redo, and editable save/reopen preserve blink.
- Import accepts SGR 5 (on), 25 (off), and reset (off). Export clears blink with
  reset plus reconstructed colours, not a dependency on SGR 25.
- Timing is our explicit editor policy, not a recovered AAC/PTT cadence.
- ANSI export is a separately designed workstream; neither internally correct
  bytes nor these research reports prove PTT/PCMan compatibility.

### Scope boundaries

This first slice covers the Blink model, import, rendering, preservation and Draw
apply/remove. Section 7 retains the blink-specific contract required of a future
ANSI exporter as **deferred context**, not an implementation task. It does not
approve a general ANSI serializer or its UI/file lifecycle. Export completion
requires that separate reviewed design/plan and output verification; editor-only
implementation must not be described as completion of the entire user requirement.

Shape Blink is a separate follow-up; Line/Rectangle/Ellipse Blink controls remain
disabled. Existing shape Character/Colorize behavior is regression scope only.
Colour Replace and Half Block remain selected design tasks, not implementation
scope here. Half Block's discussion established intended dark-colour patterns
and localized bright-to-dark substitution only where bright BG would otherwise
be needed. Its representation/gesture rules still need their own review. That
substitution is **not** permitted for Blink, Fill, or ordinary colour editing.

The detailed user approach, clarification of ordinary unsplit half-blocks,
colour rule and remaining questions are preserved in
[Half Block deferred-design notes](2026-11-10-half-block-deferred-design-notes.md).
That record does not expand this approved Blink slice.

## 2. Evidence and limits

The two reports supplied by the user in this conversation are AI-authored
research contributions. Their cited probe files/CIL/raster outputs were not
independently inspected or executed in this session. Reported execution below
must not be relabelled as our verification.

| Contribution | Reported findings | Limit |
| --- | --- | --- |
| AAC 1.8.1.0, report dated 2026-11-10; AAC.exe SHA-256 `28d41eb3bf4935188f7518fff5c8d2d5bc99575dae5ecb7b8813c3a7544c9173` | Shipped-library parser/export/explicit-render-mode probes support independent half blink, own-BG hiding, SGR 5 on, SGR 25 ignored, reset off, and inter-byte reset/reconstruction. Direct undo-command probes change just selected cells. | No native timed animation, physical drawing gesture, PCMan execution, or authenticated PTT transfer. Renderer uses different resources from our pinned baseline. |
| Original Azure PTT ANSI共繪, managed client 1.0.0.25102; Webcil SHA-256 `580e5dfa5c984c292f4c8bf73bd8788fe6a86a1f911901c4bbc95be966fc488d` | Recovered original paths support per-half colours and export SGR between Big5 bytes; inspected cache/render/drawing/export paths have no implemented blink feature. | Does not prove all server/version behavior, nor establish that an original importer ignores blink. Recreation blink/5/25 support is a deliberate addition, not original-app evidence. |

There is no independently demonstrated cross-client blink agreement. We choose
AAC-supported per-half representation and reset-based export, with deliberate
SGR-25 input support beyond AAC's behavior. We do not emulate its ignored-25 quirk.

Safe textual fixtures below are authored examples, not copied artwork. Referenced
third-party scripts, executables, fonts, recovered code, and images are not bundled.

Supporting repository context:

- [Living specification](../../architecture/project-spec.md): PNG-first and ANSI
  serialization/BBS-validation gates remain distinct.
- [Converter research](../../architecture/converter-research.md) and
  [corpus intake](../../architecture/test-corpus.md): converter ignores blink;
  B5-0022 contains an SGR-5 candidate, not temporal evidence.
- [AAC/Azure routing note](../../architecture/aac-azure-handoff-references.md):
  supplied local handoffs were read by task. Their proposed recreation contracts
  are not recovered original Azure blink behavior; the newer user report makes
  that boundary explicit. No font, geometry, mapping or rights change is proposed.

## 3. Existing contracts and architectural impact

Read-only audit at clean branch `p5.1.a`, HEAD `41d4f3d`:

| Current authority | Relevant constraint |
| --- | --- |
| `app/big5/model.js`, `import.js` | Cells have owner/bytes/FG/BG. Unit sampling reconstructs FG/BG only. Import preserves pending lead attributes across supported SGR but rejects 5 and 25. |
| `app/big5/project.js` | `.mb5` v1 has exact envelope/cell keys. A blink field cannot be silently added under v1. |
| `app/big5/block.js`, `clipboard-envelope.js`, `clipboard-codec.js` | Strict shaped block and clipboard validation; new attributes need explicit transport compatibility, not ignored extra fields or unsafe fallback. |
| `app/big5/renderer.js` | Shared glyph masks and independent half FG/BG rendering; preview attributes strictly contain two keys. Artwork requests are revision-guarded. PNG shares artwork rendering. |
| `app/big5/colorize-edit.js`, `session-freehand.js` | Physical-cell versus opt-in whole-owner colour targeting; queued, render-before-commit strokes with one history transaction. |
| `app/big5/draw-bar-view.js`, `tool-state.js` | Blink is disabled in Draw/Line/Rectangle/Ellipse bars; no active Big5 Blink tool. |
| `app/document/tools/brushes.js` | Legacy Blink adds/subtracts eight from BG. This CP437-era representation must not be reactivated. |

This is cross-layer work, not a button-only change. Interfaces below describe
required semantics, not permission to bypass existing strict command validation.

## 4. Model and preservation rules

Canonical working cells gain required `blink: boolean`, initially false. Keep FG
0–15 and BG 0–7 exactly as today; retain encoded bytes, ownership, mapping and
rendering identity. Reject non-Booleans; do not coerce untrusted values.

Any interface carrying **document attributes**, including unit sampling, selection,
internal blocks, history snapshots and render requests, must carry blink explicitly.
Colour-choice interfaces may remain FG/BG-only: choosing colours does not choose
blink. Do not conflate unequal blink flags with unequal colour pairs in the
accepted Eyedropper Split setting/readout.

Operation semantics:

- Blink painting changes only addressed cells' blink flags, never glyph/bytes,
  ownership, FG/BG, cursor or selection. Do not expand to the other half.
- Existing attribute-only Draw/shape/standalone Colorize and colour application
  preserve blink, including disabled colour channels and untargeted halves.
- Same-width low-level glyph replacement preserves existing per-cell attributes,
  including blink, just as it currently preserves FG/BG. It is distinct from new
  brush/text placement. Eyedropper does not turn sampled blink into brush state.
- New glyph creation (typing, Stamp, Freehand, character shapes, external plain
  text paste) starts with blink false. Blink is applied separately, not inferred
  from the sampled brush or background. Structural clear creates nonblinking
  spaces; unchanged/moved cells retain blink.
- Move, whole-unit clipping and internal Copy/Paste preserve each retained cell's
  blink under existing ownership/selection rules. Do not change shaped clipping.
- Eyedropper hover/click remains nonmutating and retains accepted exact bytes,
  two-half colour sampling, return-tool behavior, channel masks and Fill-plus
  cursor. No new blink sampling toggle/readout is introduced in this slice.
- Fill discovery uses the canonical visible-phase colours/geometry, never the
  transient animation phase. Attribute-only fills preserve blink. Any existing
  representation conversion must additionally preserve unselected pixels in
  **both** phases and preserve retained physical-cell blink flags. If a conversion
  cannot do that, skip the affected whole unit with explicit feedback while
  retaining the existing maximum-safe-work policy. No new conversion or dark
  substitution is authorized. Static, nonblinking Fill outcomes remain unchanged.
- New colour Replace/Half Block designs must explicitly account for these
  preservation rules; do not implement those tools as part of this migration.

No-op and rejected work preserve Redo, dirty/checkpoint state and artwork. Changed
transactions restore exact bytes, colours, blink and context on Undo/Redo. Resource
or render failures follow existing publication/rollback rules, not partial flags.

## 5. Proposed artist interaction

Enable Blink as a mutually exclusive **Draw-only** editing mode, not as a modifier
that changes the selected character brush. Line/Rectangle/Ellipse Blink, Half
Block and Replace stay disabled. Do not redesign bars or add unrelated controls.

- Draw Blink: left drag sets blink; right drag removes blink. It uses the physical
  cell grid and existing freehand interpolation, independent of brush glyph width.
- No Line/Rectangle/Ellipse Blink command, preview or gesture in this slice.
- One changed completed stroke is one Undo. Repeated visits are idempotent;
  spaces may retain blink even though they show no visible foreground effect.
- Capture mode/button/geometry and document-resource identity at gesture start.
  Preserve existing tool/blocker/modal/capture-loss and stale-release rules. Never
  reinterpret an in-flight colour/character gesture as Blink after a mode change.
- Split/Right colours and FG/BG masks retain their values but are inactive while
  painting Blink. Exiting Blink restores normal operation without changing those
  values or accepted shape Split/Right semantics. Eyedropper may return to Blink,
  but sampling does not apply/remove blink.

These gestures are proposed editor policy, not verified AAC mouse behavior.

## 6. Rendering, timing and lifecycle

Keep the pinned converter-aligned font face, mapping, palette, 10×20 cells,
glyph masks, half boundaries, positioning and geometric symbol rules unchanged.

Produce visible and hidden artwork phases from the **same captured state**. In
the hidden image, a blinking cell's foreground mask contributes zero; its whole
10×20 physical cell becomes its own opaque BG. Never hide a whole two-cell owner
because one half blinks. Nonblinking cells are pixel-identical in both phases.

Proposed cadence: 500 ms visible, 500 ms hidden, synchronized within each document
window, starting visible on document activation. This is a local 1-second period,
not an AAC, Azure, PTT or PCMan timing claim. Publishing an edit must not restart
the clock and indefinitely prevent blinking during continuous drawing.

Display phase is transient view state: no document mutation, history, dirty-state
change or save at a tick. Prepare phase images once per artwork revision and
switch the displayed phase without full-grid rerasterization every tick. Publish
both images atomically after guarded rendering; a stale/error phase cannot mix
with a newer document. Do not route timer ticks through edit/session commands or
artwork request revisions. Keep overlays, hit testing and previews independent.

Own at most one clock per active window. Suspend while hidden/inactive, resume
visible, and release on replacement, close and disposal. No phase scheduler runs
for documents with no blink flags. Timer failure must not damage editing; retain
a valid visible image and report an animation failure without altering artwork.

Glyph picker/readout/brush previews and PNG remain static **visible-phase** renders.
PNG stays artwork-only, independent of the current display phase. This is the
minimum deterministic continuation of existing PNG behavior, not a new animated
PNG feature or a requirement to test PNG temporal effects.

## 7. ANSI import; deferred blink-specific export contract

Import adds only these SGR effects to the existing supported subset:

- 5 sets blink; 25 clears blink without changing colours/intensity.
- 0, an empty parameter, or empty SGR resets blink together with existing colour
  defaults/intensity. Parameters execute sequentially.
- Snapshot blink with FG/BG when the lead byte arrives. SGR may update current
  attributes while that lead stays pending; trail attributes belong to the right
  half. Reset between bytes must neither discard nor complete the pending pair.
- Do not change physical-row, malformed/control, source-retention, mapping or
  resource-limit contracts. Other unsupported SGR remain unsupported.

**Deferred export requirement, not first-slice work:** walk exact owner bytes in
physical order; insert attribute
transitions between lead/trail when needed. Never decode/reencode imported aliases
to construct output. Blink-on emits 5. A true→false change emits a reset and
reconstructs the destination FG intensity/colour and BG, including other supported
active attributes if the export subset later expands. Do not lose bright FG or
split colours as a side effect. Do not emit 25 as the sole blink-off mechanism.

This is a blink-state/byte-identity guarantee, **not** exact original ANSI-stream
preservation. Retain original source independently. Do not canonicalize away
blink on spaces in editable storage; a future serializer must explicitly define
its whitespace guarantees rather than silently claim arbitrary-cell losslessness.

### Required literal-byte cases

Notation: `ESC` = byte 1B; spaces between tokens are explanatory, not file bytes.
Each case initializes its own attributes. `A4 A4` identifies 中 only under the
tested active profile; assert that lookup before fixture use.

| Input | Expected cell blink flags |
| --- | --- |
| `ESC[0;37;44;5m A4 A4` | true / true |
| `ESC[0;37;44m A4 ESC[5m A4` | false / true |
| `ESC[0;37;44;5m A4 ESC[0;37;44m A4` | true / false |
| `ESC[0;37;44;5m A4 ESC[25m A4` | true / false in our deliberate import contract; AAC reportedly gives true / true |
| `ESC[0;37;44;5m A4 ESC[;37;44m A4` | true / false; leading empty parameter resets |

For example, a valid proposed left-only export is:

```text
1B 5B 30 3B 33 37 3B 34 34 3B 35 6D A4
1B 5B 30 3B 33 37 3B 34 34 6D A4
1B 5B 30 6D 0D 0A
```

Line breaks above format the example; only the final 0D 0A is a file line break.
General dimensions/trailing rows, ANSI file lifecycle, unsupported state,
metadata loss and serialization limits belong to the separate export design.

## 8. Editable project and clipboard compatibility

Proposed `.mb5` strategy: introduce envelope version 2 with required Boolean blink
on every cell. Continue accepting strict v1 with its original exact keys; migrate
to canonical false flags in memory without rewriting the source file or treating
migration alone as an artist edit. Save through the existing explicit save flow
as v2. Old software must reject v2 rather than accept a v1 file and silently erase
blink. Preserve exact profile/rendering/source metadata and existing recovery
blocking; no resource substitution or cross-machine portability change.

Proposed internal clipboard strategy: emit a new version 3 containing blink;
continue accepting strict dense v1 and shaped v2, migrating blink to false and
retaining v1's existing reference normalization. Preserve shaped holes, reference coordinates,
profile identity, bounds and whole-unit validation. A recognized malformed or
unsupported MoeB5ius payload fails explicitly; it must not fall through to plain
text and quietly discard blink. External plain text is still plain text, with
new cells blink false. No ANSI clipboard format or OS trust-boundary expansion.

Strict version-specific validation precedes conversion. No arbitrary-field
acceptance, truthiness coercion, accessor traversal or silent downgrade. Existing
byte/cell/resource caps remain; do not enlarge them merely to fit new metadata.
Save failures and unsupported versions must leave artwork/history/source and
existing files intact under the current I/O contract.

## 9. Validation and completion gates

Implementation plan must name exact tests and commands, resource identities and
ownership before execution. Required coverage:

1. Pure model/import: false defaults, strict Boolean/version validation, literal
   inter-byte cases above, mixed reset/intensity/colour changes, pending-byte and
   unsupported-input atomicity, exact alias/source preservation.
2. Preservation: all operation classes in section 4, both clipboard versions and
   new transport, v1/v2 projects, full-context Undo/Redo, no-op Redo retention,
   untrusted shapes/accessors/unknown versions, failed saves and stale resources.
3. Renderer pixels: whole/left/right blink, different FG/BG per half, bright FG,
   geometric and font glyphs, hidden = exact own BG, unchanged nonblinking pixels.
   Keep our pinned resources, not AAC's probe font/palette.
4. Real production input: Draw set/remove, one-cell targeting, one Undo,
   pointer admission, cancellation/stale publication, blocked chooser, preserved
   Split/Right/colour masks and accepted Eyedropper return/readout/cursor.
5. Clock: deterministic injected-clock unit tests and production headless phase
   changes; no history/dirty changes, no per-tick full renders, no stale callbacks
   after replacement/disposal, no clock for nonblinking art. Timer/RAF callbacks
   and Xvfb pixels are not proof of desktop-compositor visibility.
6. Authentic workflow: read-only original B5-0022 candidate under pinned settings,
   plus existing ordinary/split fixtures; edit, Undo/Redo, save/true close/reopen,
   continue editing, and unchanged static artwork-only PNG regression.
7. Deferred future ANSI gate (not first-slice implementation): byte assertions,
   independent inspection/probe of actual
   exported whole/left/right blink in an identified capable application. Self
   parse/export/reparse alone cannot establish external compatibility. No blanket
   AAC compatibility or PTT/PCMan claim without relevant independent results.
8. User-reported Linux desktop acceptance of visible temporal behavior and the
   proposed gestures, separately from automation; Windows/macOS remain pending.

Relevant existing suites include `test/big5/{import,project,project-io,
project-save-failures,clipboard-codec,clipboard,renderer-glyph-validation,
edit-history,session-colorize,fill-preserve,fill-partial}.test.js` and production
Draw/Line/Rectangle/Ellipse bars, shape Split, Eyedropper, Fill and authentic
workflow fixtures. New dedicated blink/phase tests are required; existing suites
are regression context, not evidence that Blink works.

Run public core, configured aggregate and affected focused Electron checks under
the established `scripts/headless-run.sh` wrapper, software rendering and existing
timeout/resource policy. Do not use the user's desktop for automation, weaken
assertions or silently increase timeouts. Keep full logs/identities locally.

The [shape Split execution record](2026-11-09-shape-split-execution.md) records two
baseline Fill failures in separately run fixtures. Preserve and diagnose their
status explicitly; neither ignore them nor claim an all-tests-green result from
the aggregate alone. No tests have been rerun for this documentation task.

## 10. Review and next gates

- [x] Establish direction and distinguish AAC evidence, original Azure gaps and
  recreation policy.
- [x] Read architectural/research context and inspect current contracts and test
  entry points without product changes.
- [x] Draft this spec and check scope, consistency, ambiguity and evidence labels.
- [x] User approves this narrowed written spec, including gestures, timing,
  v2/v3 storage compatibility and the separate general ANSI-export boundary
  (2026-11-10: “approved.”).
- [x] User approves the companion
  [Draw Blink implementation plan](2026-11-10-draw-blink-implementation.md).
- [x] Confirm execution method/workspace before product edits; do not repeat
  completed spec/plan approval. See the
  [fresh-session handoff](2026-11-10-draw-blink-fresh-session-handoff.md).
- [x] Authorized implementation, automated verification and independent review;
  see the execution ledger for unchanged baseline failures and evidence limits.
- [x] User-reported scoped Linux desktop acceptance (2026-11-10). Track shape Blink and future
  ANSI delivery separately until their own gates are met.

No staging, commits, branch changes or publication are authorized. Architectural
integration/spec ownership stays with Sol; later narrow settled implementation
delegation follows `AGENTS.md` model-resolution and independent-review rules.
