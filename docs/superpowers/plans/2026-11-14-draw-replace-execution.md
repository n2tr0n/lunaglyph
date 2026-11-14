# Draw Replace — execution ledger

> **Verification correction (found during the revised-colour slice):** the24 native
> commands did exit0 with completion markers, but external `MOEB5_LOCAL_CONFIG`
> overrides are overwritten by `scripts/headless-run.sh`. At least the entry labelled
> `shipped-replace-input` demonstrably ran local profile `d56bae3c…`, not shipped
> `c7ae48e7…`. Entries relying only on that external variable are not valid shipped
> evidence; the historical blanket two-profile matrix claim below is withdrawn.
> Drivers using `DRAW_COLORIZE_CONFIG`, explicit arguments or fixed shipped config
> have distinct routing and must be judged from their actual logged identities.
> The [revised execution ledger](2026-11-14-replace-bright-bg-execution.md) records
> corrected commands with a child-process override *inside* the headless wrapper.
> New corrected-state checks do not retroactively validate the old source state.

Approved design and plan: [design](2026-11-14-draw-replace-design.md),
[implementation](2026-11-14-draw-replace-implementation.md). User approved execution.

Start: `p5.1.a`, HEAD `3554d82`; only the two task design/plan documents untracked.
Work in the requested checkout; no staging, commits, pushes or unrelated cleanup.
Evidence root: `/tmp/opencode/draw-replace-2026-11-14/`.

- [x] Task1 strict capture and pure substitution (Luna/medium).
- [x] Task2 queued stroke/history integration (Sol).
- [x] Task3 Draw UI and trusted input (Sol).
- [x] Task4 authentic workflows, independent Sol review and final matrix.
- [ ] User-reported Linux desktop acceptance (not automated proof).

Ruling: use the explicitly requested existing checkout, not a fresh worktree; keep
all agent edits unstaged and retain local evidence because no commits are authorized.
Pre-flight found no shared-interface conflicts. Existing Fill/split maintenance
results are baseline context only, not new Replace verification.

## Progress and retained failures

Baseline fresh public core:1243pass/3optional skips/0fail,1246tests (`baseline-public.log`).
Luna resolved as `openai/gpt-6-luna#medium`, session `ses_e25794506ffeD9acgLnmRD3I2c`.
Task1 missing-module RED then5/5 GREEN; coordinator requested substantive missing
coverage and readable module formatting; supplemental10/10 GREEN, not a new RED cycle.
Task2 unsupported-family RED16fail, then focused core26/26pass/0skip (`core-focused.log`).
Shared lifecycle implementation retains already published/admitted Draw prefix.

Native Task3 initial correct RED was disabled Replace (`task3-red-corrected.log`).
Post-wiring264px vs58px layout failure located the missing compact CSS selectors.
Ruling: extend the existing selectors for `draw-replace`, no layout redesign.
Other failures were fixture issues: swatches need Colorize before Split for ASCII;
local repertoire does not contain A2CC (native uses A262, core retains alias checks);
low-level `place` clears Blink, so setup now uses accepted Blink input; a delayed
toggle returned to Character as designed, requiring re-entry for the next scenario.
All failed logs retained, none relabelled GREEN.

`races-corrected.log`: local trusted production input/real-raster races exit0 with
`DRAW_REPLACE_COMPLETE`; `authentic-local.log`: both original workflows exit0 with
`DRAW_REPLACE_AUTHENTIC_COMPLETE`. These are interim checks, not final matrix,
independent review or desktop acceptance. Resource identity remains pinned
Electron28/Chrome120 software,10×20,face0,font `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`.

## Independent review and final verification

Reviewer `openai/gpt-6.1-sol#medium`, session `ses_e256d2fe0ffeWVc5d4z47XYVwQ`,
read the whole unstaged/untracked delta and independently ran26 focused core tests
with zero failures/skips. No Critical/Important code findings. One missing explicit
second-press test was labelled Minor; this is already required by the approved
plan, so the coordinator added it as scoped coverage completion, not a new product
fix or claimed product RED/GREEN. It injects an additional pointer press while the
real first raster is gated, then asserts only the original prefix and one Undo.

Review exclusions are upheld: real desktop visibility/acceptance requires the
user; Windows/macOS/BBS remain deferred; shape Replace, standalone retirement and
format/profile expansion are excluded; broad-matrix success awaits actual runs.
No discarded behavior is silently promoted into a support claim.

Final public core:1270pass/3optional skips/0fail,1273tests (`final-public-core.log`).
Configured core:1273pass/0skip/0fail (`final-configured-core.log`); both core runs
used the final product/core-test state, with unchanged383 source/test/script/config/
mapping/font/original identities confirmed before/after the native matrix.

**All24 native commands exited0, with exactly one expected completion marker per
run.** No timeout increases, weakened assertions, skipped authentic cases or resource
relaxation. Exact argv/env/exits/durations/log hashes are in
`/tmp/opencode/draw-replace-2026-11-14/final-native/results.json`, SHA256
`193dab1e6e1560dd946d4e74f0874a55e820a0bbd3dae72bb8d9c6e38b6ede9d`.

| Native mode | Local | Shipped |
| --- | --- | --- |
| New Replace trusted input, controls and real-raster races | exit0 / complete | exit0 / complete |
| New Replace authentic originals B5-0021/B5-0012, history, true Close/reopen/continued edit and PNG | exit0 / complete | exit0 / complete |
| Draw Colorize, Draw Blink | both exit0 / complete | both exit0 / complete |
| Split interaction and authentic workflows | both exit0 / complete | both exit0 / complete |
| Full Fill parent wrapper | exit0 / complete | exit0 / complete |
| Half Block Draw and full shape driver (including races/raster cases) | both exit0 / complete | both exit0 / complete |
| Shape Blink and two-half Eyedropper | both exit0 / complete | both exit0 / complete |
| Draw bar and Eyedropper bar (hard-coded shipped config) | not mislabelled/rerun as local | both exit0 / complete |

Native invocation shape: `timeout --kill-after=5s 120s bash scripts/headless-run.sh
node_modules/.bin/electron test/electron/<driver>.js`; Fill, Split and Eyedropper
parent wrappers use `node`. The external runner records the exact command for each
entry and sets both `MOEB5_LOCAL_CONFIG` and `DRAW_COLORIZE_CONFIG` explicitly;
Draw/Eyedropper bar tests use their actual hard-coded shipped configuration.
Configs are `.local-corpus/moebius-experiment/profile-v1/config.json` (profile
`d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`) and
`app/big5/data/default-config.json` (profile
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`).

Supplementary native notifications check exited0: all39 catalog examples, modal/
Close lifecycle, real-clock behavior and retained-resource guards (`notifications-final.log`).
No darkening warning is emitted; the added catalogue entry explains actual Replace
failure/retained-prefix behavior only. JavaScript syntax checks passed for20 changed/
new files. `git diff --check` and Markdown whitespace/link checks pass.

`identity-before.json` and `identity-after.json` both SHA256
`5681c56eba978ddddd623f74dc1a87753eea4cc1ee563bacb4166c53f846d548`;
`identity-changes.json` is empty. Both authentic source hashes remain unchanged:
B5-0021 `c81d64f4b269847e10609d3b8a4e9b0b377dd2a979eaf0ef9733d85026b9a3e0`,
B5-0012 `c73415d547e21cf9e0685ac15802796a8678fa0dee284b3adf76d949dbfdf4b5`.
Full logs and reconciliation remain local; no artwork/font assets added.

Product changes are limited to new `replace-command.js`/`replace-edit.js`, existing
stroke/session/input/controller registration, Draw tool/view/panel/sidebar state,
the existing compact CSS selector lists and one failure-feedback entry. New core/
native tests and the two obsolete Draw pending expectations cover the integration.
No shape algorithm, renderer, palette, import, storage or PNG format changed.
All changes remain unstaged on `p5.1.a`; no staging, commit, merge or push.

Automation/review are complete for this slice. **User desktop acceptance remains
pending.** No whole-P5, Windows/macOS, BBS/ANSI or release completion is claimed.

## Normal-launch Linux desktop checks (pending user report)

After automated final verification, use ordinary `npm start`, with existing valid
resources, and an editable copy of artwork (never overwrite authentic originals):

1. Select Draw → Replace. Choose sidebar BG as the colour to find and FG as its
   replacement. Click and drag over matching/nonmatching ASCII and Big5 artwork.
   Only matching channels in crossed cells should change; drag through only one
   half of a split character to confirm the partner and glyph stay intact.
2. Pick a bright FG destination: matching foreground stays bright, matching
   backgrounds become its normal/dark counterpart without a warning. Blink stays
   unchanged; undo a whole drag in one step and redo it exactly.
3. Switch between Replace, Character, Colorize, Blink and Half Block. Replace's
   Split/Right/channel controls should be disabled without forgetting their values.
   Open/Cancel the glyph chooser and sample via Eyedropper; return without an
   unexpected artwork edit. A retired held drag must not resume on later movement.
4. Save `.mb5`, close, reopen and continue replacing. Export PNG and check artwork
   colours/glyphs and the visible static Blink appearance, without toolbar/overlays.

These checks are user-reported scoped Linux interaction acceptance, not automated
proof, screenshots, Windows/macOS readiness or BBS/ANSI export fidelity. Shape
Replace remains disabled; do not interpret that as a failed Draw acceptance case.
