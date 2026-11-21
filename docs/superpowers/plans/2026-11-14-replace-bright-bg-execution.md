# Revised Replace / bright BG execution

Approved [design](2026-11-14-replace-bright-bg-revised-design.md) and
[implementation plan](2026-11-14-replace-bright-bg-implementation.md).
User authorized execution and the recommended isolated Luna delegation.

Start `p5.1.a`, HEAD `6724b92`; only the two approved documents untracked.
Evidence: `/tmp/opencode/replace-bright-bg-2026-11-14/`.
No staging, commits, pushes, branch/worktree changes or dependency installs.

- [x] Task1 isolated raw-colour intent helper/tests, Luna/medium.
- [x] Task2 implementation and automated narrow-slice checks, Sol (early human gate accepted below).
- [x] Early user feedback on three concrete examples: user reported “looks good”.
- [x] Task3 implementation and focused shared palette/character/Colorize/clipboard checks, Sol.
- [x] Task4 combined authentic workflows, independent review and reconciled full matrix (one deferred test-coverage minor below).
- [x] Final scoped Linux user acceptance: “all looks good” after the practice sheet and five-part instructions.

Pre-flight: task interfaces agree; raw selection0–15 stays distinct from stored
BG0–7 plus Blink. Existing feature checkout retained per explicit user preference.
First-draft green results are not evidence for this revised behavior.

## Early Task1/Task2 evidence (not full feature completion)

Resolved Luna `openai/gpt-6-luna#medium`, requested medium, implementer session
`ses_e2499fc6cffe1kQXGr9pNy52qK`: only `colour-selection.js` and its test changed.
Missing-module RED then4/4 GREEN under `task1/`. The helper is not yet wired into
the palette or drawing consumers; those await Task3.

Fresh tracked public baseline:1270pass/3optional skips/0fail of1273tests, with old
source before Task2 edits (`baseline-public.log`). Task2 new pair/work missing-feature
RED12fail; source-range RED5pass/1fail; session new-conversion RED6pass/11fail.
Integrated focused44/44pass/0skip (`task2-core-final.log`), including24000-cell
forward/reverse128-batch replay. Intermediate invalid test profile/point fixtures
and the selected-unused-BG oracle correction remain in failed logs, not relabelled
passing or called product defects.

New conversion is cumulative from stroke-start cells, installed only after raster
success. Direct fallback preserves protected glyphs and per-cell Blink. The new
finish notice reports only retained darkened cells. Ruling: add the compact count
formatter in `panel.js` now (not just its static catalogue wording) so the approved
summary actually states the bounded count; the native feedback case asserts it.

Local native input/races (`native-local.log`) and three-example feedback harness
(`feedback-local.log`) both exit0 with explicit completion. Corrected shipped runs
(`native-shipped-actual.log`, `feedback-shipped-actual.log`) also exit0 with matching
completion markers and effective profile `c7ae48e7…`. Files named
`native-shipped.log` and `feedback-shipped.log` are duplicate **local** runs, not
shipped evidence. The wrapper overwrites an external environment assignment;
the valid shipped invocation puts `env MOEB5_LOCAL_CONFIG=/home/me/repo/moeB5ius/app/big5/data/default-config.json`
after `bash scripts/headless-run.sh`, before the Electron executable.

Independent read-only `openai/gpt-6.1-sol#medium` scoped review
(`ses_e248da325ffeuwAhBRZ7IQQMoV`) found no Critical/Important defects. Two minor
coverage gaps were supplemented: cross-hue hidden-phase changes with a blinking
helper, and exact retained-prefix summary after failed raster. No product code
changed for these additions; `review-coverage.log` records30/30pass, not a new
product RED/GREEN claim.

Latest gate command completed exit0:

```sh
env -u MOEB5_LOCAL_CONFIG npm run test:big5
timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5
```

`gate-public-core.log`:1289pass/3optional skips/0fail of1292.
`gate-configured-core.log`:1292pass/0skip/0fail, local configured profile.
Changed/new JavaScript syntax and `git diff --check` also passed on resumption.
`gate-source-test-sha256.json` records the resumed source/test identity, before
this documentation-only reconciliation. These are Task2 checks, **not** Task4's
full authentic/native regression matrix or final desktop acceptance.

## Early artist-feedback gate — accepted

Normal launch, open:
`/tmp/opencode/replace-bright-bg-2026-11-14/feedback-FKdUSP/before.mb5`.
Choose Draw → Replace, BG4 (dark blue), FG12 (bright blue). Paint the left space
in example1, the right blue block half in example2, and A's background in example3.
Expected: bright blue with dark helper unchanged; bright blue with green partner
unchanged; A protected with one-cell dark-fallback notice and no new Undo step.
`after.mb5` and `after.png` alongside it provide the automated comparison.
At this early gate, bright BG palette controls were still disabled by design.
Early feedback is not final feature acceptance.

User subsequently reported “looks good” for these three examples. This accepts
the early slice only and opens Task3; it is not automated evidence or final acceptance.

## Task3 implementation and focused evidence

`bright-bg-consumers.test.js` first witnessed6/6 missing-behavior failures
(`task3-consumers-red-final.log`); trusted production sidebar BG12 selection failed
before enabling the UI (`task3-native-red.log`). Six focused consumer cases then
passed; latest extended coverage is9/9 (`task3-consumers-final.log`). The requested
consumer/operation/row/text/clipboard/stamp/shape/session focused command passed
238/238 (`task3-focused.log`, before the three later supplemental consumer cases).

Raw palette selection stays0–15. Canonical drawing attributes now carry Boolean
Blink (legacy exact FG/BG pairs default false); creation, text and external paste
resolve dark BG/Blink at their boundaries. Delete/overlap/edge/paste padding stay
nonblinking. Internal clipboard, Fill, Half Block and sampled actual colours keep
their meanings. BG-enabled Colorize preserves old Blink for normal BG, sets it for
bright BG; FG-only never changes it. No renderer/model/project schema changed.
Existing input/stamp/freehand/selection forwarding already preserves these shapes;
no gratuitous edits to those files were needed.

Ruling: normalize bank/manager previews in panel callbacks using
`previewColours(characterAttrs(raw))` instead of changing their renderer API.
Static previews show actual dark BG; no iCE or preview clock is added.

`bright-bg-local.log` and `bright-bg-shipped.log` both exit0 with exactly the
matching `BRIGHT_BG_COMPLETE` profile marker. They test trusted sidebar/Right
selection, independent split flags, Draw and all three Character shapes, typing/
bank activation, Colorize, exact bright-source Replace, sampling back to Replace,
Half Block/Fill isolation, setting-change retirement and modal guarding.
An early expanded harness used an alias absent from the local profile; the chooser
diagnostic identified that fixture error. Using supported `a269` fixed the fixture,
not production behavior. Another harness assumed the chooser remained open after
an outside click; artwork stayed unchanged, and cleanup now accommodates dismissal.
Failed logs are retained, not recast as product RED/GREEN evidence.

First broad core run found nine deliberately obsolete expectations (raw BG8 refusal
or missing default Blink in captured drawing attrs). These were changed only to
the approved new contracts; canonical low-BG validators and legacy command routes
still reject BG8. Sidebar/Right UI expectations were updated likewise. Final matrix
is running on that tested source state; no final aggregate claim yet.

## Task4 verification in progress

The extended authentic workflow passed locally for retained B5-0021/B5-0012
(`authentic-local-first.log`): original-space conversion, protected nonrectangular
fallback, mixed flags, actual bright-source matching, character creation/Colorize,
internal/external clipboard and nonblinking padding, exact contextual Undo/Redo,
true Save/Close/reopen/continued edit, paired publication and static PNG from both
displayed phases. Both original SHA256s remain unchanged. Broader per-profile
matrix and independent full-delta review are pending, not inferred from this run.

Full review: `openai/gpt-6.1-sol#medium`, session
`ses_e243aeb56ffekb7aYB5OzSRDnx`, read-only, no helper/native/Git writes, completed:
no Critical/Important defects. Reviewer independently ran39/39 focused tests,
4/4 focused work cases (excluding maximum grid), and640 supplemental literal-mask
cases across cross-hue/four-block/four-Blink/odd-origin combinations; all passed.
These are reviewer-reported checks, distinct from the coordinator matrix.

**Deferred minor:** `replace-pair.test.js`'s odd-owner case uses two ASCII spaces,
not a pre-existing odd-origin Big5 block. Supplemental reviewer checks exercised
the latter successfully; a permanent work/history test with protected neighbors
and both target orders would better guard future pairing regressions. No current
artwork defect was reproduced. It remains deferred rather than silently treated
as existing permanent coverage.

Review exclusions/rulings: coordinator final matrix and original hashes must be
confirmed from actual logs/identity reconciliation, not inferred from review;
documentation must be reconciled after those results (cost if missed: overstated
evidence). Early examples are not normal-launch final desktop/compositor acceptance;
that remains the user's separate check (cost: native interaction differences could
remain undetected). Windows/macOS, BBS/ANSI export and optional IME remain unvalidated
and out of scope (cost: no support claims there). Real bright stored BG/iCE remains
unimplemented by design; this slice uses dark BG plus separate Blink (cost: no
sixteen-colour stored-background feature). Review/milestone completion never
authorizes publication (no release action taken).

Final sequential verifier: `/tmp/opencode/replace-bright-bg-2026-11-14/verify-final.py`;
full logs, exact argv, exits, marker counts and log hashes go to `final-matrix/`.
It uses the **inner** profile override, separate Colorize override and fixed-shipped
bar routes; public/configured/aggregate/banks/native are distinct checks.

First final run: public1298pass/3optional skips/0fail of1301; configured1301pass/
0skip/0fail. Aggregate stopped exit1 at `editing-tests.js:71`, the remaining obsolete
“Bright background selection remains unavailable” assertion. Corrected only that
UI oracle to assert retained raw BG8 and unchanged artwork/Redo, then restore BG0
for the later unrelated default-setting cases. Focused
`timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-editing`
passed (`editing-corrected.log`), including authentic save/Close/reopen/native
continuation and830 preserved original source/resource files. No product code fix.

The rerun writes `final-matrix-r2/` and preserves the first failed logs. It reuses
only the two successful standalone core runs after comparing every captured source,
test, configuration, mapping, font and authentic-original hash: the **only** change
is `test/electron/editing-tests.js`, which those Node-only core commands do not load.
Their retained log hashes also match. Aggregate and all remaining affected native
checks are rerun, not reused; no timeout/coverage/resource relaxation.

Second aggregate run reached `test:big5-freehand-input` and exposed a real legacy
shape-input compatibility regression at `freehand-input-tests.js:108`: the live
`{fg,bg}` callback choice was compared against captured `{fg,bg,blink:false}` and
incorrectly retired an unchanged shape. Fixed `input.js:lineOwned` to compare
strictly captured canonical attributes; malformed or genuinely changed attributes
still retire the shape. The existing failing split-routing case supplied witnessed
RED; the same `test:big5-freehand-input` command then passed
(`shape-legacy-attrs-green.log`). Supplemental checks now verify all three families
accept legacy/default-false equivalence but still cancel on a real Blink change;
`shape-legacy-attrs-final.log` passed. This is a product fix, unlike the obsolete
BG-refusal UI oracle correction. It occurred after the full review; no renewed
review verdict is inferred for it.

The complete matrix restarts freshly in `final-matrix-r3/` after this product change
(including standalone public/configured core, not reused). Added the three existing
fixed-shipped Line/Rectangle/Ellipse bar drivers for explicit chooser/channel/style/
layout coverage alongside the per-profile bright-creation tests. No timeouts raised
or assertions relaxed. Prior failed runs/logs remain retained.

Third run's fresh standalone core passed again; aggregate then failed the existing
palette zoom-focus check at200%. Diagnosis used bounded test-only event/geometry
traces (`palette-focus-diagnostic*.log`): two rAFs measured artwork top93px, but the
wrapped toolbar moved artwork to121px before trusted dispatch, whose old coordinates
hit a non-artwork element. One150% iteration also observed no delivered pointer
events before the assertion, so unchanged prior cursor state was not delivery proof.

The test now requires three stable geometry frames within a bounded1s readiness
window, consistent declared toolbar/viewport geometry, and actual trusted pointerup
delivery targeted at artwork before asserting cursor/focus. It does not retry the
click, change product focus/layout, remove any zoom assertion, or raise120s/240s
process limits. Focused `editing-harness.js --palette` passed
(`palette-geometry-green.log`). This is a harness synchronization correction, not
a new product-behavior fix; diagnostic failures are retained.

Fourth run writes `final-matrix-r4/`. Core evidence is reused from the fresh third
run only after identity/log-hash checks confirm the sole difference is the Electron
palette-test synchronization file, not Node core dependencies/resources. Independent
matrix stages now collect assertion failures rather than discarding later unrelated
checks; any failure still makes the final verifier exit1, and a display timeout
still stops for diagnosis. This changes failure collection, not test assertions or
acceptance thresholds.

Fourth matrix: aggregate exit0 (configured core1301/1301, all Electron and authentic
workflow stages completed); shipped character banks exit0 with completion. All
non-Split native modes passed under their actual local/shipped/fixed-shipped routes,
including the three shape bars and notifications. Only local/shipped Split
interaction stopped at `split-drawing-tests.js:149`, still expecting two-field
`getDrawingChoice().attrs` instead of approved canonical default Blinkfalse. Both
authentic Split runs passed. Corrected the two literal preview-attribute expectations,
retaining the delayed/stale preview identity assertions and activation/resource guards.

`final-matrix-r4/identity-changes.json` is empty across392 source/test/script/config/
mapping/font/original files. A scoped final reconciliation (`verify-split-final.py`)
now reruns **both interaction and authentic Split modes under both profiles**, since
their shared test module changed. It reuses32 unrelated successful checks only after
checking that module is the sole changed identity, confirming no other driver loads
it, and verifying retained log hashes. Final reconciled records go to
`final-verified/`; no green total is claimed until those four results are inspected.

## Final scoped Linux checks — user accepted

After receiving the synthetic practice sheet and the five-part instructions below,
the user reported **“all looks good”**. This records scoped Linux user acceptance
of Replace conversion/protected fallback, exact bright-source matching, bright-BG
character drawing, Colorize channel rules, Undo/Redo and editable/PNG workflows.
It is user-reported acceptance, not an additional automated run, screenshot or
independent compositor proof. No additional platform or release claim is inferred.

Practice sheet: `.local-corpus/manual-tests/replace-bright-bg.mb5`; instructions:
`.local-corpus/manual-tests/replace-bright-bg-README.md` (both local, synthetic).

After final automation is confirmed, launch normally with `npm start` and use an
editable copy, never overwrite authentic originals:

1. Draw Replace: repeat bright space/block conversion and protected-letter fallback.
   Other colours stay intact; only necessary parts darken with one stroke notice.
2. Select BG12 through right-click/Ctrl-click on the sidebar (or Right BG when Split
   is enabled), and draw/type a character: dark-blue BG with blinking FG, not iCE.
   Use normal BG4 to create a nonblinking character; split halves are independent.
3. Choose BG12 as Replace source and a different FG destination: only actual bright12
   matches; blinking dark-blue BG4 is not a source12 match. Existing Blink stays.
4. Colorize FG-only retains BG/Blink even with BG12 selected; enable BG to set Blink
   with a bright selection. Normal BG painting preserves existing Blink; use the
   explicit Blink-removal tool to clear it.
5. One Undo/Redo restores the whole gesture, including any converted helper/partner.
   Save `.mb5`, close/reopen, continue editing, then export static visible-phase PNG.

This is final **scoped Linux interaction acceptance**, not Windows/macOS, BBS/ANSI,
iCE or whole-P5/release acceptance. The earlier “looks good” covers only Task2's
three concrete examples, not these later shared-consumer changes.

## Final verified outcome

`verify-split-final.py` completed exit0. All four fresh Split interaction/authentic
runs passed with exactly one matching completion marker. The reconciled matrix is
**36/36 commands exit0**, comprising standalone public/configured core, aggregate,
shipped banks and32 native invocations (including notifications and three extra
fixed-shipped shape bars). The32 unrelated checks were reused only with the stated
source/test/resource/log identity checks, not relabelled as fresh runs.

| Check | Final evidence |
| --- | --- |
| Public core |1298pass/3optional skips/0fail of1301; `final-matrix-r3/public-core.log` |
| Configured core |1301pass/0skip/0fail; `final-matrix-r3/configured-core.log` |
| `npm run test:big5-all` |exit0; configured1301/1301 plus all mandatory Electron/authentic workflow stages, `final-matrix-r4/aggregate.log` |
| Shipped bank matrix |exit0; all six stages and completion, `final-matrix-r4/banks-shipped.log` |
| Both-profile revised native cases and prior affected matrix |exit0/expected completion; `final-matrix-r4/` except four corrected Split logs in `final-verified/` |
| Fixed-shipped Draw/Eyedropper/Line/Rectangle/Ellipse bars and notifications |exit0/completion; `final-matrix-r4/` |
| Source/test/script/config/mapping/font/original identity |392 current hashes checked; `final-verified/identity-changes.json` empty |

Reconciled results: `final-verified/results.json`, SHA256
`77d3fe1cbe2bcd7cac77788f42d7e9c7f213382a19884ea31f34aa3ddc8f7fb7`.
Identity manifest: `final-verified/identity-after.json`, SHA256
`304cdd86af9df77a130c5381eaa5f2b063f19c7c1d94bb4e4f9cf933c36babbc`.
Paths are relative to `/tmp/opencode/replace-bright-bg-2026-11-14/`.
Authentic original hashes remain B5-0021
`c81d64f4b269847e10609d3b8a4e9b0b377dd2a979eaf0ef9733d85026b9a3e0` and B5-0012
`c73415d547e21cf9e0685ac15802796a8678fa0dee284b3adf76d949dbfdf4b5`.
All changed/new44 JavaScript syntax checks, Markdown local links/trailing whitespace
and `git diff --check` passed; final documentation edits receive a final recheck.

Changed production areas: pure intent helper `colour-selection.js`; source-pair/work
solver `replace-pair.js`/`replace-work.js` and queued `session-freehand.js`; drawing
ingress and `input.js` ownership comparison; palette/bar/panel selection and previews;
session, text/row/placement/Colorize/external-clipboard consumer adapters; bounded
notification catalogue/display. Core/native tests and P5/historical supersession
notes accompany them. No project/clipboard schema, renderer, imported mapping/font,
third-party assets, iCE or ANSI-export changes.

Keeping `p5.1.a` and the requested checkout unchanged in Git: all edits unstaged,
no commits, staging, push, merge, worktree cleanup or publication. Task-specific
scratch/logs remain because commits are user-managed. Independent review and its
post-review correction limits are recorded above; one minor permanent odd-origin
block regression gap remains deferred. **The final scoped Linux acceptance gate
is now closed by the user's “all looks good” report above.** No
Windows/macOS/BBS/IME/release readiness is claimed.
