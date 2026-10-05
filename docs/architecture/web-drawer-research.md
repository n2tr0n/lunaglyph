# PTT ANSI Web Drawer — Local Research Intake

Date: 2026-10-05

Status: Static source and visual-reference inspection; not runtime validation,
an encoding profile, or an approved implementation design.

## Summary and project role

The user supplied material reported to come from
[PTT ANSI共繪](https://ansi.azurewebsites.net/): three JavaScript files and five
character-picker screenshots. The collection provides useful evidence for an
artist-oriented picker, explicit cell placement, and independent foreground and
background colours on each glyph half. It is **not a complete application snapshot**
and does not establish the drawer's complete repertoire or Big5 byte semantics.

Use this report alongside [converter research](converter-research.md) when designing
the [narrow PNG-first integration proof](../superpowers/plans/2026-10-04-png-first-handoff.md).
The subsequent [AAC data intake](aac-data-research.md) supplies machine-readable
symbol/mapping candidates for further checks; it does not verify screenshot identities.
The converter remains the initial visual comparison target. The drawer is an
additional character/workflow reference, not a replacement baseline or proof of
PTT/PCMan fidelity. The [living specification](project-spec.md) retains authority
over project scope and acceptance gates.

## Scope, provenance, and evidence

All supplied files were inspected: the JS in full, the PNGs visually. Eight original
files were inventoried and hashed locally before analysis; final preservation checks
are recorded in the local ledger. No downloaded JS was executed, dependencies
installed, external material fetched, or browser/reference-client comparison run.

Origin and acquisition by another AI are user-reported. Exact download URLs/date,
upstream revision, capture method, OS/browser/font/zoom, and completeness are unknown.
No separate AI report, licenses, README, source maps, character tables, palette XML,
font files, or delegated application/server code were supplied. File names alone
do not authenticate the source or establish the site's current behavior.

Evidence labels used below:

- **Source:** what the supplied code expresses, not proof that it works in a browser.
- **Visual:** what the supplied screenshots show, not verified code points or bytes.
- **User-reported:** origin and intended coverage, not independently checked.
- **Recommendation:** a candidate for future design/tests, not a settled rule.

### Local evidence index

Paths below are relative to `.local-corpus/ansi.azurewebsites.net intake/`.
Source citations refer to the supplied files' 1-based line numbers, not upstream
versioned source locations. Local hashes pin the inspected copies.

| ID | Local path | Inspected material |
| --- | --- | --- |
| WD-001 | `character image refs/1.png` | Blocks, frames, punctuation, lines, symbols |
| WD-002 | `character image refs/2.png` | Symbols, brackets, mathematics, kana |
| WD-003 | `character image refs/3.png` | Latin, Greek, Zhuyin, Cyrillic, circled capitals |
| WD-004 | `character image refs/4.png` | Decorated letters and number families |
| WD-005 | `character image refs/5.png` | Dotted numbers and parenthesized Chinese numerals |
| WD-006 | `site code/App.razor.js` | Colour lookup, brush state, rendering, cache, file/image helpers |
| WD-007 | `site code/ChatSection.razor.js` | Chat auto-scroll helper only |
| WD-008 | `site code/DrawingCanvas.razor.js` | Canvas creation, clipping, pointer tools and drawing payload |

`analysis/manifest.json` stores sizes, original SHA-256 hashes, PNG dimensions,
and unknown source/rights fields. `analysis/provenance.md` and `analysis/notes.md`
store detailed evidence and execution decisions. All are ignored and local-only.
Repository clones do **not** include these materials; another machine needs a
separate, permitted copy. The findings here remain usable without those files,
but source reinspection requires the local collection.

## Character repertoire and picker

**Visual:** the screenshots organize choices into practical categories rather than
a single enormous character grid. These include:

- Filled block-height/width progressions and four diagonal triangle orientations.
- Single-line, double-line, and mixed frame joints; straight/curved fragments.
- Punctuation, arrows, geometric symbols, mathematical symbols, brackets and units.
- Kana, Latin, Greek, Zhuyin and Cyrillic families.
- Circled/parenthesized letters; fullwidth-labelled, Roman, Chinese, circled,
  filled-circle, parenthesized and dotted number families.

WD-001 also shows a “select then automatically close” toggle in the Off state.
WD-002 overlaps the preceding symbols section: screenshots are not independent
inventories and their button counts must not simply be added.

**Limits:** a glyph image is not a character identifier. Look-alike Latin/Greek/
Cyrillic letters, fullwidth forms, compatibility symbols and composite-looking
number glyphs cannot be assigned exact Unicode values or Big5 bytes safely from
appearance alone. No machine-readable palette table or picker implementation is
in the upload. Each visual family above therefore has **unverified encoded identity
and occupancy**. There is no verified screenshot-to-source character mapping.

The source exposes `changeGlyph(c, g)` and stores the supplied character and width
parameter, but does not derive them from a byte mapping (WD-006:276–300). Thus:

1. The visible palette is not necessarily all accepted text input.
2. The collection does not verify “all supported characters.”
3. A supported width parameter is not proof of Big5 representability.

**Recommendation:** use these categories to guide an art-focused picker, starting
with blocks, triangles and frames actually needed by the selected corpus. Verify
individual character IDs, byte profile and geometry before adopting them. Do not
turn this into a requirement to implement the drawer's entire repertoire.

## Rendering geometry and fonts

**Source:** brush state declares 10-pixel cell width and 20-pixel row height
(WD-006:276–282). Bulk initialization places cell backgrounds at multiples of
10×20, with 50 columns and 25 rows per chunk (WD-006:516–570). The source declares
a 10×10 chunk arrangement (WD-006:133–136); this is a large shared drawing surface,
not evidence of an 80-column terminal. Pointer coordinates likewise divide by
declared cell dimensions (WD-008:349–360, 378–394).

Canvas creation uses a caller-supplied font size, bottom text baseline, and a font
fallback list beginning with 細明體, then LXGW WenKai Mono TC, Noto Sans Mono and
generic monospace (WD-008:79–121). Image smoothing is disabled, but this does not
make text rasterization deterministic or prove which font actually rendered.
Canvas initialization callers and exact font assets are absent.

**Recommendation:** retain explicit grid-owned placement as a useful principle.
Do not adopt this font list or assume matching numeric geometry gives matching
glyphs. The converter uses UMing and also draws some shapes geometrically;
drawer source instead shows `fillText` in the inspected glyph paths. Actual
placement, baseline, fallback and block coverage need controlled comparisons.

## Split-colour representation and rendering

**Source:** a drawing request contains a character, cell position, and four colour
values/types: two background and two foreground inputs (WD-008:378–400). The brush
preview renders the character twice, then copies the right half of the second
render over the first (WD-006:287–323). This demonstrates independent left/right
foreground **and background** controls, not merely two foreground colours.

Cached/received cell data uses fields `c`, `x`, `y`, `b`, `f`, and `i`
(WD-006:471–515). Rendering distinguishes:

- `i === 0`: direct text drawing at that cell.
- `i === 1`: the left glyph half.
- Other `i` values: the right glyph half in these rendering branches.

Bulk initialization combines alternating-stripe clipping with a one-cell offset
for right halves (WD-006:535–568; WD-008:155–165). Stripe width is derived from
half the caller-supplied font size; alignment with the 10-pixel cell columns is
not established without the missing initialization calls. Live updates rasterize to an
offscreen 20×20 area and crop the appropriate 10×20 half (WD-006:589–615).
These are two distinct paths; their equivalence at chunk/row edges is untested.
The direct-text branch does not use that half-crop mechanism, so glyph overhang
and fallback behavior also need checking.

**Limits:** `i` is a rendering discriminator here, not a validated Big5 lead/trail
state or editor integrity contract. No original byte fields or coordinated ANSI/
DBCS parser are shown. Server/application logic producing these cells is absent.
The renderer does not establish deletion, partial overwrite, boundary, or
malformed-input semantics.

**Recommendation:** include independent per-half backgrounds as well as foregrounds
in the narrow proof's design and tests. Compare this drawer mechanism with the
converter's pending-byte/SGR clipping mechanism, but do not copy its record shape
as MoeB5ius's model. Our model must additionally preserve encoded identities and
agreed edit invariants.

## Colours and artist workflow

**Source:** colour lookup synchronously loads `/colors.xml`, reading groups for
16-colour backgrounds, 16-colour foregrounds, and 256 colours; unknown keys fall
back to black (WD-006:6–33). That XML is missing, so exact palette entries,
brightness behavior and colour-type meanings cannot be recovered. The drawer
cannot be described as traditional-16-colour-only from this code.

Pointer handlers expose stamping, erasing, rectangle messages, grid-snapped
selection for an application `CopyAnsi` call, and reference-image manipulation
(WD-008:222–348). Stamping/erasing send SignalR requests and depend on a connected
hub; they are not self-contained local document operations (WD-008:378–415).
Pan/zoom, brush preview, reference-image opacity/resize and separate overlay canvases
are useful workflow ideas (WD-006:88–275, 301–323, 382–408, 628–671;
WD-008:166–178, 416–433).

No undo/redo implementation, IME composition path, representability check, or
complete ordinary text-editing flow was found in these three files. This means
**not evidenced by this upload**, not necessarily absent from the live application.
Collaboration/chat remain deferred for MoeB5ius; WD-007 contributes no encoding or
rendering evidence.

## Storage, ANSI output, and PNG output

**Source:** IndexedDB `ADTDB` stores per-position records and a timestamp option;
bulk data comes from SignalR and is replayed into chunk canvases
(WD-006:61–87, 418–570). This establishes a browser cache path, not a portable,
lossless editable project format. The shown records lack declared byte identity,
mapping/font/geometry version metadata, and original ANSI/control history.
Upgrade code clears existing stores (WD-006:423–437), another reason not to treat
this as our preservation design.

The `.ans` save helper selects a destination and writes caller-provided content
(WD-006:572–588). `CopyAnsi` delegates to an absent application method
(WD-008:303–306). No inspected serializer establishes actual Big5 byte output,
inter-byte SGR construction, or exact/semantic round-trip guarantees.

The PNG helper encodes **the display canvas**, not the whole document at native
geometry (WD-006:617–627). That canvas is composed from transformed chunks and can
include a visible reference image and FPS overlay (WD-006:382–408). Grid, cursor,
selection and rectangle-message overlays use separate canvases and are not
included by this helper. This suggests a viewport export path; it is not proof of
clean, full-document PNG output or verified browser export behavior.

**Recommendation:** reuse the idea of a shared glyph-rendering path, not the
viewport-export policy. MoeB5ius needs explicit artwork-only PNG output and
editable save/reopen preserving the rendering configuration and byte/split state.
Add future tests distinguishing document content from zoom/pan/reference/UI layers.

## Comparison with the converter baseline

| Aspect | Drawer upload evidence | Converter research evidence | Consequence |
| --- | --- | --- | --- |
| Placement | Explicit 10×20 cell coordinates; width parameter supplied separately | Default half/full advance 10/20 and row advance 20 | Similar numbers, not validated equal geometry |
| Glyphs | Browser font fallbacks and text drawing | UMing plus selected geometric symbol drawing | Shape/font differences must be measured |
| Split colours | Per-cell half discriminator and four brush colour inputs | Pending encoded byte across SGR; clipped redraw with saved attributes | Related visual techniques, different interpretation paths |
| Mapping | No byte codec/table supplied | Big5-UAO conversion with documented replacement limitations | Drawer cannot resolve CP950/UAO choices |
| Palette | Missing XML; 16 and 256 colour lookup branches | Eight normal/eight bright entries | Exact agreement not established |
| PNG | Display canvas at current view, potentially reference/FPS layers | Document rendering with configured geometry | Do not inherit screenshot-style export |
| Preservation | Browser cell cache; delegated ANSI content generation | Original converter is not lossless storage | Neither selects our editable format |

These are source-level comparisons, not pixel comparisons or runtime claims.

## Recommended next use and open evidence tasks

1. **Character identity task (Joint):** obtain a permitted machine-readable picker
   table or inspect selected entries with the user. Validate useful blocks,
   triangles and frames against the chosen byte profile and corpus. Completion:
   explicit character IDs, encoded identities, widths and appearance examples.
2. **Rendering probe (Joint):** compare a small agreed glyph set with ordinary and
   split foreground/background attributes under named fonts/configurations.
   Completion: documented placement/shape results and drawer/converter differences.
   Browser execution or additional acquisition requires its own approved probe.
3. **Milestone design (Agent/User review):** carry the four-colour control insight
   and artwork-versus-viewport export distinction into the narrow proof. Test
   edit/undo/redo, editable reopen and PNG/display agreement using our own core.
   This report does not approve interfaces or settle a project file format.
4. **Provenance/rights follow-up (Joint):** exact download URLs/date/method, screenshot
   capture/font settings and licenses, if available. Completion: component-specific
   evidence adequate for the intended use. No asset bundling until rights review.

Do not block the PNG-first proof on obtaining the whole drawer, its server, or real
BBS client access. Missing evidence limits claims; it does not erase the useful
workflow findings already available.

## Rights and reuse boundary

No license or ownership evidence was supplied for the JS or screenshots. Named
fonts need independent rights checks; names in a fallback list grant no rights
to font files or derived atlases. Downloadability and AI-assisted collection do
not establish redistribution permission. All supplied originals, hashes and
working notes remain local-only; this report contains independently written
observations, not copied source/assets. No drawer code/font/image is vendored,
and no production behavior was changed by this research.
