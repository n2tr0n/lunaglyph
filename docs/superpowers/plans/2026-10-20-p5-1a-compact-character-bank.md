# P5.1.A — compact functional character bank

## Approved slice

The user selected the lower, functional character bank first and approved this
bounded presentation change in chat on 2026-10-20:

- Compact inline `F1 [glyph] … F12 [glyph] ‹number›`, with subdued clickable
  F-key labels before each glyph and original-Moebius-style bank navigation
  immediately to the right.
- Mostly borderless 22×22px black glyph boxes: native 20×20px two-cell glyphs
  with 1px black padding; native 10×20px one-cell glyphs centered in the same
  boxes, with a tight pale cyan outline around the one-cell canvas.
- Keep the upper standalone glyph row unchanged for later discussion. Keep
  category/chooser functionality, exact-byte placement, F-key bindings and
  editing behavior unchanged. This approval authorizes no other bank or slice.

During early feedback the user requested a visible current/total indicator, e.g.
`‹1/4›`, rather than just the current bank number. The editable current number
now has a read-only `/total` immediately after it, updated for the selected
fixed category, Favourites or personal bank. Navigation semantics are unchanged.

No new assets, font choices, storage changes or architecture decisions are
introduced. Existing tracked Moebius arrow assets are reused. The palette and
fixed-cell artwork rendering are unchanged; only bank controls are restyled.

## Implementation and review

- `app/big5/character-bank-view.js`: label/glyph DOM order and adjacent bank
  navigation; preserve disabled/modal states after moving the navigation.
  The blank Space preview keeps its accessible name and byte tooltip.
- `app/css/big5.css`: compact inline presentation, native glyph sizes and
  one-cell outline, scoped away from chooser-grid/personal-manager previews.
  Overflow remains scrollable within the existing top panel.
- `test/electron/character-bank-view-tests.js`: runtime geometry under the
  actual document/toolbar/panel styles, alongside existing behavior checks.

Luna/medium implemented the initial delta; coordinator Sol corrected layout and
test gaps. Independent Sol/low read-only review found no blocking issues.
Desktop inspection remains necessary for visual appearance and focus visibility.

## Verification configuration

All Electron checks use `scripts/headless-run.sh`: authenticated isolated Xvfb,
1280×1024×24, TCP disabled, inherited display/authentication cleared, and the
harness's pinned software-rendering runtime. No desktop display is used.

The focused bank matrix requires explicit
`.local-corpus/moebius-experiment/default-uao-v1/config.json`, with profile
`converter-ruby-uao-v1`, semantic mapping fingerprint
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`, font hash
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, face 0,
and 10×20 artwork cells. The wrapper's mandatory original `profile-v1` config
remains unchanged and is used by the aggregate regression matrix.

Local full logs: `.superpowers/sdd/2026-10-20-p5-1a-bank/` (ignored).

- RED: `red.log` records the missing label-first order before implementation.
  `review-red.log` records the incorrectly stacked F-label geometry before the
  coordinator's layout correction.
- The first focused command omitted `--config` and used the wrapper's small
  original profile. After reaching the existing script-filter test it failed
  because that profile does not contain `十`. This is a wrong-resource invocation,
  not product evidence; no repertoire assertions were weakened.
- `npm run test:big5-banks -- --config .local-corpus/moebius-experiment/default-uao-v1/config.json`
  exited 0: all six sequential stages passed (renderer, view, trusted input,
  persistence, six authentic original/UAO workflows, actual process restart).
  The runner wraps each stage with
  `timeout --kill-after=5s 120s bash scripts/headless-run.sh …`.
  Log: `banks-matrix.log`.
- `npm run test:big5` exited 0: 924 pass, one optional configured-resource skip,
  zero failures, 925 total. Log: `public-core.log`.
- `npm run test:big5-all` exited 0 before the visible-total follow-up: configured
  core 925/925, all nine Electron groups and both workflow groups passed.
  Log: `final-matrix.log`. This is evidence for the initial compact-row state,
  not a claim that the entire aggregate was rerun after adding `/total`.
- Follow-up RED: `total-red.log` fails on the missing visible total. GREEN:
  `total-green.log` passes the focused view check with Blocks `/2`, ASCII `/8`,
  All characters `/1657`, editable current number, category/arrow/direct-entry
  updates, native dimensions, Space accessibility and horizontal reachability.
- After the visible-total change, reran the same six-stage focused bank matrix;
  exit 0, log `banks-total-matrix.log`. Also ran
  `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --view --config .local-corpus/moebius-experiment/default-uao-v1/config.json`:
  exit 0, log `personal-view.log`. It covers personal slots, exact activation,
  favourites, assignment/cancel and unavailable identities. Development Electron
  emits its existing insecure-CSP warning; no test failures were reported.
- Captured and inspected production Blocks/ASCII strips on blank artwork under
  isolated Xvfb (`blocks.png`, `ascii.png`, `capture.log`). These are local visual
  inspection only, not native user acceptance. `git diff --check` passed.

Visible-total state source SHA-256 (before the spacing correction below):

| File | SHA-256 |
| --- | --- |
| `app/big5/character-bank-view.js` | `924406c97be906b632f90cd1e7e733981252901981ab05131f268baa8fd379f5` |
| `app/css/big5.css` | `7f2cebaafef5b5dd35bccbddd6fe99095d37176b60216bf6db5739dd62d38f4c` |
| `test/electron/character-bank-view-tests.js` | `f2ba0051b8fa060a2084e8ddde475d18431dc488cb135828e8d8dc070940bbb8` |

Log SHA-256: focused final bank matrix
`42d4f2d04a13c13907b98cf9eef509b4918c3a21cc8a9fe295a0f1fc0af7f8ed`,
personal view `bf5107e7b5f274acbb6cfd48c03bbe8057c3a4da882ad9807ad41dae10e352aa`,
initial aggregate `75341a62858e5ab1edebc5c946420d1751e6ed27e12498031e8b23f1dbdf3205`.

### Current/total spacing correction

The user subsequently reported that centering the editable number in its fixed
four-character field made the ratio look like `1  /6`. Right-aligned the number
against the adjacent `/total`; field width, editing and navigation are unchanged.
Only `app/css/big5.css` and its runtime regression assertions changed.

`spacing-red.log` records the expected alignment failure before the fix.
`spacing-green.log` and the coordinator's independent `spacing-final-view.log`
both pass the focused full-profile view command:

`timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/character-banks-harness.js --view --config .local-corpus/moebius-experiment/default-uao-v1/config.json`

The check also retains category totals, direct page entry, navigation, geometry,
focus and chooser checks. The production strip capture was refreshed and
inspected: the number and slash now read together. Broader matrices above were
not rerun for this one-property presentation correction; their evidence is for
the explicitly recorded earlier states. Native visual acceptance is still pending.

Latest CSS SHA-256:
`016ab3480951e525ae00efd8ee49457d3615b2f0eebc793789e76179fcf91d4e`;
view-test SHA-256:
`8bd6730b97cc9cde5ec5c5e4acc8ef7cabb105b376903a0cd88ef77047c43525`;
coordinator view-log SHA-256:
`a4ea1e977f388fd19cfadc505a7148b4df58629ae7bb87a7ff86ac19bf94b43c`.

### F-label punctuation and centered line

The user responded “nice job” to the spacing correction, then requested `F1:`
through `F12:` and centering the whole line. This accepts that spacing refinement,
not final acceptance of the entire bank or P5.1.A. Added colons to populated and
empty-slot visible labels without changing accessible names or actions. Centered
the entire glyph-and-navigation strip within its available main-control area via
automatic horizontal margins. When it is too wide, the row stays left-reachable
and horizontally scrollable. The category/chooser bar and upper row are unchanged.

TDD evidence: `labels-center-red.log` fails on actual strip centering before the
fix; `labels-center-green.log` passes after it. Runtime checks verify centered
geometry at 1024px and reachable overflow at 480px, in addition to native-size
glyphs and current/total spacing. The coordinator reran the full six-stage bank
matrix with the same explicit full-profile command above: exit 0,
`labels-center-matrix.log`. Production strip captures were refreshed and inspected
(`labels-center-capture.log`, `blocks.png`, `ascii.png`). Desktop acceptance of
the newly centered/colon-labelled row is pending. No broader aggregate rerun is
claimed for these presentation-only follow-ups.

Latest source/log SHA-256:

| File | SHA-256 |
| --- | --- |
| `app/big5/character-bank-view.js` | `8e5f9cb03a3e0bea4fd4941f4f29c8b1f84e11aebf48a9ba1a6f3ec6e0d83dd1` |
| `app/css/big5.css` | `f172c97be00c689a8138362e28520dd60b939cd9ce0750131e7bd8379de53d0c` |
| `test/electron/character-bank-view-tests.js` | `07e4efcaf8838aa41d7fe52b478a92b25cac3fe0b3a1616fa1cae826dd5f97bf` |
| `labels-center-matrix.log` | `be36530964672d36dc7d5ad5ef798c78e445b5ae028c6c83a6fbe09b5117cea5` |

## Desktop feedback and acceptance

### Balanced arrow spacing follow-up

The user then reported `<     5/5 >` instead of `<  5/5  >`: the fixed-width
numerator still reserved invisible space before its right-aligned digits. The
field now fits the current digit count, including during typing and after valid
navigation/category changes or invalid-entry restoration. Empty transient input
retains a one-character caret area. Navigation/validation rules are unchanged.

`arrows-red.log` records the oversized-field failure. Coordinator review caught
an initial stale-width update preceding the new page value; the added committed
multidigit test failed in `arrows-multidigit-red.log` and passed in
`arrows-multidigit-green.log` after sizing was moved after value assignment.
Coverage includes committed 10/1657, 1657/1657, crossing 9/10 with arrows, category
switching, typing, empty input and invalid reset. The coordinator reran the same
six-stage explicit full-profile bank matrix: exit 0, `arrows-final-matrix.log`.
Production captures were refreshed and visually inspected (`arrows-capture.log`);
the ratio now has balanced arrow spacing. Native visual acceptance remains pending.

Latest SHA-256 (supersedes prior presentation states above): bank view
`29408be3d0c99819e8b044408582ca36221e1fb7ee70d3b9c08dfae51ddf4c5d`, CSS
`4a570c37dd35e7849d02b22c1cfdc8a8367eb581d89f631c38638aeae6884021`, view test
`5a631caac5613f43c35077588d5c53ce465943fae11d8ae257c46ee84a98fb17`, bank matrix
`f9f1328aeceea96b2977c2fc2c7da745f987ab849818a9829d403e283e677b20`.

**Early feedback: received** (visible current/total request above; no broader
visual acceptance inferred). **Final user acceptance: pending.** Design
approval is not visual acceptance, and automated Xvfb checks do not establish
native desktop or Windows/macOS readiness.

Ask the user to inspect the compact row, native-size double/single-cell examples,
tight pale outline, F-label/chooser interaction and bank navigation during normal
desktop launch. Keep this slice open for that feedback. Let the user choose the
next bank; do not remove the upper row or implement another backlog item.

### Windows ratio baseline follow-up — 2026-10-22

The user reported the editable numerator sitting a few pixels above `/total` on
Windows, but not Linux, and approved a bounded typography/baseline correction.
The input and span now inherit the same UI font with shared 20px size, regular
weight/style and explicit 24px line-height. Their flex alignment uses text
baselines; arrows retain independent vertical centering. No platform-specific
pixel offsets, new assets or tool/session changes were added.

The RED test exposed different computed font families under a controlled serif
parent. Tests now check shared typography and matching vertical line boxes under
serif, sans-serif and normal UI inheritance, also during existing multi-digit and
navigation checks. This is automated Linux evidence, not confirmation of Windows
glyph-pixel alignment. After the correction, the user reported “looks good, nice
job,” accepting the scoped Windows ratio-alignment appearance. This is user-reported
visual acceptance, separate from automation; the exact native root cause was not
independently measured. It does not establish broader Windows readiness or final
acceptance of every bank/P5.1.A.

Logs: `.superpowers/sdd/2026-10-22-p5-1a-bank-baseline/`. `red.log` records the
expected font-family failure; `green.log` passes. Coordinator verification:

- `npm run test:big5-banks -- --config .local-corpus/moebius-experiment/default-uao-v1/config.json`:
  exit 0, all six stages passed (`final-bank-matrix.log`), using the same isolated
  authenticated wrapper and pinned resources documented above.
- `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --view --config .local-corpus/moebius-experiment/default-uao-v1/config.json`:
  exit 0 (`personal-view.log`; existing development CSP warning only).
- Refreshed and inspected Linux production strip captures (`capture.log`);
  the broad aggregate was not rerun for this CSS-only production change.

Latest CSS SHA-256 `8f31f8259c6644ccbf8ff411082f2daaf17af95cdbb6ec3fcd29ae336a0a0a9d`;
view test `76de331afa34443a23d4826edab934f282813445845661fe05d73dbd94e0be30`;
matrix log `94eefda4851c96e089c824ef5f7a71c95d404bf656b121f1c3bfd6fe5705e2c2`.

The user managed Git during this work: fresh read-only inspection found commits
`258fc1e` and `a61e299` on `p5.1.a`. The agent did not stage or commit them.
This evidence update is left unstaged. No agent staging, commit, push or
publication is authorized.

### Lower-row two-cell outlines — 2026-10-22

The user approved slice 1's bounded chat design and requested implementation.
Slice 2 (outline Settings controls) was deferred to the **Settings menu** backlog
in `docs/final-polish.md`, as that menu's first item. Its UI and preference policy
remain unapproved. The earlier outlines/settings handoff describes the starting
state, not this implementation's verification.

- [x] Read required context and recheck Git: branch `p5.1.a`, HEAD `b7eb1d6`;
  preserved the untracked handoff and existing backlog edit.
- [x] Confirm short design and receive explicit slice 1 implementation approval.
- [x] Luna/medium implemented with TDD; coordinator Sol reviewed the scoped diff
  and ran final checks. No Settings implementation or new assets.
- [x] Native desktop feedback/acceptance for this outline extension: the user
  explicitly accepted the double-cell box outline on 2026-10-22 (see below).

`app/css/big5.css` now defines pale cyan once in a scoped custom property and
applies the 1px canvas guide to both 10px and 20px lower-bank previews. Native
10×20/20×20 glyphs, 22×22 boxes, centering, spacing, separate focus/selection
indicators and interactions remain unchanged. Chooser/manager previews, upper
row and artwork are outside the selector. Tests in
`test/electron/character-bank-view-tests.js` cover the two-cell guide, bounds
within its box, unchanged canvas pixels when the CSS guide is toggled, and
independent selected-button colour, alongside existing one-cell geometry checks.

Logs: `.superpowers/sdd/2026-10-22-p5-1a-outlines/` (ignored).
`red.log` fails on the missing two-cell guide; `green.log` passes the focused
full-profile view command documented above. Final coordinator verification:

- `npm run test:big5-banks -- --config .local-corpus/moebius-experiment/default-uao-v1/config.json`:
  exit 0, all six sequential stages including six authentic original/UAO
  history/split/save/reopen/PNG workflows and process restart passed
  (`final-bank-matrix.log`). Each stage uses the established 120s isolated
  headless wrapper invocation, authenticated Xvfb 1280×1024×24, TCP disabled,
  pinned software runtime. Explicit UAO resources are unchanged from above;
  wrapper `MOEB5_LOCAL_CONFIG` still supplies original `profile-v1`.
- `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --view --config .local-corpus/moebius-experiment/default-uao-v1/config.json`:
  exit 0 (`personal-view.log`); existing development CSP warning only.
- `npm run test:big5`: exit 0, 924 passed, one configured-resource skip, zero
  failures, 925 total (`public-core.log`). The broader aggregate was not rerun.
- `git diff --check`: passed. No staging, commits, pushes or publication.

Source SHA-256: CSS `287bb6ba2453a1c7a08c6d53d6c28e9e31825e80cf1152aa8a6a227c1ab271dc`;
view test `7db09861a10dc792bf80b2c80e95d7c40ccdb5d03207acaafc9e2bbf094d0d10`.
Log SHA-256: final bank matrix
`d5eeb6e13cc697d8b338c59e94dd7da1063ca351bfd1cfd19e13e31f92c17dde`;
personal view `4d46c0b5600f5bce3a6651f9114e4a80dbb4b7db2108bc20fb66ef3e834c4b81`;
public core `414e59db5ceff51108c3047810f9d21572c740c0044bae486d94cf5c00235159`.

Automation does not establish native desktop appearance or compositor visibility.
Next: ask the user to inspect ordinary two-cell and centered one-cell lower-bank
outlines, including selected/focused glyphs, during normal desktop launch. No
approval of all banks, P5.1.A completion or Windows/macOS readiness is inferred.

### Platform-stable bank numerals — 2026-10-22

The user reported different `1` letterforms on Linux and Windows, chose
consistent lettering with no bottom foot, and approved bundled Roboto Regular
for the bank-number numerator and `/total` only. The previous shared-inheritance
fix aligned the two controls within each platform; it did not select the same
font across platforms. No other UI or artwork font change is approved.

- [x] Inspect font inheritance and existing assets; confirm bounded chat design.
- [x] Screen exact asset rights and record pinned provenance/license.
- [x] Luna/medium implemented test-first; coordinator Sol reviewed scoped changes.
- [x] Complete final coordinator regression matrix.
- [x] User-reported desktop appearance acceptance on 2026-10-22 (see below);
  no independently measured per-platform result is inferred.

`app/fonts/roboto/` contains the unmodified normal variable TTF from Google Fonts
commit `1c627bfa375fc51cf86fabeca4f6e08a95f0aa5c`, its verbatim SIL OFL 1.1
license/copyright notice, and a provenance README. The font and license were
independently compared byte-for-byte with the pinned upstream URLs. Font size:
488,584 bytes; SHA-256
`d7598e12c5dbef095ff8272cfc55da0250bd07fbdecbac8a530b9b277872a134`.
OFL SHA-256 `061402327a96aadb0bfb694a960ed289ecd38d383e396243831ab81feb109c41`.
No font conversion, subsetting, renaming of internal font names, or new tooling.
OFL permits bundling with its copyright/license; no Reserved Font Name is
declared in this file. This early exact-asset screening is not P6 packaged
distribution approval or a decision about artwork-font portability.

`app/css/big5.css` registers a uniquely named local-file font face without
`local()` or network fallbacks, scoped to the numerator and total at regular
weight 400. The 20px size, 24px line height, shared baseline, digit-fitting input,
arrow assets and interactions are retained. Tests await actual font loading and
check registered/loaded face, bundled-file source, shared typography despite
serif/sans host changes, unaffected F labels and existing geometry/navigation.
OS font smoothing can still differ; equal letterforms do not promise identical
cross-platform raster pixels.

Logs: `.superpowers/sdd/2026-10-22-p5-1a-selector-font/` (ignored).
`red.log` records the expected missing registered-face failure before production
changes; `green.log` passes the established full-profile focused view invocation:

`timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/character-banks-harness.js --view --config .local-corpus/moebius-experiment/default-uao-v1/config.json`

Final coordinator verification (same pinned full-UAO profile/font/geometry and
isolated authenticated Xvfb/software configuration documented above):

- `npm run test:big5-banks -- --config .local-corpus/moebius-experiment/default-uao-v1/config.json`:
  exit 0, all six sequential stages passed, including six authentic original/UAO
  history/split/save/reopen/PNG workflows and actual process restart
  (`final-bank-matrix.log`). Each stage uses the established 120s headless wrapper.
- `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --view --config .local-corpus/moebius-experiment/default-uao-v1/config.json`:
  exit 0 (`personal-view.log`); existing development CSP warning only.
- `npm run test:big5`: exit 0, 924 passed, one optional configured-resource skip,
  zero failures, 925 total (`public-core.log`). No broader aggregate rerun claimed.
- `git diff --check`: passed. No staging, commits, pushes or publication.

Source SHA-256: CSS `7bf6028144b285d126dcd9e753f39fdf6c45a5631e9c9461ce0aa2807317c82c`;
view test `6797394d9d8927208e7ee86bc5d5cde5f62a719fcac116f6c4f72df9f070459d`.
Log SHA-256: final bank matrix
`28f19277af7a8a9d4339311c7569f9ba4cd3bf1f8c519c03ea65b094047de279`;
personal view `dfb34042d3be20639eba45111962bca77e0d50abc49a6ff7eca223e048adbb97`;
public core `726c453eafd41a0fe5f23f1f05d7535c6982f2e3b77ce445627a1e8e7b82f9d0`.

Next: normal desktop launch on Windows and Linux to inspect the footless `1`,
numerator/total baseline and navigation/digit fitting. Native acceptance remains
pending; Linux automation is not Windows/macOS validation. Settings remains
deferred, and no whole-bank or milestone completion is inferred.

### User acceptance of both features — 2026-10-22

After being asked to inspect the Roboto selector and earlier two-cell outlines,
the user reported: “looks great. i accept both features; this and the previous
double box outline”. This explicitly accepts the scoped bundled-Roboto bank
selector and lower-bank two-cell guide extension. It is user-reported desktop
acceptance, separate from the automated evidence above; the response does not
identify individual platform runs or establish broader Windows/macOS readiness.
It supersedes the pending desktop-acceptance notes for these two features only.
Settings remains deferred in `docs/final-polish.md`; neither the whole character
bank nor P5.1.A/P5 is declared complete.

### Selector vertical centering refinement — 2026-10-22

After accepting the font and outlines, the user requested centering the arrows
on the numerals and the selector on the glyph bar. The user approved the short
chat design: align visible numeral/arrow ink with the glyph-box centerline,
retaining right-hand placement, font/size, horizontal spacing and editing.

- [x] Recheck Git: clean `p5.1.a`, HEAD `c622ff0` (user-managed commit).
- [x] Diagnose actual ink alignment under isolated headless rendering.
- [x] Luna/medium implemented the settled fix test-first; Sol reviewed it.
- [x] Final coordinator regression checks and before/after capture inspection.
- [x] User desktop acceptance of this alignment refinement: the user responded
  “perfect” on 2026-10-22 after being asked to check the alignment on desktop.

Root cause: `.big5-bank-controls` baseline alignment placed the 24px numeral
line boxes at y=40 while the 28px arrow buttons also began at y=40. The capture
showed numerator and total ink centered at y=52, arrows and glyph boxes at y=54.
Both original 30×96 arrow images have symmetric alpha bounds y=28…67, so their
centered CSS backgrounds were not the cause. Changing only `align-items` to
`center` moves the numeral boxes down 2px; the after-capture measures all four
visible control ink bounds and glyph boxes centered at y=54. No transforms,
platform offsets, arrow/font asset changes or runtime JavaScript changes.

Changed `app/css/big5.css` and `test/electron/character-bank-view-tests.js`;
the shared typography helper now asserts numerator/total centers against a
glyph box, including existing host-font and multidigit/navigation cases.
`red.log` fails on the numeral-center assertion; `green.log` passes the focused
full-profile view command recorded above. Logs/captures and the diagnostic-only
probe are ignored under `.superpowers/sdd/2026-10-22-p5-1a-selector-centering/`.
Probe commands before/after used
`timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron .superpowers/sdd/2026-10-22-p5-1a-selector-centering/probe.js`
(after launch additionally sets `PROBE_LABEL=after`). The probe uses production
CSS/view and a controlled dark background, not native desktop compositor evidence.

Final checks, all exit 0, using the unchanged full-UAO config and pinned
software runtime, sequential isolated authenticated Xvfb 1280×1024×24, TCP off:

- `npm run test:big5-banks -- --config .local-corpus/moebius-experiment/default-uao-v1/config.json`:
  all six stages, including six authentic original/UAO history/split/save/reopen/
  PNG workflows and process restart (`final-bank-matrix.log`). Each stage uses
  the established 120s headless wrapper.
- `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --view --config .local-corpus/moebius-experiment/default-uao-v1/config.json`:
  passed (`personal-view.log`); existing development CSP warning only.
- `npm run test:big5`: 924 passed, one optional configured-resource skip, zero
  failures, 925 total (`public-core.log`). No broader aggregate rerun claimed.
- `git diff --check`: passed. Changes remain unstaged; no commits or pushes.

Source SHA-256: CSS `dde0745d37cdd0459edad009f353f01c024d197c6d3c8aae4bf2e660445a93d7`;
view test `1c9dd2f3d8c78c53cbe972a50982f3104f799363aca52d7a47f573596c86031c`.
Log SHA-256: matrix `b0acdfa27526a2bb5d02627186edc300ead3bb392add78808bc36fc70b5aabcb`;
personal view `bad0cb6ffb27f800342ac1b34afa629d5ef4abb84cffc4088fd9fb954301b5ff`;
core `d77484b23bcb7dfecc0478dbd7fe51f73a1cef88f5487b32785b9f6d19d534fb`.

Earlier font/outline acceptance remains intact. The user's “perfect” response
accepts this scoped alignment refinement as user-reported desktop feedback,
separate from automation; no individual platform runs or broader platform
readiness are inferred. Settings remains deferred; no broader milestone completion.

### Left-sidebar typing palette — 2026-10-22

The user approved replacing only the Typing Colours dropdowns with an original-
Moebius-style 48px left sidebar: overlapping 24px FG/front-upper-left and
BG/rear-lower-right previews, then sixteen swatches in two columns of eight.
Left click selects FG; right click or Ctrl+left click selects BG. BG 8–15 is
refused with an explanation and unchanged BG under the existing working profile.
The requested 16-colour-background idea is recorded in `docs/final-polish.md`,
not implemented or treated as an inherent Big5 restriction.

- [x] Recheck branch `p5.1.a`, HEAD `f854970`; preserve backlog changes.
- [x] Implement isolated palette test-first with Luna/medium; Sol owns integration.
- [x] Migrate existing UI test consumers with Luna/low; retain real swatch input.
- [x] Independent Sol/medium review and scoped correction review.
- [x] Final sequential isolated-headless matrix and production capture inspection.
- [x] User desktop acceptance: “looks good - feature accepted” on 2026-10-22.

Changes: new `app/big5/typing-palette.js`, integration in `app/big5/panel.js`,
and scoped styles in `app/css/big5.css`. Legacy sidebar tools stay hidden; other
tool controls stay in the panel. Palette values come from the existing rendering
configuration. Real buttons retain keyboard focus/activation and separate FG/BG
selection markers; previews are display-only. Modal/resource/disposal guards and
authoritative session updates cover the external sidebar. Pending colour intent
survives intermediate stroke publications, settling when queued commands finish
or invalidating across document epochs/closed/blocked states. Existing strokes
retain their captured colours. Big5-only border-box outer widths prevent float
rounding from dropping the toolbar below the sidebar at fractional zoom.

Tests: new `typing-palette-{harness,tests,production-tests}.js`; production palette
stage added to the default editing harness. Existing editing, selection, stamp,
freehand, colour and shape-tool consumers now use swatches, not hidden dropdowns.
Production checks include trusted left/right/Ctrl input, keyboard Space, unchanged
artwork/history/Redo, bright-BG refusal, chooser guards, and artwork coordinates
at zoom 0.5/1/1.5/2. A two-gated real Freehand regression reproduces the review's
queued-FG/BG race and verifies captured stroke colours and exact Undo afterward.

Logs/capture/identity manifest remain local and ignored under
`.superpowers/sdd/2026-10-22-p5-1a-typing-palette/`.
`integration-red.log` records the hidden-sidebar failure; `layout-red.log` the
fractional-zoom float failure; `queued-palette-red.log` the lost pending FG;
`markers-red.log` the unscaled selection marker. Their corrected checks pass.
The initial component RED was an opaque missing-module renderer error, not
behavioural product-RED evidence.

Final commands, all exit 0 on the final source/test/CSS state:

- `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/typing-palette-harness.js`
  (`component-final.log`).
- `npm run test:big5-all`: configured core **925 passed, zero failed/skipped**,
  followed by aggregate Electron/authentic workflows (`aggregate-final.log`).
- `npm run test:big5-banks -- --config .local-corpus/moebius-experiment/default-uao-v1/config.json`:
  all six sequential stages (`banks-final.log`).
- Additional headless Electron harnesses use the same `timeout --kill-after=5s
  120s bash scripts/headless-run.sh node_modules/.bin/electron` prefix and explicit
  `--config .local-corpus/moebius-experiment/default-uao-v1/config.json` suffix:
  `personal-bank-harness.js --view`; `{lines,rectangles,ellipses,eyedropper,fill}-harness.js`;
  `colorize-harness.js` separately with `--interaction` and `--authentic`;
  `split-drawing-harness.js` without a stage flag and with `--authentic`;
  `artist-workflow-harness.js` separately with `--new`, `--ordinary`, `--split`,
  `--comparison`. Logs are the corresponding `*-final.log` files.
- Production capture uses the same headless prefix with the local `capture.js`;
  `production.png` inspected; geometry confirms 48px sidebar and overlapping
  24px previews. This is not desktop compositor evidence.

All Electron checks retain authenticated isolated Xvfb, TCP disabled and pinned
software runtime. Aggregate uses the unchanged original `profile-v1` config;
explicit full-UAO checks use the profile/font/10×20 geometry documented above.
`verification-sha256.txt` records source/test/config/wrapper and final-log hashes;
manifest SHA-256 `691b0300a8e59f8eda5b8080642e0b6bbb8148100ad258a469208e01771eff7f`.
Aggregate log SHA-256 `b73dd52aabbc8ccb5c7fdc37b933be326fae797a41d6fdad418b9d1ebaaf58aa`.

Next: normal desktop launch to inspect overlapping previews, palette appearance,
left/right/Ctrl colour selection and continued artwork editing. No desktop,
Windows/macOS, BBS compatibility or milestone acceptance is inferred. All changes
remain unstaged; no agent staging, commits, pushes or publication.

#### User acceptance — 2026-10-22

The user reported “looks good - feature accepted”, explicitly accepting this
scoped left-sidebar typing palette. This is user-reported desktop acceptance,
separate from the automated evidence above; individual platform runs and every
interaction were not separately reported. No broader P5.1.A/P5, Windows/macOS
readiness or BBS compatibility acceptance is inferred. Sixteen-colour backgrounds
remain deferred in `docs/final-polish.md`.

Fresh Git inspection found clean `p5.1.a` at user-managed commit `719e54c`
(`color squares`) before this acceptance note. Only this documentation update is
left unstaged; the agent performed no staging, commits or pushes.

#### Borderless palette refinement — 2026-10-23

The user approved removing the distracting grey borders between the sixteen
swatches, retaining 24×24 sizing, selection markers, keyboard-focus outline,
controls and overlapping FG/BG preview borders. Initial Git state was clean at
`01800d1` (`feature approval`). Luna/low implemented test-first; Sol reviewed the
two-file diff and independently verified it. Only the swatch border changes to
zero in `app/css/big5.css`; `test/electron/typing-palette-tests.js` checks all
sixteen computed borders, touching horizontal/vertical edges and intact preview
borders alongside existing geometry/interaction assertions.

Local logs: `.superpowers/sdd/2026-10-23-palette-borderless/` (ignored).
`red.log` fails specifically on nonzero swatch borders; `green.log` passes.
Final coordinator checks, all exit 0:

- `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/typing-palette-harness.js`
  (`component-final.log`): layout, colours, accessibility, guards and disposal.
- `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/editing-harness.js --palette`
  (`production-final.log`): four groups, including trusted colour input and
  shifted artwork coordinates at zoom 0.5/1/1.5/2.
- `npm run test:big5` (`core-final.log`): 924 passed, one optional configured-
  resource skip, zero failures, 925 total. No broader aggregate rerun claimed.
- `git diff --check`: passed.

Electron checks use the established authenticated isolated Xvfb wrapper and
pinned software runtime with unchanged original `profile-v1` configuration.
CSS SHA-256 `9631ec62b78158b239b1a49594564589947d0e729dc29971ddc2125b58f0edc3`;
test SHA-256 `d833891efa400e1d2e3b4473d45746ffd7ad89a90ee91c21a7ce740d5f62696a`.
Desktop appearance acceptance for this refinement remains pending; earlier
palette acceptance stands. Changes remain unstaged; no agent Git mutations.

#### Moebius visual swatch order — 2026-10-23

The user identified the remaining apparent edge effect as chromostereopsis and
requested Moebius's colour arrangement. They approved matching display order
without changing canonical colour identities or selection behaviour. This is a
user-reported perceptual explanation, not an independently established diagnosis
or evidence about the upstream author's intent.

Investigation of the local lossless Windows crop
`.local-corpus/intake/other/colorgrid_v1.png` found all fourteen unselected
24×24 swatches contain exactly 576 identical RGB pixels each; only the two
selection markers introduce blended pixels. A Linux probe likewise found solid
pixels with both native button appearance and `appearance: none`. Therefore no
speculative button-appearance, anti-aliasing, filtering or RGB changes were made.
The crop remains local; it is not bundled or committed.

Read-only upstream inspection confirmed EGA colour-name order in
`/home/me/repo/moebius/app/libtextmode/palette.js`, appended in that order by
`app/document/palette.js`, with two eight-row columns in `app/css/document.css`.
Our working profile uses ANSI indices instead. `app/big5/typing-palette.js` now
maps visual/DOM/tab positions to canonical indices
`[0,4,2,6,1,5,3,7,8,12,10,14,9,13,11,15]`.
Left column: black, blue, green, cyan, red, magenta, yellow/brown, light grey;
right column: bright counterparts. Exact RGB values remain the active profile's,
not Moebius's EGA RGB values. Borderless geometry, previews, markers, focus,
guards, bright-background policy and artwork/storage/rendering remain unchanged.

Initial Git state: clean `p5.1.a`, HEAD `ef6220d` (`shading boxes v1`).
Luna/medium implemented the settled slice test-first; coordinator Sol performed
the scoped spec/quality diff review and final verification. Component assertions
cover explicit DOM order, actual column/row edges and all sixteen unchanged
RGB/index/value/accessibility identities. Blue/red pointer selections verify
canonical FG/BG indices, with existing interaction guards retained. Production
assertions cover the real sidebar order and existing trusted interactions.

Logs: `.superpowers/sdd/2026-10-23-palette-order/` (ignored). `red.log` fails on
the original DOM order; `green.log` passes. The first aggregate run exposed an
obsolete numeric-order expectation in `editing-tests.js:57`
(`aggregate-old-order-failure.log`); it was updated to the approved explicit
Moebius order, not removed. Final coordinator commands, both exit 0:

- `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/typing-palette-harness.js`
  (`component-final.log`): layout, selection, accessibility, guards and disposal.
- `npm run test:big5-all` (`aggregate-final.log`): configured core 925 passed,
  zero failures/skips, then aggregate Electron and authentic workflows passed;
  includes four production-palette, eight panel and ten input assertion groups.

Electron checks use the established authenticated isolated Xvfb wrapper, TCP
disabled, pinned software runtime and unchanged original `profile-v1` config.
`git diff --check` passed. Source SHA-256
`11b658adc75a078e7ed0884bf0c016b3b9a6e0e41f818e57a2379d81d51dacad`;
component test `a5490d245711ca0b65f0aa741932254af71657c166a8be81dc5478ba2b83fde7`;
aggregate log `0a95662cbf3b67d790ab552378301a7d7a294956137a978250da3ab7aac4b100`.

Next: user Windows feedback on comfort with the reordered colours. Automated
checks do not establish perceptual relief, desktop acceptance or broader platform
readiness. Previous palette acceptance stands; acceptance of this refinement is
pending. All changes remain unstaged; no agent staging, commits or pushes.

User feedback on 2026-10-23: “looks good”, accepting the scoped Moebius swatch-
order appearance refinement and superseding its pending appearance note above.
This is user-reported visual acceptance, not a separately reported measure of
chromostereopsis relief or broader platform/milestone acceptance. Automated
evidence is unchanged. The agent left the changes unstaged and performed no
staging, commits or pushes.
