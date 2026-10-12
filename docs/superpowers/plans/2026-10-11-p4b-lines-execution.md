# P4b Lines — bounded execution ledger

Date: 2026-10-11. Approved chat contract; Build explicitly authorized in the
current checkout. Implementer: delegated `openai/gpt-6.1-sol#medium`; documentation
worker: `openai/gpt-6-luna#low`; independent reviewer:
`openai/gpt-6.1-sol#medium`; no helpers.
Baseline rechecked: clean `p4b`, HEAD `aac7042` (`added-idea`), rather than the
brief's earlier `397388c`. No Git write actions. An unrelated historical-colour
idea subsequently appeared in `docs/final-polish.md`; it was not edited/reverted
by this implementer. The existing PNG-only hybrid backlog entry was untouched.

## Approved contract and scope

- Dropdown **Line — Character** and **Line — Colorize**. Character captures the
  current exact-byte brush and Typing FG/BG, uniformly on both new halves; Split
  controls remain separate. Colorize uses independent existing Paint FG/BG flags
  on physical cells/halves, preserving bytes and ownership.
- Primary unmodified drag previews actual endpoint candidate artwork while held.
  Release commits; a click places once. No additional gestures/modifiers.
- ASCII spacing 1 / Big5 spacing 2, anchored at physical startX, with
  `floor((x-startX)/width)` and the existing stroke-path Bresenham tie behavior.
  No owner snapping. Accepted Freehand overwrite policy clears intersected whole
  units; uncovered remnants become independent spaces with old per-cell colours.
  No shifts/normalization. Skip no-fit footprints with bounded warning; no wrap
  or clamping.
- Departure while pending, Escape, blur, capture loss/cancel, tool/brush/colour
  changes and competing artwork/lifecycle commands discard previews. Save/PNG
  never include previews. Freeze brush/colours; check epoch, resource, panel and
  input ownership at receipt/execution and after asynchronous rendering.
- Retain rectangle/clipboard-preview/chooser/quarantine/blocked/closed/replacement
  guards, synthetic legacy-mouse suppression and guarded held-mouse fallback.
- One changed release is one complete-context Undo/Redo. Cancellation, no-op or
  failure leaves document/history/Redo unchanged. Render before commit. Bound
  endpoints/work; coalescing is allowed for straight endpoint lines. No model,
  storage, resources, history redesign or legacy-tool reactivation.

Authority: supplied approved brief, `AGENTS.md`, project-spec P4 slices, P4a
fresh-session handoff (newer P4a acceptance supersedes old next-Freehand wording),
Freehand overlap design and Eyedropper execution ledger. Relevant Big5 source and
tests and the legacy Line geometry reference were inspected; no replanning or
research acquisition was performed.

## Tasks and changed paths

- [x] Genuine product RED before production edits; TDD skill and
  `writing-good-tests.md` read.
- [x] Literal geometry/spacing/boundary tests.
- [x] Strict own-data line command capture and bounded latest-endpoint admission.
- [x] Session-owned discardable candidate, render-before-commit and one transaction.
- [x] Production dropdown, held artwork preview, input/control/lifecycle integration.
- [x] Gated-release and ownership-revocation RED/GREEN corrections.
- [x] Focused default/original production process checks and public Node suite.
- [x] Independent scoped review and review-driven correction; separate quality
  re-review passed.
- [x] Relevant final full aggregate matrix (scheduling closeout below).
- [x] Scoped Linux functional acceptance reported by the user; per-case details,
  Windows/macOS and BBS validation remain separate.

Production: `app/big5/{line-command,session-line,stroke-path,session,input,panel,
controller,preview}.js`. Tests: `test/big5/{line-path,session-line}.test.js` and
`test/electron/lines-{process-tests,harness,tests}.js`. Documentation: this ledger.

Lines are separate from retained-prefix Freehand. Session snapshots expose a
render-only `line` preview without replacing saved/editor state or altering dirty,
Undo/Redo or context. Every endpoint is planned from the same base through the
existing overwrite/colour planners in bounded batches. Input and session each
coalesce pending endpoints; cancellation synchronously invalidates in-flight work.
The production ownership callback checks the captured panel/resources and live
input choice before admission, execution, publication and commit. Normal implicit
capture loss after pointerup is distinguished from capture loss while held; logical
ownership lasts through a gated release, so later competing commands can cancel it.
Selection/clipboard preview rendering and saved PNG paths remain separate.

## RED / GREEN and verification

All logs are under `/tmp/opencode/`. Electron runs were sequential, isolated Xvfb
through `scripts/headless-run.sh`, never on the user's desktop. Focused outer
timeout stays 120s, process-test child stays 115s. No assertion, resource or timeout
was weakened. Coordinator did not run concurrent Electron checks.

| Exact command | Result | Log |
| --- | --- | --- |
| `node --test test/big5/line-path.test.js test/big5/session-line.test.js` before production edits | exit 1; 7 failures, 0 cancellations: missing endpoint geometry / unsupported Line commands | `lines-node-red2.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/lines-process-tests.js --config app/big5/data/default-config.json` before production edits | exit 1; valid pinned startup, missing production dropdown modes | `lines-ui-red.log` |
| Same default-profile process command, with new gated-release test | exit 1; normal released pending line was discarded | `lines-release-red.log` |
| `node --test test/big5/session-line.test.js` with new ownership-revocation test | exit 1; revoked input ownership still published a candidate | `lines-ownership-red.log` |
| `node --test test/big5/line-path.test.js test/big5/session-line.test.js` | exit 0; 13/13, no skips/cancellations | `lines-node-final.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/lines-process-tests.js --config app/big5/data/default-config.json` | exit 0; 15 PASS groups | `lines-ui-default-final.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/lines-process-tests.js` | exit 0; 15 PASS groups | `lines-ui-original-final.log` |
| `npm run test:big5` | exit 0; 784 total, 783 pass, 1 existing optional local-resource skip, no failures/cancellations | `lines-big5-final.log` |
| `git diff --check` | exit 0 | terminal check |

Final log SHA256s:

| Log | SHA256 |
| --- | --- |
| `lines-node-final.log` | `37e7dcc69cc9f76eef3f058d50803b91e9aaa20ebf6c75006d9d8cfb0bf6ba11` |
| `lines-ui-default-final.log` | `d2253bf36a97c56b09ccb9f5e2c3f61dcae7639bbad275fda595e626370db8f9` |
| `lines-ui-original-final.log` | `479ba44202ffc6926397b059be0310591195a3e80039d82f4f78fdba8e1aa667` |
| `lines-big5-final.log` | `4e59f42361634c47112397a6d5c994b91ebc33002ef3d7ebf0815211c3d39154` |

RED hashes respectively: `bd31d74074575235209384a40fb82e4219367a98cb8fe676ffcb49fec3789dbe`,
`923a49c2df6215cb37fb1382d3f15ff2ead22aa6689240d861de114dd5d2e73a`,
`627dc00b662ca386dc334efce0fcf5cd8a68d81544c1bd76b203196c2c39fdfc`,
`db63c2b75af3f77b436af24091d40cb4e62841bbdd1957376f3937874d546068`.

Other retained failures, not passing evidence:

- `lines-node-red.log`: initial RED gate test waited for a renderer that unsupported
  admission never reached (4 failures/3 cancellations). Corrected before production
  edits; `lines-node-red2.log` has the genuine seven behavioral failures.
- `lines-ui-default-attempt1.log`: cancellation test assumed pointer ID 1; trusted
  CDP mouse ID was actually 2. Tests now use the observed trusted ID.
- `lines-ui-default-attempt2.log`: real controller bug overwrote the explicit
  `LINE_FAILED` discard warning with a generic renderer error. Fixed and reverified.
- `lines-node-expanded.log`: blocked-session test over-specified which refusal code
  wins when active resources are absent. Corrected to require refusal and exact
  state preservation; no behavior/safety assertion was removed.
- Intermediate green logs remain local. Final results above supersede them. The
  original-profile final process run used identical production/Electron-test
  contents; subsequent additions were pure Node tests, also in the final full suite.

## Coverage and resource evidence

Automated coverage: literal all-direction/tie geometry, spacing and no-fit edges;
maximum document endpoints; exact A2CC alias; two-old-unit split remnants; repaired
context and exact Undo/Redo; both-channel/FG/BG/no-op behavior; unchanged dirty/Redo
during preview; immutable queued commands; 1,000 coalesced endpoint updates with
two renders, not an event backlog; strict invalid/accessor/sparse ingress; canceled
render, failure, dirty canceled replacement, blocked/closed/pending activation and
ownership revocation. Production trusted input covers held pixels and endpoint
replacement, click placement, release, cancellation, late events, controls, guards,
gated Save/PNG/native failed replacement and tool changes. Pointercancel/capture-loss
injection and isolated composition/disposal/held-mouse-fallback checks are simulated
events around real components, not native desktop acceptance.

Default config `app/big5/data/default-config.json`, profile fingerprint
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`.
Wrapper original config `.local-corpus/moebius-experiment/profile-v1/config.json`,
profile `d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`.
Both enforce UMing face 0, font SHA256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, runtime
`linux-electron-28.0.0-chrome-120.0.6099.56-software`, 10×20 geometry and existing
palette/rendering settings. Default process covers noncanonical A2CC; original
profile uses its supported A262 brush, not an A2CC claim. Isolated synthetic input
and pure sessions also cover A2CC exact-byte preservation.

Authentic 503/B5-0021 and 376/B5-0012 literal source units and split attributes are
asserted, with full-state overwrite/Undo/Redo, real saved project contents, two
genuine Close/reopen cycles, continued editing and artwork-only PNG equal to canvas
pixels. PNG during a held preview cancels it and matches committed artwork.
Original before/after SHA256s remain respectively
`c81d64f4b269847e10609d3b8a4e9b0b377dd2a979eaf0ef9733d85026b9a3e0` and
`c73415d547e21cf9e0685ac15802796a8678fa0dee284b3adf76d949dbfdf4b5`.
Source/rendering metadata is preserved. No original assets/manifests were changed.

`/tmp/opencode/lines-final-identities.json` records 66 production/test/config/font/
fixture identities; SHA256
`d74febfa1a99b9dd39d0968adb9c1d43c5d23a4521462dc3c52c3ff376721453`.
Config-file hashes: default
`91eb2e14cf37ef50da0f62b14bb1b1a17356220e3b140bb6060fcfae1d005792`, original
`182228fc0dbaaaaf6fb5647c08f9470002c381abbcc42bba9ecaf169167ccd5a`.

## Final coordinator review and matrix status

Independent original review found the released-endpoint replay race documented
below. After its early released/finishing guard correction, scoped re-review passed
both specification and quality checks with no remaining findings. The reviewer ran
four real-input/session adapter scenarios and a diff check (no Electron). Review
evidence is distinct from product/runtime verification. Roles/model resolution:
implementer/reviewer `openai/gpt-6.1-sol#medium`; doc worker `openai/gpt-6-luna#low`.

Coordinator's fresh final evidence is recorded in
`/tmp/opencode/lines-verified-final-results.json` and
`/tmp/opencode/lines-supplemental-final-results.json` (per-command exact command,
exit, duration, log path and SHA256); full logs remain at the corresponding paths.
The main ledger has 15 commands: 14 exit 0 and the aggregate `npm run
test:big5-all` exit 124 at its unchanged 240s outer bound. A prior aggregate attempt
also exhausted 240s (`/tmp/opencode/lines-coordinator-final-results.json`, 13
commands: 12 pass, one exit 124). The final aggregate log reports the configured
784/784 Node tests and 33 Electron pass groups before termination; no test assertion
failed. Timing shows cumulative Node tests 74.484s, UI complete at 126.8s, editing
complete at 213.772s, selection beginning at 213.978s and termination at 240.168s
mid-interaction (`/tmp/opencode/lines-verified-final-12-timing.json`). This is
cumulative timing exhaustion; the cause of underlying system slowdown is unknown.
No timeout, assertion or resource rule was changed. The automation scheduling/runtime
issue remains a genuine open gate: do not treat the aggregate as passing or claim
the full automated matrix complete.

Other final outcomes: public `npm run test:big5` 784 total, 783 pass, one optional
local-resource skip; configured aggregate Node run 784/784 with no skip. Both Lines
profiles passed all 16 groups. Banks passed 26 groups plus 6 stages. Corpus
preservation verification passed with 31 outcomes: 28 rendered/reviewed matches and
3 explicitly excluded/not-rendered fixtures. Six supplemental commands all exited
0 under existing limits, completing the interrupted/unreached selection, stamp,
stamp-input, freehand, freehand-input and workflows checks; they supplement but do
not erase the aggregate timeout. Source/test/config/resource identity recheck
recorded 373 identities unchanged before/after in
`/tmp/opencode/lines-verified-identity-recheck.json`. Final independent rehash after
documentation edits confirmed all 373 identities unchanged and all 21 main/supplemental
log hashes matched: 20 exit 0, one aggregate exit 124. Record:
`/tmp/opencode/lines-closeout-identity-recheck.json`.

Linux artist checklist (historical requested checks; the user did not attest to
these individual cases):

- [ ] On 503 and 376, choose Character Line, ASCII and a two-cell brush; compare
  held candidates, horizontal/reverse/diagonal spacing, uniform new halves and
  old split-colour remnants. Release and verify one Undo/Redo.
- [ ] Colorize Line: FG-only, BG-only and both flags; verify physical half changes
  without character changes; a click paints once.
- [ ] Escape, departure/reentry, blur, tool/brush/Typing changes and chooser discard
  preview; late release cannot place it. Confirm visible no-fit/failure warnings.
- [ ] Save/reopen/continued editing and artwork-only PNG; save/export while held
  must never serialize the candidate.

The user replied **“great job, looks good”**, recorded as user-reported scoped
Linux functional acceptance of Lines. This is not per-case fixture/checklist
attestation, screenshot evidence, independent native evidence, or aggregate test
success. Rectangles/Ellipses completion, whole-P4 acceptance, Windows/macOS
readiness and BBS fidelity are not claimed. Font rights, packaging, portability
and faithful ANSI/BBS export remain separate gates. The review is complete; final
aggregate automation remains unresolved and open. No additional implementation is
authorized by this report. Changes are unstaged.

## Independent-review correction — frozen first release endpoint

Independent review identified an input race: `commitLine` updated its endpoint
before checking `finishing`. With the initial render gated, a first release at 55
followed by a rejected fresh down/up at 63/67 (same native mouse pointer ID), or a
duplicate late pointerup at 67, changed the original pending line to end at 67.
This was verified with separate genuine RED runs before production correction.

Narrow correction: `app/big5/input.js` now returns for released/finishing strokes
**before** reading the event cell or changing endpoint/pending work. Existing
post-release cancellation remains separate and unchanged. Added production
bindInput/session regressions in `test/electron/lines-tests.js`: literal original
anchors 51/53/55 only, unchanged full context beyond them, one complete Undo/Redo,
no second Redo transaction, and a tool change still discarding released pending
work. The repeat press uses trusted native CDP input; duplicate pointerup is a
simulated event using the observed trusted pointer ID.

| Exact command | Result | Log |
| --- | --- | --- |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/lines-process-tests.js --config app/big5/data/default-config.json` (repeat-press case first, before fix) | exit 1; literal original-endpoint assertion failed | `lines-review-release-red.log` |
| Same default-profile command (duplicate-up case first, before fix) | exit 1; literal original-endpoint assertion failed | `lines-review-duplicate-red.log` |
| `node --test test/big5/line-path.test.js test/big5/session-line.test.js` | exit 0; 13/13 | `lines-review-node-green.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/lines-process-tests.js --config app/big5/data/default-config.json` | exit 0; 16 PASS groups | `lines-review-default-green.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/lines-process-tests.js` | exit 0; 16 PASS groups | `lines-review-original-green.log` |
| `git diff --check` | exit 0 | terminal check |

All logs are under `/tmp/opencode/`. Both Electron profiles ran sequentially on
isolated authenticated Xvfb; 120s outer/115s child limits and exact resources were
unchanged. No aggregate matrix was run or altered for this correction. Earlier
full-suite/15-group evidence above is pre-correction history, not current complete
matrix evidence. At correction handoff, coordinator review and final verification
were pending; the subsequent coordinator outcomes above supersede that status.

Log SHA256s, in table order:

- RED repeat press: `1feaccdee5c00fbc85c22a36627761e44c45d5338e4d5bb1fe3e0aa7ba15972a`
- RED duplicate up: `a9db76f663aa3e057c82ee2b5021060cd2e6559ff8ac5b27e2d22e60d7618fcd`
- Node GREEN: `f5cfb52fbf47d782c9d6ca24aa40e8ab0c752c0a1c621f052384f81268866f8f`
- Default GREEN: `6efbb0a6239ca03399114fc2d09314702e1a2aaab724a7ac702ca4e7a68d76bf`
- Original GREEN: `2a88bc37bc8b0bb8ce0f7ec3e10ac691fd4c8b1d5a7e0cbfd1e631dfcaf1598e`

The 66 recorded source/test/config/font/fixture identities were rechecked: only
the approved `input.js` and `lines-tests.js` changed. New identity record:
`/tmp/opencode/lines-review-identities.json`, SHA256
`8c8a3a6a37ac8412ddfced2bfd328917c6df0763c672365afb7f10fb588547e4`.
Input SHA256 `5d3ba9411b584dac07d90b67428160a381e317b3383d1a0059d00276b0566ca9`;
Electron test SHA256 `3ba297cde92a3be51ec58a896c2d0bbea6c40c3b802c368b426bd93a937f3b5c`.
Authentic originals and resource configurations remain unchanged. No unrelated
documents, Git writes, helpers or manual-acceptance claims were added.

## Timeout investigation — 2026-10-12

The user requested debugging the aggregate timeout before Rectangle implementation.
No production source, assertion, resource policy or timeout was changed.

An isolated unchanged maximum-grid Colorize test was compared sequentially against
`aac7042` in an agent-owned temporary source snapshot and the current checkout:
both exited 0, taking 47.231s and 47.403s respectively. Commands and CPU/wall
measurements: `/tmp/opencode/lines-timeout-baseline-comparison.json`; logs:
`lines-timeout-maxgrid-{baseline,current}.log`. This rules out a measured Lines
regression in that specific hot path, not every possible performance regression.

The current complete tools group freshly exited 0 in 235.288s under its unchanged
240s bound:
`timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-tools`.
Log: `/tmp/opencode/lines-timeout-tools-current.log`, SHA256
`d3c99298b79d53bc6aaba20e7333a7077c4b52bf746f6a7d4317c58047bc7aa5`.
Timed stages in `/tmp/opencode/lines-timeout-tools-comparison.json` show Node
58.078s, UI 42.710s, editing 54.566s, selection 57.666s, with other stages
accounting for the remainder. Only 4.712s remained beneath the group limit. Prior
Node/UI/editing timing varied enough to consume that margin. Cumulative workload
and inadequate scheduling margin are demonstrated; a particular host slowdown
cause is not established. This tools-group pass is not a new complete
`test:big5-all` pass and does not erase the two earlier aggregate timeouts.

Temporary baseline aggregate attempts are **invalid comparison evidence**, not
product failures: the first partial source snapshot omitted tracked files needed
by tests; after completing the tracked snapshot, the configured-resource symlink
caused an exact canonical-versus-snapshot path assertion in `setup-tests.js`.
Logs remain at `/tmp/opencode/lines-timeout-tools-baseline{,-complete}.log`.
Neither assertions nor resource checks were weakened to make the snapshot pass.

Historical closeout note: at the time of the original timeout investigation,
scheduling behavior regression verification was pending; that status is superseded
by the fresh evidence below. The earlier aggregate timeout evidence and invalid
baseline-comparison evidence above remain unchanged.

The user approved moving the pure Node suite out of the overpacked tools group into
its own sequential bounded group, retaining all checks, configured core wrapper,
headless Electron resource rules, and timeout values. Implemented by separating
`test:big5-electron`, retaining `test:big5-tools` as the core-plus-Electron composite,
and scheduling core, Electron, and workflows as three sequential 240-second groups
in `test:big5-all`. No Lines or Rectangle product/test changes or production
optimization were part of the scheduling correction.

## Scheduling closeout — 2026-10-12

The scheduler regression check recorded 1 failing test before the change and 2/2
passing afterward. These are harness scheduling tests, not product RED/GREEN or GUI
proof. The reviewed wording distinguishes the public core label from the configured
aggregate core; fixture fallback prefers `/tmp/opencode` when available and otherwise
uses `os.tmpdir()`, without an external harness prerequisite. Independent Sol
specification/quality review passed; two minor wording/boundary clarity items were
addressed and coordinator Sol reviewed those corrections.

The fresh configured sequential aggregate passed:

| Exact command | Result | Log (SHA256) |
| --- | --- | --- |
| `npm run test:big5-all` | exit 0, 313.846s; core 786/786 and Electron 86 pass lines. Stages began at 0.197s (core), 52.321s (Electron), and 237.432s (workflows); approximate group times 52s/185s/76s. | `/tmp/opencode/scheduling-resume-aggregate.log` (`800b45724e4809f31688031fcfde52081b8b8eff95b6bba79ee041228c14de2a`) |
| `node --test test/big5/aggregate-scheduling.test.js` | exit 0, 2/2, 0.981s | `/tmp/opencode/scheduling-closeout-focused.log` (`c2f110733fc175db11503c87f306ce22cd91d9613afd30b6efb801d85fb16234`) |
| `npm run test:big5` | exit 0, 785/786 passed; one existing optional local-resource skip, 53.865s | `/tmp/opencode/scheduling-closeout-public.log` (`8580d1a59b382046a11784acd36d315cdab86cf18f32837758ca6f722e67fe33`) |
| `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5` | exit 0, configured 786/786, 57.577s | `/tmp/opencode/scheduling-closeout-configured.log` (`c2129e70f6f2574ddceffd63640a6795f0274fdeca4942e37c917c6a15331c54`) |

All three aggregate groups ran sequentially through the configured wrapper's
isolated authenticated Xvfb setup. Existing per-group 240s bounds and 5s kill-after
remain; focused/child 120s/115s limits, assertions and resources were not changed.
The `test:big5-tools` convenience composite remains compatible. Full aggregate log
details: `/tmp/opencode/scheduling-resume-aggregate-results.json`; final core results:
`/tmp/opencode/scheduling-closeout-core-results.json`.

The aggregate began before the final fixture-fallback test-only adjustment. After
that change, the focused, public and configured core commands above were rerun.
Identity recheck `/tmp/opencode/scheduling-closeout-identity-recheck.json` found 374
source/test/config/resource identities unchanged during those final core checks;
all four fresh log hashes matched, with no mismatches. Earlier Lines sources, tests
and resources were checked against prior evidence (21 old log hashes matched);
focused Lines profiles, banks and corpus were not rerun for this closeout and retain
their prior identity-matched evidence. No claim is made that those checks reran.

The earlier two 240s aggregate timeouts, scheduler RED (1 failure), and invalid
temporary baseline comparisons remain historical records, not successful results.
The new complete aggregate supersedes the former open scheduling gate without
rewriting that history. Rectangle scope remains both Outline and Filled, with final
design approval still pending; no Ellipse implementation, platform readiness, or
BBS compatibility claim is made. All changes remain unstaged and uncommitted.
