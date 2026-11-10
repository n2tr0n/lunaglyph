# Two-half Eyedropper — bounded execution

## Approved chat design

User selected two-half Eyedropper sampling and explicitly approved this behavior:
one click captures the whole character's exact encoded bytes and physical left/right
FG/BG, regardless of which half was clicked. Sidebar colours receive the left cell;
Draw Right colours receive the right cell. Split is on only when those pairs differ.
ASCII receives its cell colours in both pairs and turns Split off. Return to the
previous tool; preserve Draw Colorize mode and FG/BG application toggles. No artwork,
history, source, save/reopen, or PNG change. Canceled/stale/chooser-blocked sampling
must not partially apply. Eyedropper top-bar readout wiring and standalone Colorize
retirement are excluded.

## State and constraints

Starting branch `p5.1.a`, HEAD `b9599a0`; index empty. Existing nine-file source-warning
cleanup and five untracked source-warning files/records are user work to preserve.
No staging, commits, branch changes, installs, configuration/resource changes, asset
acquisition, or publication. This is a bounded existing-flow change, not a new
architecture/spec/plan. Implementation assigned upfront to Sol/medium because
sampling crosses session, panel, queued edits, and transient tool ownership.

## Checklist

- [x] Read AGENTS, handoff, existing sample/session/panel flows; approve chat design.
- [x] Test-first RED for physical two-half sampling and Draw state.
- [x] Minimal implementation and focused GREEN, including cancellation/context tests.
- [x] Independent Sol review of implementation and tests.
- [x] Fresh relevant final public/configured/Electron/authentic matrix.
- [x] Record evidence and request scoped desktop feedback (acceptance pending).

## Verification environment

Full logs under `/tmp/opencode/two-half-eyedropper/`. Electron commands sequential,
authenticated isolated Xvfb via `timeout --kill-after=5s 120s bash scripts/headless-run.sh`
then the correct Node or direct-Electron entry point. Wrapper supplies original local
profile-v1 configuration. Explicit shipped configuration, if tested, goes after the
wrapper via `env MOEB5_LOCAL_CONFIG=/home/me/repo/moeB5ius/app/big5/data/default-config.json`.
Retain pinned software runtime, 10×20 cells, existing font and palette. Final aggregate
`npm run test:big5-all` uses its existing 240s per-stage limits, no outer timeout.
Xvfb is not desktop acceptance, Windows/macOS validation, or BBS compatibility proof.

Historical source-warning zoom-0.5 typing-palette pointer failure remains undiagnosed;
the unchanged retry and later passing matrix did not diagnose it. Do not weaken
assertions or silently omit any new failure.

## Implementation and focused evidence

Read-only recheck after implementation found user commit `b6ecabd` (`colorizer.mb5
error cleanup`) on `p5.1.a`, aligned with the local tracking ref. That commit contains
the previous source-warning changes and handoff; it was not created by this agent.
The index remains empty. No assumption of the earlier unstaged state supersedes
this observed user Git state.

Implementer: resolved `openai/gpt-6.1-sol#medium`, session
`ses_e48ed5efaffefDK244lXEg24lx`; no helpers. Product delta is only
`app/big5/{session,panel}.js`: session captures owner bytes and ordered physical
FG/BG attributes after queued edits; panel synchronously applies the matching
left/right/Split/brush choice under the existing acceptance guards. Existing
document edits, renderer, codecs, storage formats and export are unchanged.

Meaningful RED: `session-red.log` has three failures for the missing ordered
attribute payload; `electron-red.log` fails on missing Right colours and Split
(expected FG14/BG2 and true; actual FG7/BG0 and false). Focused GREEN commands:

```sh
node --test test/big5/session-eyedropper.test.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/eyedropper-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/eyedropper-bar-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/draw-colorize-process-tests.js
```

All four exited 0: session 4/4; Eyedropper 10 PASS records; bar 4; Draw Colorize 3.
PASS records are summaries, not assertion counts. Logs: `session-green.log`,
`electron-green-final.log`, `bar-green.log`, `draw-colorize-green.log` under the
log directory above. Earlier test-development failures involved occupied placement
cells, restoring the probe's Colorize/mask state, and accounting for the deliberately
queued placement in snapshot expectations; fixtures corrected, no product workaround
or timeout relaxation. These failures are not silently reclassified as product RED.

Tests exercise both physical sides, FG-only/BG-only differences, equal pairs,
ASCII, subsequent real Draw, Colorize mode/masks, unchanged complete session context,
and accepted/rejected delayed requests. Test-only `freehand-faults.js` counts actual
sample entry into the real session queue before Escape/tool/chooser/document
invalidation; rejection assertions cover both colour pairs, Split, masks and brush.
Local profile lacks A2CC: its conditional Electron alias case is not covered by the
local run; the synthetic session alias case passed. Explicit shipped verification
is scheduled separately. Authentic B5-0021/B5-0012 files remain local and unchanged.

The stale Eyedropper oracle in `test/electron/split-drawing-tests.js:56` was migrated
to physical left/right values and preview pairs by resolved Luna/low
(`ses_e48e6e9eaffeYhkZzlNOiYfPkc`). No legacy Fill assertion was changed. The known
full split-suite BG-only Fill exclusion remains open; it must not be claimed green
from dedicated Eyedropper or Draw-controls checks.

Documentation: Luna/low (`ses_e48ea20c3ffewNg6XcdpBF7HfF`) updated the bounded artist
workflow and UI-style sampling references; coordinator reviewed those changes and
updated the backlog/project-spec status. Local links and whitespace passed; those
checks are not product execution evidence.

Independent read-only Sol/medium review (`ses_e48e6b62affeVIsOY5Ju0HNEjg`) found no
Critical or Important findings and required no code correction. It independently
ran the session suite (4 passed, zero failures) and `git diff --check` (clean),
inspected the meaningful RED/GREEN records, and confirmed pending Draw control
generation/admission guards cannot overwrite an accepted sample. No reviewer
Electron launch or Git writes. One minor coverage limit remains: the dedicated
Eyedropper fixture verifies sampled Draw Colorize mode/masks/settings, but its next
painting probe uses Stamp, not a masked Draw Colorize stroke. Separate Draw Colorize
fixtures cover painting/Undo; they are not direct proof of that combined workflow.
The coordinator retains this nonblocking limit and requests it in desktop step 4.
Readout integration, standalone retirement, shape Split controls and broader
desktop/platform/BBS judgments were explicitly outside review scope.

## Final coordinator verification — 2026-11-07

All nine fresh sequential entries exited 0, with no subsequent product/test/resource
changes. Exact commands, timings, input identities and log hashes are recorded in
`/tmp/opencode/two-half-eyedropper/final-verification.json`, generated by
`final-matrix.py` in that directory. Manifest SHA-256:
`cfb88ac05f8b5ec0fa3d5f2c97c6b25f3ce2527680f2b56b0951d68e37f378ce`.

| Check | Result | Seconds |
| --- | --- | --- |
| Public core | 1092 passed, one existing optional-resource skip, zero failures | 47.901 |
| Configured aggregate | 1093 passed, no skips/failures; all aggregate Electron/authentic workflow stages passed | 268.256 |
| Dedicated Eyedropper, local / explicit shipped | both passed; 10 / 11 PASS records | 11.014 / 24.895 |
| Eyedropper presentation / Draw layout | both passed | 3.014 / 24.089 |
| Draw Colorize, shipped / local | both passed | 4.892 / 3.838 |
| Source-warning production route | passed | 2.092 |

Coordinator freshly rehashed all 571 recorded source/test/script/config/profile/
font/authentic-resource identities and all nine logs: zero mismatches. Full logs
are `final-*.log` in that directory; `/tmp` evidence remains ephemeral. Shipped
Eyedropper explicitly exercised noncanonical A2CC through both clicked halves and
subsequent Freehand; this closes the local-profile-only conditional coverage limit,
not the masked-Colorize combined-workflow note above. Aggregate includes editable
save/reopen/continued editing/PNG workflows and trusted typing-palette checks.
The historical zoom-0.5 failure remains undiagnosed, not erased by this passing run.

Changed product files: `app/big5/{session,panel}.js`. Tests:
`test/big5/session-eyedropper.test.js`,
`test/electron/{eyedropper-tests,freehand-faults,split-drawing-tests}.js`.
Documentation: this record, `docs/architecture/project-spec.md`,
`docs/development/{artist-workflow,ui-style}.md`, `docs/final-polish.md`.
No stage/commit/branch/configuration/resource/storage-format changes by agents.
All task changes remain unstaged on `p5.1.a`; prior source-warning user commit is
preserved. Full legacy split/Fill exclusions are not part of this passing matrix.

Implementation and scoped automated verification are complete. Desktop feedback
is tracked below; all scoped checks are user-confirmed passed. No whole-P5, public release,
Windows/macOS, IME, independent converter-fidelity or BBS/ANSI claim follows.

## Scoped desktop check — accepted 2026-11-09

On 2026-11-09, after the focused clarification of ASCII sampling and sampling from
Draw Colorize (including retained channel masks and a colouring/Undo check), the user
reported “yep those two chhecks are good.” This is positive user-reported feedback
for those two checks, not automated evidence or acceptance of every case below.
The separate equal-colour Big5, both clicked halves/subsequent split drawing/history,
and Escape checks were not individually confirmed by that initial response.

After those remaining three checks were explicitly listed, the user replied
“all passed” on 2026-11-09. Together these responses confirm all requested scoped
desktop checks and close the two-half Eyedropper slice. This is user-reported
acceptance, not new automated evidence, screenshots, or cross-platform validation.
The combined masked-Colorize automated coverage limit remains documented above;
desktop feedback does not turn it into an automated regression test. No next slice,
standalone Colorize retirement, Git action or publication is authorized.

Restart normally using the existing valid local setup; use scratch artwork.

1. In Draw, choose Eyedropper and click either half of a visibly split-colour Big5
   character. Draw returns with that exact character, left colours in sidebar,
   right colours in Right swatches, and Split on. Sample its other half: same result.
2. Draw somewhere else and confirm the character and both colour halves are reused;
   Undo restores that drawing. Sampling itself must not create an Undo item.
3. Sample an ordinary equal-colour Big5 character, then ASCII: both colour pairs
   agree and Split is off. ASCII drawing remains a single-cell operation.
4. From Draw Colorize with only one channel enabled, sample a split character:
   return to Colorize, retaining the FG/BG mask. Try coloring scratch artwork and
   Undo. Escape from Eyedropper must leave the old drawing settings unchanged.

The list retains the requested checks, now confirmed by the scoped feedback above.
It is not per-case automation evidence or broader platform acceptance. No new
diagnostic flag, resource setup, or readout integration is required.
