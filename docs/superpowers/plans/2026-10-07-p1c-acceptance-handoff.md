# P1c acceptance handoff — scoped Linux P1 accepted

Updated 2026-10-08. Tasks 1–5 have independent SPEC/QUALITY PASS recorded in the
controller ledger. **Task 6 automation and broad independent review passed;
scoped Linux umbrella P1/P1c user acceptance was explicitly confirmed on
2026-10-08.** The user reported this round of human tests was all successful;
this is fresh user-reported acceptance, not inferred from P1a/P1b acceptance.

Focused final-fix wave: README packaging wording and the public retirement baseline
fixture are updated; scoped re-review passed SPEC/QUALITY. Exact changes and fresh public /
configured core verification are in ignored
`.superpowers/sdd/2026-10-07-p1c-retirement-implementation/final-fix-report.md`.
The existing Electron matrix is unchanged and was reused, not rerun.

## Current evidence and retained invocation interruption

Ignored durable evidence:
`.superpowers/sdd/2026-10-07-p1c-retirement-implementation/task-6-report.md`.
Fresh checks recorded: wrapper 6/6; public core 176 pass plus one expected local
skip (177 total); configured full core 177/177, zero skips, with all runtime,
render, UI, local and final authentic workflow markers; native config harness
exit 0. Startup printed all nine PASS cases, but its exact exit status was lost
when the shell tool's aggregate 120-second deadline killed the orchestrator. That
original log remains UNKNOWN-exit evidence. Controller ruled this an invocation
error, not a native stall, and authorized only that interrupted startup rerun plus
remaining commands. The new startup log records all nine cases and exit 0; the
four completed suites were reused, not rerun. No native stall was observed.

Standalone authentic, exact corpus 31 outcomes/28 unchanged supported renders/
three unchanged exclusions, both original exact snapshots, original resource
verifier62/12/393 and whitespace checks all exited 0. Sequential resumed runner
used shell `timeout=0` with unchanged per-process external 240-second watchdogs.
No watchdog fired and no internal deadlines/assertions changed.

Final preservation compared the **original** Task1 manifest: 277 tracked entries
unchanged, five exact authorized test-source deviations recorded individually;
all592 private entries, all62 originals,38 build assets,70 font assets and28 frozen
PNG dimensions/decoded RGBA unchanged. Exact twelve Task3 deletions plus Task2
facade are separately accounted for; no broad exceptions or rebaseline. Source/
asset/import/lock/IPC inventories passed: nine live IPC routes, original60 deny-
only channels/guards;264 retained package records,226 removals,no additions,
exact retained versions/resolutions/integrities and only15 approved npm-derived
classification deltas. Dynamic imports/clean installation are not proven.
Raw logs, explicit exception sizes/hashes and final-review package inventory are
in the ignored Task6 report. Independent whole-change review passed SPEC/QUALITY,
followed by a passing scoped re-review of both final documentation/portability fixes.

## Accepted focused manual guide

The user reported the following test round successful. The guide is retained for
reproduction using existing resources;
do not acquire assets, overwrite artwork/projects or clear preferences to force
setup. Launch `npm start` without `MOEB5_LOCAL_CONFIG`. Keep a valid remembered
configuration; if setup is needed, choose
`.local-corpus/moebius-experiment/p1b-resource-setup/config.json`. Report a different
remembered default before changing it. This pointer-only config registers expanded
default resources and unchanged original resources for old projects.

1. Check startup/New produce a usable Big5 workspace. Quit/restart without an
   override and check the configuration is remembered.
2. File → Open B5-0030 `.local-corpus/intake/ANS/63.ans`. Check the persistent
   `INCOMPLETE_ESCAPE_TAIL at byte offset 16848: retained incomplete final escape; not rendered`
   warning. Select a two-cell unit, choose a supported picker glyph and Replace;
   enable Split colours and Apply distinct left/right colours. Check undo/redo and
   warning preservation. Save editable work to a **new `.mb5` path**.
3. Make another edit; attempt dirty Close and choose Cancel. Confirm the same work,
   history and dirty state remain. Save to a new destination if needed, then Close
   successfully. Reopen, continue editing/undo, and export to a new PNG. Check
   source/warning identity, independent colours and artwork-only PNG, without UI
   overlays or zoom effects. Report any Close/modal stall immediately.
4. Reopen an existing original-profile `.mb5` and check exact original resources
   are recovered while New/import still use expanded resources. Continue edit/undo
   and save elsewhere. The fresh full harness printed temporary originals at
   `/tmp/opencode/moeb5-authentic-p1b-IZdnfH/B5-0021.mb5` and `B5-0012.mb5`;
   these are test outputs, not durable bundled fixtures. Check existence first;
   do not assume temporary projects survive cleanup or regenerate them unasked.
5. Open B5-0018 `.local-corpus/intake/ANS/4364.ans`; inspect lower rows and export
   an artwork-only 800×5320 PNG (266 rows).
6. With active edited work, attempt Open in Current Window for B5-0005
   `.local-corpus/intake/ANS/3.ans` (MISSING_GLYPH), B5-0022
   `.local-corpus/intake/ANS/5044.ans` (UNSUPPORTED_SGR), and B5-0027
   `.local-corpus/intake/ANS/5867.ans` (ROW_OVERFLOW). Check requested path/reason,
   unchanged work/history/warning and no partial candidate activation. Exclusions
   remain deferred, not newly supported.
7. Help → Acknowledgements: check real artwork/content; Escape closes it. Confirm
   the retained Source Code route. Explicitly report the manual outcome; automation
   alone cannot accept these interactions.

## Constraints, resources and next action

Read the approved P1c design/implementation plan, current dependency audit,
`execution-context.md`, controller `progress.md`, Task 6 brief/report and original
`preservation-before.json` before continuation. Use canonical
`bash scripts/headless-run.sh` for automated Electron checks, never the desktop.
Persistent user-owned Xvfb tooling is under `$HOME/.local/share/moeb5ius/headless`;
the historical ignored wrapper forwards to it. Resource configs are original
`profile-v1/config.json`, expanded `profile-p1a-v1/config.json`, and frozen
`accepted-p1a-v1/acceptance.json`, all under `.local-corpus/moebius-experiment/`.
Private material is absent from clones and must not be published/regenerated.

Historical Close/modal stalls are **not root-cause solved**. The authorized narrow
late-focus guard was separately tested/reviewed; passing runs do not establish it
caused or fixed those stalls. Recurrence blocks acceptance without retries,
weakened assertions or longer internal deadlines.

Next: review/design the next milestone before implementation. Scoped Linux P1 is
accepted by the user's explicit successful manual-test report; this does not
establish broader artist-ready or public-release readiness.

Release follow-ups requested with acceptance: create new acknowledgements and
update release-facing project links to a different final public GitHub repository.
The current GitHub becomes private maintenance; the public URL is not yet supplied.
These requirements are tracked under P5 in the living project specification; no
repository visibility/publication or current artwork/link changes were performed.

Manual-check clarification: both setups expose the same ten picker entries and
the GUI has no setup indicator. The remembered default was checked as
`p1b-resource-setup/config.json`; exact original/expanded resource identity also
has automated verification. A screenshot does not independently prove an opened
project's resource identity. This usability limitation remains; it is not fixed
or a new GUI feature authorized by this acceptance.
P2–P5, full tools/IME/clipboard, faithful
BBS ANSI export and Windows/macOS/public-release work remain deferred.

Inspected checkout: `p1c`, HEAD `0cbd2d6`. Changes remain unstaged; no commit,
merge, staging, push or branch action is assumed or performed. Fresh sessions must
recheck Git status/branch/log. The user manages Git through VS Code.
