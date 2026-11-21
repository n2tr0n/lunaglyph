# P5.1.A — Colorize, Fill and Eyedropper sidebar migration

Date: 2026-10-25

Status: **Implementation, automated verification and independent review complete; desktop acceptance pending.**

## Approved scope

After approving the first Select/Text ↔ Draw slice (“looks good”), the user
approved this proposed next group with “proceed”:

- Move **Colorize**, **Fill**, and **Eyedropper** to the left toolbox using the
  established state owner and guarded switching path.
- Colorize top context shows Paint FG / Paint BG.
- Fill retains its existing colour-bucket guidance and drawing behavior.
- Eyedropper samples once and returns to the previous tool; Escape cancels.
- Shapes remain in the visible Other tools dropdown until a later approved slice.
- Preserve existing editing semantics, bytes, split attributes, history,
  save/reopen, PNG, focus/admission gates and fixed artwork geometry.

This is presentation migration of existing tools, not new drawing functionality.
It uses the bounded chat-design workflow; no new architectural spec or plan is
required. Test-first implementation and independent review are still required.

## Workspace and ownership

Current `p5.1.a`, HEAD `37c691f`; the previous accepted toolbox work remains
unstaged. Preserve it. No staging, commits, branch/worktree changes or pushes.
Coordinator captured pre-follow-up source/test contents and hashes locally at
`/tmp/opencode/toolbox-utilities-baseline.json` for scoped comparison.

Implementation assigned to resolved `openai/gpt-6-luna#medium`, with Sol owning
independent product/integration review and final evidence. No worker helpers or
reviewers. No changes to model, controller/input lifecycle, fonts, mappings,
storage or assets are planned. Missing coverage or coupled changes escalate to
Sol instead of speculative implementation.

The initial Luna implementation passed its focused toolbox check but escalated
an authentic Colorize failure: after sidebar activation, the effective tool was
still `select` instead of `colorize` (`colorize-tests.js:161`). The coordinator
confirmed that actual assertion in the local log and assigned diagnosis and
completion to resolved `openai/gpt-6.1-sol#medium`; no repeated weaker-model retry
or assertion relaxation. Final matrix and report were not completed at escalation.
Initial direct Node invocations of Electron-only harnesses were invalid test
invocations, not product failures. Correct Electron/headless logs are retained.

Sol diagnosis confirmed a pre-existing controller presentation defect: document
departure guards disable native controls during Open, but their retirement did
not refresh enabled state. This is not panel/toolbox positional mismatch. The
coordinator's earlier worker brief restricted controller edits as an escalation
boundary; the user did not prohibit this necessary scoped correction.

Ruling: permit a minimal controller control-state refresh when direct/native
document-change guards change/retire, with focused real-control regression tests.
Keep the admission predicates and all editing semantics unchanged. This is
necessary to finish the approved public-control migration, not authorization for
a lifecycle redesign. If incorrect, the cost is a small reversible controller/
regression delta; independent Sol review must check canceled/failed Open,
overlapping guard counts, disposal and focus safety.

## Verification and acceptance

### Implemented delta

Nine source/test files changed from the previous accepted slice:

- `app/big5/{toolbox-view,panel}.js`: three additional native tool buttons,
  active/disabled presentation, contextual options, shapes-only Other tools.
- `app/big5/controller.js`: refresh current panel presentation on entry/retirement
  of direct and native document-change guards. Predicates, counters and editing
  ordering remain unchanged. Disposed panels cannot be refreshed or focused.
- `test/electron/{tool-controls,toolbox-tests,editing-harness,colorize-tests,eyedropper-tests,artist-workflow-tests}.js`:
  real public-control drivers, explicit isolated toolbox ownership, tool/context
  preservation, five-button scrolling and native/direct admission regressions.

No core/input/state/CSS or file-format changes in this follow-up. No new assets,
shortcuts or persisted preferences. Previous accepted work remains intact and
unstaged; no Git write actions.

### RED/GREEN and final evidence

The initial new-button assertion failed before implementation. A separate genuine
RED exposed controls not disabling immediately on direct Open admission; the
authentic Colorize RED exposed disabled-after-Open controls. Final toolbox checks
pass **8 groups**, including direct pending/success/cancel/failure, real native
Open-in-current-window menu, overlapping native Opens and all-five-button
short-window reachability. Test-only dialog substitutions do not bypass production
admission or disabled native buttons.

All final commands below exited **0**; complete logs remain under
`/tmp/opencode/toolbox-utilities/`. Commands and log hashes are recorded in
`final-verification.json` (SHA-256
`76359e6bfec2616a0b5716b08640ba18266a6817019956db9d7ac4a0bcebc2f0`).
Coordinator independently verified the 13 successful command/log identities and
329 source/test identities before reusing evidence.

| Check | Command | Result / final log |
| --- | --- | --- |
| Public Node | `env -u MOEB5_LOCAL_CONFIG npm run test:big5` | 932 passed, 1 labelled optional local-fixture skip, no failures; `public-final.log` |
| Configured aggregate | `npm run test:big5-all` | 933/933 Node, no failures/skips; all Electron/workflow stages passed; `all-final-sequential.log` |
| Toolbox | Headless prefix + `npm run test:big5-editing -- --toolbox` | 8 groups; `toolbox-final-3.log` |
| Colorize | Headless prefix + `npm run test:big5-colorize` and separate `npm run test:big5-colorize-authentic` | `colorize-final.log`, `colorize-authentic-final.log` |
| Fill | Headless prefix + `node_modules/.bin/electron test/electron/fill-harness.js` | `fill-final.log` |
| Eyedropper | Headless prefix + `node_modules/.bin/electron test/electron/eyedropper-harness.js` | `eyedropper-final.log` |
| Split drawing | Headless prefix + `node_modules/.bin/electron test/electron/split-drawing-harness.js` | `split-final.log` |
| Authentic input diagnosis | Headless prefix + `npm run test:big5-editing -- --authentic` | `authentic-diagnosis.log` |
| Full-UAO artist workflows | Headless prefix + `node_modules/.bin/electron test/electron/artist-workflow-harness.js --new --config app/big5/data/default-config.json`, then separate `--ordinary` and `--split` runs | `artist-{new,ordinary,split}-final.log` |
| Full-UAO six-stage banks | `npm run test:big5-banks -- --config app/big5/data/default-config.json` | `banks.log`; runner supplies separate bounded headless stages |

Exact headless prefix: `timeout --kill-after=5s 120s bash scripts/headless-run.sh`.
The aggregate retains its three existing 240s headless stages; bank stages retain
120s bounds. No timeout increases, resource substitutions or weakened assertions.
Coordinator also reran the focused toolbox successfully (`coordinator-toolbox.log`).

Configured profile is `profile-v1/config.json` under the existing ignored
`.local-corpus/moebius-experiment/`, fingerprint
`d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`.
Explicit full-UAO artist/bank config is `app/big5/data/default-config.json`,
fingerprint `c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`.
Both pin UMing face 0, font SHA-256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`,
10×20 cells, font size 20, baseline 17, converter-shapes-v1 and Linux Electron
28.0.0 / Chrome 120.0.6099.56 software rendering. Aggregate authentic checks
retain all 820 inventoried source/resource files unchanged. Corpus exclusions
remain explicit, not silently promoted to support.

Final source manifest: `final-source-manifest.json`, SHA-256
`c9c3e3b7cc4ab1fab815ccf9ef0a9a5f0c6d9473dd44d113e2a924f345e9786e`.
Public/configured evidence is distinct. New/bank results predate only additional
toolbox-test assertions; their relevant app/driver/resource identities were
unchanged, and final aggregate reran the final toolbox test.

### Failed runs and unresolved observation

Earlier diagnostic/test failures remain in local logs. Temporary instrumentation
was removed. Three test runs reached the existing timeout because a failure
fixture had an unsupported `.missing` extension, causing a real blocking error
dialog; the fixture now uses missing `.mb5` to exercise failed session Open.
This was a fixture/invocation correction, not a timeout or product-contract change.

One initial aggregate (`all-final.log`) failed the existing B5-0030 native text
edit assertion at `editing-tests.js:472` (`type("B")`) with unchanged artwork.
Cause of the lost/late input event is **not established**. Other verification
processes were concurrent, but concurrency is not proven causal. The unchanged
focused authentic run and unchanged full sequential aggregate passed. No input
code, exact artwork assertions, resource policy or timing bounds were altered in
response. Treat recurrence as a focused input-delivery diagnostic, not a fixed
product defect or silently omitted failure.

User approval to implement is not desktop acceptance. No automated result or
native interaction acceptance is inferred from the implementation approval.
Independent Sol review reports **Spec PASS / Quality PASS**, with no actionable
Critical/Important/Minor findings. It independently verified all 329 source/test
identities and 13 recorded log hashes, controller guard retirement/overlap/current
panel safety, actual public controls, and preserved artwork/history oracles.
Local review: `/tmp/opencode/toolbox-utilities/review-report.md`.

Scoped desktop feedback remains pending. Try normal `npm start`, then:

1. Confirm Colorize, Fill and Eyedropper are below Draw, reachable in a short
   window, and show the expected active state and top-bar context.
2. Open artwork and use Colorize/Fill; confirm actual buttons work immediately
   after Open and Undo/Redo behaves as before.
3. Try Eyedropper from Colorize, Fill and Draw: successful sampling returns to the
   prior tool; Escape cancels without editing. Shapes remain in Other tools.

This completes only the scoped utility migration's implementation/automated
review gate. No shape migration is authorized by this outcome. Windows/macOS,
rights clearance and BBS compatibility remain separate gates. All changes are
unstaged for the user's review/commit workflow.
