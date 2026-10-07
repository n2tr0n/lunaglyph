# PNG-first Narrow Moebius Integration Design

Date: 2026-10-05

Status: Written design approved by the user on 2026-10-05.
The separately reviewed implementation plan is approved for native execution.

## 1. Intent and authority

Demonstrate a small artist-facing Big5 editing loop in the existing Moebius
workspace: display ordinary and split-colour artwork, place/replace a supported
character, edit foreground/background and split colours, undo/redo, save/reopen
editable work, continue editing, and export PNG through the editor rendering path.

The converter is the initial visual comparison target, not a BBS authority.
PTT/PCMan compatibility, faithful ANSI export, full tool migration, IME,
collaboration, clipboard, and public-release packaging are outside this experiment.

The living project specification owns scope and acceptance gates. Research reports
are evidence, not approved universal mappings or historical terminal rules.
Earlier BBS-first and storage-deferral proposals in big5-design.md are superseded
by its direction note and the living specification.

The user approved the integration direction, edit limits, proposed working baseline,
and storage/failure policy, then approved this written design and the implementation
plan. Native execution in the existing checkout is authorized; commits remain
user-managed.

## 2. Reassessed repository and evidence

Read-only assessment began at commit 5697e00 with a clean working tree. The latest
merged changes were research documentation, not a Big5 implementation. No application
test suite was found; package.json has no test script. Later in this conversation,
README.md was updated, checked, and left unstaged to record generator provenance.
Preserve that change and reassess Git status before any subsequent repository work.

Inspected integration surfaces include:

- app/document/doc.js: document creation/open, cell mutation, history, rendering,
  storage and export entry points.
- app/libtextmode/libtextmode.js and font.js: 256-glyph bitmap assumptions,
  split canvas collections, incremental drawing and PNG export.
- app/libtextmode/ansi.js: SBCS tokenization, attributes and one-cell advancement.
- app/document/input/keyboard.js and mouse.js: CP437 input, shortcuts, hit testing,
  half-block sampling and tool events.
- app/document/tools/cursor.js and select.js: character input, selections, raw
  shifts, clipboard and tool activation.
- app/document/ui/ui.js and canvas.js: viewport, preview, zoom, geometry and tools.
- app/controller.js, moebius.js and window.js: eager tool loading, save/close,
  backup, window/file identity and IPC lifecycle.

Critical findings:

1. Legacy change_data replaces one cell with code/fg/bg. Legacy undo restores only
   those fields. Neither can own Big5 state.
2. Keyboard text goes through CP437. Experimental input must bypass it.
3. Tools load eagerly. Hiding controls alone does not prevent mutation.
4. The controller does not await saving before closing. The experimental lifecycle
   must explicitly await and handle success, failure and cancellation.
5. Existing artwork canvas collections provide useful display/export infrastructure,
   but their font, palette, blink and iCE assumptions are not Big5 contracts.

Supplementary evidence materially informs the design:

- Web-drawer research supports independent left/right foreground AND background
  controls, fixed placement, and excluding viewport/UI layers from PNG output.
- AAC primary decoding agrees with prior Ruby UAO observations on all 393 corpus
  pairs; symbol declarations, encoding tables and aliases remain conflicting.
- FileFormat.Info is not a drop-in corpus profile: its grid differs on 38 recorded
  UAO identities and lacks 29. Its displayed grid is not a terminal occupancy grid.
- The user confirms that supplied PNGs came from the local sibling project
  ../big5-ansiart-png-converter/. Exact historical options/font identities remain
  unverified; the location alone does not prove per-image configuration.
- The user authorizes use of supplied materials for this experiment. Keep artwork,
  full supplied tables, fonts and derived restricted assets local. This authorization
  is not a blanket redistribution decision.

Do not repeat completed intake, acquisition or bulk mapping analysis.

## 3. Integration choice and viability boundary

Use a guarded experimental Big5 session in the existing Moebius workspace.
The session owns a separately testable core, complete transaction history, renderer
and project I/O. A narrow adapter connects these to viewport/preview, window/menu
presentation, dirty state and file lifecycle.

Choose the backend before activation. Legacy tools must not consume experimental
records as code/fg/bg blocks. Use an allowlist of supported session commands and
central rejection of legacy mutation/serialization entry points. Toolbar disabling
is a usability measure, not the integrity boundary.

Alternatives considered:

- A dedicated experimental window/controller improves isolation but risks duplicating
  the workspace and proving a side application rather than the intended fork.
- Extending legacy blocks and migrating tools immediately broadens scope and retains
  destructive SBCS assumptions in history, shifts, rendering and serialization.

If safe integration requires encoding checks dispersed across individual tools,
stop and review a dedicated-controller alternative with the user. Do not expand
the experiment through accumulated workarounds.

## 4. Core responsibilities and data flow

Keep encoding/profile lookup, ANSI/DBCS interpretation, document operations,
transaction history and project validation testable without Electron or DOM globals.
Rendering consumes validated state and an explicit rasterization configuration;
its platform-dependent canvas implementation is tested separately.

Import bytes + declared profile -> validated candidate document -> prepared renderer
-> activated session. A UI command -> validated atomic operation -> transaction
-> updated state -> invalidated artwork region -> display/preview and dirty state.
Project reopen restores saved editable state; it does not reconstruct edits by
reparsing the retained original ANSI.

The implementation plan will name concrete modules and interfaces around these
responsibilities. It must not scatter Big5 exceptions across upstream tools.

## 5. Model and invariants

Use a fixed terminal-cell grid with explicit unit ownership and per-cell attributes.

- A supported ASCII unit owns one cell and retains its exact byte.
- A supported Big5 unit owns two adjacent cells in the same row and retains its
  exact byte pair. The second cell has explicit ownership, not independent content.
- Each occupied cell retains its own foreground/background.
- Unicode is mapping metadata; bytes plus profile retain encoded identity.
- All cells have defined content/appearance. Space cells are explicit one-cell
  ASCII space units, including any painted background.
- Units cannot overlap, leave orphan continuations or cross row boundaries.
- Operations expose read-only state and perform validated atomic changes; external
  tools cannot mutate backing records directly.
- Imported source bytes are immutable and separate from the edited grid.

A flowing Unicode character list would make terminal addressing indirect. A raw
byte-cell model with continually reconstructed pairing would support more historical
partial overwrites, but introduces ambiguity unnecessary for this proof.
This model makes no claim to cover every later BBS effect.

## 6. Supported editing and input

The experiment supports four operation families:

1. Place a supported one/two-cell unit into consecutive ASCII space cells.
2. Replace an existing unit with a supported unit of the same cell width.
3. Set whole-unit foreground and/or background.
4. Set left/right foreground and/or background independently for two-cell units.

Placement uses selected brush attributes, deliberately replacing the attributes of
the destination spaces. Same-width replacement preserves existing cell attributes,
including splits; colour changes are separate explicit operations.

Clicking either occupied half selects the owner unit for character replacement.
The clicked half remains available as the target for deliberate split adjustments.
Navigation/hit testing is defined by the cell grid, not browser text advance.

Reject out-of-bounds, row-crossing, unsupported-character, occupied-neighbour and
cross-width operations without mutation. Do not wrap, clear neighbours, normalize
bytes or substitute another character to make an operation succeed.

Use a ten-character picker for stamping and replacement; no IME implementation is
required. Linked fg/bg controls are the default, with an explicit split toggle
exposing left fg/bg and right fg/bg. Showing/linking controls alone does not modify
the selected character; committing a linked colour change applies it to both cells.

Disable insert/delete, raw shifts, selection/move/copy/paste, CP437 function-key
stamping, half-block drawing, mirror, shape tools, fill and legacy sampling.
Only approved navigation, picker/colour actions, undo/redo, project lifecycle,
viewport/preview/zoom and PNG export are allowed in this session.

## 7. Mapping and repertoire

Use a versioned converter-aligned subset: printable ASCII, pairs required by the
two authentic fixtures, and ten verified drawing-useful picker choices from the
supplied HTML examples. The user delegates the ten-character selection to the agent.

Before exposing entries, select ten present HTML identities emphasizing blocks,
triangles and frames, then verify byte identities, profile decoding, two-cell
occupancy and renderer support. Record the exact ten in the implementation plan
for review. HTML appearance alone does not establish identity or width.

The narrow input path uses explicit byte-bearing picker entries, not a general
Unicode encoder. Equal Unicode values do not merge byte aliases. Do not invert a
decoder table into a preferred encoder, adopt the FileFormat.Info list as the
decoder, or assume a UAO filename defines the converter's mappings.

Use existing recorded Ruby UAO/AAC comparison evidence to validate candidates;
resolve disagreement explicitly. Exclude unresolved AAC numeral declarations and
CP437 look-alikes. Mapping-disagreement and alias cases test preservation/rejection,
not automatic expansion of the editable repertoire.

No full third-party table is bundled by assumption. Local profile inputs are
fingerprinted and versioned; a redistributable mapping source remains a separate
asset/provenance gate before shipping those assets.

## 8. Import and provisional split interpretation

Use a coordinated byte/ANSI interpreter, not the legacy SBCS parser or copied
converter parser. Supported SGR is reset (0, including empty parameters), foreground
brightness (1), normal foreground (30-37) and background (40-47). Unknown parameters
or sequences are unsupported, not silently ignored.

For a pending lead byte, retain the attributes present when the lead was read.
Supported intervening SGR changes current attributes while preserving the lead.
A valid supported trail completes the pair: left attributes derive from the lead,
right attributes from the trail. Test repeated intervening SGR against converter
behavior before claiming agreement; a disagreement blocks the affected acceptance
case and requires review rather than an undocumented rule change.

CRLF and LF delimit physical rows for this explicit visual profile. This is not a
claim of general terminal carriage-return behavior. Reject standalone CR, unsupported
controls, incomplete escapes, malformed/unmapped pairs and over-width rows for
editable import. A unit ending exactly at the row boundary does not implicitly
add another row; physical line delimiters govern row advance.

Original files stay untouched. A rejected import reports byte offsets and reasons
and leaves the active session unchanged. Successful projects retain the complete
source stream separately, including controls; character-byte retention is not
misrepresented as exact preservation of a regenerated ANSI stream.

## 9. Rendering configuration

The proposed local baseline is:

- 80 columns for selected fixtures; 10x20 pixels per cell and 20x20 per Big5 unit.
- Stored row count, with a 23-row minimum for this converter-aligned import profile.
  Preserve physical row delimiters, including trailing blank rows. Do not silently
  adopt Moebius's 25-row minimum, terminal wrapping or converter clipping.
- Exact converter RGB palette entries, with brightness affecting foreground.
  Do not reuse upstream six-bit EGA/VGA conversion or infer colour identity by name.
- Normal backgrounds only in this narrow profile; no blink, iCE, 256-colour or RGB
  input interpretation.
- A pinned user-installed UMing font file/collection face; no silent fallback.
- Explicit size, baseline/offset and geometric-symbol rules, versioned with the
  rendering profile and measured against the comparison images.

Rasterize supported glyphs into fixed unit-sized rectangles and composite independently
coloured halves, including backgrounds. Clip overhang to the owned rectangle.
Cache keys include byte/profile identity, font identity and geometry. Glyph metrics
never determine placement or occupancy. No speculative full-repertoire atlas.

Independently implement and test the selected converter geometric block/triangle
rules needed by the fixtures/picker; do not assume font outlines reproduce them.
Noto and other fonts are separate comparisons, not equivalent fallbacks.

Display, preview and full-document PNG share the artwork rendering path. Export
uses the current document revision at native geometry and waits for rendering to
finish. It excludes cursor, guides, selection, reference images, zoom and preview
transforms. Export does not mark the editable project saved.

Baseline validation records font fingerprint/face, renderer/runtime versions,
geometry, palette RGB values and placement rules. Historical PNG generation options
remain unverified. Measure structural and glyph differences rather than promising
pixel equality or weakening tolerances to conceal errors.

## 10. Transactions, dirty state and history

Each committed edit creates complete before/after state for every affected cell,
including ownership, exact bytes and attributes. Capture selection/cursor state
where needed for the supported interaction. Undo/redo restores complete operations,
never only code/fg/bg.

Failed and no-op operations do not create history or dirty the document. A new edit
clears redo. Track the saved document-state identity, so undo to the saved state
can clear dirty status. History is not persisted; reopened documents start with an
empty history and can create fresh edits/undo normally.

Reuse Moebius's undo/redo command and menu presentation, not its SBCS history payloads.

## 11. Editable project storage and lifecycle

Use a versioned JSON experimental project format, distinct from ANSI and XBin.
Store dimensions, complete units/ownership, bytes, cell attributes, profile IDs and
fingerprints, palette RGBs, geometry, font file/face identity and geometric-rendering
configuration, plus original source bytes and import provenance/diagnostics.
Binary source content has an explicit base64 representation and integrity check.
Do not embed font assets or the undo stack.

On load, validate schema version, bounded dimensions/file size, record completeness,
ownership, legal attributes/bytes and compatibility with the declared profiles.
Conflicting stored Unicode metadata must not override the declared byte mapping.
Reject malformed or unsupported-version projects without replacing current work.

Resolve required local profiles and font by fingerprint/face, not family name alone.
Missing/mismatched resources leave the project data retained with an explicit
blocked-render/edit/export state; do not substitute resources or overwrite the
project. Resource resolution can then enable the normal session.

Imported source path and editable project path are distinct. Import has no implicit
save target. Save As only accepts the project format and commits the new path after
success; it cannot overwrite the imported source. The exact extension and resource
limits are explicit implementation-plan decisions, reviewed before building.

Save a validated revision snapshot to a temporary sibling file, then atomically
replace the destination. Failed writes leave the prior destination and dirty state
intact. Only the successfully saved revision becomes the clean checkpoint; edits
made during an asynchronous save remain dirty.

Save-on-close awaits success. Failure or cancellation leaves the window open.
Open/revert prepare and validate a replacement before activation and respect unsaved
work. Disable legacy backup, duplicate, sharing, alternate serializers and exports
unless explicitly adapted; this experiment does not implement those adaptations.

## 12. Fixtures and acceptance

Recommended authentic fixtures remain B5-0021/B5-0052 (ordinary portrait/prose) and
B5-0012/B5-0043 (dense greyscale split-colour tiling). Existing local records show
70 and eight distinct pairs respectively, no interbyte SGR in the former and 546
interbyte candidates in the latter. Both paired PNGs are available at 800x460.
These are inventory observations, not a completed rendering pass.

Add an original synthetic panel with distinct left/right foregrounds and backgrounds,
verified block/triangle/frame cases, printable ASCII and a supported Han unit.
Synthetic probes supplement authentic artwork; they do not replace it. Private
fixture-dependent tests report missing local materials explicitly, never a false
pass. Public synthetic tests must not include copied artwork/fonts/tables.

Acceptance gates:

1. Authentic import has explicit expected layout, dimensions, identities and
   attributes, with documented comparisons for both unchanged examples.
2. Operations preserve ownership and neighbouring state; unsupported placements,
   replacements and colour values reject atomically.
3. Byte aliases survive colour editing, history and project restoration. Profile
   conflicts and unsupported characters have explicit diagnostics.
4. Both foreground/background halves render and edit independently. Whole-unit
   colour changes are deliberate; replacement preserves split state.
5. Edit -> undo -> redo restores complete state. No-op/failure creates no history;
   redo branching and dirty checkpoints work correctly.
6. Save -> close -> reopen restores all editable/profile/source state. Continue
   editing and undo successfully with a fresh history.
7. Exported PNG decoded pixels equal a clean full-document editor artwork render
   of the same revision. Viewport/UI layers and stale render revisions are excluded.
8. Save failure/cancellation, corrupt projects, missing/mismatched resources and
   unsupported imports cannot lose current work or silently rewrite originals.
9. Menu, keyboard, pointer, IPC and backup routes cannot invoke SBCS mutation or
   serialization on the Big5 session; legacy-session smoke tests remain separate.
10. Cell placement, dimensions, palette and split boundaries have exact structural
    checks. Rasterization tolerances are measured, justified and reviewed; they
    cannot excuse shifted cells, incorrect colours or half alignment.

A converter-baseline claim requires the measured comparison gates to pass. If
unknown historical settings prevent sufficient agreement, report differences and
review the baseline; do not claim BBS compatibility or silently switch fonts.

## 13. Review and implementation handoff

This is one narrow integration experiment, not the artist-ready milestone.
Concrete object shapes, extension names and module APIs are not inherited from
illustrative research. The implementation plan must specify them consistently with
this design, select and verify the ten picker identities, define resource bounds,
and organize test-first core, renderer and UI/lifecycle work with explicit stop gates.

After written-design approval, write and review the implementation plan and choose
execution method. No staging, commits or pushes without specific user authorization.
Do not install dependencies, build product code or modify repository files in Plan
mode. This temporary draft must move under docs/superpowers/plans/ when repository
edits are permitted; do not retain an authoritative external copy afterward.

## Evidence references

Repository-relative references:

- AGENTS.md and README.md
- docs/architecture/project-spec.md
- docs/architecture/big5-design.md
- docs/architecture/test-corpus.md
- docs/architecture/converter-research.md
- docs/architecture/web-drawer-research.md
- docs/architecture/aac-data-research.md
- docs/architecture/fileformat-big5-research.md
- docs/superpowers/plans/2026-10-04-png-first-handoff.md

No application tests, rendering comparisons or BBS validation were performed while
preparing this design. Prior research/helper results are not implementation evidence.
