# Eyedropper readout and cursor — bounded execution

## User acceptance — 2026-11-09

After the Fill-plus cursor follow-up and final verification summary, the user
replied **“accepted”**. The scoped Eyedropper readout and reuse of Fill's plus cursor
are accepted. This supersedes pending desktop-acceptance wording at the historical
checkpoints below. It is user-reported acceptance, not per-case attestation,
screenshot evidence, Windows/macOS validation or BBS compatibility proof. Existing
two-half sampling acceptance remains intact; no wider P5 completion is implied.

Acceptance bookkeeping changed documentation only; product tests were not rerun.
Fresh Git inspection found the preceding feature work staged by the user, with
HEAD still `760a0a5`. That index was preserved; these acceptance amendments are
left unstaged. No agent staged, unstaged, committed or otherwise changed Git state.

**Current cursor choice:** the user subsequently approved reusing Fill's existing
plus cursor instead of the custom eyedropper image. The cursor-only follow-up and
its fresh verification below supersede the original cursor design/evidence.

## Approved design

On 2026-11-09 the user approved the short chat design after inspection of the
existing Fill/Eyedropper input, panel, controller and cursor infrastructure:

- Hover either half to inspect the whole character's original uppercase encoded
  hexadecimal bytes, native split-attribute glyph, and physical left/right FG/BG.
  Show a numeric pair and vertically divided well only for an unequal channel;
  otherwise show one value. No separate Split badge or Unicode reencoding.
- Clear on leave, blur, tool changes, blockers/chooser, invalid cells and document
  or resource replacement. Refresh stationary hover on edits and Undo/Redo.
  Delayed work cannot revive retired previews. Current preview failure retains
  accurate numbers/colour wells, clears the glyph, and uses the bottom warning.
- Preserve the accepted three-group layout, typography, native geometry, square
  wells, wrapping and 58px minimum. Retire only Eyedropper's integration-pending
  markers/descriptions; distinguish no-hover from preview failure.
- Author an original high-contrast 32px eyedropper cursor with lower-left tip
  hotspot and crosshair fallback. Scope it to enabled Eyedropper artwork, with
  ordinary cursor restoration when blocked or leaving the tool. No overlay.
- Preserve user-accepted two-half click sampling and all artwork/history,
  selection/cursor, brush/sidebar/Right/Split settings and focus during hover.
  No Fill algorithm, palette/profile/font/storage changes or unrelated polish.

## Checkout and ownership

Fresh inspection: clean `p5.1.a`, HEAD `760a0a5` (`Simplify handoff command to
commit title and short kickoff`), aligned with the local tracking ref. The handoff
snapshot is historical. No staging, commits, branch changes or other Git writes
are authorized; the user manages Git in VS Code.

Resolved `openai/gpt-6.1-sol#medium` implements shared hover/cursor lifecycle and
tests, with no helpers. Coordinator Sol independently reviews integration and
runs the final matrix. Resolved `openai/gpt-6-luna#low` updated the two scoped human
documentation sections in parallel, explicitly retaining pending implementation,
verification and desktop-acceptance status. Coordinator checked those deltas and
all local Markdown targets in the three changed documents (zero missing targets).

## Checklist

- [x] Read AGENTS, current handoff and task-scoped references; inspect actual flows.
- [x] Present bounded design and obtain explicit user approval.
- [x] Observe meaningful test-first RED and focused GREEN.
- [x] Independent integration/quality review and any scoped corrections.
- [x] Fresh public/configured aggregate and affected focused regression matrix.
- [x] Record exact verification evidence and request scoped desktop acceptance.

## Verification constraints

Evidence directory: `/tmp/opencode/eyedropper-readout-cursor/`. All automated
Electron runs are sequential on authenticated isolated Xvfb through
`timeout --kill-after=5s 120s bash scripts/headless-run.sh`, followed by the
appropriate Node wrapper or direct Electron fixture. No user's desktop display,
installations, acquisitions, relaxed assertions or increased deadlines.

Retain `linux-electron-28.0.0-chrome-120.0.6099.56-software`, 10×20 cells, existing
palette and `/usr/share/fonts/truetype/arphic/uming.ttc`, face 0. Wrapper supplies
`.local-corpus/moebius-experiment/profile-v1/config.json`; explicit shipped config
overrides follow the wrapper. `npm run test:big5-all` retains its per-stage 240s
limits with no outer aggregate timeout. Preserve exact source/test/config/resource
and log hashes in the final manifest. Authentic resources remain ignored/local.

Planned verification covers trusted hover/pixel/lifecycle/cursor admission,
unchanged click sampling in local/shipped profiles, Draw/Colorize, Fill hover and
wrapping, bar layout, public core and configured aggregate (including authentic
editable save/reopen/continued editing and PNG workflows). No tests have yet been
claimed passing at this record's initial preparation; the final results below
supersede that checkpoint. Desktop acceptance, Windows/macOS, optional IME, BBS
fidelity and publication remain separate.

Pre-integration public core baseline: `env -u MOEB5_LOCAL_CONFIG npm run test:big5`
exited 0, 1092 passed / one optional-resource skip / zero failures (1093 tests,
49.332s), log `public-baseline.log` in the evidence directory. This is a core
baseline only, not verification of the new readout/cursor or final tested state.

## Implementation and focused evidence

Sol/medium implementer session `ses_e3cb0fadcffeMLoMLpmejn761D` extended retained
hover admission to Eyedropper, wired ordered per-channel readouts and native glyph
previews, and synchronized cursor admission with existing blockers. The click
sampling implementation was not changed. The original project-authored cursor
`app/img/eyedropper-cursor.svg` is marked Apache-2.0, uses a `3,28` tip hotspot,
and contains no copied third-party source. No external asset was acquired.

Meaningful RED: `red-hover.log` failed because the enabled artwork lacked its
eyedropper cursor; `red-values.log` failed on literal expected `41`, `6`, `3`
versus the three placeholder dashes. Coordinator inspected both failures.
Retained `green-hover-1.log` and `diagnose-timeout.log` exited 124: a fixture
awaited full idle while holding its glyph gate. Direct-Electron diagnosis located
the test deadlock; using the existing `requestOnly` route before releasing the
gate corrected it. These are not passing runs; no deadlines were increased.

Implementer focused matrix (all prefix invocations as above):

| Suffix | Exit | PASS summary records |
| --- | ---: | ---: |
| `node test/electron/eyedropper-process-tests.js` | 0 | 12 |
| `env MOEB5_LOCAL_CONFIG=/home/me/repo/moeB5ius/app/big5/data/default-config.json node test/electron/eyedropper-process-tests.js` | 0 | 13 |
| `node_modules/.bin/electron test/electron/eyedropper-bar-process-tests.js` | 0 | 4 |
| `node test/electron/fill-process-tests.js --hover-only` | 0 | 6 |

These are summary lines, not assertion counts. Focused commands/log/input hashes
are in `verification.json` under the evidence directory. Coverage includes trusted
hover, composited well pixels, native glyph pixels/geometry, shipped alias bytes,
native history refresh, delayed success/failure and lifecycle/resource retirement,
native-dialog blocking, quarantine and disposal. Full coordinator verification and
independent review remain pending; focused results do not establish desktop or
Windows/macOS acceptance.

Coordinator independently rehashed every focused manifest input and all four
logs: zero mismatches. `verification.json` SHA-256:
`a08403f3571aa56086c2b5f6a7da0121f6778cfb73886ec596f719b6972f6e5b`.
`git diff --check` passed. These identity/document checks are not new product runs.

## Changed files

- `app/big5/{input,panel,controller}.js`: hover/readout/cursor admission and lifecycle.
- `app/css/big5.css`, `app/img/eyedropper-cursor.svg`: native preview alignment,
  pending-marker retirement and original CSS cursor.
- `test/electron/{eyedropper-tests,eyedropper-hover-tests,eyedropper-harness,eyedropper-bar-process-tests,freehand-faults}.js`:
  functional readout/cursor tests and real-route fault controls; accepted layout
  and sampling assertions retained.
- `test/electron/eyedropper-startup-process-tests.js`: immediate toolbox admission
  after native configuration-chooser recovery, without a repairing artwork click.
- `docs/development/{artist-workflow,ui-style}.md`: scoped contract/status updates.
- `docs/final-polish.md`: readout/cursor implementation status, still unchecked
  pending scoped desktop acceptance; unrelated backlog entries preserved.
- This execution record: approval, evidence, constraints and acceptance status.

## Independent review and correction

Read-only Sol/medium reviewer `ses_e3ca2a0e0ffeFH4J7iYwMknTHt` identified one
important startup-admission regression: user-selected configuration activation
builds the panel while `setupChoosing` remains true, but clearing that flag did
not refresh its disabled toolbox controls. Coordinator checked the actual
activation/finally sequence and confirmed the diagnosis. The implementer
added a no-artwork-click chooser-startup regression and a minimal admission
refresh correction. Review found no recursion, wrapping-height, Fill-attribute
or requested sampling-redesign defect; these explicit exclusions are accepted
within this bounded slice.

The first coordinator matrix was deliberately interrupted for that correction:
public core exited 0 (1092 pass / one optional skip), then only the verified
agent-owned aggregate Electron process group was sent SIGTERM. Aggregate reported
124 at 115.896s, before its existing 240s per-stage deadline. This was coordinator
cancellation, not an unexplained product timeout or a passing aggregate. Evidence
is retained in `final-public.log`, `final-aggregate.log` and
`final-verification.json` at the evidence-directory root. The entire final matrix
will rerun after correction into `coordinator-final/`, without overwriting those
logs or reusing the interrupted attempt as final-state verification.

Correction RED: `startup-red.log` exits 1 on the literal immediately-enabled
toolbox assertion. The correction refreshes controls after clearing
`setupChoosing`, within the existing alive guard. Implementer GREEN local/shipped
startup commands and local Eyedropper sampling/hover command all exited 0;
`startup-green.log`, `startup-green-shipped.log` and
`startup-correction-eyedropper-green.log` retain the outputs. Startup commands use
the same focused headless prefix followed by direct Electron
`test/electron/eyedropper-startup-process-tests.js`, with the explicit shipped
`MOEB5_LOCAL_CONFIG` override after the wrapper for that variant.

The same independent reviewer rechecked the correction and new regression:
**finding resolved; no remaining actionable findings**. The cancellation/failure
path remains safely guarded and the regression observes no focus/pointer event
repair before checking the toolbox. Review ran no tests and makes no passing
matrix or desktop claim. The final coordinator matrix now includes both startup
variants. Earlier focused manifest hashes document the pre-correction state;
they are not reused to verify the corrected controller.

## Scoped desktop acceptance — historical checklist

After final automated verification, use normal `npm start` with the existing valid
configuration and an ordinary/split example:

1. Enter Eyedropper and hover ASCII, uniform Big5 and both halves of a split
   character. Confirm the existing Fill plus cursor is used and the bar shows
   exact Code, physical left/right values, corresponding wells and native glyph.
2. Leave artwork, switch tools, or open a chooser/Settings. Confirm no stale
   readout remains and Eyedropper's plus cursor matches Fill; return and hover again.
3. With a stationary hover, use Undo/Redo on an existing colour edit and check the
   values/preview refresh. Confirm the accepted bar height and narrow wrapping.
4. Click either half to sample and draw once, then Undo: retain the accepted
   left/sidebar, right/Draw Right, Split and previous-tool behavior, with no
   additional sampling/hover history item.

This is a proposed scoped acceptance checklist, not user acceptance, screenshot
evidence, native Windows/macOS validation, or proof of desktop cursor visibility.

## Final coordinator verification

All **14 fresh sequential entries exited 0** against the corrected source state:

| Entry | Seconds | Result |
| --- | ---: | --- |
| Public core (`env -u MOEB5_LOCAL_CONFIG npm run test:big5`) | 50.252 | 1092 passed, one optional-resource skip, zero failures |
| Configured aggregate (`npm run test:big5-all`) | 277.491 | 1093 core passed, no skips/failures; full Electron and authentic workflows passed |
| Eyedropper local / shipped | 13.766 / 32.020 | 12 / 13 PASS summary records; click sampling and new hover lifecycle |
| Eyedropper bar | 3.439 | Four PASS records; geometry, themes, wrapping and real readout |
| Chooser startup local / shipped | 4.214 / 5.208 | Immediate toolbox admission and Eyedropper cursor |
| Fill hover local / shipped | 3.997 / 5.773 | Six PASS records each; existing physical-cell semantics |
| Fill wrap | 2.787 | Six PASS records |
| Draw bar | 26.210 | Four PASS records |
| Draw Colorize shipped / local | 5.320 / 4.212 | Three PASS records each |
| Source-warning route | 2.113 | Passed |

Exact argument arrays, exits, durations, all log hashes and **574**
source/test/config/resource identities:
`/tmp/opencode/eyedropper-readout-cursor/coordinator-final/final-verification.json`.
Manifest SHA-256:
`f481cf3f0f47482bd67313cd1db708f4dcc272b0824220445c83bbb9a5131049`.
Coordinator independently rehashed all 574 inputs and all 14 logs after completion:
zero mismatches. No interrupted/pre-correction evidence is reused as final proof.

The configured aggregate includes authentic B5-0021/B5-0012 and other supported
fixtures through editable save/close/reopen, continued editing and artwork-only
PNG; explicit unsupported-file exclusions remain exclusions. Dedicated shipped
Eyedropper exercises noncanonical A2CC byte identity; local profile lacks that
entry. The prior combined sampled-masked-Colorize automation coverage limit remains
as documented in the accepted sampling record: the subsequent sampled drawing
probe uses Stamp, with separate Colorize coverage and prior user desktop feedback.
Known historical legacy full split/Fill BG-only fixture exclusions remain open;
this matrix does not claim those unrun full suites pass. The earlier historical
typing-palette zoom failure remains undiagnosed, not declared a proven flake.

Final status: implemented, independently reviewed with the startup correction
resolved, and automatically verified on isolated Linux Xvfb. **Scoped desktop
readout/cursor acceptance remains pending.** No Windows/macOS/BBS compatibility,
optional IME support, whole-P5 completion or publication approval is claimed.
All changes remain unstaged; no commits or other Git writes were performed.

## Approved cursor-only follow-up — 2026-11-09

The user approved replacing the custom Eyedropper pointer with the exact existing
Fill plus cursor: the existing `crosshair.png` / `crosshair_2x.png` image-set and
15,15 hotspot. Hover readout, admission/clear/publication/lifecycle logic and click
sampling remain unchanged. The custom cursor CSS, cursor-only dataset lifecycle,
and authored `app/img/eyedropper-cursor.svg` are removed. Hover/startup tests now
compare Eyedropper's computed cursor with the actual Fill cursor and assert both
resource resolutions and hotspot. The prior 14-entry coordinator matrix above is
historical evidence for the pre-follow-up source; it is not final verification for
this cursor-only state. Follow-up focused RED/GREEN and coordinator verification
are recorded below. The desktop checklist now asks only to confirm the
Fill plus while Eyedropper is active; desktop acceptance remains pending.

Implementer: resolved `openai/gpt-6-luna#medium`, session
`ses_e3c8fa628ffeUedlIJodz4ANhn`, no helpers. Coordinator Sol reviewed the narrow
delta: removed cursor-only input bookkeeping and custom CSS/SVG, updated the cursor
oracles, and left readout admission, controller/panel, sampling and Fill unchanged.
Unused SVG removal was explicitly included in the approved follow-up.

`/tmp/opencode/eyedropper-plus-cursor/red-local.log` records meaningful RED:
Eyedropper's computed cursor differed from the real Fill cursor. Focused local and
shipped sampling/hover and startup runs then exited 0. During startup-test
iteration the implementer also reported a regex-escaping mistake, corrected before
the final runs; that fixture-development error is not product RED or a passing
run. The retained startup logs contain the final successful results.

Fresh coordinator verification reran **all 14 entries**, with the same commands,
resource configurations, sequential authenticated Xvfb setup and unchanged limits
as the preceding matrix. All exited 0: public core **1092 passed / one optional
skip / zero failures**; configured aggregate **1093 passed / no skips or failures**
and full Electron/authentic workflows (286.423s). Both Eyedropper profile variants,
both startup variants, readout/bar geometry, Fill hover/wrap, Draw/Colorize and
source-warning routing passed again. Earlier evidence was not reused as proof of
this state.

Exact commands, durations, exits, **573** input identities and all **14** log hashes:
`/tmp/opencode/eyedropper-plus-cursor/coordinator-final/final-verification.json`.
SHA-256: `fdab4745fd2009c21f133c94140c2d9bce1daf97d17bfb561aaeafbb318a4aa4`.
Coordinator rehashed every recorded input and log after completion: zero
mismatches. The removed SVG accounts for the one fewer input. This is automated
Linux verification; scoped desktop acceptance remains pending. No Git writes.

Final documentation bookkeeping used Luna/low
`ses_e3c961e58ffeb6fLJHKioJR81n`; coordinator reviewed its scoped changes.
A separate resolution/scaling backlog bullet appeared during this session in
`docs/final-polish.md`. Neither implementer nor documentation task authored it;
its provenance is not established here, and it was preserved as concurrent work.
It does not alter product/test/resource identities or authorize scaling changes.
