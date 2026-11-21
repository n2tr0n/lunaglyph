# Visible-colour Fill — proposed Big5 design

**Current disposition (2026-10-30): user accepted Fill and said it is done for now.**
The implemented colour-preserving/skip-capable scope is closed; see the
[acceptance record](2026-10-30-fill-colour-preservation-checkpoint.md). Historical
pending checkpoints or broader controls below are not active implementation
instructions or claims that unimplemented features exist. Deferred enhancements,
platform/BBS validation and release approval remain separate.

**Latest user-approved correction (2026-10-30, supersedes destructive partial rules):**
manual issue1 covers A08/A09/A12/A13. Change only the connected original-source-
colour fragments of a partial block, preserving other visible colours. Prefer
attribute-only changes with original bytes/shape. If the selected edits cannot be
represented exactly, skip every selected write to that whole glyph and continue
other eligible work from the original region. Do not flatten it merely to force
a bright BG. An existing full-block representation is allowed only when both
desired physical halves are uniform, with independent FG colours preserving all
unselected pixels and original unused BGs. Only an exactly all-destination-colour
result may join the existing cross-boundary space matching. No new opposite-mask,
font, geometry or model rule is introduced. Hidden-unit protection, ordinary-space
matching, skips/no-ops and guarded atomic publication remain. See the
[colour-preservation checkpoint](2026-10-30-fill-colour-preservation-checkpoint.md).

**Latest approved eligibility correction (2026-10-29, overrides hidden-glyph clauses):**
genuine one-byte ASCII spaces match the source BG regardless of their unused FG,
including FG=BG. Non-space units are protected when every occupied physical cell
has FG equal to its own BG, for all valid equality colours0–7. This includes text,
aliases, full blocks, all14 partial blocks, and differently coloured flat halves.
They contribute no surface nodes, cannot bridge regions or serve as pairing
helpers, and are not counted as skipped work. Unsupported text/lines/frames remain
barriers whether visible or hidden. Mixed supported blocks with a contrasting
half keep existing traversal/whole-partial replacement. No per-half protection
or provenance exception is introduced. See the approved
[space-identity plan](2026-10-29-fill-space-identity-implementation.md).
Safe partial-fill/atomic publication and prior resource limits remain unchanged.

**Latest approved policy (2026-10-29, takes precedence over refusal clauses):**
after reproducing refusal in the user's exact `visible-fill-demo2.mb5`, the user
approved filling every safely representable part and leaving impossible cells
unchanged. For bright destinations, maximize selected-cell coverage, then minimize
blank helper cells and lexicographically tie-break pair starts. Selected whole
partials still require both physical cells; original connectivity and protected
glyph rules remain. Skip a hidden nonspace cell's entire write rather than reveal
its glyph by changing FG without its impossible bright BG. Report `FILL_SKIPPED`
with skipped physical-cell count; do not label a successful partial fill a refusal.
If nothing changes, retain history/Redo/checkpoint and report the unchanged result.
The final changed candidate still renders and commits atomically, with no feedback
publication on render/stale-input failure. Missing required resources still fail
closed. This does not add bright backgrounds, iCE, or arbitrary glyph replacement.

**Approved follow-up (2026-10-29):** bright conversion may re-pair selected spaces
and both cells of partial blocks already selected for whole-glyph replacement,
across their old character boundaries. This fixes odd-column placement refusal.
No row crossing or newly discovered connectivity; both old partial cells must be
covered. Preserve each physical cell's unused BG and unselected blank helper's
visible colour, and normalize cursor/selection owners. Exact Undo restores the
pre-conversion document and context. Text, unselected/unsupported glyphs and
existing full-block aliases remain protected from re-pairing. Normal-colour
conversion retains its existing ownership. This overrides earlier same-owner
partial replacement and ASCII-space-only matching restrictions below.

**Superseding user-approved rule (2026-10-29):** a changed Fill touching any
original visible fragment of `▁ ▂ ▃ ▄ ▅ ▆ ▇ ▏ ▎ ▍ ▌ ▋ ▊ ▉` replaces
the entire two-cell character with exact-profile `█`, both foregrounds set to
the destination, retaining hidden backgrounds. Its other colour is intentionally
overwritten. This is a simpler, more destructive Big5 adaptation, not exact
Moebius half-block behavior. Same-source-colour clicks remain no-ops. Connectivity
uses original artwork only. `▔ ▕`, visible ordinary text/lines/frames/triangles
remain barriers; existing hidden-nonblock behavior is unchanged. See the
[implementation revision](2026-10-28-visible-colour-fill-implementation.md).
This overrides older partial-preservation/refusal clauses here and in the
bright-space amendment. Isolated bright spaces still need legal blank partners.

Status: **Design approved by the user on 2026-10-28 (“your plan is approved, proceed”); subsequently narrowed by explicitly deferring Alt colour sampling. User then approved Sol-led plan execution on the current branch. Core and narrow production proof implemented; early artist checkpoint pending before completing controls/integration. No full-feature acceptance claimed.**

**Bright-colour amendment/Task2a approved and implemented to proof checkpoint:** the user challenged blanket refusal
for bright fills, noting Moebius works without iCE. They approved developing the
replacement-aware direction. See the [written conversion amendment](2026-10-28-bright-fill-conversion-design.md),
which narrowly relaxes byte/ownership preservation for exact ASCII-space
to Big5 full-block conversion. The original rules below describe the implemented
prototype, not the final resolution of that feedback. The user approved the written
amendment and Task2a; conversion code/proof are now verified, with updated early
artist feedback pending before remaining controls and final integration.

Date: 2026-10-28. Current inspected branch `p5.1.a`, HEAD `984beda`.
The existing uncommitted Escape-chooser backlog entry is preserved.

## 1. Intent and decision status

The user wants Fill to behave like Moebius for drawing. They specifically confirmed
that connected visible green produced by green spaces and a green solid block
must form one fillable region, and pointed out existing two-cell Big5 vertical
block glyphs. These are requirements, not merely implementation suggestions.

Moebius is a workflow reference, not authority for Big5 byte identities or geometry.
The accepted P4c spaces/invisible-only Fill is the existing baseline; this proposal
deliberately supersedes that eligibility rule only after approval. Earlier P5.1
hover-readout work explicitly left Fill semantics unchanged; this is the separate
behavior change, not a retroactive extension of that UI approval.

The user authorized preparing this design, including concrete examples and explicit
handling of the current eight-background-colour limit, then approved the design
after its summary and the distinction between 16-colour backgrounds and iCE semantics.
The following choices are **approved design direction**, not implemented behavior:

- Attribute-region traversal for supported block geometry, with exact byte retention.
- Independent filling of visible left/right split-colour portions.
- Left/right/Ctrl/Shift mouse/colour conventions below. The user subsequently
  deferred temporary Alt colour sampling; it is not part of this slice.
- A first block whitelist, ordinary-text barriers and bright-destination policy.

The **Escape colour/attribute chooser is separate final-polish work**. It is not
part of this design or a prerequisite for completing the bucket behavior.

## 2. Inspected evidence

Required project context read: living specification, architecture research,
PNG-first handoff, corpus intake and converter research. Relevant supplementary
context: AAC data research, web-drawer research, P5.1 workflow, P4c Fill execution
and current artist workflow. Research observations do not become encoding/BBS rules.

| Evidence | What it establishes |
| --- | --- |
| `app/document/tools/fill.js`; sibling `/home/me/repo/moebius/app/document/tools/fill.js` | Retained and sibling Fill source are byte-identical, SHA-256 `13236ada7ef929ebc397855b4f9669fcec0f69e59cf8fe81f6f62befd095bf2a`. Left FG, right BG, Shift black; half-row traversal; special vertical-edge handling. Not a claim about latest upstream. |
| `app/document/doc.js:805–879` | Legacy block classification and rewriting to CP437 block codes; unsafe to transplant as Big5 editing rules. |
| `app/document/input/mouse.js:42–68` | Ctrl+left acts as right click; Alt temporarily samples colour before Fill. |
| `app/big5/fill-edit.js` | Existing planner matches flat BG, accepts spaces/invisible whole units and preserves bytes. Destination BG is 0–7. |
| `app/big5/{input,panel,controller,session}.js` | Current input captures whole cells and Typing BG; local-only guarded asynchronous rendering/history transaction. |
| `app/big5/{geometry,renderer}.js`; `test/big5/geometry.test.js` | Fixed 10×20 cells, 20×20 Big5 glyphs, independent physical-cell attributes and pinned converter masks. |
| `app/big5/{model,project,typing-palette}.js` | FG 0–15, BG 0–7 are model/storage/UI constraints, not merely a Fill check. |

Read-only source-loaded synthetic probes established that the current planner fills
nonblack spaces, refuses visible Big5 `█`/`▄`, and ignores a changed foreground
when its captured destination BG remains the seed colour. Legacy probes used its
actual traversal/classification/set-half-block methods with an in-memory write
boundary; they were not desktop, renderer, history or authentic-file validation.

Additional read-only geometry inspection: `A2 65` = `▄`, `A2 69` = `█`, `A2 6D` =
`▌` in the shipped profile. `▌` covers x=0..7, not x=0..9, under the current
converter baseline. All 15 mapped U+2581..U+258F identities have individually
four-connected nonempty FG/BG fragments within each physical half (51 fragments
checked). This supports the graph proposal; it is not a product-test GREEN claim.

## 3. Options and recommendation

1. **Recommended: visible attribute-region graph.** Determine connectivity from
   the existing binary block masks, then change the participating per-cell FG/BG
   attributes. Preserve encoded bytes, ownership and rendering configuration.
   This fits Big5 split colours without a new document or file format.
2. **Literal legacy half-row algorithm with block rewriting.** Closer to its
   internal mechanics, but CP437 blocks, symmetric halves and replacement rules
   do not describe our repertoire/geometry. Reject as the implementation direction.
3. **General pixel-paint bucket.** Could handle arbitrary font outlines, but a
   filled pixel region is not necessarily representable with existing character
   attributes. Would require shape synthesis or new storage. Out of scope.

The goal is matching the useful bucket interaction for supported Big5 artwork,
not reproducing every legacy traversal quirk. In particular, legacy vertical
blocks can be recoloured from an edge but do not propagate a fill and cannot seed
it. This proposal instead permits starting on supported vertical-block regions
and following their actual visible connectivity. That intentional adaptation is
included in the design approval; do not advertise exact legacy algorithm parity.

## 4. Artist-facing contract

### 4.1 Click and colour

- Left click fills the clicked visible region with current Typing **FG**.
- Right click or Ctrl+left fills it with current Typing **BG**.
- Shift with either accepted fill button uses black (index 0).
- Alt colour sampling is deferred. Alt-modified clicks (including Alt+Ctrl or
  Alt+Shift), Meta-modified clicks and unsupported buttons remain ignored; they
  must not fill or sample. Do not alter middle-button/zoom behavior elsewhere.
- One press performs one fill. Holding/moving does not repeatedly flood or draw.
  Context-menu suppression is scoped to admitted Fill artwork interactions.
- The toolbar continues showing owner byte identity and physical-cell FG/BG,
  not a new writable destination or selected-region control.

### 4.2 Fillable content and boundaries

Initial supported geometric blocks: U+2581..U+258F, when present as exact byte
identities in the active profile and using the existing geometric rendering path.
This covers lower-height progressions, solid block and left-width progressions.

- ASCII space is a flat BG region; preserve its unused FG.
- Supported blocks expose only their nonempty visible FG/BG fragments. Unused
  attributes do not create connections and remain unchanged.
- Non-block characters remain eligible as flat hidden content only when **every
  occupied cell has FG=BG**. Unlike the old whole-owner queue, differently coloured
  hidden halves can remain separate visible regions. A selected hidden cell must
  change both attributes to remain hidden; bytes stay unchanged.
- Ordinary visible letters, punctuation, Chinese characters and unsupported
  graphical glyphs are **whole-unit barriers**, even if part of the font outline
  looks empty. No font-outline analysis or special Unicode-space exception.
- Triangles, frame/line glyphs, shading, U+2580/U+2594/U+2595 and font-rendered
  blocks outside the initial mask whitelist remain barriers unless wholly hidden
  as above. Some are in the Blocks bank; bank membership alone is not Fill support.
  Extending this whitelist requires a new reviewed geometry/attribute contract.

No geometry changes are proposed. In particular, do not make `▌` an idealized
10-pixel half, change mapping profiles, invent a missing mirror glyph, or borrow
CP437 codes to make a test/example work.

### 4.3 Connectivity and edit scope

Use four-way adjacency at the **document's native artwork-pixel geometry**, not
viewport scaling, character names, whole character ownership or palette channels.
Fragments join only where same-colour native pixels share an edge. Diagonal-only
contact, separated same-colour islands and gaps do not join. No row-edge wrapping.

FG and BG regions with the same palette index may join; distinct palette channels
do not create an artificial barrier. The pinned palette has distinct RGBs, so
palette-index equality is sufficient; no colour tolerance or anti-alias threshold.

Recolour only the connected participating fragments. A different-colour half of
a two-cell glyph is not recoloured merely because it shares its owner. Attribute
changes are deliberate split-colour operations, not independent byte edits.

Preserve all encoded bytes/aliases, owner relationships, layout, source retention,
rendering metadata, cursor/selection and unrelated attributes. Do not replace a
space with `█`, normalize hidden text, invert glyphs or synthesize new characters.

### 4.4 Eight-background-colour limitation — approved design decision

**Retain the current model/storage contract in this slice.** Do not
silently bundle the separately recorded 16-background-colour feature into Fill.

- Destinations 0–7 work across all supported connected FG/BG regions.
- Destinations 8–15 work only if the **entire** selected region can be recoloured
  through foreground attributes without any BG write.
- If any participating fragment requires a bright BG, refuse the **whole click**
  with clear feedback: “This region needs a bright background colour, which is
  not supported yet. Nothing was changed.” No partial fill, palette downgrade,
  substitution, character conversion, history entry or dirty-state change.
- Same-colour clicks are no-ops, including bright FG-only regions.
- Right-click BG remains restricted by the existing Typing palette.

**Alternative requiring separate scope approval:** implement all 16 backgrounds
first/across the editor, reviewing model validation, renderGlyph, painting/input,
editable I/O, backward compatibility and documentation. Simply raising Fill's
numeric bound is not that feature. This alternative is not selected or authorized.

## 5. Concrete before/after examples

Examples use existing glyphs/attributes, not newly introduced half-block brushes.
Destination is normal red (index 1), unless stated. Only touching green is selected.

| Case | Before / click | Proposed result |
| --- | --- | --- |
| A — required mixed representation | Green-background spaces touch a green-FG `█`, green in both physical halves; click either connected green surface | Spaces' BG and both block FGs become red in one fill. Block BGs and space FGs stay unchanged. Same result from either seed. |
| B — split solid block | `█` has green left FG and blue right FG; green spaces touch its left edge | Only green spaces and the left FG become red. Right half stays blue; the two encoded bytes/owner remain intact. |
| C — vertical partial block | `▌` has green FG, black BG; green spaces touch its left edge | Green spaces and covered FG become red. Black remainder stays black. Click the black remainder to choose the separate black region instead. |
| D — visible gap | Same `▌`, but green spaces touch only its right edge | Its black right remainder separates the green foreground from those spaces. Do not join through the character's bounding box. |
| E — horizontal partial block | Green lower `▄` with blue upper area, using ordinary or split attrs | A click in connected lower green changes that foreground region; blue upper area remains blue. Click location within the row matters. |
| F — mixed channel join | A partial block's green BG touches a green `█` FG | Treat them as one connected region despite BG/FG storage differences. |
| G — text and diagonals | Green areas meet only diagonally or are separated by visible text | No diagonal connection; ordinary visible text remains a whole-unit barrier. |
| H — bright destination succeeds | Destination 10, selected region consists only of exposed green block FGs | Recolour participating FGs to 10; preserve BGs and bytes. |
| I — bright destination cannot fit | Destination 10, same visible region includes green space backgrounds | Refuse the complete click with feedback. No partially recoloured blocks. |

Cases C/D follow actual x=0..7 coverage in the current 20-pixel `▌` mask; they
must not be illustrated/tested as a symmetric 10/10 glyph. Case E's `▄` uses its
existing y=10..19 coverage, not a new renderer or a new character representation.

## 6. Core design and integration boundaries

Proposed responsibilities, not final exported API signatures:

1. A pure Fill surface/classifier derives eligible regions from state, exact
   profile lookup and the shared geometric-mask definition. It never consumes a
   screenshot, glyph-guide overlay, font alpha cache or browser text layout.
2. Build at most two nonempty channel-region nodes per physical cell for the
   supported rectangular masks. Each node records its visible colour, channel
   writes and boundary coverage. Flat hidden-text nodes write both attributes.
   Internal and neighbouring edge coverage determines adjacency. A conservative
   bound is 48,000 nodes at the existing 24,000-cell maximum. Bounded iterative
   traversal reads original state; it never discovers neighbours from new colours.
3. Map a captured native pixel seed to a participating node; find its same-colour
   component. Preflight every required attribute write before constructing a
   transaction. A future geometry with disconnected same-channel coverage must
   be split into components or excluded, not silently merged by channel identity.
4. Apply planned attribute changes to a candidate, validate, render, and commit
   through existing session/history ownership. One successful changed click gives
   one full-context Undo/Redo transaction. Refusal, same-colour and failures do not
   clear Redo, mark dirty or replace the display.

Existing input currently captures only x/y cells. Add Fill-specific subcell seed
capture from the same canvas-container bounds: finite native pixel position,
flooring into the original 10×20 physical cell and its local pixel. Respect the
exclusive right/bottom artwork edges and existing zoom/scroll coordinate mapping.
Do not change cell snapping/coordinates for other tools or hover readout.

Capture the effective destination and source point synchronously at pointer
receipt. Use strict own-data validation for the revised local Fill request,
including pixel bounds, profile hash and document epoch; no arbitrary native IPC
route or writable application API. Palette/tool/modal/resource changes follow
the existing queue/ownership policies; an admitted Fill uses its captured colour,
not a later palette value. No colour-only sampling path or changes to the existing
Eyedropper are part of this slice.

Preserve existing in-flight guards, render-before-commit, blocked-resource and
document replacement rules, selection/clipboard restrictions, exactly-once legacy
mouse suppression, missing-pointerup/blur recovery and disposal. Preserve current
Save/PNG ordering/cancellation guarantees; this design does not redefine them.
No history stack, project schema, palette or renderer rewrite.

## 7. Verification and early artist feedback

The eventual implementation plan must pin exact commands and resource identities.
This is a verification contract, **not execution authorization**.

- Test-first literals for examples A–I, both Big5 seed halves, every initial block
  mask, same-colour FG/BG joins, disconnected/diagonal gaps, hidden text, no-op,
  unused attributes, bytes/aliases, split ownership and row boundaries.
- Independently expressed literal geometry expectations, especially `▌` x=0..7
  and `▄` y=10..19. A graph agreeing with the same helper used for its oracle is
  not sufficient proof; compare actual editor pixels and literal expected edits.
- A small visible-green example slice for early human feedback before integrating
  the full supported geometry/control set. Approval of that prototype interaction
  is not final acceptance or permission to broaden the approved whitelist.
- Production trusted pointer routing: native click location under zoom/scroll,
  left/right/Ctrl/Shift behavior, ignored Alt/Meta combinations, context menu,
  one press/held movement, hover independence and text-field/modal guards.
- Session cancellation, pending palette changes, failure/refusal atomicity, full
  Undo/Redo, blur recovery, blocked resources and no stale document writes.
- Retain and adapt the existing Fill authentic B5-0021/B5-0012 workflows. Add
  independently selected supported visible-block examples where present; do not
  claim every synthetic geometry occurs in both authentic files. Preserve raw
  source identities and ordinary-text/unsupported-geometry exclusions.
- Editable save/actual Close/reopen/continued filling, literal per-cell attributes
  and source retention; artwork-only PNG pixels equal the documented editor path.
- All Electron checks on isolated Xvfb through `scripts/headless-run.sh`, pinned
  software rendering. Separate shipped full-UAO and local converter-subset checks;
  local profile exclusions are not product failures or permission to weaken tests.
- Focused work checks and relevant final public/configured/Electron aggregate,
  retained Fill-adjacent drawing/input/history checks, unchanged per-test bounds,
  log exits/completion markers/hashes. No rerunning unrelated incompatible bank
  matrices, desktop X-server changes or asset acquisition.

Linux desktop acceptance, Windows/macOS readiness and BBS/ANSI fidelity remain
distinct. Do not infer performance parity from the graph bound; maximum-size
traversal and rendered responsiveness are separately measured checks.

## 8. Deferred scope and approval gate

No Alt colour sampling, Escape chooser, general font-pixel fill, new brush tool, character replacement,
triangle/line/shading support, tolerance setting, selection-bounded fill mode,
renderer geometry correction, font/mapping asset import, project migration,
16-background-colour implementation or ANSI export is authorized here.

No new third-party assets are needed. Existing mapping/font/corpus rights and P6
editable portability constraints remain; this design does not grant redistribution.

The design is approved, including the whitelist, vertical-region propagation,
mouse controls and bright-destination policy, with Alt sampling subsequently
deferred by the user. The separate implementation plan and Sol-led execution are
now approved; its mandatory early artist checkpoint precedes remaining integration. Leave
all changes unstaged; no commits, staging, reset or publication is authorized.

### Design checklist

- [x] Read required project context and relevant current source/research.
- [x] Establish confirmed intent versus proposals and deferred Escape feature.
- [x] Compare approaches and describe exact before/after cases and constraints.
- [x] Draft design and inline-check scope, geometry, preservation and approval status.
- [x] User reviews/approves design choices or requests changes.
- [x] After design approval: prepare separate implementation plan for review
  ([implementation plan](2026-10-28-visible-colour-fill-implementation.md)).
- [ ] After plan approval/execution selection: implement and verify.
