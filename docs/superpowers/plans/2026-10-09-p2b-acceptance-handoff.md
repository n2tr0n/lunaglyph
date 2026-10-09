# P2b basic-editing integration — acceptance handoff

**State (2026-10-09):** Task 6 fresh automated verification is complete and green.
Independent Sol whole-change review and scoped documentation re-review are complete:
SPEC/QUALITY PASS, with three nonblocking test-hardening notes deferred. Scoped
Linux P2b user acceptance was confirmed 2026-10-09: the user reported all four
manual checks passing. P2a user outcome acceptance remains confirmed (2026-10-09),
as recorded in its handoff.

## Fresh verification

All ten matrix commands ran sequentially through the Task 6 evidence runner.
Native commands used
`timeout --kill-after=5s 240s bash scripts/headless-run.sh` with the existing
mandatory local config, authenticated Xvfb/software rendering and established
resources; no desktop display, concurrent Electron suite, retry or timeout change.
Exact argv, start/completion, exit, signal and SHA-256 are in the adjacent
`task6-LABEL.json` manifests, with full stdout/stderr in matching `.log` files
under `.superpowers/sdd/2026-10-09-p2b-basic-editing-integration-implementation/`.

| Label | Exact command after runner | Result | Log SHA-256 |
|---|---|---|---|
| public | `env -u MOEB5_LOCAL_CONFIG npm run test:big5` | 316 tests; 315 pass, 0 fail, one labelled optional local skip; exit 0 | `27e0cd188a309116a295fcb7f076a5e980351f8122888f230b86fdbe6badfb5c` |
| wrapper | `node --test test/headless-run.test.js` | 6/6 pass; exit 0 | `589d0899901fd6437d0c732aa6348dba337c3ac45b5bf7fb9305ad5fc2edf072` |
| all | `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-all` | 316/316 pass, no skips/failures; all existing and P2b markers; exit 0 | `dcb16d76faea9103862cc57805e4312d2417e510bab5cdcf1dd6e5d2acecae97` |
| core-authentic | `timeout --kill-after=5s 240s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/edit-core-harness.js` | P2a authentic core and renderer-activation/main-isolation markers; three authentic core fixtures; exit 0 | `d0df273d9aaf9d5d19b89545d33e0855ec2c01f4e19fee93efb96e128ce9237d` |
| config | `timeout --kill-after=5s 240s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/config-harness.js` | Native incomplete-font rejection/persistence and bridge markers; exit 0 | `6bccf5bc1ca8d4635c8481fdd1d97995435c838092c394a786eb8210db3bed21` |
| startup | `timeout --kill-after=5s 240s bash scripts/headless-run.sh node test/electron/startup-process-tests.js` | All nine named startup cases passed; exit 0 | `e9a1ad36861da82e65e984fc995eed41d6a61b84844d23bd68cad13441cd1002` |
| corpus | `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-corpus -- --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json` | 31 reviewed outcomes, 28 exact supported renders and unchanged three exclusions; exit 0 | `3a083b94fb6d5897df66d958083606baed99c0a8dc2d6b46e8a8b8f6508d6992` |
| compare | `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run compare:big5` | Both original accepted snapshots exact pixel matches; converter differences diagnostic only; exit 0 | `28b138fe82b897f3bb56a9690c051c305d54695c273864104fdb7c9cff680f0d` |
| resources | `node .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-verify-resources.js` | Original resource verifier passes, no baseline freezing; exit 0 | `ec3b49336d42cedfcc808f77f0b71cda4c2076cac167d61eef27a54602bdd057` |
| whitespace | `git diff --check` | Exit 0; separately inspect newly written handoff/report for trailing whitespace | `29af7f1e4256754f247b5510d2b8f090d8032bfed575506a6fd070e31f2ed835` |

Aggregate markers include both P2b panel/input completion, ordinary/split-color
editing for B5-0021, B5-0012 and warning-bearing B5-0030, plus supplemental tall
B5-0018 multi-chunk storage/reopen/continued native edit/PNG (800×5320, 266 rows,
three chunks). Nine genuine `closed` event confirmations were recorded. Original
accepted corpus remains 31 outcomes / 28 renders / three exclusions. Inventory
comparison: 954 original entries, none missing; only the eight intended app/package
files changed; `app/big5/text-input.js` is the one expected new inventory entry;
15 newly generated files belong to the timestamped comparison diagnostic
directory. No original private/config/font/accepted artifact changed. `HEAD` remains
`473130b7f9e2f8c08402095a70f4246a08efa5d3`; staged index was empty at preflight.

The aggregate output retains the known Electron insecure-CSP warning; this is
existing harness/security debt, not resolved by these checks. Task 1's provenance
limits and P2a's initial behavioral-RED gap remain as previously documented.
Historical Close/modal stall root cause is unresolved; this matrix had no stall.

## Focused manual Linux acceptance guide

Use the existing local setup; do not overwrite source art, projects or preferences.
As in the accepted P1c guide, launch `npm start` **without** `MOEB5_LOCAL_CONFIG`
and retain a valid remembered configuration. If setup is required, use the
pointer-only `.local-corpus/moebius-experiment/p1b-resource-setup/config.json`;
report a different remembered default before changing it. The environment override
is for mandatory automated checks, not the normal manual launch.

1. Create a new Big5 document, then click the artwork to place the cursor and
   focus artwork before typing. Press ordinary letter keys such as `A` and `B` to
   type a short supported ASCII string. Move with the arrow keys and Home/End;
   check cursor movement and that each committed input produces one edit.
2. Choose a distinguishable typing foreground/background pair (for example,
   foreground 6 and background 3) in the panel, then return to the artwork and
   click to place/focus the cursor before typing. In Overwrite mode, type over
   existing content; toggle Insert with the Insert key/control and type again.
   After changing any panel form/control, return to the artwork and click to
   place/focus the cursor before typing. Check the mode indicator and placement.
   Use Delete and Backspace separately at ordinary positions and a two-cell
   character boundary; check that content stays valid and cursor behavior is
   consistent. If your ordinary input method can commit a profile-supported
   Big5 character without changing mappings/settings, check it is inserted as
   one edit. Try an unsupported character if available and confirm visible `?`
   substitution feedback rather than silent loss. This is not a request for real
   IME/composition acceptance.
3. After an explicit edit made with the distinguishable typing pair (for example,
   foreground 6 and background 3), change the current typing pair (for example,
   foreground 2 and background 0) and toggle the current typing mode without making
   another artwork edit. Then Undo and Redo that explicit edit, including multi-cell
   text if available. Verify exact artwork, cursor, preferred column, and unit/half
   selection restore with Undo and Redo, while the newly chosen typing pair and mode
   remain unchanged (they are transient settings, not history). Confirm movement
   alone does not dirty content.
4. Make a further edit and Save As to a new `.mb5` path. Close, reopen that file,
   continue editing, undo/redo, and export a new PNG. Check the PNG shows artwork,
   not UI overlays. If prompted on dirty Close, first choose Cancel and verify the
   same document/history remains, then save and complete genuine Close/reopen.
   Report any Close/modal stall immediately; do not retry to manufacture a pass.

This guide is the historical procedure for P2b user interaction acceptance; it is
not automation evidence. The user initially confused the sampled Split colours /
Apply colours controls with the distinct Typing colours controls, then confirmed
that Typing colours work and steps 2 and 3 work as expected. Together with the
reported passing results for steps 1 and 4, all four manual checks are accepted.
There is no confirmed colour-state defect; retain a UI-clarity follow-up note about
distinguishing sampled Split colours / Apply colours from Typing colours. This is
not authorization for new implementation work. Automated evidence above remains
unchanged. Real OS IME, BBS/ANSI fidelity, Windows/macOS, and full P2 completion
are not claimed; provenance limits and deferred test-hardening debt remain.

## Review and next action

Review records are retained in the execution workspace above:
`final-review.md` and `final-sequence-rereview.md`. Deferred, nonblocking work:
stronger adapter/control-order/history-peek assertions; measured narrow-window
warning/artwork separation; an independent oracle for the sixth authentic edit.
Native accelerator evidence covers Undo, not a separate Redo exactly-once check.

Next: user review/commit of P2b and integration into main, then review the P2c
selection/clipboard design and plan before implementation. No Git actions occurred;
changes remain unstaged and uncommitted, and no merge or branch creation is claimed.
A fresh session should read this handoff and the approved P2b design/plan, then
recheck Git status, branch and log. Required local resources remain ignored;
consult the existing intake/configuration reports rather than reacquiring assets.
