# Upper-bars mockup design notes

Status: historical mockup design notes plus explicitly approved production
follow-ups. Mockup changes alone do not authorize production implementation.
The accepted bottom status bar remains unchanged.

Rollout coordination: [lightweight upper-bars checklist](2026-11-01-upper-bars-rollout-checklist.md).

## Approved functional follow-up — unified picker collection menu (2026-11-02)

The user canceled the proposed fixed-width toolbar dropdown correction and
approved moving its choices into one dropdown at the character picker's existing
script-selector position. Remove the toolbar category selector; retain its quick
F-key glyph bank and paging. The user explicitly requires re-centring the
remaining glyph bank and paging as one group in the Select/Text toolbar, without
reserved dropdown space; preserve narrow wrapping and the 58px minimum height.
This supersedes earlier dropdown-layout decisions,
not the rest of the accepted Select/Text presentation. Draw work is paused for
this follow-up; the user explicitly deferred picker aesthetics.

The single menu includes All characters, Blocks, Lines/frames,
Triangles/diagonals, Shapes/symbols, Punctuation/brackets, ASCII, Han, Hiragana,
Katakana, Bopomofo, Other characters, Favourites and existing custom banks.
All scripts is replaced by All characters, not kept as a duplicate. Other
characters remains because it contains entries outside the named collections.
Collections overlap; All characters retains the complete active-profile
catalogue, including encoded aliases and entries marked font-unavailable. This
does not promise every Unicode character or add mappings/font support.

Preserve chooser selection/cancel, fixed-bank paging, personal-bank assignment,
modal guards and exact identities. Script browsing remains under canonical All
characters navigation; no preference-schema expansion or aesthetic redesign is
approved. Verification and user acceptance of this follow-up remain pending.

- [x] Read current source and obtain approval of the bounded chat design.
- [x] Witness focused RED; implement the unified menu and migrate real UI fixtures.
- [x] Review navigation/cancel/assignment contracts and run affected verification.
- [x] Record final evidence.
- [ ] Obtain scoped user acceptance before resuming Draw.

### Unified-menu implementation and verification

Starting branch `p5.1.a`, clean user commit `eea8530` (Select/Text and bottom bank
errors). User approved this separate bounded change and explicitly added
re-centring. No Git writes authorized or performed.

Production changes are limited to `app/big5/character-bank-view.js`,
`app/big5/character-banks.js` and `app/css/big5.css`. The one live selector is inside
the chooser, using its existing script-selector location. Obsolete toolbar
dropdown markup, per-label measurement and styles are removed. Script collection
choices retain canonical All navigation; preferences and editable storage formats
are unchanged. Cancel and assignment restore their origin without publishing
browsing as a bank change. Personal sparse slots, remembered favourites pages and
peer shrink/deletion receive focused coverage and repair before repainting.

Fixture access now opens the visible F-label chooser, changes its collection,
then chooses a glyph when a committed toolbar source is required. There is no
hidden substitute selector or direct production state mutation to bypass that
interaction. New `test/electron/unified-picker-tests.js` independently enumerates
every profile byte identity through the rendered All-character pages, checks
font availability and retains aliases. Existing authentic/restart fixtures were
migrated to these entry points, without weakening their exact-state assertions.

Implementer RED logs under `/tmp/opencode/unified-picker/`:
`view-red.log`, `personal-red.log`, `filter-red.log`, `shrink-red.log` and
`remembered-page-red.log`. They cover relocated controls, sparse personal entries,
script Cancel restoration, favourites shrink and remembered personal paging.

Completed focused checks (exit 0 unless noted):

- Six-stage shipped character-bank matrix:
  `npm run test:big5-banks -- --config app/big5/data/default-config.json`
  (`banks-final.log`), including authentic save/Close/reopen/PNG and process restart.
- Shipped personal production interaction (`personal-interaction-final.log`).
- Character-bank unit tests: 10/10 (`unit-final.log`).
- Coordinator public Node suite: 1085 passed, one existing optional skip, zero
  failures (`public-coordinator.log`).
- Coordinator Select/Text production process test with shipped config
  (`select-shipped-coordinator.log`): 1200/800/533px, light/dark, 150% zoom,
  unchanged artwork/history, chooser/manager and empty-bank recovery. Measured
  combined glyph/paging centres: 647.992/648, 447.992/448 and 314.5/314.5;
  heights 58/58/92px. No reserved dropdown space remains.
- Coordinator authentic personal-bank workflows: exit 0
  (`personal-authentic-coordinator.log`), plus separate write/read process launches
  (`personal-restart-{write,read}.log`, `personal-restart-results.json`) preserving
  encoded identities, empty middle slot, bank ordering, fixed pages and sentinel.

Electron checks use the isolated authenticated Xvfb/software wrapper:
`timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron ...`.
Personal checks pass `personal-bank-harness.js --interaction|--authentic` or
`--persistence --phase write|read` with `--config app/big5/data/default-config.json`;
restart phases share only their test-owned `--user-data` directory. Select/Text
passes `MOEB5_SELECT_CONFIG=app/big5/data/default-config.json`.

Independent Sol/medium review found no Critical or Important issues. It requested
one Minor coverage addition: explicitly include the relocated selector in blocked
chooser controls and verify a synthetic change cannot alter blocked navigation.
Production already has both disabled-state and event guards. Final review
correction and remaining matrix results follow below.

Final coordinator results:

- `npm run test:big5-all`: exit 0; configured core 1086/1086 and complete
  Electron/editing/selection/freehand/authentic-workflow stages
  (`aggregate-coordinator.log`).
- Additional affected harnesses: Lines, Rectangles, Ellipses, Eyedropper and
  artist ordinary/split/comparison all exit 0 (`affected-results.json` and
  individual `*-coordinator.log`). Each used the same 120-second isolated-display
  invocation, with the artist stage passed explicitly.
- Review coverage correction now asserts the unified selector is disabled and
  synthetic changes cannot alter the blocked snapshot, navigation publications
  or grid identities. Corrected full view test exits 0 for both the correction
  runner (`blocked-selector-review.log`) and coordinator's independent final run
  (`view-coordinator-final.log`), using `character-banks-harness.js --view --config
  app/big5/data/default-config.json`. No production change was needed after review.
- `git diff --check`: exit 0. Changes remain unstaged on `p5.1.a`; no staging,
  commit, reset or push was performed. The final source, fixture, resource and
  log identity snapshot is local `/tmp/opencode/unified-picker/verification.json`.

The final view-only coverage addition does not change the production source,
aggregate-suite inputs, configuration or resources used by the passing aggregate;
the changed view fixture was rerun explicitly. Review approval is scoped code
review, not user acceptance or a separate rerun of all tests by the reviewer.

Desktop acceptance requested: open the picker through an F label, browse drawing,
script and personal collections, check All characters/Other characters, choose a
glyph and Cancel a separate browse. Confirm the quick bank/paging are centred and
normal drawing, focus and bank management still feel correct. No native desktop
or Windows/macOS result is claimed from the headless checks.

No picker aesthetic redesign, Draw work, new mappings or BBS/platform claims.
Known separate Fill baseline exclusions remain outside this change. User desktop
acceptance of the unified menu and re-centring is still pending.

## Deferred-function convention

Short yellow underlines mark proposed controls whose functionality may be deferred.
Tooltips and an outside-the-bars legend explain the status without relying only
on colour. Keep these annotations distinct from cyan focus/selection styling.
Mockup state changes demonstrate presentation, not working drawing algorithms.
The shared outer border and dividers are neutral, not yellow. Only deferred
segments receive the short underline (Half Block, glyph control, Blink, Replace,
Colorize, fg./bg., Split color, its right-half swatch selectors and Eyedropper's
new readout; the glyph marker sits below the preview). Normal button
fills show on/off state. This supersedes the earlier yellow-background treatment,
which the user found confusing for toggles. Yellow can mean pending integration of existing behaviour,
not only an entirely new feature; distinguish the reason per control below.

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
- Follow-up: Split drawing is a boxed on/off button rather than a checkbox.
  It connects directly to the glyph segment in the same bar:
  **Half Block | glyph | Split drawing**.
  Half Block can also toggle on and off in the prototype despite being a
  placeholder; turning it off returns the illustrative glyph mode. These local
  state changes do not approve production half-block or split-mode semantics.
- Follow-up: remove Draw's separate Left FG/BG selectors; the left half is
  proposed to use the sidebar's selected foreground/background. This changes
  current independent split-left colour behaviour and requires separate
  implementation design/verification, not just a presentation edit.
  Right FG/BG remain visible in a stable position, greyed out while Split drawing
  is off and enabled when on (subject to one-cell and other existing guards).
- Presentation follow-up: Right FG/BG connect to the same drawing bar after
  Split drawing, using compact square swatches and shared height/dividers.
  Palette indices move out of the normal display into swatch tooltips; clicking
  a swatch exposes the illustrative colour choices.
- Latest wording is **Split color**. Right FG/BG swatches open a two-column,
  eight-row palette matching the sidebar's existing Moebius/EGA display order,
  not a dropdown of numbers. Preserve the current 16-FG / 8-BG restriction;
  bright background choices remain visibly unavailable, not newly enabled.
- Add a deferred **Blink** toggle immediately before Split color. It changes
  only the mockup pressed state, not artwork or animation. Current working-profile
  SGR 5 support is deferred; target-client behaviour, Big5/split-half attributes,
  editable storage and static PNG appearance need separate research/design.
- Subsequent addition places **Replace** between Blink and Split color. The
  user clarified that this means Moebius-style **colour replacement**, not glyph
  replacement. In upstream `brushes.replace_color_line`, occurrences of the
  selected background colour in either foreground or background are replaced
  with the selected foreground colour; character codes are unchanged.
  The Big5 Draw route is not wired for this operation. Highlight Replace yellow;
  agree physical-cell/two-cell/split handling and mode interactions before
  implementation, then verify history, editable storage and PNG. The existing
  same-width character-replacement core operation is not this functionality.
- Add **Colorize** after Right FG/BG in the connected Draw bar. Across the
  vertical separator, show a connected **fg. | bg.** pair as in Moebius Draw.
  These are illustrative pressed-state controls. Reuse/integration of existing
  Colorize behaviour, relationships with the other Draw modes, and any production
  tool/sidebar changes remain unapproved; no new drawing behaviour is implemented.
  Mark Colorize and fg./bg. yellow for **pending integration**: existing Colorize
  and Paint FG/Paint BG behaviour is available to reuse. This is distinct from
  the deeper research/feature work needed for Half Block and Blink.
  The fg./bg. pair stays visible but greyed out and disabled while Draw Colorize
  is off, matching the Split color swatches' disabled treatment. Enable the pair
  when Colorize is on, retaining its previous channel choices.
- Label the right-half swatches **Right: fg. ■ bg. ■**, using one shared Right:
  caption and full right-foreground/background tooltips. Keep only the separator
  between the main Draw bar and fg./bg., with equal clearance on each side;
  remove the trailing separator after fg./bg.

| Control | Intended purpose | Pending work / limits |
| --- | --- | --- |
| Half Block | Dedicated half-block drawing mode, visually grouped as in Moebius. | Capture the user's previously mentioned approach; establish Big5 representation, gestures, colours/split interaction, boundaries, history, editable save/reopen and PNG behaviour before implementation. No CP437 algorithm or glyph identity is approved by visual resemblance. Research/proposal, not a new release requirement. |
| Single drawing glyph / chooser | Show the selected drawing character and open the character chooser without exposing the full bank in Draw. | Existing chooser infrastructure may be reusable, but selected-brush state, exact-byte identity, preview attributes, mode switching and focus/modal guards need scoped integration design and verification. The mockup only demonstrates opening the chooser; it does not establish complete selection-to-drawing behaviour. |
| Blink | Deliberately apply/remove a blinking attribute in a future drawing workflow. | Deferred: research target-client SGR 5 behaviour and its distinction from bright backgrounds/iCE interpretation; agree per-cell/two-cell and split-colour rules, editing/history/storage and static PNG handling. Do not import Moebius's background-number flag representation as a Big5 contract. |
| Replace | Moebius-style brush colour substitution, retaining character identity. | Pending feature wiring and Big5-specific integration design; not the existing same-width character-replacement operation. |

Current prototype for this addition:
`.superpowers/brainstorm/984298-1793567124/content/upper-bars-v51.html`.
Its glyph preview is captured from the existing app renderer. Amber styling is
a design annotation, not a final production disabled/selection-state decision.

## Later functional follow-up

The user scheduled **split-colour Colorize** and **two-half Eyedropper sampling**
for later P5, after this upper-bars UI pass. See the explicit follow-up section in
`docs/architecture/project-spec.md` and tasks in `docs/final-polish.md`.
These require separate functional design/approval; this session does not implement
them. The user subsequently selected full retirement of the standalone Colorize
tool as a later-P5 project item: remove its sidebar entry/icon, old toolbar,
redundant Apply colours workflow and obsolete tool-specific code after the Draw
replacement and two-half sampling functionality is implemented and verified.
Preserve shared painting code and shape Colorize modes; audit dependencies and
update tests/docs/shortcuts as applicable. The standalone Colorize card and
single-tool chooser option are removed from the mockup now, not from production.

## Required UI-pass closeout checklist

Implementation/review resolution of this historical checklist is recorded in the
[rollout checklist](2026-11-01-upper-bars-rollout-checklist.md#required-sprint-closeout)
and [2026-11-05 execution record](2026-11-05-upper-bars-closeout-execution.md).
Whole-pass user acceptance was recorded on 2026-11-05 in the execution record;
original mockup checkboxes below are historical, not implementation evidence.

The user requires the following five items to be explicitly covered and reviewed
at the end of this UI pass, before closing this sprint. They are already represented
in the evolving mockup; do not mark them closed solely because a prototype exists.
Record final design acceptance and any outstanding implementation separately.
Production work remains one separately authorized bar/control-group slice at a time.

- [ ] Move **Manage banks…** into the character chooser, retaining access when a
  bank has empty slots.
- [ ] Remove **Choose character…** buttons everywhere while retaining F-key-label
  access to the character chooser.
- [ ] During Move/Copy, retain the previously selected tool's upper bar and remove
  placement UI buttons; preserve the artwork placement preview and existing
  placement/cancel interactions.
- [ ] Give Eyedropper the compact Fill-style Code/glyph/foreground/background
  readout, with no character-bank row. Do not confuse this presentation with the
  separately scheduled two-half sampling extension.
- [ ] Show Code readouts without **0x** and document that they represent encoded
  bytes in hexadecimal; preserve exact one-byte/two-byte identity distinctions.

## Latest Draw grouping refinement

Production follow-up (2026-11-02): user explicitly approved sidebar FG/BG as the
left half of Draw Split color, replacing the independent left selectors. This
supersedes the older P4d independent-left-control interaction for the Draw slice,
not its immutable capture, per-cell/history/storage or shape-isolation contracts.
See the [Draw execution record](2026-11-02-draw-bar-execution.md).
The user also explicitly approved **always overwrite** for both Draw clicks and
drags after being told the separate Stamp mode refuses occupied cells. Removing
that protective artist mode is intentional, not a no-loss routing equivalence.

Group the controls as **[Half Block | glyph | Blink | Replace] │
[Colorize | fg. | bg.] │ [Split color | right-half swatches]**.
External separators are centred between each pair of bars; no separator
between Colorize and its channel buttons. Right-half swatches remain connected
to Split color. Only the fg./bg. segments grey out when Colorize is off—not the
Colorize toggle itself. Deferred status uses short yellow underlines, not fills.

## Line — shared full drawing bar

The user requests the entire Draw control bar for Line too, as in Moebius:
Half Block, glyph chooser, Blink, Replace, Colorize/fg./bg. and Split color/right
swatches, with identical presentation, spacing and deferred markers. Replace
Line's separate Character/Colorize selector and full bank in the prototype.
Controls illustrate local states and chooser access only; this does not establish
working half-block/blink/replacement/split-colour line algorithms. Existing
supported line behaviour must survive separately approved production integration;
audit additional feature dependencies and Big5 line targeting before wiring it.

## Rectangle / Ellipse style cleanup

Remove redundant upper-bar Outline/Filled style toggles from both mockup bars.
Retain the accepted sidebar right-click style switching, visible active-style
indication and explanatory tooltip in any later production slice. This is a
presentation cleanup, not removal of either shape style or a geometry change.

Latest follow-up: Rectangle and Ellipse now share the entire Draw/Line control
bar in the mockup, replacing their separate Character/Colorize selectors and
full banks too. The shared template preserves presentation and local toggle,
swatch-palette and glyph-chooser demonstrations across all four tools. Shape
style remains sidebar-owned. Each proposed mode still needs tool-specific Big5
integration design/testing; shared appearance does not establish working shape
half-block, blink, replacement or split-colour behaviour.

## Eyedropper split indicator and additional development markers

Latest refinement supersedes the separate indicator below: remove the **Split**
badge, since the split-colour glyph preview communicates the distinction already.
Keep its readout development markers and illustrative split/uniform review states.
Both Fill and Eyedropper use **Code: value**, **Foreground: value** and
**Background: value**, with label and value sharing the same font, size and colour.
Foreground/background previews are flat 22px square cell-style wells (no rounding
or bevel), matching glyph-preview surrounds. In the illustrative split sample,
each Eyedropper colour preview divides vertically into left/right halves:
foreground red/blue (9/12), background green/navy (2/4). The actual captured glyph
preview uses the same four attributes. Numeric pairs read left / right; uniform
and single-cell samples retain a single number. This is a prototype of later
two-half sampling/readout integration, not implemented production sampling.

- Add a small read-only **Split** indicator beside the glyph preview. It lights
  when an illustrative two-cell sample has different left/right foreground or
  background colours; it is muted for matching colours or a one-cell sample.
  Hovering must not change Draw's Split color setting. The mockup review switch
  demonstrates sample states; it does not sample real artwork or implement the
  later two-half Eyedropper feature.
- Mark the indicator and new Eyedropper readout with short yellow development
  underlines. Mark Split color and right-half colour selectors on all four shared
  drawing bars too: sidebar-left-colour changes, colour-popup integration and
  split recolouring/shape support still need development. Existing behaviour
  being merely restyled, such as Select/Text bank navigation, is not marked.
- Eyedropper sample previews are static captures from the existing app renderer,
  including an explicit red-left/blue-right example; these do not establish
  implemented sampling, client compatibility or new glyph coverage.
