# P2d character banks — acceptance handoff

## Current status: P2d Linux desktop acceptance reported

The user reported **all earlier desktop checks passed** and explicitly accepted
all three refinements: script filters within All, horizontal/vertical Blocks banks,
and black glyph-button surrounds. This is user-reported Linux interaction
acceptance, not new automated/screenshot evidence. See the
[refinement record](2026-10-10-p2d-desktop-refinement.md). The pending-check
instructions below are retained as the historical original handoff checkpoint.

The refinement is implemented and independently reviewed, with ordering/padded
slot/focus defects corrected through RED/GREEN. Final corrected-state checks:
689/689 configured core tests and complete regression/focused native matrix,
exit0; public688pass/one existing optional skip. One earlier aggregate timeout
is retained separately, with focused UI diagnosis and a passing full rerun; its
timing cause remains unknown. Exact logs/hashes and only the three required new
desktop checks are in the refinement record. All other earlier desktop passes
need not be repeated absent a newly observed regression.

## Status and accepted scope

The user approved the design/plan, mixed Luna/Sol execution, full pinned UAO
profile, and subsequent six-category refinement after trying the prototype.
That early feedback is **not** final P2d Linux desktop acceptance.

Implemented: six drawing categories plus complete All; fixed twelve-slot banks;
96-entry chooser pages; exact-byte F1–F12 and glyph-click typing; original
Stamp/Replace selection; guarded chooser/input/lifecycle; and main-owned,
profile-scoped durable navigation. No custom slot assignment or profile upgrade.

Independent Sol review found one Important queued-navigation disposal/Close
defect. Gated pure and production immediate-Close RED/GREEN verify its correction:
captured writes survive profile retirement and drain before successful close-ready.
The full regression matrix also exposed two integration regressions (prior edit
before initial Open; composition refocus), both corrected against existing tests.
All failed attempts remain in the local evidence directory.

Final verification evidence is recorded locally under
`.superpowers/sdd/2026-10-10-p2d-character-banks-implementation/` with command
metadata, source/test/resource identities, complete logs and SHA-256 values.
The execution checklist is `progress.md`; full review history is
`review-history.md`. Final matrix results and once-only consumption are recorded
below after verification. No staging, commits, pushes or inferred merges.

## Linux desktop checks required next

Historical checkpoint section: these were the required checks before the user
reported acceptance above; they are not a current request to repeat them.

Quit earlier instances and launch from the repository root:

```bash
MOEB5_LOCAL_CONFIG="$PWD/.superpowers/sdd/2026-10-10-p2d-character-banks-implementation/uao-config.json" npm start
```

This is launch-only configuration selection, not replacement of remembered config
or desktop/display settings. The valid local font remains UMing hash
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, face 0;
full config SHA-256
`c3767e2b71ce75332dd2b985a43d2ae164d024e304a1d7a35f622bb8db48bab7`.

1. Browse all six drawing categories and All; arrows/wrap/direct bank number
   replace the twelve slots together. Check useful category placement.
2. Open the grid via label/chooser, navigate/select, and verify selection moves
   to the fixed bank/slot without inserting. Cancel/Escape/forms do not edit.
3. With artwork focus, type ASCII and a two-cell glyph using F1–F12 and glyph
   clicks, in both modes and chosen Typing colours. Check exact Undo/Redo and
   no-fit refusal at the last column. Rectangle/floating preview blocks typing.
4. Change category/pages, close/relaunch and confirm navigation was remembered.
5. Confirm prior accepted selection/live-outline, split-colour, clipped
   Copy/Paste/Move workflows still feel usable alongside bank input; save/reopen
   and PNG checks are independently automated too.

Record each result separately. Existing P2c's four Linux checks remain previously
user-accepted evidence, not newly observed acceptance. P2e combined acceptance,
OS IME, Windows/macOS, release licensing, BBS fidelity and ANSI export remain open.
No OS IME installation is needed for these bank checks.

## Final automated verification

All commands run from `/home/me/repo/moeB5ius`. Native checks use the tracked
authenticated Xvfb wrapper, original mandatory resources and pinned software
runtime. No desktop automation, timeout extension, relaxed assertions or refreshed
accepted baseline.

| Check | Result | Local full-log SHA-256 |
|---|---|---|
| `npm run test:big5` | Exit 0; 686 total, 685 pass, one existing labelled optional-local skip, zero failures | `254d3ba89487977edd24e4cee6c8b50d2cd185ceab755fee408f709eaa1ec500` |
| `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-all` | Exit 0; 686/686 core tests, zero skips/failures; all legacy/native/authentic completion markers; 204.47 seconds within unchanged 240-second bound | `c7bfe1b91eef0f47c319628f81e289161bef32601eab5a2f2a131751b24c41f9` |
| Bank renderer | Exit 0; exact preview/artwork/PNG pixels, isolated revisions and availability | `db9f867636bb96670c11c7fd61fd0a183d2794118b97291d94891f260c7c6b8a` |
| Bank view | Exit 0; categories/navigation, chooser/cancel, feedback and disposal | `dc40d3ca1361adfd5475ec709eb73f166fb219d4f1437f2a468f82b9b41d17c3` |
| Bank input | Exit 0; trusted F1–F12/repeat, modifiers, chooser/composition/rectangle/forms | `6fa1c2e8cf3f96a2dd21d39e2d6c681e818ed34eef90303fccc0de5c9cde9e69` |
| Bank persistence | Exit 0; gated rapid-navigation Close, second-window reconstruction, settings preserved | `2930122cd63176ecba7f0218d7788f47ca2c522d7bfad7258d844649903b7ba4` |
| Bank authentic | Exit 0; six original/UAO B5-0021/B5-0012/B5-0030 F-key/history/split/clipping/move/save/genuine Close/reopen/PNG workflows | `32feecf8f76f8d7b586b4bd42962a18525c086412a51ef2b1be1cbc65432f956` |
| Bank real process | Exit 0; actual quit/relaunch/navigation, trusted input and preview/export race | `682f66d50f31350aa2be15f0d21321a7589dc59f0cef2594319613beba6f3f81` |
| Selection diagnostic | Exit 0; trusted route and close/reporting lifecycle preserved | `c3258d360163651450343180e633c96105a02fba60c37ca5dce1e68436f8cb82` |
| Original corpus | Exit 0; all 31 reviewed outcomes, 28 supported renders (one with diagnostics), three retained exclusions | `f295f022c3b1e277fc4c272f30d18a0bb95c3ad2061a9dedf6ce5337ee9dd85a` |

Metadata/logs: `final-public-corrected.{json,log}` and
`final-configured-corrected.{json,log}` in the evidence directory. Both metadata
records verify unchanged source/test files and all 789 resource/source files
during each invocation. All 62 original intake files match their manifest hashes;
the pinned font and full config remain exact. The earlier 759-original/30-pinned-
addition preservation audit is historical evidence, not an invented new audit.

Focused native stage invocations, sequentially, are
`timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/character-banks-harness.js --STAGE --config .superpowers/sdd/2026-10-10-p2d-character-banks-implementation/uao-config.json`,
where STAGE is `renderer`, `view`, `input`, `persistence`, `authentic`.
The same wrapper/bound runs `node test/electron/character-banks-process-tests.js`
with that explicit config, and `node test/electron/selection-diagnostic-process-tests.js`.
Original corpus command:
`timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-corpus -- --config "$PWD/.local-corpus/moebius-experiment/profile-p1a-v1/config.json" --acceptance "$PWD/.local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json"`.
All ten final metadata records reconcile the exact same source/test/config/resource
identities. Documents/links/whitespace and `git diff --check` are separate checks,
not product GREEN. The convenience `test:big5-banks` wrapper is registered; the
individual stages above were verified separately with independent logs.

## Once-only implementation consumption

Collected once at `2026-10-10T17:39:39.518007+00:00` through the documented V2
read-only session/message API. Seven unique child sessions (all original and
resumed workers/reviewers, including same-session repairs) reconcile session totals
with their message totals. Root message pagination failed parsing a truncated JSON
string; no retry/second collection. Full implementation-phase parent totals cannot
be separated from planning and remain unknown. Child exposed categories: input
742,268; cache-read 19,424,256; cache-write 0; output 99,453; reasoning 46,687.
No category overlap, combined task total, monetary cost, hidden provider retry
usage, active/wall time or final-response tail is invented. Root whole-session
reference and all per-session records are in the pilot ledger/local
`implementation-usage.json` (SHA-256
`7efce398017cdecdeac8a2674d032edc813db5145082e6aac83f9cc546a73bd0`).
This is not a randomized A/B task or measured-savings claim.

## Changed boundaries and essential reading

- Catalog/view: `app/big5/character-banks.js`, `character-bank-view.js`,
  `profile.js`, `renderer.js`, `panel.js`, `app/css/big5.css`.
- Input/history: `app/big5/encoded-input.js`, `input.js`, `session.js`,
  `session-selection.js`, `controller.js`.
- Persistence: `app/big5/bank-preferences.js`, `bank-navigation.js`,
  `preference-store.js`, `app/big5-bank-ipc.js`, `app/prefs.js`, `app/moebius.js`.
- Licensed pinned profile: `app/big5/data/ruby-uao-v1.json`, `third-party/ruby/`,
  both UAO generation/config scripts. Font assets remain local/unbundled.
- Tests: new bank/profile/config/session/preference tests; focused Electron bank
  harness/input/view/renderer/authentic/production/process checks; adapted
  `test/electron/editing-tests.js`; separate `test:big5-banks` script.
- Read the approved design/implementation plan, `docs/development/character-banks.md`,
  project roadmap, and this handoff before resuming. Recheck status/branch/log.

The original profiles, raw files and accepted baselines must stay exact. Old
`.mb5` projects show only their saved repertoire; opening under UAO is not migration.
Future P4 custom character palettes and P5 exact-file licensing gates remain tracked.

## Rulings and deferred minor follow-ups

- Navigation uses seven flat category IDs and one bank page per category rather
  than a nested Drawing hierarchy. No prototype preferences existed to migrate;
  if this representation proves unsuitable, revise the navigation schema before
  release without changing encoded identities.
- Review set final verification/documentation/accounting aside while execution
  was ongoing; these remain explicit completion work, not waived requirements.
  Human Linux acceptance remains required. Expressly deferred IME/custom banks,
  upgrades, Windows/macOS and BBS/ANSI work remains deferred. Representative
  native previews do not claim every available glyph is artist-accepted.
- Prior prototype minor follow-ups remain: distinguish successful configuration
  publication from subsequent temporary-link cleanup failure; add focused
  publication-collision/post-publication cleanup fault cases. These do not grant
  new publication or overwrite authority. The detached slot-label guard is fixed.
