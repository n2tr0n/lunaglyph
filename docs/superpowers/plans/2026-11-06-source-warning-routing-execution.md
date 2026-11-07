# Source warnings → bottom notifications

## Approved bounded design

User reported `INCOMPLETE_ESCAPE_TAIL` on reopening `colorizer.mb5`, displayed in
the top bar. Investigation traced `state.source.diagnostics` to the legacy
`big5-source-warnings` list in `panel.js`. Import preserves incomplete final
ESC/ESC-[ bytes and diagnostics; `.mb5` retains those original-source records.
The user's particular file is not available in this Linux checkout.

The user approved the short chat design: show source warnings in the existing
bottom notification area once per actual document open, with existing 30-second
unpaused expiry/dismissal. Do not replay after edits, Undo/Redo, routine refreshes
or resource-only panel replacement. Preserve original bytes, diagnostics, editable
storage/history and rendering. Remove the legacy toolbar list, leave persistent
resource-blocked indicators and contextual dialog validation unchanged. Genuine
reopen emits warnings again. This supersedes the prior persistent-source-warning
placement policy only for this route, not a redesign of notification storage.

Starting checkout: clean `p5.1.a`, HEAD `b9599a0` (user's Colorize-control commit),
following `dc63ff6`, `ed8abd7`, `a000748`. Preserve committed Colorize/layout work,
Windows launch recipe and all unrelated files. No staging/commits/branch changes,
installs, asset acquisition, profile/font/config/storage-format changes authorized.

## Execution checklist

- [x] Read-only diagnosis, state check and approved bounded design.
- [x] Meaningful production-route RED before implementation.
- [x] Minimal routing/lifecycle change and focused GREEN.
- [x] Update affected source-warning test oracles without weakening preservation.
- [x] Independent Sol review (no blocking corrections; minor coverage limit below).
- [x] Relevant fresh public/configured/Electron/authentic final matrix.
- [x] Record evidence; request separate desktop feedback (user: “looks good”).

Cross-panel/document notification identity/lifecycle work is assigned upfront to
explicitly resolved `openai/gpt-6.1-sol#medium`; no implementer helpers/reviewers.
Coordinator owns documentation, independent review and final matrix.

Logs: `/tmp/opencode/source-warning-routing/`. All Electron checks sequential,
authenticated isolated Xvfb via `timeout --kill-after=5s 120s bash
scripts/headless-run.sh` plus the correct Node/direct-Electron entry point. Pinned
software runtime, 10×20 cells, existing palette/font/profile stay unchanged.
Local config is wrapper-supplied profile-v1; explicit shipped config is
`app/big5/data/default-config.json`. Aggregate: `npm run test:big5-all`, retaining
240s per-stage bounds and no outer aggregate timeout. No desktop-display testing
by agents; Linux Xvfb does not validate Windows/macOS or BBS fidelity.

Implementer: `ses_e4bba142afferH59um7gnsnsX5`. Product delta is controller-owned
once-per-document-activation warning delivery into the existing queue, removal of
the panel's old list and its dead CSS. Notification store/timing and session/model/
storage are unchanged. Tests migrate the old persistent-list oracles to actual
warning arrivals plus exact preserved source metadata, including resource rebuilds
and editable reopen. New files are `test/electron/source-warning-{routing-harness,
routing-tests,assertions}.js`; migrated fixtures cover notifications, editing,
resources, ordinary workflows and authentic workflows.

Meaningful RED: `route-red.log` failed at missing bottom warning arrival before
product edits. After correcting an expected diagnostic detail, routing removal
again failed the actual-arrival assertion (`route-mutation-red.log`). Final focused
route, notifications, UI workflow and authentic workflow checks passed, as did
configured core (1092 passed, no skips/failures). The new route proof covers import,
editable reopen, independent warning identities, edits/history/cancel/blocker
recovery, unchanged geometry/source metadata and inert message HTML. Existing
notifications fixture tests actual source-warning hover/focus pause and expiry.

One final implementer editing run (`editing-green.log`) failed the unchanged
`typing-palette-production-tests.js:77` trusted pointer oracle at zoom 0.5. An
immediate unchanged rerun (`editing-green-retry.log`) passed. The cause remains
unresolved; do not present the retry as diagnosis or silently discard the failure.
No assertion, timeout or product workaround was applied to it.

Implementer full logs and `identities.json` are under
`/tmp/opencode/source-warning-routing/`. Independent read-only Sol/medium review:
`ses_e4baacfe1ffeD1EL9EqqyfNOZw`, approved bounded implementation with no Critical
or Important product findings. Reviewer launched no Electron, checked 21 recorded
identities with zero mismatches and ran `git diff --check` successfully. It verified
actual activation increments the document epoch, while resource-only replacement
does not; unchanged input-feedback bookkeeping and exact source metadata oracles
remain intact. One minor coverage limit is accepted and recorded: the dedicated
route fixture does not explicitly stage a warning-bearing asynchronous candidate
that becomes stale before activation. Static inspection confirms rejection before
epoch/publication; this is not a new native-input/async regression test or proof
of all stale-candidate cases. Canceled Open/Close is tested separately.
Fresh coordinator eight-entry final matrix completed sequentially via
`/tmp/opencode/source-warning-routing/final-matrix.py`. Exact commands, source/
test/config/profile/font identities and log hashes are recorded in
`final-verification.json` there.

## Final automated verification — 2026-11-06

All eight fresh coordinator entries exited 0 with unchanged input identities:

| Check | Result | Seconds |
| --- | --- | --- |
| Public core | 1091 passed, one existing optional-resource skip, zero failures | 50.405 |
| Configured aggregate | 1092 passed, no skips/failures; all Electron/authentic workflow stages passed | 279.363 |
| Dedicated routing, local / explicit shipped config | both passed | 2.190 / 3.773 |
| Real notification pause/expiry/lifecycle | passed | 95.689 |
| Draw layout / Draw Colorize / compact status | all passed | 22.438 / 4.850 / 5.514 |

Final manifest: `/tmp/opencode/source-warning-routing/final-verification.json`,
SHA-256 `2c8802c9bfe4eb0b5c5e58ea4e3530d0f33f5301ddea2b33949d2133edd26cdf`.
Full logs are `final-*.log` in that directory. Coordinator freshly rehashed all
507 recorded source/test/script/config/profile/font identities and all eight
logs: zero mismatches. Documentation postdates the product matrix; no production,
test or resource changes followed it. This is fresh final execution, not reuse of
the implementer's passing retry. The earlier zoom-0.5 pointer failure remains
recorded and undiagnosed despite the passing final aggregate.

Product changes: `app/big5/controller.js`, `app/big5/panel.js`, `app/css/big5.css`.
Added source-warning routing harness/tests/assertion utility; migrated existing
notification/editing/resource/workflow/authentic fixtures. Documentation changes:
`docs/development/notifications.md` and this record. No storage/model/codec changes,
restricted resources, Git actions or next-feature work. Changes remain unstaged.

## Scoped desktop feedback

After the request to restart and reopen `colorizer.mb5` and confirm bottom warning
placement without toolbar growth, the user replied **“looks good”** on 2026-11-06.
Record this as positive user-reported feedback for that scoped presentation, not
per-case attestation of expiry, history, every reopen/resource path or automated
matrix success. No independent access to the user's file or platform validation
is implied. This feedback preceded the final coordinator matrix documented above.

Restart normally with the existing valid local setup and reopen `colorizer.mb5`.
Its source warning should appear above the bottom status bar, not in the toolbar.
Confirm normal dismissal/expiry, no return after editing or Undo/Redo, and a new
warning on actual reopen. Toolbar/artwork geometry should not jump. This user file
has not been examined here; production fixtures reproduce the warning family and
preservation path rather than claiming byte-for-byte knowledge of that file.

Implementation and scoped final automated verification are complete. Broader desktop workflows,
Windows/macOS readiness and BBS fidelity remain separate; no next feature or Git
action is authorized.
