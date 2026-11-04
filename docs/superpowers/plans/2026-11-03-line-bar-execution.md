# Line upper-bar execution

## Approved bounded chat design

User selected Line next and approved the Line-only scope: compact centred shared
bar and rendered glyph chooser, replacing Line's full bank and mode dropdown.
Colorize/fg./bg. stay functional through existing line routes and channel state.
Half Block, Blink, Replace and Split color/right swatches remain visibly pending
and inactive; no new line algorithms. Preserve geometry, preview/cancellation,
whole-character integrity, Undo/Redo, bottom errors, Draw and unrelated tools.
Standalone Colorize retirement is not authorized.

Starting state: clean `p5.1.a`, HEAD `bdafa69` (user commit “new draw bar header”).
Draw and Select/Text are accepted; no repeat acceptance required. No Git writes.

## Execution checklist

- [x] Inspect current panel, Draw view, line input and interaction tests.
- [x] Obtain approval of bounded chat design.
- [x] Witness focused RED; implement scoped Line integration and fixture migration.
- [x] Run focused tests and final affected matrix; record exact resource identities.
- [x] Independent Sol review and any corrections/reverification.
- [x] Report results and request Line-only desktop acceptance (acceptance pending).

Meaningful panel/chooser/channel/history integration is assigned to Sol/medium,
explicit `openai/gpt-6.1-sol#medium`; settled small work would use Luna instead.
Use existing local resources and authenticated isolated Xvfb via
`scripts/headless-run.sh`, never the desktop. Logs: `/tmp/opencode/line-bar/`.
No palette/profile/storage changes, asset acquisition or platform/BBS claims.
Known separate legacy Fill/split/artist-new, Settings Fill border and standalone
personal-bank-view failures remain exclusions, not passing results.

## Verification contract

New focused production checks: Line layout/themes at 1200/800/533px and high zoom,
real glyph chooser/Cancel/Manage, functional Colorize and channels, pending controls,
state isolation/modal guards, preview errors and unchanged artwork on navigation.
Retain existing line interaction/cancellation/history and authentic save/reopen/PNG
checks with exact assertions, migrating only obsolete UI access.
Run `npm run test:big5-all` plus relevant Draw, Select/Text, line, rectangle,
ellipse, standalone Colorize, chooser and notification checks. Public core remains
distinct from configured core. Final commands/results and hashes follow below.

## Implementer preflight blocker — selected-unit Apply colours

Source inspection at `bdafa69` found artist-accessible behaviour not replaced by
the approved Line Colorize controls. `panel.js:53–68,115–116` exposes the sampled
left/right selectors, Split colours checkbox and Apply colours in both Line modes.
Apply targets the **selected unit**, independently of the next line gesture;
Split Apply assigns independent foreground/background pairs to its two halves
(`operations.js:17–26`). Line Colorize instead paints the physical cells crossed
by the line using one sidebar pair and channel flags (`input.js:93–107`,
`colorize-edit.js:40–43`). It cannot replace independent two-half Apply.

Hiding the old controls to obtain the approved compact bar would remove that
Line-accessible operation; retaining them would change the proposed bar and its
height. Select/Text already intentionally removed Apply; that approval does not
authorize removing it from Line. Other unmigrated shape bars still expose it,
but relocation/access through another tool is not an approved Line replacement.

Per the supplied stop/escalate instruction, implementation is paused pending an
explicit decision: intentionally retire these selected-unit controls from Line,
or approve an accessible retained/relocated UI. No production/test files changed,
no RED/GREEN or Electron runs claimed, and no Git writes performed. Preflight
record: `/tmp/opencode/line-bar/preflight.json`. Coordinator owns resolution and
independent review; desktop acceptance remains pending.

### Resolution

The user explicitly approved removing the old Line controls and clarified the
Colorize gesture: without mouse movement it acts as a stamp, otherwise a line.
Proceed with existing Line Colorize click/drag semantics (physical-cell channel
painting), not a new selected-unit Apply operation. Independent two-half
recolouring remains pending with Split color; shared operations and other tools
remain unchanged. The new Colorize button is functional, not Draw's placeholder.

## Implementation and implementer verification

Line now uses the compact shared Draw presentation with a separate Line view and
rendered exact-byte chooser. It replaces Line's full bank, mode dropdown and old
selected-unit Apply controls only. Functional Colorize toggles back to character
mode; fg./bg. choices persist across toggles and use the existing shared channel
state. Click paints the clicked physical cell, drag paints crossed line cells,
and no channels is a no-op. Half Block/Blink/Replace/Split color/right swatches
remain disabled and explained as pending. Draw's existing defaults, split colours
and palettes remain intact; Rectangle/Ellipse Apply and standalone Colorize stay.
No input geometry, editing algorithms, profile, palette, storage or assets changed.

Production files: `app/big5/{draw-bar-view,panel}.js`, `app/css/big5.css`.
Added `test/electron/line-bar-process-tests.js`,
`line-preview-feedback-process-tests.js` and `line-control-lifecycle-tests.js`.
Shared preview feedback assertions now accept a Line family while retaining the
default Draw run. Migrated visible UI access in `chooser-controls.js`,
`tool-controls.js`, `lines-tests.js`, `toolbox-tests.js`, and the approved compact
Line height expectation in `select-text-bar-process-tests.js`. State/history,
byte-identity, authentic lifecycle and PNG assertions remain exact.

RED evidence: `red.log` fails on artist access to the missing Line glyph button;
`preview-red.log` fails on the missing Line preview warning. A further real-panel
deferred-channel test caught intent reviving after chooser open/close
(`channel-lifecycle-red.log`). A Line-specific transition-owner check now rejects
that intent across modal/admission round trips; Draw's control path uses the
unchanged default guard. GREEN covers modal, saving/blocked round trips, document
epoch, blur, drain refusal, tool change and disposal without channel/artwork drift.
Preview tests cover current warning/accessibility, recovery and stale request,
tool/document/disposal suppression.

Final tested production state has the following results:

| Check | Result / local log |
| --- | --- |
| `npm run test:big5-all` | Exit 0; configured core 1086/1086, zero skips/failures, then complete Electron and authentic-workflow stages; `aggregate-verified.log` |
| Public core `env -u MOEB5_LOCAL_CONFIG npm run test:big5` | Exit 0; 1085 pass, one optional resource skip, zero failures; `public.log` |
| New Line bar + preview/channel lifecycle checks | Both exit 0; `line-final-corrected.log`, `line-preview-final-corrected.log` |
| Existing full Lines interaction/authentic | Exit 0; exact held/cancel/history, two authentic files, genuine Close/reopen/continued edit and PNG; `lines-final-corrected.log` |
| Draw process + preview feedback + split harness `--draw-controls` | All exit 0; `draw-final-corrected.log`, `draw-preview-final-corrected.log`, `draw-controls-final-corrected.log` |
| Select/Text, Rectangles, Ellipses | All exit 0; corresponding `*-final-corrected.log` files |
| Standalone Colorize interaction/authentic + notifications | All exit 0; corresponding `*-final-corrected.log` files |
| Focused unified picker assertions | Exit 0; exact collections/identity, Cancel, personal/assignment and peer shrink; `unified-picker.log` |
| Standalone character-bank `--view` | Exit 1 at its 480px full-bank scroll-reach assertion (`character-bank-view-tests.js:160`); `chooser-view.log`. Same failure with pre-change `bdafa69` CSS in `chooser-baseline-result.log`; unchanged assertion, not reported green. |
| `git diff --check` | Exit 0 |

All Electron commands above use isolated authenticated Xvfb through the tracked
wrapper and the original 120-second timeout/software runtime. Line measured
58/58/90px toolbar height at effective widths 1200/800/533 in both themes, centred
without horizontal overflow; 150% zoom remains reachable. Glyphs retain native
20×20 rendering in a 22px well. Checks explicitly cover Colorize click without
movement on a continuation half, FG-only/BG-only/both/no channels, mode retention,
channel/mode changes canceling held candidates, chooser/Cancel/Manage and pending
control/tool isolation. These are automated checks, not desktop acceptance.

Both shipped and local profile-v1 configs validate with `loadLocalConfig`.
Semantic profile fingerprints are respectively `c7ae48e7…` and `d56bae3c…`,
distinct from raw profile JSON SHA-256 `7dec0290…` and `9a1fbca1…`.
Font SHA-256 remains `fe952e55…`, face 0, runtime
`linux-electron-28.0.0-chrome-120.0.6099.56-software`. The aggregate's auxiliary
expanded profile is recorded separately. Authentic `376.ans` / `503.ans` retain
their intake hashes (`c73415d5…` / `c81d64f4…`). Full paths and complete hashes are
local in `resources.json` and the final manifest, not third-party asset copies.

All logs are under `/tmp/opencode/line-bar/`. Authoritative implementer manifest:
`final-verification.json`, with exact commands/exits, final source/test/config
hashes, semantic/raw resource identities, authentic hashes and log hashes.
`verification-corrected.json` is its focused-run input; earlier manifests/logs are
intermediate evidence only. Initial aggregate/Select fixtures failed on obsolete
Line controls/height and were migrated, not weakened. An accidental 1000ms outer
shell timeout on the first aggregate launch, a missing `python` alias, and two
local baseline-probe bootstrap errors are disclosed in the final manifest; none
are product RED/GREEN. No timeouts or product assertions were relaxed.

Known separate Fill/split/artist-new, Settings Fill border and standalone personal
view failures remain untouched, not resolved by passing focused checks. Independent
Sol review and final coordinator aggregate/acceptance decision remain pending.
No Git staging/commit/push/reset or desktop/platform/BBS acceptance claim.

## Independent review and coordinator verification

Independent `openai/gpt-6.1-sol#medium` review found no Critical, Important or
Minor issues across the full source/fixture delta and new tests, including
lifecycle ownership, retained channels, mode-switch cancellation, pending controls,
preview retirement and Draw isolation. No weakened product assertions were found.
Reviewer independently ran Line bar and preview/channel lifecycle checks: exit 0
for both, using the required 120-second isolated-headless invocations; 225 manifest
identity checks matched. This is code/test review, not desktop acceptance.

Coordinator independently verified 190 source/test/config identities and 63
log/resource identities against the implementer manifest, with zero mismatches.
An initial log-check script used relative log names from the repository root and
failed before comparing logs; resolving them from the manifest directory passed.
No product test failure is inferred from that bookkeeping error.

Fresh coordinator focused checks (exit 0):

- `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/line-bar-process-tests.js`
  — `line-coordinator.log`: both themes, 1200/800/533px (58/58/90px heights), centred
  groups, real chooser/Cancel/Manage, physical-cell click/drag channels, pending
  controls, cancellation and tool isolation.
- `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/line-preview-feedback-process-tests.js`
  — `preview-coordinator.log`: real bottom preview warning/recovery, obsolete
  tool/document/disposal suppression and queued channel ownership guards.
- `git diff --check` — exit 0.

Fresh coordinator `npm run test:big5-all` exited 0: configured core 1086/1086,
zero failures/skips, followed by complete Electron and authentic-workflow stages.
Log: `/tmp/opencode/line-bar/aggregate-coordinator.log`. Final source/test/resource
identities still match the implementer manifest; coordinator snapshot with fresh
log hashes is `/tmp/opencode/line-bar/coordinator-final-verification.json`.
UI conventions now describe the Line slice in `docs/development/ui-style.md`;
documentation edits do not change tested code. No review corrections were needed.

## Scoped Line desktop acceptance requested

Launch normally using existing local resources. In Line, check the compact bar,
glyph chooser/Cancel/Manage and narrow wrapping. Draw a character line, then toggle
Colorize: click without movement, drag a line, and try fg./bg. separately and
together. Verify Undo/Redo, chooser/tool changes cancel held previews, and returning
to Draw preserves its accepted split controls. Optionally save/reopen and export
PNG during this check. Pending controls must not edit artwork. Line acceptance
is pending; do not start Rectangle or retire standalone Colorize automatically.

## Confirmed follow-up — Colorize split toggle

During desktop feedback the user noted that current physical-cell Line Colorize
can create split colours while Split color remains deferred. They confirmed the
intended future toggle for clicks and dragged lines: OFF recolours whole characters
uniformly with sidebar colours; ON allows independent sidebar-left/right-swatch
colours. Preserve fg./bg. channel choices. Recorded in `docs/final-polish.md`;
no implementation of that follow-up or Line acceptance is inferred. Current
physical-cell behaviour is not the completed future toggle contract.

## User acceptance

The user subsequently said “line accepted i gues”. Record this as scoped
acceptance of the current Line UI slice, with the Split color toggle follow-up
above still pending. It is not acceptance of future split recolouring, proof of
specific native test steps, or Windows/macOS/BBS validation. Rectangle remains
the next proposed bar; no implementation authorization is inferred from acceptance.
