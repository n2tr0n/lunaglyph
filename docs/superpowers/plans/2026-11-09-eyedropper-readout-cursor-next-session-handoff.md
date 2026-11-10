# Next session: wire Eyedropper readout and add its cursor

Prepared inline on 2026-11-09 for `/home/me/repo/moeB5ius`. Read `AGENTS.md`
first. This is the current next-task handoff, superseding the earlier
`2026-11-09-two-half-eyedropper-accepted-next-slice-handoff.md`'s unselected-task
and dirty-checkout instructions. Preserve that older historical file.

## Selected goal, authorization and next action

After asking what remains in P5, the user selected **“Wire Eyedropper’s top-bar
readout; add its cursor”** and requested this revised handoff. This selects the next
slice for design, not an unseen behavior/cursor design or immediate implementation.
Do not ask the user to choose the next slice again. No standalone Colorize audit
or retirement is selected; that earlier assistant recommendation is superseded.

**Concrete next action:** freshly inspect Git, read the task references below, and
inspect existing Eyedropper/Fill hover and cursor infrastructure. Present a short
bounded chat design for the readout and eyedropper-shaped artwork pointer, obtain
approval, then implement test-first. Do not perform product edits from this handoff
alone. If inspection reveals architectural changes, stop for the full AGENTS written
spec/plan gates instead of broadening the bounded task.

Preserve the accepted three-group bar, 58px compact minimum, wrapping, typography,
native glyph geometry and wells. The goal is real readout wiring and a recognizable
sampling pointer, not another bar redesign or changing two-half click sampling.

### Design context and questions to settle

- Existing mockup notes already describe exact encoded Code with a real glyph
  preview, physical left/right FG/BG numeric pairs and vertically divided colour
  wells for split samples; uniform/ASCII use a single number. The latest refinement
  explicitly **removes a separate Split badge**. Read that section before proposing
  a clicked-half-only display or inventing a new indicator. These are presentation
  references, not a fully approved production lifecycle/algorithm.
- Agree live hover/readout clearing and refresh behavior: pointer leave, tool changes,
  chooser/blockers, document/resource replacement, stationary-hover edits/Undo/Redo,
  invalid/outside cells, preview failure and delayed glyph rendering. Hover must not
  select, change brush/sidebar/Right/Split settings, move the cursor or add history.
- Preserve exact encoded aliases; never recreate Code identity by Unicode reencoding.
  Keep physical left/right ordering independent of the half under the pointer.
- Agree when yellow pending markers/unavailable ARIA/title text can be retired;
  blank/no-hover state is different from an unimplemented feature or render failure.
- Inspect existing reusable cursor assets and rights before choosing an eyedropper
  pointer, hotspot, fallback and enabled/blocked/chooser/tool-exit behavior. No asset
  has been selected. Do not acquire third-party assets without provenance/rights
  review. Do not let a cursor overlay intercept artwork events or change coordinates.
- Pin real readout/pixel, pointer admission, stale-preview and lifecycle tests before
  implementation, plus unchanged two-half sampling, Draw and Fill regression checks.
  New readout/cursor tests have not yet been designed or executed.

## Fresh checkout — clean, prior work committed by the user

Fresh read-only inspection during this revision, no fetch:

- Branch `p5.1.a`, aligned with local `origin/p5.1.a` tracking ref.
- HEAD `bc8e50560f2ad8a811fb641da38ca7bb8614399c` —
  `Add two-half Eyedropper sampling and record acceptance`.
- Recent commits: `bc8e505`, `b6ecabd` (`colorizer.mb5 error cleanup`),
  `b9599a0` (`colorize control`), `dc63ff6` (`winstart.bat`), `ed8abd7`
  (`acceptance`), `a000748` (`draw colorize but bar size changes`), `8067ed0`
  (upper-bars closeout).
- Index empty, no unstaged changes or untracked files before this handoff.
  This new handoff is the only file created/changed for this revision and is left
  untracked/unstaged. No agents created the observed user commits.

The earlier handoff's 11 staged files and two unstaged documentation amendments are
historical, superseded by this clean checkout. Recheck next session; do not assume
it stays clean. No staging/unstaging/commit/amend/push/reset/branch actions authorized.
User manages Git in VS Code. Do not delete or overwrite other work. The older
`winstart.bat` commit message actually describes a `.gitignore`-only diff; do not
invent a tracked Windows launcher or overwrite Windows-local work.

## Accepted behavior to preserve

- **Two-half Eyedropper is closed:** either clicked half captures the whole exact-byte
  character; physical left colours populate sidebar FG/BG, right populate Draw Right.
  Split on iff either pair differs. ASCII duplicates colours and disables Split.
  Return to previous tool, including Draw Colorize; retain FG/BG masks. Sampling
  changes no artwork/source/cursor/selection/history, save/reopen or PNG output.
  Canceled/stale/chooser-blocked samples must not partially apply.
- On **2026-11-09** the user confirmed ASCII and sampling from Draw Colorize, then
  **“all passed”** for both clicked halves, subsequent split drawing/Undo with no
  sampling history item, uniform Big5 and Escape preservation. This is scoped
  user-reported desktop acceptance, not screenshots or platform proof.
- Accepted upper-bars presentation, Draw Colorize bar-size correction, current Fill,
  and source-warning bottom notification routing remain intact. Broader older Draw
  Colorize desktop cases are not silently closed by sampling acceptance.
- Retain minor automated coverage limit: sampling tests inspect Colorize return,
  settings/masks but then paint via Stamp. Separate Colorize tests and the user's
  combined desktop check are not a new automatic sampled-masked-Colorize regression.
- Moving split controls left and alternative Split-button indicators are recorded
  for **later P5.1**, not bundled here. No standalone retirement, shape Split, Blink,
  colour Replace, palette/profile/font/storage changes or unrelated polish.

## Essential task-scoped reading and entry points

1. `docs/development/ui-style.md`, “Eyedropper presentation” and shared compact
   height; `docs/superpowers/plans/2026-11-01-upper-bars-design-notes.md`,
   “Eyedropper split indicator and additional development markers” (lines 308–336).
   The top refinement supersedes the old Split-badge bullet beneath it.
2. `docs/superpowers/plans/2026-11-04-eyedropper-presentation-execution.md` —
   accepted 58px presentation, unavailable placeholders and old deliberate wiring
   exclusion. That old exclusion is now the selected next design topic, not approval
   of an implementation. `docs/development/artist-workflow.md` for current sampling.
3. `docs/superpowers/plans/2026-11-07-two-half-eyedropper-execution.md` — exact
   approved click semantics, RED/GREEN, review, final matrix and desktop acceptance.
4. `docs/final-polish.md` and later-P5 part of `docs/architecture/project-spec.md`;
   `docs/superpowers/plans/2026-10-19-p5-1-ui-refinement-workflow.md` for slice gates.
5. `docs/development/headless-testing.md` and `docs/development/notifications.md`;
   relevant Fill hover/presentation fixtures and their records when adapting hover.
   Complete AGENTS architectural/research reading if scope actually requires it.

Current source observations (read-only, not implementation proof):
`app/big5/panel.js` builds Eyedropper's three placeholder groups, pending titles/ARIA
and wells, while `updateHover` admits **Fill only**. `app/big5/input.js` hover retention
and refresh also admit **Fill only**; this is not merely a missing panel assignment.
`app/big5/controller.js`'s `hoverArtwork` already derives exact owner bytes, hovered
physical-cell FG/BG and all owner attributes. It separately guards click sampling
through captured panel/resources/document identity. Keep those paths distinct.
`app/css/big5.css` owns the current Eyedropper groups, markers, theme/layout and
measured-height selectors. Inspect cursor ownership beyond this file before edits.

Relevant tests: `test/electron/{eyedropper-tests,eyedropper-harness,
eyedropper-process-tests,eyedropper-bar-process-tests}.js`,
`test/big5/session-eyedropper.test.js`, Fill hover/layout tests, Draw bar/Colorize
fixtures and test-only `freehand-faults.js`. Original `/home/me/repo/moebius/app/`
is read-only reference context. This revision was written inline; no new session
or subagent. Resolve models/effort before any later authorized delegation and
follow AGENTS Sol/Luna ownership for shared lifecycle/integration versus settled UI.

## Historical verification — not readout/cursor proof

No product tests rerun for this handoff. The **2026-11-07** final sampling matrix had
nine sequential exit-0 entries: public core **1092 passed / one optional skip / zero
failures**; configured aggregate **1093 passed / no skips or failures**, with all
Electron/authentic workflows; Eyedropper local/shipped; Eyedropper bar; Draw bar;
Draw Colorize shipped/local; source-warning route. Aggregate includes editable
save/reopen/continued editing/PNG. The shipped sampler additionally exercises A2CC
alias bytes through subsequent Draw; local profile lacks that conditional entry.

Commands were `env -u MOEB5_LOCAL_CONFIG npm run test:big5`,
`npm run test:big5-all`, and focused
`timeout --kill-after=5s 120s bash scripts/headless-run.sh` invocations:
Node `test/electron/eyedropper-process-tests.js` (local and explicit shipped), and
direct `node_modules/.bin/electron` for `test/electron/{eyedropper-bar-process-tests,
draw-bar-process-tests,draw-colorize-process-tests,source-warning-routing-harness}.js`,
with a second Draw Colorize command selecting local config via `DRAW_COLORIZE_CONFIG`.
Exact commands, durations, identities and log hashes:
`/tmp/opencode/two-half-eyedropper/{final-matrix.py,final-verification.json}`;
logs `final-*.log`. Manifest SHA-256:
`cfb88ac05f8b5ec0fa3d5f2c97c6b25f3ce2527680f2b56b0951d68e37f378ce`.
Freshly checked in this revision: manifest exists/matches, **571** recorded inputs
unchanged, all **nine** logs present/matching, recorded exits all 0. This is identity
validation, not fresh execution or proof of the selected unwired feature. `/tmp`
is ephemeral; recheck before reuse and rerun affected checks after edits.

Meaningful TDD failures and focused passes are retained in that directory and
summarized in the sampling execution record. Independent Sol/medium review found
no blocking findings and independently passed the 4-test session suite. Known
legacy full split/Fill BG-only fixture exclusions remain unclosed, not part of this
passing matrix. Historical `typing-palette-production-tests.js:77` zoom-0.5 failure
remains undiagnosed despite an unchanged retry and later passing aggregates. Do not
call it a proven flake, erase failures, weaken assertions or raise limits blindly.

## Local resources, test discipline and limits

Existing ignored `.local-corpus/moebius-experiment/{profile-v1,profile-p1a-v1}/`
configs/profiles, intake manifest and authentic B5-0021/B5-0012 resources are present
and covered by the identity check, absent from clones. Font:
`/usr/share/fonts/truetype/arphic/uming.ttc`, face 0, SHA-256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`.
Pinned runtime `linux-electron-28.0.0-chrome-120.0.6099.56-software`, 10×20 cells,
unchanged palette. Profile fingerprints are not raw JSON-file hashes.

Electron tests sequential on authenticated isolated Xvfb via `scripts/headless-run.sh`,
never the user's display. Persistent fallback:
`$HOME/.local/share/moeb5ius/headless/usr/bin`. Wrapper supplies local profile-v1,
unsets `ELECTRON_RUN_AS_NODE`; explicit `MOEB5_LOCAL_CONFIG` overrides go **after**
the wrapper. Retain 120s focused and 240s aggregate per-stage bounds, no outer
aggregate timeout. No installations or display/config/profile/font/storage changes.
The existing Windows-local configuration is absent here; do not prescribe Linux
font paths as a Windows fix or claim native Windows validation.

No assets/artwork/fonts may be copied into Git without verified rights. Cursor
assets need the same provenance review; do not copy website assets. Xvfb is not
native desktop visibility or Windows/macOS acceptance. Optional IME, independent
converter/BBS fidelity, faithful ANSI export and P6 platform readiness remain
separate. No milestone or this handoff authorizes publication, Git writes or any
product work beyond a subsequently approved scoped design.
