# P5.1.A inserted slice — Fill hover readout

Date: 2026-10-25

Status: **Implemented, automated matrix and independent review complete; user-reported scoped approval received.**

## Scope and authorization

The user inserted this item before shape-tool sidebar migration. When Fill is
active, its top bar contains only **Code**, **Foreground**, **Background**, with
read-only live values from the artwork under the pointer, like Moebius's sample
panel. Code uses original encoded bytes (`0x41`, `0xA4A4`), not Unicode or picker
ordinals; split-character halves share owner bytes but show physical-half colours.
Only relevant error/recovery diagnostics remain accessible beside that context.

The user explicitly retained current filling behavior because its fix is already
scheduled separately, then authorized implementation (“ok let's go”). No change
to fill eligibility, traversal, click/modifier behaviour, colour source, history,
representation, mapping/font or editable/PNG output is authorized. See the
[inserted track item](2026-10-19-p5-1-ui-refinement-workflow.md#inserted-next-p51a-item--fill-hover-readout-2026-10-25).

The hover path must not mutate artwork, cursor/selection, typing colours, brush,
history or focus; stale hover cannot cross tool/document/resource lifetimes.
Normal controls return when leaving Fill. Artwork geometry remains fixed.

## Workspace and ownership

Baseline: `p5.1.a`, `0200140` (`more tools`), committed by the user before this
slice. Only the coordinator's workflow documentation insertion was dirty.
Source/test snapshot before product work:
`/tmp/opencode/fill-hover-baseline.json` (329 file contents and hashes).
No staging, commits, branch/worktree changes, pushes or publication.

Cross-layer pointer/controller/panel lifetime work assigned upfront to resolved
`openai/gpt-6.1-sol#medium`, no implementer helpers/reviewers. Coordinator Sol owns
independent review, evidence verification and documentation. No measured agent
savings or randomized efficiency-pilot enrollment is claimed.

## Verification and acceptance

Implementation modifies seven source/test files: `app/big5/{input,controller,panel}.js`,
`app/css/big5.css`, and `test/electron/{fill-harness,fill-tests,toolbox-tests}.js`.
No Fill planner/session/model/mapping/storage/font changes. Shared banks remain
mounted; only Fill's ordinary presentation changes. Diagnostics and chooser/
manager surfaces stay recoverable. Hover reads current owner bytes and physical
attributes synchronously, without clones, glyph rendering, sampling commands,
focus or artwork/history changes. Fill motion returns before clipboard-preview
repositioning, preventing that hover mutation; clicks retain the existing bucket.

### RED/GREEN and final matrix

Initial RED: Fill did not hide the mounted shared bank. Additional regressions
exposed clipboard-preview movement and retired callbacks publishing hover; both
passed after scoped corrections. Tests cover byte/alias identities, physical
split colours, exact no-mutation snapshots, no focus/default prevention, zoom/
scroll, stationary direct/native history, leave/blur/modal/epoch/quarantine and
blocked-resource lifetime. Existing literal Fill region/refusal/history/storage/
PNG oracles remain.

All **15 final sequential checks exited 0**. Exact commands, exits, timing and log
paths: `/tmp/opencode/fill-hover/final-3/verification-results.json`.

| Check | Command after focused prefix below / log under `final-3/` |
| --- | --- |
| Configured Fill and original authentic oracles | `node_modules/.bin/electron test/electron/fill-harness.js` / `fill.log` |
| Full-UAO Fill and original authentic oracles | Same with `--config app/big5/data/default-config.json` / `fill-uao.log` |
| Toolbox / panel / input | Separate `npm run test:big5-editing -- --toolbox`, `--panel`, `--input` / matching logs |
| Eyedropper | `node_modules/.bin/electron test/electron/eyedropper-harness.js` / `eyedropper.log` |
| Line / Rectangle / Ellipse | Separate corresponding `test/electron/{lines,rectangles,ellipses}-harness.js` Electron invocations / matching logs |
| Full-UAO artist new / ordinary / split | Separate `node_modules/.bin/electron test/electron/artist-workflow-harness.js --new --config app/big5/data/default-config.json`, then `--ordinary` and `--split` / `artist-*.log` |

Exact focused prefix: `timeout --kill-after=5s 120s bash scripts/headless-run.sh`.
Remaining top-level commands:

- `env -u MOEB5_LOCAL_CONFIG npm run test:big5`: **932 passed, no failures, one
  labelled optional local-fixture skip** (`public.log`).
- `npm run test:big5-all`: **933 configured Node tests passed, no failures/skips**,
  followed by all Electron/workflow stages (`all.log`), retaining three existing
  separate 240s headless group bounds.
- `npm run test:big5-banks -- --config app/big5/data/default-config.json`: six
  sequential bounded headless stages pass (`banks.log`).

Both authentic Fill fixtures retain bytes and literal regions across Undo/Redo,
two genuine Close/reopen cycles, continued editing and artwork-only PNG equality.
Final banks cover trusted F1–F12/repeat, persistence, actual process restart,
six original/UAO workflows and export races. PASS-marker counts are not assertion
counts. Coordinator independently reran the configured Fill harness successfully
(`/tmp/opencode/fill-hover/coordinator-fill.log`) and verified **329** final source/
test identities, **15** successful command/log identities and both resource configs.

Local source manifest SHA-256:
`41f5bd33a791c09eb47dc9f67f9e1ce47e4ebc975266dd5d24ec6efd9bffaa49`.
Config/resource manifest SHA-256:
`9766e66eec851dd5dca484e7846f455597e5ae65ce9d2662b26c1f8c4b8a9af3`.
Configured profile fingerprint:
`d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`;
full-UAO: `c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`.
Both pin UMing face 0, font SHA-256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`,
10×20 cells, converter-shapes-v1 and Linux Electron28/Chrome120 software rendering.

### Failed attempts and limitations

All unsuccessful attempts remain in local logs. Test-driver corrections were
needed for asynchronous zoom settling, non-cloneable preview resources,
unsupported composition recovery assumptions, and native refocus injecting later
pointer motion. A blurred renderer's animation-frame fence also stalled at the
existing timeout. The driver now waits for actual main focus/blur, fences delivery
without rAF while blurred, and settles frames after refocus. No timing bounds
were enlarged or exact artwork assertions relaxed.

An earlier sequential bank run failed `Held F-key repeat follows ordinary keydown
typing, not keyup` (`character-bank-input-tests.js:51`). External diagnostics
observed both trusted keydowns and passed unchanged assertions; the final unchanged
bank matrix passed. **The original bank-input transient remains unexplained**,
including during sequential execution. No bank code, driver, assertion or timeout
was changed in response. It is disclosed, not called fixed.

Independent Sol review reports **Spec PASS / Quality PASS**, with no Critical or
Important findings. One Minor coverage recommendation remains deferred: a
dedicated asynchronous Manage banks opening / Fill-hover interleaving test.
The reviewer inspected the actual modal callback ordering, disposal/epoch checks
and recovery surface visibility and found no product defect; this conclusion is
source-inspection evidence, not a claim that the missing test ran. Local report:
`/tmp/opencode/fill-hover/review-report.md`. The reviewer independently rechecked
all 329 source/test identities, both resources and all 46 retained log hashes.
Native IME recovery/support is not claimed.

After the handoff, the user said “that's brilliant” and requested the centered,
compact preview refinement next. Record this as user-reported scoped approval of
the readout slice, not individual pass evidence for every requested manual check.
The following is the historical requested desktop checklist:

1. Choose Fill and confirm only Code / Foreground / Background are ordinary
   top-bar fields; normal controls return when leaving Fill.
2. Hover ASCII and both halves of a split Big5 character. Code stays the same
   across the two halves while their colours may differ; moving off artwork
   clears the values. Hovering must not move the cursor or change typing colours.
3. Perform the existing Fill operation and Undo/Redo; filling should behave
   exactly as before, with relevant error/unsupported-input feedback accessible.

These are requested checks, not individual manual pass evidence. Headless results
do not establish Windows/macOS readiness or BBS fidelity. All changes remain
unstaged; no Git write action. Shape-tool migration and the later Fill algorithm
fix remain separate unimplemented items.

The user subsequently authorized the [compact Fill preview polish](2026-10-25-fill-polish-execution.md).
