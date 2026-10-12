# P4b Rectangles — bounded execution ledger

Approved chat design: user “proceed, sounds good”; delegated Sol/medium, no helpers.
Baseline: clean `p4b`, `d4a5f98` (`p4b-1`). No Git writes/publication.
TDD skill and writing-good-tests reference read before implementation.

## Accepted contract

- Rectangle — Character / Rectangle — Colorize; relevant Outline/Filled selector,
  default Outline. Unmodified primary opposite-corner drag, inclusive bounds;
  click places once. Share Lines’ discardable actual-artwork candidate lifecycle.
- Start-anchored grid: `gx=floor((endpoint.x-origin.x)/width)`, width 1 ASCII or
  physical Colorize cells, width 2 Big5. Filled includes all anchors; Outline
  includes perimeter once, including degenerates. Preserve -1/last-column no-fit
  anchors for planner skips/warning, never clamp/snap/wrap.
- Character uses captured exact bytes and uniform Typing colours, existing
  whole-unit overwrite with old-colour remnant spaces. Colorize preserves bytes
  and ownership, independent FG/BG (default FG only), no glyph check.
- Strict immutable bounded own-data mode/fill capture; epoch/profile/renderer/
  history/input/panel checks at receipt, execution and after rendering. Shared
  exclusivity and selection/preview/chooser/quarantine/replacement guards.
- Cancellation, failure and no-op preserve context/history/Redo; one changed
  release commits one complete-context transaction after render. First release
  endpoint freezes against repeated press/late up; post-release changes cancel.
  Competing edits/native/lifecycle/Save/PNG discard candidates; storage/PNG use
  committed artwork only. Existing Lines/freehand/native mouse fallback retained.
- Max 80×300, 24,000 anchors, batches ≤128; coalesce endpoints, not drag paths.
  No other shape, brush, model/storage/render design or authoritative-doc edits.

## TODO

- [x] Geometry and session product RED/GREEN
- [x] Production-input RED/GREEN and controls
- [x] Sequential default/original isolated-Xvfb authentic checks
- [x] Focused Node/public suite, diff check, identities and evidence
- [x] Independent coordinator review and final configured/aggregate matrix
- [x] Scoped Linux artist checks reported successful by the user (see acceptance below)

Electron invocation: `timeout --kill-after=5s 120s bash scripts/headless-run.sh node
test/electron/rectangles-process-tests.js --config app/big5/data/default-config.json`;
original omits `--config`. Child 115s. Mandatory wrapper config, UMing face 0,
10×20, Linux Electron 28 / Chrome 120 software rendering. No concurrent Electron,
timeout/resource/assertion changes. Full logs `/tmp/opencode/rectangles-*.log`.

## Implementation / changed paths

Production: `app/big5/{stroke-path,line-command,session-line,session,input,
controller,panel}.js`. Tests: `test/big5/{rectangle-path,rectangle-session}.test.js`
and `test/electron/rectangles-{process-tests,harness,tests}.js`. Documentation:
this ledger only. All changes remain unstaged; no helpers, Git writes or publication.

Rectangles share the settled Lines coordinator/input lifecycle, not a copied
lifecycle or a new extensible shape framework. The strict candidate command list
contains only Lines and Rectangles; the retained public `lineCommands` and
`captureLineCommand` remain Lines-only. Rectangles use the existing monotonic
`lineId`, shared exclusivity and render-only `snapshot().line` slot, so the existing
preview renderer needs no edit. Shape-family matching prevents a Line command
from owning a Rectangle token. All targets are rebuilt from the committed base
for each endpoint candidate, using existing overwrite/Colorize planners in ≤128
target batches. Original glyph bytes, source bytes, split attributes and resource
settings are not normalized. No model/history/storage/resource/renderer redesign.

Receipt proxy hardening was added after a separate failing test demonstrated that
session dispatch inspected a Proxy's descriptor before the downstream shape
capture could reject it. Dispatch now rejects proxies before field inspection;
shape records/points/bytes reject proxy wrappers too. Own-data/accessor/extra-field
rules still apply. The first-release freeze is the unchanged common Lines input
guard; both rectangle styles exercise its repeat-press/late-up protections.

## RED / GREEN and final evidence

All Electron runs were sequential and isolated via the tracked Xvfb wrapper;
the coordinator ran no concurrent Electron. No deadline/assertion/resource rule
was increased, weakened or skipped. No aggregate was run by this implementer.

| Exact command | Outcome | Log under `/tmp/opencode/` |
| --- | --- | --- |
| `node --test test/big5/rectangle*.test.js` before production edits | exit 1; 10 fail, 1 pass, no skips/cancellations; missing geometry / unsupported Rectangle commands; 0.492s reported Node duration | `rectangles-node-red.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/rectangles-process-tests.js --config app/big5/data/default-config.json` before production edits | exit 1; exact pinned startup passed, production Rectangle dropdown absent; wall duration not captured | `rectangles-ui-red.log` |
| `node --test test/big5/rectangle*.test.js` after adding proxy-trap regression, before its fix | exit 1; 15 pass, 1 fail, no skips/cancellations; unexpected descriptor trap; 7.031s reported Node duration | `rectangles-proxy-red.log` |
| `node --test test/big5/rectangle*.test.js test/big5/line-path.test.js test/big5/session-line.test.js` | exit 0; 32/32 (19 Rectangle, 13 retained Line), no skips/cancellations; 8.996s wall | `rectangles-node-verified-final.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/rectangles-process-tests.js --config app/big5/data/default-config.json` | exit 0; 15 PASS groups; 43.547s wall | `rectangles-ui-default-verified-final.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/rectangles-process-tests.js` | exit 0; 15 PASS groups; 28.099s wall | `rectangles-ui-original-verified-final.log` |
| `npm run test:big5` | exit 0; 805 total, 804 pass, one existing optional local-fixture skip, no failures/cancellations; 56.617s wall | `rectangles-public-verified-final.log` |
| `git diff --check` | exit 0; 0.005s wall | `rectangles-diff-verified-final.log` |

The public skip is the existing authentic inventory Node test when
`MOEB5_LOCAL_CONFIG` is not requested. It is not a configured-core pass; the two
focused Electron profiles separately require and exercise authentic resources.
The coordinator owns the final configured/aggregate matrix.

Retained non-product failure: `rectangles-ui-default-attempt1.log` reached and
passed Outline, then failed `OCCUPIED_CELL` because the test attempted its setup
placement again after Undo had restored it. Moved setup outside the style loop;
no expected product behavior/assertion was removed. Attempt 2 and the earlier
`*-final.log` runs passed. The `*-verified-final.log` runs above are the authoritative
tested state after the final narrow API/style review. All intermediate logs remain
local; this ledger does not claim them as final-state evidence.

Log SHA256s:

- Node RED: `9ed511130b8ad55a979fa5c98455eb35a487333cfa16de6f84ee99337195e1b8`
- Production-input RED: `b3dafc85254bb1dbb6c83ed0f883da40673e3be62db3190f08111263fde3f822`
- Proxy RED: `5ab1f49c598d888ed7bd582c1b9899c39a6c7cada5cbfc4a5afada31c2d19d5a`
- Fixture-setup failure: `fda70a1acd0032c5267fd504db72a452e082fccf4b05929e952bf09e5da1ef0b`
- Final Node: `aaaef45460cfe4dfedf0f05efeb2f25e6c2c89f35e1ed088f5b15a20f62d6565`
- Final default process: `85c3fa2b85ec5e0cc56b706418efd8a0e993bc55cdd82279ed7a94e3974d29d6`
- Final original process: `7e1ab3e9693f06d1f29dbc2d1760607f2edf0f7fa651b05b582ade0c11f3c08d`
- Final public Node: `9578c97cc81d76246c445c4553355c9d78694f17dcac0eb01b7c4e715c9e9d6c`
- Final diff check (empty output): `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`

Per-command exit/duration/hash record:
`/tmp/opencode/rectangles-verified-final-results.json`, SHA256
`f0500915b5969f40c7e19c17bb1f61055be6fd1f926e35297490155fbbc63f28`.

## Coverage / resources / remaining gates

Literal tests cover four quadrants/reverse direction, inclusive filled versus
perimeter anchors, degenerate cell/row/column deduplication, start-anchored
two-cell spacing, odd-origin -1 and rightmost no-fit slots, malformed geometry,
immutable targets, and maximum 80×300 geometry (24,000 width-one Filled anchors;
756 Outline anchors; 12,300 odd-origin width-two Filled anchors including no-fit).
Real sessions cross 128-target batch boundaries for both styles (80×23), without
lost targets or extra history. A full 80×300 rendered interaction/performance
acceptance is not claimed.

Real session coverage includes both styles/modes, exact A2CC alias capture,
uniform new halves, old-colour outer remnants, context repair, Undo/Redo, literal
physical-half FG-only/BG-only/both/no-flags behavior, identical Big5/Colorize and
ASCII no-ops, clean checkpoint/Redo preservation, bounded warnings, immutable
mode/fill/flags/bytes/colours, 1,000 endpoint coalescing updates (two renders),
released-token freeze, cancellation and ownership revocation during rendering,
failure, future identities/cross-shape commands, retained Lines-only capture,
freehand exclusivity, strict own-data/proxy capture, receipt-time selection/
clipboard preview guards, direct preparation/activation, dirty canceled Open,
pending lifecycle, stale epoch, blocked and closed sessions.

Production trusted CDP input covers both styles, held artwork pixels and replacing
candidates, click once, controls/flags/no-fit visibility, Escape/blur/departure+
reentry/tool/fill/colours/chooser cancellation, repeat press while gated, frozen
first release, unheld post-release movement, normal implicit capture loss,
post-release tool/fill cancellation, native failed replacement, Save/PNG exclusion,
and render failure restoring exact display/history. Pointercancel/capture-loss
injection uses the observed trusted pointer ID. Isolated real bindInput/session
checks cover guarded held-mouse fallback, duplicate-route suppression, unrelated
capture loss, choice/fill/panel ownership, blocked/composition quarantine/disposal.
Those simulated events are not native desktop acceptance.

Both profiles exercise authentic 503/B5-0021 and 376/B5-0012 with literal original
bytes/split colours, exact full-state overwrite/Undo/Redo, true editable files,
genuine Close/reopen/continued Filled rectangle edits, source/render configuration
preservation and artwork-only PNG exactly equal to editor canvas pixels. Held
preview PNG equals the previously committed PNG and cancels the candidate.

Resource identities: default `app/big5/data/default-config.json`, profile
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`;
original wrapper `.local-corpus/moebius-experiment/profile-v1/config.json`, profile
`d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`.
Config-file hashes remain respectively
`91eb2e14cf37ef50da0f62b14bb1b1a17356220e3b140bb6060fcfae1d005792` and
`182228fc0dbaaaaf6fb5647c08f9470002c381abbcc42bba9ecaf169167ccd5a`.
Both use UMing face 0, font hash
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`,
runtime `linux-electron-28.0.0-chrome-120.0.6099.56-software`, 10×20 and existing
palette. Default uses A2CC; original uses its supported A262, not an A2CC claim.
Authentic originals before/after remain
`c81d64f4b269847e10609d3b8a4e9b0b377dd2a979eaf0ef9733d85026b9a3e0` and
`c73415d547e21cf9e0685ac15802796a8678fa0dee284b3adf76d949dbfdf4b5`.

379 source/test/config/resource identities stayed unchanged during final checks:
`/tmp/opencode/rectangles-verified-identities.json` (SHA256
`08efa516e9b4bd11fb5c9f94f8f00720311bcebc5c5d472aeec65b42c03b786a`),
recheck `/tmp/opencode/rectangles-verified-identity-recheck.json` (SHA256
`f41cdf309f133430dc84fb7093473eac1e5398c8d86063882f6f97f366a731d8`),
zero mismatches. Only this documentation ledger changed after these checks.

Pending at initial return (historical; superseded by coordinator closeout below):
independent review, final configured/aggregate matrix, and scoped Rectangle Linux
artist feedback.

## Coordinator closeout

Requested documentation-only work executed by an explicitly resolved Luna model,
low effort; no helpers. Coordinator review is complete: independent Sol/medium
SPEC PASS and QUALITY PASS, no findings. Coordinator rechecked 379 source,
test, config, and resource identities; the read-only reviewer made no edits. Independent focused
check `node --test test/big5/rectangle*.test.js test/big5/line-path.test.js
test/big5/session-line.test.js`: exit 0, 32/32, no skips/cancellations, 10.843s
Node duration; log `/tmp/opencode/rectangles-review-node.log`, SHA256
`a6f528b3c6374c7c51d00702590007a4d855e195de139d4ecf89dfe7c023df9a`. Review's
mock/supplemental snapshot-identity assumption was corrected; it was not a product
failure. Existing RED and setup-failure history above is retained.

Coordinator final matrix: all 17 commands exited 0; aggregate fresh elapsed
328.898s. No deadline was raised; no single global 240-second bound was used.
Electron commands ran sequentially through the headless wrapper with existing
pinned resources/configuration, default and original profiles, and 120s outer /
115s child bounds where applicable. `npm run test:big5` reported 805 total,
804 passed, 1 existing optional local-fixture skip, 0 failures/cancellations.
`npm run test:big5-all` reported 805/805 passed, no skips/failures/cancellations,
86 passing groups. Focused process groups: Rectangles 15 default + 15 original;
Lines 16 + 16; Eyedropper 11 default + 10 original; Colorize 5 interaction + 7
authentic for each profile; Freehand 7 default authentic + 3 original interaction
+ 7 original authentic. Character-bank run: 26 groups, six sequential stages.
Authentic corpus run: 31 outcomes, 28 matches and 3 explicitly excluded outcomes.
This is converter/corpus evidence, not BBS compatibility. Full 80×300 rendered
interaction/performance remains unverified.

Exact commands, per-command exits, elapsed seconds, SHA256 hashes and logs:
`/tmp/opencode/rectangles-coordinator-final-results.json` (SHA256
`92333139ba8c8e53594215da9bfb8cd9e4cfe61f95b499109840e379f25f0110`); log paths
are `/tmp/opencode/rectangles-coordinator-final-00.log` through `-16.log`. Fresh
identity recheck: 379 identities, no changes, 17/17 zero exits, no mismatched
logs, `/tmp/opencode/rectangles-coordinator-identity-recheck.json` (SHA256
`58e346b09d6a5e45437ed2655acc48826724a62e7dd8a2553d0b5d233b009020`). Existing
profile/font/runtime/configuration and authentic-file hashes above remain the
applicable resource record.

Final aggregate command: `npm run test:big5-all`, exit 0, log
`/tmp/opencode/rectangles-coordinator-final-14.log`, SHA256
`0b5f0f5f1c778f1a672d9b4bba7678d6a7940d563d4ddc7ed1e93caf8d9498ee`.
It retained the approved three sequential configured groups, each bounded by
`timeout --kill-after=5s 240s bash scripts/headless-run.sh`, not a single global
deadline. This aggregate supplements the separately invoked Rectangle/Line,
Eyedropper, Colorize, Freehand, bank and corpus commands listed in the result record.

### Still pending: scoped Linux artist feedback (not accepted yet)

On a normal `npm start` Linux desktop launch, using authentic `503.ans` and
`376.ans`, manually check:

- Rectangle Character Outline and Filled, including ASCII and two-cell Big5;
  hold to inspect preview, release, and verify one-step Undo/Redo.
- Rectangle Colorize with FG-only and BG-only flags; verify literal physical-half
  behavior while preserving characters.
- Escape, style/tool change, and leaving the artwork cancel the candidate.
- Save editable `.mb5`, close/reopen and continue editing; export a new-filename
  PNG containing committed artwork only.

Record artist observations/acceptance separately from automated checks; do not
report Rectangle acceptance before the user provides it. No Ellipse, all-P4,
platform, or BBS-fidelity claim is made. At closeout the branch is `p4b` at
`d4a5f98`; changes are unstaged and there are no agent commits. Only this ledger
was edited by this documentation batch.

## Scoped Linux acceptance

The user reported **“rectangle tests: all successful; continue”** in response to
the requested Linux desktop checklist (Character Outline/Filled with ASCII/Big5,
held preview and one Undo/Redo; physical-cell Colorize FG/BG; cancellation;
editable save/Close/reopen/continued editing and artwork-only PNG).
This is user-reported scoped Linux Rectangle acceptance, not screenshots or
independent native evidence, and does not extend platform/BBS or full-size
rendered-performance claims. It supersedes the pending-feedback wording above.
Read-only Git recheck found clean `p4b` at user commit `bcef2d3` (`p4b-2`);
no agent Git writes were performed. Next: separately approve the Ellipse design
before implementing it; the request to continue is not approval of an unseen design.
