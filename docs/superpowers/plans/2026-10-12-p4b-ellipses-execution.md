# P4b Ellipses — bounded execution ledger

Approved chat design: user “looks good; approved”. Baseline `p4b` at `bcef2d3`
(`p4b-2`). Sol/medium owns coupled lifecycle/history/shared input integration.
No helpers, Git writes, publication, dependencies or authoritative-document edits.
Preserve the coordinator's Rectangle acceptance ledger update. TDD skill and
writing-good-tests reference read before tests/product edits.

## Contract and tasks

- Ellipse — Character / Colorize, default Outline and relevant Outline/Filled
  selector. Primary unmodified drag supplies inclusive opposite bounding corners.
  Actual artwork held preview, replace from committed base, one changed release
  transaction with full-context Undo/Redo. Click once and row/column degenerates.
- Width 1 ASCII/physical-cell Colorize, width 2 Big5; start-anchored floor grid,
  preserve odd reverse -1 and no-fit last-column anchors for planner skips.
- Exact bytes/aliases, uniform Character halves and old-colour remnants;
  independent physical-half Colorize channels (FG only default), no glyph check.
- Strict immutable bounded own-data commands, explicit three-family token
  matching including ended tokens; Lines-only APIs remain Lines-only.
- Reuse selection/clipboard/freehand/chooser/quarantine/pending lifecycle guards,
  receipt/execution/post-render ownership checks and frozen first-release input.
  Cancel/failure/no-op cannot mutate history/Redo; Save/PNG exclude candidates.
- Geometry ≤24,000 unique anchors, planner batches ≤128; no aspect correction,
  circle modifier, CP437/half-block/shading, model/storage/resource redesign.

Tasks completed: geometry/session and production dropdown genuine RED; narrow
shared implementation; literal geometry/property and real session/input/authentic
coverage; focused retained Line/Rectangle tests, sequential default/original
Ellipse Electron checks, public Node suite and diff check. Coordinator retains
independent review, aggregate/configured final matrix and Linux artist feedback.

Electron commands use isolated authenticated Xvfb via tracked wrapper only:
`timeout --kill-after=5s 120s bash scripts/headless-run.sh node
test/electron/ellipses-process-tests.js --config app/big5/data/default-config.json`;
original omits `--config`. Child 115s unchanged. UMing face 0, Linux Electron 28 /
Chrome 120 software, 10×20, existing palette, mandatory authentic local resources.
No concurrent Electron; true headless timeout requires STOP/diagnosis.
Logs `/tmp/opencode/ellipses-*.log`.

## Evidence

## Implementation and bounded rasterization

Changed production paths: `app/big5/{stroke-path,line-command,session-line,
session,input,controller,panel}.js`. Added `test/big5/ellipse-{path,session}.test.js`
and `test/electron/ellipses-{process-tests,harness,tests}.js`. This ledger is the
only agent documentation change; the existing modified Rectangle ledger is
preserved, SHA256 `b05f2f474cd87730392cee26aab3275ed20eaecc1402c6668afda18839c20bbf`.
All changes remain unstaged. Read-only Git recheck: `p4b`, `bcef2d3` (`p4b-2`).

The narrow rasterization is defined in brush-grid coordinates, not display pixels.
Let `a` and `b` be the inclusive box's horizontal/vertical endpoint differences.
Use doubled center-relative coordinates, so odd/even centers need no fractional
arithmetic. For each row, round its ideal ellipse X intersection to the nearest
same-parity grid distance, comparing squared integer midpoints against
`a²(b²-dy²)`; ties round outward. Mirror left/right. Likewise sample every column
and mirror top/bottom. Union both axis samples in a bounded bitmap, then emit
unique row-major anchors. Both-axis sampling keeps very flat/tall outlines
connected. Filled spans each row's outermost perimeter anchors inclusively and
therefore includes the identical Outline without holes. Zero axis length becomes
the inclusive straight line. All integer products are safely bounded by the
80×300 supported artwork domain. No legacy center/radius code or assets copied.

Hand-drawn examples pinned independently in tests:

```text
2×2    3×3    4×4     5×5
##     .#.    .##.    .###.
##     #.#    #..#    #...#
       .#.    #..#    #...#
              .##.    #...#
                      .###.
```

The shared coordinator now compares the complete Line/Rectangle/Ellipse family,
identity, epoch and profile for active **and ended** tokens; no binary Rectangle
versus Line classification remains. Geometry selection is only the three settled
shapes, not a new arbitrary-type framework. Existing Lines-only exports/capture
and Rectangle API remain. The render-only `snapshot().line` slot, existing model,
storage, resources, planners, history and preview renderer are unchanged.
Candidates rebuild from the same committed context in ≤128-anchor batches.
First-release input guards are unchanged; Ellipse regressions exercise duplicate
up/repeat press under a render gate and separate post-release tool/style cancel.

## Genuine RED and final GREEN

All commands below have complete local logs. Electron ran sequentially on
isolated authenticated Xvfb with the tracked wrapper, original 120s outer / 115s
child bounds and exact resource guards. No assertion/deadline/resource relaxation,
test-only production hook, helper agent or aggregate matrix was used.

| Exact command | Exit / counts / wall time | Log under `/tmp/opencode/` |
| --- | --- | --- |
| `node --test test/big5/ellipse*.test.js` before product edits | 1; 0 pass, 2 fail, no skips/cancellations; 0.116s; missing geometry and unsupported Ellipse commands | `ellipses-node-red.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/ellipses-process-tests.js --config app/big5/data/default-config.json` before product edits | 1; pinned startup passed, production Ellipse dropdown absent; 2.367s | `ellipses-ui-red.log` |
| `node --test test/big5/ellipse*.test.js test/big5/line-path.test.js test/big5/session-line.test.js test/big5/rectangle*.test.js` | 0; 50/50 (18 Ellipse + 13 retained Line + 19 retained Rectangle), no skips/cancellations; 13.460s | `ellipses-node-final.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/ellipses-process-tests.js --config app/big5/data/default-config.json` | 0; 15 PASS groups; 45.395s | `ellipses-ui-default-final.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/ellipses-process-tests.js` | 0; 15 PASS groups; 28.307s | `ellipses-ui-original-final.log` |
| `npm run test:big5` | 0; 823 total, 822 pass, 1 existing optional local-fixture skip, no failures/cancellations; 59.495s | `ellipses-public-final.log` |
| `git diff --check` | 0; 0.006s | `ellipses-diff-final.log` |

The public suite skip is the existing optional authentic inventory check without
`MOEB5_LOCAL_CONFIG`. It is not configured-core evidence; the two focused Electron
runs separately require authentic local resources. Intermediate expanded Node
and default production runs also passed; final logs above supersede their state.
No unexpected product or setup failures occurred after initial missing-feature RED.

Log SHA256s in table order:

- `52a48cc2a2fb975f0d3edf5e726e3c43f9c932d7ae07a71614342711448a508e`
- `635e277e93883f17401843f832d59c44c84dd24666736e618cddf10ba2921b5c`
- `1b2c8257f1b0a05a56670532bc31679c4226c7f92cc6fea34ff68b5cb69b9b24`
- `1a314a10ae8e8117b5265f90738cc6bd16e92aa5be137e66f75b5fe95396ee13`
- `7a2e61ae581e39bdb2e4c4e5b18c8ed2032194b38e92b0f03738eb21b6320290`
- `06ad8f6aae3b53d9a468956cd29661ded3bc4e055e56f3b836ea129d9d907536`
- `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`

Exact command/exit/duration/hash records:
`/tmp/opencode/ellipses-red-results.json`, SHA256
`96be58156a71b829edd188381b4a152b2e9571fa4f9e80e0dd2c5bf20f2390b4`;
`/tmp/opencode/ellipses-final-results.json`, SHA256
`2da14c520ff4054e2654a0dd44f9cba8d406d856f2a22f72715e310a9e8b0e87`.

## Coverage, resource identities and remaining gates

Geometry covers literal 2×2/3×3/4×4/5×5 odd/even outlines and interiors, flat/tall/
thin cases, translated four quadrants, reverse/odd-origin width-two alignment,
negative/last-column no-fit anchors, click/row/column degenerates, malformed
bounds/style/endpoints, immutability/deduplication and safe 80×300 bounds. Exhaustive
1..20 by 1..20 property checks assert symmetry, eight-neighbour perimeter
connectivity, outline inclusion and no Filled row/column holes. Maximum-size
geometry tests do **not** establish maximum-size rendered performance. Both styles
also cross 128-target planner batches in real 80×23 sessions.

Real session tests cover exact A2CC alias, literal split remnants, repaired cursor/
selection, whole context Undo/Redo; both modes/styles and all FG/BG flag combinations;
strict immutable capture and getter/proxy refusal; queued mode/style/bytes/colours/
flags, 1,000 endpoint coalescing, frozen commit token; render failure/revoked
ownership/cancel/Save/PNG/close, clean checkpoint/Redo noops, selection/clipboard/
freehand exclusivity, future IDs, all cross-family active and ended update/commit/
cancel cases, direct preparation/activation, canceled dirty replacement, pending
lifecycle and stale/blocked/closed admission.

Trusted production pointer tests inspect held canvas pixels against independently
specified curved states rendered with the pinned renderer; a replacing endpoint
must erase previous candidate pixels. They cover both styles, channels, click,
selection/clipboard/modifier/synthetic compatibility guards, visible no-fit,
Escape/blur/departure+reentry/tool/style/colour/flag/chooser cancellation, normal
implicit capture loss, gated duplicate-up/repeat-press/frozen first release,
post-release tool/style/native replacement/Save/PNG cancellation and render failure.
Injected pointercancel/captureloss use the observed trusted pointer ID. Isolated
real bindInput/session checks cover guarded held mousemove fallback, duplicate
routes, unrelated capture loss, captured choice/style/panel ownership, blocked/
composition quarantine/disposal. Those simulated event checks are not native
desktop acceptance.

Both profiles exercise authentic 503/B5-0021 and 376/B5-0012 with literal original
bytes/split attributes, Outline then continued Filled editing, complete-state
Undo/Redo, genuine editable files and two Close/reopen cycles per fixture, source/
render settings preservation, exact artwork-only PNG/editor canvas pixel equality,
and held PNG equal to previously committed PNG (candidate excluded/canceled).

Default resource configuration `app/big5/data/default-config.json`, file SHA256
`91eb2e14cf37ef50da0f62b14bb1b1a17356220e3b140bb6060fcfae1d005792`, profile
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`.
Original wrapper configuration `.local-corpus/moebius-experiment/profile-v1/config.json`,
file SHA256 `182228fc0dbaaaaf6fb5647c08f9470002c381abbcc42bba9ecaf169167ccd5a`,
profile `d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`.
Both use UMing face 0, font SHA256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, runtime
`linux-electron-28.0.0-chrome-120.0.6099.56-software`, 10×20 and existing palette.
Default exercises A2CC; original uses supported A262, not an A2CC claim.
Authentic source hashes before/after remain:

- 503/B5-0021: `c81d64f4b269847e10609d3b8a4e9b0b377dd2a979eaf0ef9733d85026b9a3e0`
- 376/B5-0012: `c73415d547e21cf9e0685ac15802796a8678fa0dee284b3adf76d949dbfdf4b5`

385 source/test/config/resource and preserved Rectangle-ledger identities remained
unchanged throughout final checks: `/tmp/opencode/ellipses-verified-identities.json`,
SHA256 `95579f45dd9f1dbd138a3ad0416f15cb8056c4242bb7dcf6da54b9a73e7c005e`;
recheck `/tmp/opencode/ellipses-identity-recheck.json`, SHA256
`2fadd7fedd94e6480a0049be97bb26f3ab474c57e087a2ea69efa3e5572cc0a1`,
zero mismatches. Only this Ellipse documentation ledger changed after verification.

## Coordinator final review and matrix closeout (2026-10-12)

**Status:** coordinator final review and the configured/final matrix are complete;
only scoped Linux artist feedback remains pending. This closeout supersedes the
historical aggregate-pending status above, not the Linux interaction gate. No
Ellipse artist acceptance, whole-P4 completion, Windows/macOS readiness, IME
support, maximum-size rendered-performance result, or BBS-fidelity claim follows.

Independent Sol/medium review: SPEC **PASS**, QUALITY **PASS**, no findings.
Reviewer Node checks: 50/50 passed, exit 0 (`/tmp/opencode/ellipses-review-node.log`).
Supplementary review checked all 24,000 width/height combinations (1..80 × 1..300)
for both styles: perimeter eight-neighbour connectivity, symmetry, bounded extrema,
deduplication, Outline inclusion in Filled, and no row/column holes. The maximum
combination produced 557,951,641 safe-integer products; this establishes arithmetic
and geometry properties, not maximum-size render performance. The reviewer did not
run Electron. Coverage distinction: `test/electron/ellipses-tests.js` SavePNG calls
the production controller's `ui.command`, not the native menu/dialog SavePNG path;
native replacement is exercised through IPC. Do not characterize this as a native
SavePNG test. Duplicate-up/capture-loss tests inject those events; repeat-press is
trusted input. No blocking defects or product fixes were identified.

Final matrix: all 19 commands exited 0. Configured core suite: 823/823, no skips;
unconfigured public suite: 822 pass, one existing optional local-fixture skip
(823 total). Both Ellipse profiles: 15 PASS groups each. Rectangle: 15 each; Lines:
16 each; Eyedropper: 11 default / 10 original; Colorize: 5 interaction + 7
authentic groups per profile; Freehand: 7 authentic default, 3 interaction original,
7 authentic original. Character banks: 26 groups across six stages. Authentic corpus:
31 outcomes, 28 matches, 3 exclusions. Aggregate: 325.093s across three sequential
configured groups; each retains its existing 240s outer timeout and 5s kill-after,
not a single global deadline. Existing focused Electron 120s outer / 115s child
bound is unchanged. No skips in configured `test:big5-all` (823/823) or bank checks.

Exact command, log, duration, exit, and SHA256 records for the 19-command final
matrix: `/tmp/opencode/ellipses-coordinator-final-results.json`. All 385 checked
identities (including the preserved Rectangle ledger) were unchanged; all 19 log
hashes matched, with no mismatches: `/tmp/opencode/ellipses-coordinator-identity-recheck.json`.
The coordinator owns this identity recheck; it is not attributed to the independent
reviewer. Final aggregate command: `npm run test:big5-all`, exit 0; log
`/tmp/opencode/ellipses-coordinator-final-16.log`, SHA256
`f0d7b653b8caaea8a2f00c0058fb810ab3c4d6a3fceed811a70892156d369caa`.
No Git writes were made; baseline remains `bcef2d3` and changes remain
unstaged.

### TODO — scoped Linux artist feedback (pending)

On an ordinary `npm start` launch, use `503.ans` and `376.ans` and manually check:

- Ellipse Character Outline and Filled using ASCII and Big5, including large, small,
  thin, reversed drags; confirm the actual held preview, release, and one-step
  Undo/Redo.
- Colorize FG-only and BG-only on literal physical halves while confirming
  characters remain unchanged.
- Escape, style/tool changes, and leaving the canvas cancel the preview.
- Save as `.mb5`, close/reopen, continue an Ellipse edit, save under a new filename,
  and export artwork-only PNG.

Record this as pending until the artist performs it; automated/headless evidence is
not acceptance. Preserve the earlier Rectangle acceptance/update as unchanged.

## Scoped Linux acceptance and P4b outcome

The user reported **“desktop checks complete; all succeded”** in response to the
Ellipse desktop checklist: Character Outline/Filled with ASCII/Big5, small/thin/
reverse drags and held preview/Undo/Redo; physical-half Colorize FG/BG;
cancellation; editable save/Close/reopen/continued editing and artwork-only PNG.
This is user-reported scoped Linux acceptance, not independent native evidence
or screenshots. It supersedes pending-feedback wording above.

Together with the separately recorded Lines and Rectangle acceptance, this
completes **P4b's scoped Linux shape tools**. It does not complete all P4, establish
maximum-size rendered performance, or settle Windows/macOS, rights, IME, ANSI
export or BBS fidelity. No additional tests were run for this acceptance-only
record; prior verified automation remains separate evidence.

Read-only Git recheck: `p4b`, HEAD `bcef2d3` (`p4b-2`); Ellipse product/tests and
acceptance documentation remain unstaged. No agent Git writes were performed.
Next roadmap step: separately design P4c Flood Fill, including region matching,
connectivity, colour versus character filling and Big5 boundary/history safety.
This acceptance does not authorize an unseen fill design or implementation.
