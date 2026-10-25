# Contextual toolbox first slice — execution record

Date: 2026-10-25

Status: **Implementation, automated verification and independent review complete; user-reported scoped approval received.** The user approved the
[design](2026-10-25-contextual-toolbox-design.md) and
[implementation plan](2026-10-25-contextual-toolbox-implementation.md) after their
summary (“sounds good, proceed”). Approval is scoped to Select/Text ↔ Draw;
remaining sidebar tools require separate migration decisions.

## Scope and workspace

- Current checkout `p5.1.a`, starting HEAD `37c691f` (`fixed insert`). The two
  session-authored design/plan files were untracked before product work.
- No staging, commits, branch/worktree changes, pushes or publication.
- One Draw button; Freehand/Stamp in the contextual top bar. New documents stay
  in Select/Text; Draw initially uses Freehand. Same-document round trips retain
  Draw settings. Other tools remain visibly reachable during migration.
- Existing drawing semantics, byte identities, split attributes, history,
  `.mb5` storage, PNG rendering and Insert mode remain preservation requirements.

## Ownership and verification record

Requested explicit models/variants (resolved at execution):

- `openai/gpt-6-luna#medium`: isolated pure tool-state owner and tests.
- `openai/gpt-6.1-sol#medium`: coupled panel/input/lifecycle and regression work.
- Coordinator Sol: independent checks, final review coordination and handoff.

This is not enrollment in the prospective six-task efficiency pilot, and no
token/cost savings are claimed. Effective effort/accounting not exposed by the
harness remains unknown rather than inferred from the requested variant.

| Check | Result | Evidence |
| --- | --- | --- |
| Baseline production panel | Exit 0, 8 assertion groups | `/tmp/opencode/contextual-toolbox-baseline-panel.log` |
| Pure owner TDD | Expected RED (missing module), then GREEN 7 tests / 0 failures | `/tmp/opencode/contextual-toolbox/red.log`, `green.log` |
| Production resource config validation | Three configs accepted by `loadLocalConfig`; configured profile fingerprints and font hashes match | `/tmp/opencode/contextual-toolbox/resource-identity.json` |
| Final configured aggregate | Exit 0; 933 Node tests passed, zero failures/skips; Electron/workflow stages passed | `/tmp/opencode/contextual-toolbox/aggregate-final.log` |
| Independent public Node check | Exit 0; 932 passed, zero failures, 1 labelled optional local-fixture skip | `/tmp/opencode/contextual-toolbox/coordinator-public.log` |
| Focused toolbox | Exit 0; 7 production assertion groups | `/tmp/opencode/contextual-toolbox/toolbox-final.log` |
| Independent focused toolbox rerun | Exit 0; 7 production assertion groups | `/tmp/opencode/contextual-toolbox/coordinator-toolbox.log` |
| Six-stage full-UAO bank matrix | Exit 0; native input, authentic workflows and process restart passed | `/tmp/opencode/contextual-toolbox/banks-final.log` |
| Tested-source identity recheck | 27/27 changed/new production/test files matched final manifest | `/tmp/opencode/contextual-toolbox/source-manifest.sha256` |

Baseline command:

```bash
timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-editing -- --panel
```

Pure command: `node --test test/big5/tool-state.test.js`. Independent public
command: `env -u MOEB5_LOCAL_CONFIG npm run test:big5`; the labelled skip is
`authentic ordinary and split fixtures retain inventory identities, source hashes
and grid` because local fixtures were not requested. The configured aggregate
and authentic matrix run that required local coverage, without skips.

Resource check used production `loadLocalConfig` on:
`app/big5/data/default-config.json`,
`.local-corpus/moebius-experiment/profile-v1/config.json`, and
`.local-corpus/moebius-experiment/profile-p1a-v1/config.json`.
Their semantic profile fingerprints are not SHA-256 of the formatted JSON file.
An initial ad-hoc check incorrectly equated those two identities and failed;
reading `profile-config.js` identified that diagnostic error. The corrected
production-loader check passed without any resource changes. This was not a
product failure or a reason to alter the configured identity policy.

## Implemented files and behavior

- `app/big5/tool-state.js` and `toolbox-view.js`: effective-tool/remembered-Draw
  owner and native accessible sidebar buttons.
- `app/big5/panel.js`: contextual groups, visible Other tools, guarded transitions,
  resets, eyedropper return and disposal. Shared banks are not rebuilt on switches.
- `app/big5/controller.js`: current-context authorization, transition admission and
  production idle integration.
- `app/big5/input.js`: retain the outcome of the current stroke drain, including
  failure, without treating a completed historical failure as a new idle failure.
  No artwork/history algorithm or file representation changed.
- `app/css/big5.css`: reviewed toolbox visibility, stable geometry, focus styling
  and short-window scrolling.
- New pure-state/public-control/toolbox tests; existing Electron drivers now use
  actual Select/Text and Draw controls rather than removed dropdown options.
  No hidden selector or production test-only state setter was added.

## Final matrix and configurations

All commands below exited 0 for the source manifest above. Source identity was
rechecked by the coordinator before reusing the implementer's evidence. Complete
logs remain local; counts below are defined assertion groups or Node test counts,
not arbitrary PASS-marker counts.

Aggregate: `npm run test:big5-all` (the existing script supplies three separate
240s bounded headless stages). It includes 7 toolbox / 4 palette / 8 panel / 10
input groups, accepted corpus outcomes, selection, Stamp, Freehand, startup and
resource/lifecycle checks, plus authentic editable/PNG workflows. The default
editing harness verifies 820 original corpus/resource files unchanged. Corpus
exclusions B5-0005/B5-0022/B5-0027 remain explicit exclusions, not new support.

Every command in this table has the exact prefix
`timeout --kill-after=5s 120s bash scripts/headless-run.sh`:

| Command after prefix | Final local log under `/tmp/opencode/contextual-toolbox/` |
| --- | --- |
| `npm run test:big5-editing -- --toolbox` | `toolbox-final.log` |
| `npm run test:big5-editing` | `editing-default.log` |
| `npm run test:big5-editing -- --input` | `input-final.log` |
| `npm run test:big5-stamp` | `stamp.log` |
| `npm run test:big5-freehand` | `freehand-final.log` |
| `npm run test:big5-freehand-input` | `ui-freehand.log` |
| `npm run test:big5-freehand-authentic` | `freehand-authentic.log` |
| `npm run test:big5-colorize` | `colorize-final.log` |
| `npm run test:big5-colorize-authentic` | `colorize-authentic.log` |
| `node_modules/.bin/electron test/electron/eyedropper-harness.js` | `eyedropper-final.log` |
| `node_modules/.bin/electron test/electron/split-drawing-harness.js` | `split-final.log` |
| Same split-drawing command with `--authentic` | `split-authentic-final.log` |
| `node_modules/.bin/electron test/electron/lines-harness.js` | `lines-final.log` |
| `node_modules/.bin/electron test/electron/rectangles-harness.js` | `rectangles-final.log` |
| `node_modules/.bin/electron test/electron/ellipses-harness.js` | `ellipses-final.log` |
| `node_modules/.bin/electron test/electron/fill-harness.js` | `fill-final.log` |
| `node_modules/.bin/electron test/electron/personal-bank-harness.js --interaction` | `personal-interaction-final.log` |
| `node_modules/.bin/electron test/electron/artist-workflow-harness.js --new --config app/big5/data/default-config.json` | `artist-new.log` |
| Same artist command with `--ordinary` instead of `--new` | `artist-ordinary.log` |
| Same artist command with `--split` instead of `--new` | `artist-split.log` |

`npm run test:big5-banks -- --config app/big5/data/default-config.json` supplies
its own six separate bounded headless stages; final log `banks-final.log`.
Authentic ordinary/split checks include genuine Close/reopen, continued editing,
exact history/context comparisons, unchanged original bytes and artwork-only PNG.

Actual resource identities:

- Headless default config `.local-corpus/moebius-experiment/profile-v1/config.json`
  SHA-256 `182228fc0dbaaaaf6fb5647c08f9470002c381abbcc42bba9ecaf169167ccd5a`,
  profile `d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`.
- Full-UAO config `app/big5/data/default-config.json` SHA-256
  `91eb2e14cf37ef50da0f62b14bb1b1a17356220e3b140bb6060fcfae1d005792`,
  profile `c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`.
- Font SHA-256 `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`,
  UMing face 0; 10×20 cells, font size 20, baseline 17, converter-shapes-v1;
  `linux-electron-28.0.0-chrome-120.0.6099.56-software`.
- Source-manifest SHA-256:
  `d32860e1efd897b019f2cc8cdaff4d07e3fa9859ccb0ead0d4ae7259599f2813`.

## RED, corrections and evidence limits

Toolbox RED failed on missing Select/Text sidebar availability (`toolbox-red.log`).
Additional genuine REDs exposed the historical-drain-failure issue and missing
modal disabled presentation; both were corrected and covered in the final run.

Earlier unsuccessful aggregate/extra invocations remain in the local logs. Two
old hidden-sidebar assertions needed to allow the newly reviewed toolbox while
still excluding unreviewed legacy controls. An old personal-bank test expected
glyph Insert, contrary to HEAD's accepted explicit glyph overwrite route; it now
asserts literal overwrite output and separately checks native F-key Insert. The
native key test hook now waits for trusted key receipt instead of mistaking a
JavaScript barrier for delivered input. No original byte/history safeguards or
resource/time limits were relaxed.

Implementation details resolving the approved transition contract:

- Same-effective-tool intent cancels an older pending opposite intent without a
  new drain/reset; latest authorized intent wins, with artwork admission blocked
  until outstanding drain work settles.
- Chooser/manager lifecycle invalidates obsolete transitions; a legitimate chooser
  cancel focus restoration is distinct from stale tool work stealing focus.
- Artwork input during a tool transition is ignored, not queued for sampling by a
  future tool. Tests make a fresh trusted sample click after tool settlement.

These choices implement guarded transitions rather than broaden drawing scope.
Independent Sol review found no Critical/Important issues and one Minor:
the internal 8px scrollbar clipped fixed-width sidebar controls in short windows.
The correction hides only that sidebar's scrollbar while retaining vertical
scrolling and the stipulated 48px geometry. A genuine RED/GREEN short-window
test now checks horizontal containment of buttons and palette swatches as well
as vertical reachability. Scoped Sol re-review marks the finding **ADDRESSED**,
with no new breakage. All implementation findings are resolved.

Correction logs: `/tmp/opencode/contextual-toolbox/scroll-{red,green,palette,panel}.log`;
the GREEN toolbox/palette/panel checks passed 7/4/8 groups. The complete configured
aggregate rerun passed on the corrected state: exit 0, 933/933 Node tests with no
failures/skips, followed by all Electron/workflow stages, in
`/tmp/opencode/contextual-toolbox/post-review-aggregate.log`. All 15 extra matrix
commands also passed on the corrected state, exit 0 each. Exact commands, exits
and log hashes are recorded in
`/tmp/opencode/contextual-toolbox/post-review-results.json`; final logs use
`post-review-` followed by the command label (including `banks`, `artist-new`,
`artist-ordinary`, and `artist-split`). The earlier extra matrix above is retained
as pre-scroll-correction evidence; the post-review runs establish the final state.
Coordinator rechecked all 27 source/test identities after aggregate completion.
Current manifest SHA-256 is
`5836269d9be865e94e6c477840ae7a8408eaefa717db2299067ccfc670020c09`, stored in
`/tmp/opencode/contextual-toolbox/post-review-source-manifest.sha256`.

Independent review and scoped correction review are complete with no open
findings. Changes remain unstaged; committing is the user's VS Code workflow.
Early desktop feedback was requested while review was running. The user later
said “looks good, what's next?” after the final handoff. Record this as
user-reported scoped approval, not a per-case attestation that every requested
manual check was performed. The user subsequently separately approved the bounded
Colorize/Fill/Eyedropper sidebar migration; see its
[execution record](2026-10-25-toolbox-utilities-execution.md).

## Desktop feedback and limits

The user reported **“looks good”** for this first slice. This is scoped approval,
not screenshots or individual check results. Automated Xvfb checks do not
establish native visible interaction, Windows/macOS
readiness, asset redistribution rights, broad corpus support, optional IME
support, or BBS compatibility.

Manual checks to request when the first complete slice is ready:

1. Find Select/Text and Draw below the colour swatches; check active indication
   and reachability in a short window.
2. Select Draw: Freehand should be first. Pick Stamp, visit Select/Text and return:
   Stamp and the chosen drawing settings should remain.
3. Confirm contextual controls and shared character banks; test a split stroke
   with exact Undo/Redo, then ordinary selection/typing.
4. Confirm switching contexts does not move the artwork or offset pointer targets.
5. Confirm other tools remain accessible, then save/reopen, continue drawing and
   export an artwork-only PNG.

These are the historical requested checks, not evidence that the user performed
each individually.
