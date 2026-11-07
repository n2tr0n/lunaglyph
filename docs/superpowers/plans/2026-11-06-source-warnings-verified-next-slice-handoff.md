# Next session: verified source-warning routing → gated next slice

Prepared inline on 2026-11-06 for `/home/me/repo/moeB5ius`. Read `AGENTS.md`
first. This handoff authorizes no implementation, configuration or Git actions.

## Goal and concrete next action

We are in P5 product refinement, specifically P5.1 UI/workflow refinement. Preserve
the accepted upper-bars presentation, Draw Colorize implementation/accepted size
correction, and the verified source-warning routing cleanup.

After fresh checkout inspection, **ask the user to select the next slice**. The
assistant most recently recommended **two-half Eyedropper sampling**, explaining
that Draw can apply independent halves but Eyedropper cannot yet sample both.
The user then requested this handoff, **not approval of that recommendation,
sampling semantics, a design or implementation**. Do not automatically start it.

If selected, inspect the current exact-byte/physical-half sampling and Draw colour
state first. Agree how sampling populates sidebar FG/BG and Right FG/BG, whether
and when Split color changes, single-cell behaviour, clicked-half interpretation,
and return-tool/chooser/async guards. Preserve artwork bytes, attributes, history,
save/reopen and PNG. Existing Eyedropper top-bar readout wiring is still pending;
do not silently bundle it into two-half sampling. Use a short approved chat design
for bounded existing flows; actual architecture requires AGENTS reading and an
approved written spec plus separate plan. No new slice is approved here.

Standalone Colorize retirement is scheduled only **after** Draw replacements and
two-half sampling are implemented and verified, with a dependency audit. Preserve
its sidebar/routes and shared shape painting now. Picker refinement, Draw
performance, Line/shape Split controls and remaining yellow functions are queued
alternatives, not selected work. No P5 completion/publication approval.

## Fresh checkout and work to preserve

- Branch `p5.1.a`, local tracking ref `origin/p5.1.a` aligned; no fetch performed.
- HEAD `b9599a03bd5a5262467f634528a250c3585b5401` — `colorize control`.
- Recent commits: `b9599a0`, `dc63ff6` (`winstart.bat`), `ed8abd7`
  (`acceptance`), `a000748` (`draw colorize but bar size changes`),
  `8067ed0` (upper-bars closeout), `513e07e` (Eyedropper UI).
- **Index empty; existing source-warning cleanup is unstaged.** Tracked changes:
  `app/big5/{controller,panel}.js`, `app/css/big5.css`,
  `docs/development/notifications.md`, and
  `test/electron/{authentic-workflow-harness,editing-tests,notifications-tests,
  resource-tests,workflow-tests}.js`. Tracked diff: 9 files, +69/-34.
- Existing untracked files: `docs/superpowers/plans/2026-11-06-source-warning-routing-execution.md`
  and `test/electron/source-warning-{assertions,routing-harness,routing-tests}.js`.
- This handoff is the only additional file created for the handoff request.
  Recheck status next session; do not assume the user committed anything.
- `dc63ff6`'s **message** says `winstart.bat`, but its actual diff is one
  `.gitignore` line. No `winstart.bat` exists in this Linux checkout. Do not invent
  a tracked launch script or overwrite Windows-local work.
- No stage/unstage/commit/amend/push/reset/branch changes authorized. User handles
  Git in VS Code. Preserve all committed/untracked/staged work as found.

## Outcomes: user feedback versus automation

1. **Upper-bars presentation:** accepted and closed before this session. Do not
   redesign accepted bars or treat yellow markers as functional approval.
2. **Draw Colorize:** approved and implemented. Split off paints crossed physical
   cells using sidebar colours. Split on targets the existing character from
   either half: sidebar-left, Right swatches-right; ASCII uses sidebar only,
   independent of selected brush width. FG/BG masks preserve unchecked channels;
   neither enabled means no edit/history. Exact bytes/owners remain intact; one
   changed stroke is one Undo; switching off restores character-drawing mode.
   Overall per-case desktop workflow acceptance is not inferred from the records.
3. **Colorize size regression:** reproduced 264px instead of normal 58px because
   `draw-colorize` was absent from six compact CSS selector lists. Minimal CSS
   correction and explicit off/on/off geometry proof at wide/narrow widths,
   light/dark and 100%/150% zoom are committed in user state. User said **“it does;
   accepted”** after restart: this scoped size correction is closed. Older pending
   size language in the execution record is historical, superseded by acceptance.
4. **Source-warning routing:** approved, implemented, independently reviewed and
   verified, **still unstaged**. Original `INCOMPLETE_ESCAPE_TAIL` means an imported
   file ended with an incomplete ESC/ESC-[ control; bytes were retained, not drawn.
   `.mb5` preserves those source diagnostics; the message alone is not proof of
   project corruption or Colorize failure. The user's `colorizer.mb5` was **not
   available here**; fixtures exercise the production warning route, not that file.
   Controller now queues warnings once per actual document activation; no replay
   on edits/Undo/Redo/dismissal/expiry/resource-only panel rebuild. Actual reopen
   emits again. Existing bottom 30-second unpaused expiry/dismissal applies;
   source bytes/diagnostics remain saved. Toolbar list/dead CSS removed; blocked
   resource indicators and contextual validation unchanged. This deliberately
   supersedes the previous persistent-top-source-warning policy.
   User replied **“looks good”** after being asked to reopen and check bottom
   placement without toolbar growth. Record as positive scoped desktop feedback,
   not per-case attestation of all timer/history/resource cases or platform proof.

## Historical verification and evidence

No product tests were rerun merely to prepare this handoff. Historical matrices:

| Date / change | Results | Manifest under `/tmp/opencode/` |
| --- | --- | --- |
| 2026-11-05 Draw Colorize | All 15 entries exit 0; public 1091 pass/1 existing optional skip/0 fail; configured 1092 pass/no skips/fails plus aggregate Electron/authentic workflows | `draw-colorize/coordinator-final-verification.json` |
| 2026-11-06 size fix | All 7 entries exit 0; same core counts; explicit layout, feature shipped/local, standalone and upper-bars checks | `draw-colorize-size/final-verification.json` |
| 2026-11-06 source routing, current state | All 8 entries exit 0; public 1091/1 skip/0 fail (50.405s); configured 1092/no skips/fails plus aggregate workflows (279.363s); local/shipped route, real notification timers, Draw layout/Colorize, compact status | `source-warning-routing/final-verification.json` |

Manifest SHA-256s, in that order:

```text
c95980bfb72492fb7b4ceb9f8e7aa79646907b028dd1bc988607ae44fa9a4587
27c9c00fb199454c31fc838e483bc1027651a6d44fa87cb8c0599ce7384ea6ab
2c8802c9bfe4eb0b5c5e58ea4e3530d0f33f5301ddea2b33949d2133edd26cdf
```

Latest exact commands (sequential, no concurrency):

```sh
env -u MOEB5_LOCAL_CONFIG npm run test:big5
npm run test:big5-all
```

The six other latest entries use
`timeout --kill-after=5s 120s bash scripts/headless-run.sh`, followed by:

- `node_modules/.bin/electron test/electron/source-warning-routing-harness.js`
  for wrapper-provided local config, then a separate invocation inserting
  `env MOEB5_LOCAL_CONFIG=/home/me/repo/moeB5ius/app/big5/data/default-config.json`
  **after the wrapper and before Electron**, so its explicit shipped config is
  not overwritten by the wrapper.
- Four separate direct-Electron invocations of
  `test/electron/{notifications-harness,draw-bar-process-tests,draw-colorize-process-tests,compact-status-harness}.js`.

Latest logs: `/tmp/opencode/source-warning-routing/final-*.log`; exact invocations,
timings and hashes are in its manifest and `final-matrix.py`. Original Draw and
size commands/RED/corrections/reviews are fully referenced in the Draw execution
record. Latest meaningful RED: `route-red.log`, and removal mutation
`route-mutation-red.log`, fail at missing exact bottom warning arrival.

Handoff preparation freshly checked all **507** current source/test/script/config/
profile/font identities and all **8** latest logs: zero mismatches; all three
manifest files exist and match hashes above. This is **identity validation, not
fresh product execution**. Older matrices describe earlier states and must not be
reused as current-source proof without dependency/identity checks. `/tmp` evidence
is ephemeral; report absence honestly and rerun affected checks after edits.

Independent Sol/medium source-route review found no Critical/Important findings.
Minor gap: dedicated suite lacks a warning-bearing async candidate becoming stale
before activation; static rejection/epoch inspection is not that regression test.
Draw's delayed-render plus pending-control/document-replacement cross-layer case
also remains a coverage limit; active-Colorize geometry is now covered.

**Retain the failure:** implementer `source-warning-routing/editing-green.log`
failed `typing-palette-production-tests.js:77` at zoom 0.5. Unchanged retry passed
(`editing-green-retry.log`), and fresh final aggregate passed. Cause **undiagnosed**;
do not call it a proven flake, silently omit it or weaken the assertion. Known
legacy full Fill/split BG-only fixture exclusions also remain unclosed.

## Essential references and local prerequisites

Read by selected task, not all historical material indiscriminately:

1. `docs/superpowers/plans/2026-11-06-source-warning-routing-execution.md` — latest
   approved semantics, changed files, proof/review/failure and user feedback.
2. `docs/superpowers/plans/2026-11-05-draw-colorize-execution.md` — drawing contract,
   matrices, accepted size amendment and remaining workflow coverage limits.
3. `docs/final-polish.md`, later-P5 section of `docs/architecture/project-spec.md`,
   `docs/development/{notifications,ui-style}.md` — current state and gated backlog.
4. `docs/superpowers/plans/2026-11-05-upper-bars-accepted-next-functional-handoff.md`
   and upper-bars design notes for retained UI boundaries, not new algorithms.
5. `docs/superpowers/plans/2026-10-19-p5-1-ui-refinement-workflow.md` and
   `docs/development/headless-testing.md`; complete AGENTS architectural/research
   reading if the selected task requires it, including relevant picker/intake work.

Useful entry points: `app/big5/{controller,panel,input,draw-bar-view,tool-state,
colorize-command,colorize-edit,session-freehand,notification-store}.js`, current
Eyedropper sampling/session tests, and the new source-warning routing fixtures.
Original `/home/me/repo/moebius/app/` is read-only reference context.

Local profile-v1 and expanded profile-p1a-v1 config/profile files and intake
manifest are present under `.local-corpus/`. Fresh `createProfile().fingerprint`
checks match config expectations for both and shipped `app/big5/data/default-config.json`;
profile fingerprints are **not raw JSON-file hashes**. Font exists and matches
SHA-256 `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`:
`/usr/share/fonts/truetype/arphic/uming.ttc`, face 0. Runtime remains
`linux-electron-28.0.0-chrome-120.0.6099.56-software`, 10×20 cells, unchanged palette.
Authentic 376/503 resources/provenance remain local/ignored; clones do not supply
them. Availability does not grant redistribution rights. No copying artwork/fonts
into Git or acquiring replacements without provenance/rights review.

**Windows launch lesson:** earlier CMD advice incorrectly selected a Linux-path
config, causing `C:\usr\share\fonts\...\uming.ttc` ENOENT. Existing Windows
config is referenced by `docs/development/performance-profiling.md`, not by the
current Linux `AGENTS.md`. For an already provisioned Windows checkout, CMD uses
`set "MOEB5_LOCAL_CONFIG=%CD%\.local-corpus\windows\config.json"`, clears
`ELECTRON_RUN_AS_NODE`, then `npm start`. That Windows-local config is absent here;
do not claim to have verified it, invent its font location or alter shipped config
to repair a local path. Windows startup on the user's machine is not a platform
validation result.

Automated Electron checks must be sequential authenticated isolated Xvfb via
`scripts/headless-run.sh`, never the user's display. Persistent fallback tools:
`$HOME/.local/share/moeb5ius/headless/usr/bin`. Retain 120s focused and 240s aggregate
per-stage limits, no outer aggregate timeout, correct Node/direct-Electron entry
points and software runtime. No installations, configuration/profile/storage
changes, asset bundling, OpenCode changes or publication authorized. Resolve model
IDs/effort before later authorized delegation; this handoff was written inline,
without another session as requested. Linux Xvfb does not establish Windows/macOS,
optional IME, independent converter fidelity or faithful BBS/ANSI compatibility.
