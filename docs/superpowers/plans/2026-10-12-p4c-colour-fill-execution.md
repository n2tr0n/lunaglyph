# P4c first colour Fill — bounded execution ledger

Approved short chat design: user “yes”. Clean baseline branch `p4b`, HEAD
`420546f` (`p4c-ellipse`); accepted P4b recorded in the Ellipse ledger. Sol/medium
owns coupled local input/lifecycle/history/Big5-unit integration. No helpers,
Git writes, publication, dependencies or other documentation changes.

## Accepted contract

Fill is explicit opt-in, spaces/invisible characters only, using captured Typing
BG, not Colorize channel toggles. Ordinary ASCII byte 20 changes BG only;
other ASCII with FG=BG changes both. Big5 qualifies only when both halves have
FG=BG and share one BG; recolour both together, regardless of clicked half.
All visible characters and differently coloured/partly visible Big5 units are
whole-unit barriers, including visually space-like glyphs without FG=BG.
Match original committed flat BG; physical four-neighbour connectivity across
every cell in each eligible unit; no diagonals or row wrapping. Preserve bytes,
ownership, source/render configuration and editor context. One changed click is
one atomic render-before-commit full-context Undo/Redo. Barrier feedback is benign;
unchanged colour/failure never changes history, Redo, dirty state or display.

No held preview, selection-restricted mode, replacement, pixel flood, tolerance,
block/half-block classification, generic shape refactor or whole-P4 claim.
Bounded iterative traversal ≤80×300 cells, one candidate clone, visited owners.
Strict immutable own-data click capture; local input only, no native fill IPC.
Receipt/execution/post-render lifecycle/resource/input ownership guards. Destination
BG remains captured when Typing colours or channel controls change while queued.

## Tasks and verification

1. Read relevant existing model/history/session/input/panel/planners and test helpers;
   read TDD skill and writing-good-tests before product edits.
2. Genuine Node and pinned production UI missing-feature RED; implement narrowly.
3. Literal region, whole-unit barriers/bridges, exact preservation, history/noop/
   render failure/strict capture/queue ownership tests and production pointer checks.
4. Sequential isolated authenticated Xvfb default and original checks, public Node,
   retained shape checks and diff/identity checks. Coordinator owns independent
   review and aggregate/configured final matrix; Linux artist feedback pending.

Exact Electron commands: `timeout --kill-after=5s 120s bash scripts/headless-run.sh
node test/electron/fill-process-tests.js --config app/big5/data/default-config.json`;
original omits `--config`. Child 115s unchanged. Existing Linux Electron 28 / Chrome
120 software runtime, UMing face 0, 10×20 and exact palette/profile/font guards.
No concurrent Electron or user-desktop tests. Logs/JSON `/tmp/opencode/colour-fill-*`.

## Evidence

## Implementation and in-flight semantics

Changed production: `app/big5/{fill-edit,session,controller,input,panel}.js`.
Added `test/big5/{fill-edit,session-fill}.test.js` and
`test/electron/fill-{process-tests,harness,tests}.js`; this ledger is the only
documentation change. All changes are unstaged; no Git writes or helper agents.

The pure planner validates existing state/context, reads eligibility/colour solely
from original cells, uses a visited-owner bitmap and a bounded iterative queue,
and clones the candidate once (plus the required transaction-before copy).
Every physical half contributes four-neighbour edges; each whole owner paints
once. No font availability check or Unicode/pixel classification is involved.
The existing model, edit history, resources, storage and shape APIs are unchanged.

`session.fillArtwork(request, inputAllowed)` is local-only admission, not an allowed
generic `dispatch`/native command. Strict primitive own-data fields capture seed,
destination BG, epoch and profile without accessors/proxy traps. Controller/input
also retain the exact committed state, panel and resource owner at pointer receipt.
The queued work retains exact history/context/resources and rechecks admission
before planning and after asynchronous rendering; only then commits/publishes.
Failed/noop clicks do not commit or clear Redo. Barrier clicks only add benign
`FILL_BARRIER` feedback. Render failure or revoked ownership returns no candidate
render, preserving the existing display and history.

Input rejects another pointer press while a click is in flight and consumes one
following legacy mousedown even if the tool became Stamp; later Stamp compatibility
still works. Held move/up never flood again or start a selection drag. This is an
immediate click, not a held preview/commit gesture. Typing FG/BG and channel changes
while queued do **not** revoke the captured click: it paints the old captured BG,
then queued colour changes apply. Tool changes (including away/back), chooser
changes, quarantine/disposal, changed artwork/context, resource/document ownership
and competing artwork/destructive receipt revoke it. Save/Save As queue behind a
valid click and save committed work; Export PNG is destructive admission and
cancels a still-rendering click, exporting the prior committed work. Direct
prepare/activate cancel pending fill before waiting for edits. No extra modal or
new storage/lifecycle architecture was added.

## RED / GREEN and final focused verification

Commands ran sequentially, with all Electron on the tracked authenticated Xvfb
wrapper and unchanged 120s outer / 115s child bounds. No timeout, assertion,
resource or dependency relaxation, production test hook or aggregate matrix.

| Exact command | Exit / counts / wall duration | Log under `/tmp/opencode/` |
| --- | --- | --- |
| `node --test test/big5/fill*.test.js test/big5/session-fill.test.js` before product edits | 1; 0 pass / 4 fail; 0.111s; missing planner/local Fill API assertions | `colour-fill-node-red.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js --config app/big5/data/default-config.json` before product edits | 1; pinned startup passed, missing production Fill dropdown; 2.072s | `colour-fill-ui-red.log` |
| `node --test test/big5/fill*.test.js test/big5/session-fill.test.js test/big5/ellipse*.test.js test/big5/line-path.test.js test/big5/session-line.test.js test/big5/rectangle*.test.js` | 0; 64/64 (14 Fill, 50 retained shapes), no skips/cancellations; 13.481s | `colour-fill-node-final.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js --config app/big5/data/default-config.json` | 0; 13 PASS groups; 26.446s | `colour-fill-ui-default-final.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js` | 0; 13 PASS groups; 17.362s | `colour-fill-ui-original-final.log` |
| `npm run test:big5` | 0; 837 total / 836 pass / one existing optional local-fixture skip / no failures or cancellations; 60.928s | `colour-fill-public-final.log` |
| `git diff --check` | 0; 0.004s | `colour-fill-diff-final.log` |

Log SHA256s in table order:

- `b262904159632a542892bc2beb1ad53f15ea9e3f795d54c907d1dc6c2e5e88cf`
- `d4d0bd6d059439038e4db20c603790bfeb5a85a1eca56d0ba0669e39343948f1`
- `4e565628f07b46c2019a8ccbce798341bf6209a3c210e758c69181fa84b9684c`
- `43ced701eef54b3dcc2947af05331faf14dfba995d413a79096520f981984a37`
- `5ec62b79532c3775231a4ac4767ab2c39756e8b2ab441675957fd86db39e2877`
- `7f23775e83fe9228dccc0a115ef12b13b70fccfb2790a2c654d7a8966ded7d60`
- `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`

Exact command/exit/duration/hash JSON: `/tmp/opencode/colour-fill-red-results.json`
SHA256 `b4ee2d6c9aa568f7c590cc1709f86200e7c44b920c3eca415615620d204e6b5b`;
`/tmp/opencode/colour-fill-final-results.json` SHA256
`4fb42ad18ac34ca0c381ce62b376b1e12f5ddec48daa4c39f113e7b25ac60c18`.

Expanded tests also exposed immediate guidance not refreshing on tool change
(`colour-fill-ui-expanded.log`): guidance previously refreshed only on session
publication; it now refreshes with the existing tool controls. An isolated test
helper incorrectly passed the session instead of its snapshot to `context`
(`colour-fill-ui-expanded-2.log`); corrected in test utilities only. A further
test genuinely failed when artwork changed between pointer receipt and input
queue delivery (`colour-fill-receipt-red.log`, SHA256
`33dd31338a50f73a17b7683de7f93a214c4a236f203f2ae44cb5181ad5585890`).
Input/controller now compare the pointer-captured committed state identity;
the final checks above verify this regression. No headless timeout occurred.

## Coverage and resource evidence

Node literals cover four-way regions, disconnected diagonals, row-edge no-wrap,
ring holes/different colours, mixed space FGs, hidden ASCII identities/nonzero
seed colour, hidden alias Big5 from either half and vertical edges of both halves,
different flat half colours/one visible half/visible alias whole-unit barriers,
source bytes/rendering/cursor/selected-half preservation, and full 80×300 traversal.
Session checks cover unavailable glyphs (not needed), one full-context Undo/Redo,
barrier/noop/failed render checkpoint and Redo retention, strict capture/mutation/
accessor/proxy refusal, duplicate busy clicks, queued colour changes, changed
artwork, receipt/execution/post-render ownership, prepare/activate/open/close/
competing edits/PNG cancellation, stale epochs/profiles, closed/blocked/selection/
clipboard preview/destructive-pending guards and live Freehand/Colorize/all-shape
exclusivity. Maximum-grid **pure traversal** is not a maximum rendered-performance
or desktop responsiveness claim.

Trusted production pointer checks compare the real canvas to independently
specified literal region states rendered with the pinned renderer, not a fill
planner oracle. They cover held motion, both clicked Big5 halves, FG/channel
irrelevance, modifiers, selection/clipboard/chooser/native-Fill refusal, captured
BG under a render gate, repeat click, tool/chooser/native replacement/render
failure, and display/Redo retention. Isolated real bindInput/session tests cover
exactly-once legacy suppression, pre-delivery changed-state refusal, blocked/
ownership/quarantine/disposal; these simulated events are not native acceptance.

Both profiles exercise authentic 503/B5-0021 and 376/B5-0012. Literal regions:
503 initially spaces (27,0)/(28,0), then isolated space (72,17) plus hidden A269
(73,17)/(74,17); the hidden continuation is clicked. 376 fills its left exterior:
11 cells in cap rows 0/22 and 9 cells in each middle row 1..21 (211 spaces), then
recolours that region after reopen. Authentic 503 ordinary F9DD is a whole-unit
barrier; authentic 376 split A2AB is a barrier from either half. **503 contains no
split units**; split authentic evidence belongs to 376, not both fixtures.
Exact full-state Undo/Redo, source/resources, genuine editable file contents,
two real Close/reopen cycles per fixture, continued fill and artwork-only PNG
pixel equality to the editor canvas are checked. Save/PNG calls use production
`ui.command`, **not native Save/PNG menus/dialogs**; native replacement uses IPC.

Default config `app/big5/data/default-config.json`: SHA256
`91eb2e14cf37ef50da0f62b14bb1b1a17356220e3b140bb6060fcfae1d005792`,
profile `c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`.
Original `.local-corpus/moebius-experiment/profile-v1/config.json`: SHA256
`182228fc0dbaaaaf6fb5647c08f9470002c381abbcc42bba9ecaf169167ccd5a`,
profile `d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`.
Both pin UMing face 0, font SHA256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`,
`linux-electron-28.0.0-chrome-120.0.6099.56-software`, 10×20 and exact existing
16-colour palette. Default synthetic integration exercises A2CC; original uses
supported A262 (no original-profile A2CC claim). Authentic source hashes unchanged:

- 503: `c81d64f4b269847e10609d3b8a4e9b0b377dd2a979eaf0ef9733d85026b9a3e0`
- 376: `c73415d547e21cf9e0685ac15802796a8678fa0dee284b3adf76d949dbfdf4b5`

All 393 source/test/script/config/profile/font/fixture and preserved Ellipse-ledger
identities remained unchanged during final verification.
`/tmp/opencode/colour-fill-verified-identities.json` SHA256
`cc68a3a46612d59f05cf54404b088ed803d1e89f8985ea76b8f78f8abd9d181c`;
`/tmp/opencode/colour-fill-identity-recheck.json` SHA256
`50fe4347fe35c028ba038b92a516613792d1d78371fabe005599166d97d46220`,
zero mismatches. Only this execution documentation changed afterwards.

## Independent review and coordinator closeout

Independent Sol/medium review found one important input-cleanup defect: a Fill
pointerdown followed by blur without pointerup retained `fillGesture`, swallowing
the first fresh click, including after document/shortcut reset. Four real
`bindInput`/session tests in `test/big5/fill-input.test.js` reproduced this RED
(0/4). A scoped Luna/medium correction clears only `fillGesture` in `blur()`;
in-flight `fillBusy` and exactly-once legacy mouse suppression remain unchanged.
The four cases passed GREEN; focused shape/Fill tests passed 68/68. Independent
Sol correction review passed SPEC/QUALITY with no remaining findings; its focused
18/18 run is `/tmp/opencode/colour-fill-review-correction.log`, SHA256
`2c8eaf41909ddd55227bf9054a02b8b7076fea512ebf38fca45a28342bd9e919`.
RED/GREEN commands, durations and hashes are retained in
`/tmp/opencode/colour-fill-blur-results.json` and the blur logs. No native desktop
claim follows from the minimal Node event targets.

The first coordinator matrix passed 18 commands, then correctly failed aggregate
core on the four newly added RED tests before correction; banks/corpus were not
reached. This superseded run is retained in
`/tmp/opencode/colour-fill-coordinator-final-results.json`, not passing evidence.

The corrected-state coordinator matrix completed all **21 commands, exit 0**:

- Public core: 840 passed, one existing optional skip (54.123 s).
- Fill Electron: default and original profiles, 13 PASS groups each
  (25.293 s / 17.267 s), using the exact headless invocations above.
- Accepted Ellipses/Rectangles/Lines, Eyedropper, Colorize and Freehand regressions
  passed under their existing profile configurations.
- `npm run test:big5-all`: configured core 841/841, 86 PASS groups; 313.731 s
  overall, with unchanged sequential per-group 240-second limits.
- Default banks: 26 PASS groups (64.601 s); authentic P1a corpus: exit 0 (4.733 s).

Exact commands, exits, durations, counts and SHA256 log hashes are in
`/tmp/opencode/colour-fill-corrected-final-results.json`; logs are
`/tmp/opencode/colour-fill-corrected-final-00.log` through `-20.log`.
The corrected run adds the four-case input test to the identity inventory:
394 source/test/config/resource identities stayed unchanged and all 21 log hashes
matched, checked again at closeout. Inventory/recheck:
`/tmp/opencode/colour-fill-corrected-identities-before.json` and
`/tmp/opencode/colour-fill-corrected-identity-recheck.json`.
Only this execution documentation changed afterwards. All agent changes remain
unstaged; no Git writes occurred.

## Scoped Linux artist acceptance

The user reported “all tests passed” after the coordinator's desktop checklist:
ordinary launch; connected blank-area Fill using Typing BG; visible/split barriers;
one-step Undo/Redo and same-colour no-op; missing-release focus recovery; editable
save/Close/reopen/continued fill; and PNG. This is user-reported scoped Linux
acceptance, not independently observed desktop evidence. Together with the
automated checks and independent review, it closes this bounded P4c first Fill
slice. Existing P4b acceptance remains unchanged.

## Remaining limits and next slice

Next on the roadmap is P4d split-colour workflow design; no implementation is
authorized by this acceptance. Neither automated checks nor this scoped feedback
establish maximum rendered performance, whole-P4 completion, Windows/macOS
readiness, IME support, block/half-block fills, ANSI export or BBS fidelity.
