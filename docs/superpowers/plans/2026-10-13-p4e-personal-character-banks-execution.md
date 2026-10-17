# P4e personal character banks execution

Date: 2026-10-13

Approved spec and implementation plan are the adjacent `2026-10-13-p4e-personal-character-banks-{design,implementation}.md` documents. User approved Sol-led execution in the current `p4e` checkout; baseline HEAD `0ec1fcb`. No staging/commits/pushes authorized. Preserve the existing final-polish change.

## Progress

- [x] Task 1: pure bank model and validation
- [x] Task 2: durable shared preference service
- [x] Task 3: manager/chooser interaction and early artist feedback
- [x] Task 4: production client/lifecycle integration (final whole-change matrix/review remains Task 5)
- [x] Task 5: restart/authentic workflows, final matrix, independent review and Linux acceptance
  - Automated workflows, final matrix and independent review complete; user accepted all six integrated Linux desktop checks on 2026-10-16.

Detailed ledger and full logs: `.superpowers/sdd/2026-10-13-p4e-personal-character-banks-implementation/`. Early Linux feedback is required before Task 4; prototype feedback is not final acceptance. Public/configured/authentic checks and desktop acceptance remain separate. No P4e completion claimed.

## Focused development evidence

- Baseline public core: 850 pass/one existing optional skip.
- Pure model: seven genuine missing-feature RED failures → seven GREEN; combined fixed-bank/preference regression check 24/24.
- Durable preferences/IPC: initial fifteen missing-feature RED failures; final combined focused checks 43/43. Coverage includes serialized writes, aliases/profile isolation, failures/restart reconstruction, revision conflicts, duplicate/in-flight request IDs, deletion retry refusal, strict main-frame ingress, ownership revocation and publication after a durable write loses its originating reply.
- Additional genuine RED/GREEN corrections cover owning-window replacement, nested favourite/assignment ownership, cancel after bank deletion and safe deletion-confirmation focus.
- Luna/medium implemented the isolated manager DOM unit only; Sol reviewed/integrated it. Initial manager RED was harness-blocked and not product evidence; the module was deleted and reimplemented after valid missing-feature RED. Both attempts' logs remain local.

The normal editor has not yet been wired to the personal-bank renderer client. A separately launched, explicitly non-persistent demonstrator uses the real model, manager, bank view and pinned glyph renderer. It does not validate persistence, multi-window desktop behaviour, artwork history/storage/PNG or P4e acceptance. Final production integration and independent whole-change review remain pending after early artist feedback.

## Early artist-feedback procedure

From the repository root, user-launch the separate desktop demonstrator:

```sh
env -u ELECTRON_RUN_AS_NODE node_modules/.bin/electron test/electron/personal-bank-harness.js --prototype --config app/big5/data/default-config.json
```

This uses the shipped explicit working profile. It does not open/edit artwork or save personal preferences. Closing the window discards its in-memory choices; no restart or multi-window persistence claim is made. The harness isolates Electron user data in an agent-owned `/tmp/opencode/personal-banks-*` directory.

Try these concrete interactions:

1. Add the current brush to Favourites; browse the Favourites source. Open the chooser and try the separate star action without selecting/placing a character.
2. In Manage banks, create a named bank, select F2, choose a character, then assign F3. Clear/replace F2 and check F3 stays put.
3. Rename/reorder banks. Try Delete then Cancel; confirm deletion only when intended.
4. Close the manager, choose the custom bank, click the preview-only F-key input area and press F2/F3. Empty slots do nothing; populated slots report exact bytes without editing artwork.

Requested feedback: are explicit slot selection, Choose character, Clear and separate favourite actions understandable and comfortable? Report confusing focus/navigation or workflow before Task 4. This feedback approves only the interaction direction, not final product acceptance, durability or Linux/Windows/macOS release readiness.

## Independent checkpoint review

Independent `openai/gpt-6.1-sol#medium` read-only review found no blockers before early prototype feedback in Tasks 1/2 and the Task 3 demonstrator scope. Reviewer inspected the approved contracts and tracked/untracked changes; focused model/preferences/IPC verification passed 27/27 with no skips (exit 0). No reviewer Electron runs, edits or Git writes occurred. Production coordination, unsaved-change lifecycle, real restart/multi-window and artwork/history/PNG workflows remain Tasks 4/5, not accepted by this review.

## Stable checkpoint verification

All seven checkpoint commands exited 0. Source/test/script/package/config identity snapshots matched across the run (403 files). Full exact invocations, counts, resource fingerprints, log paths and SHA-256 hashes are retained in the local `checkpoint-results.json` and `checkpoint-summary.log` beside the detailed ledger.

- Public core: 878 total, 877 passed, one existing optional skip, zero failures.
- Configured core under `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5`: 878/878, zero skips/failures.
- Manager DOM harness: passed under the prescribed isolated headless display and 120-second external deadline.
- Personal view/demonstrator harness: passed with shipped `app/big5/data/default-config.json` and separately with the wrapper's local corpus configuration. Both use the pinned font `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, 10×20 cells, converter geometry and software runtime. Profile hashes respectively `c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6` and `d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`.
- Existing `npm run test:big5-banks -- --config app/big5/data/default-config.json`: passed, including trusted input, production persistence, and authentic original/UAO history/save/reopen/PNG regressions. These verify existing fixed-bank behaviour, not unimplemented personal-bank production workflows.
- `git diff --check`: passed.

Task 3 remains open for early human interaction feedback; Tasks 4/5 have not started. No real desktop acceptance or whole-P4e completion is claimed. All changes remain unstaged.

## Early Linux desktop feedback and overlap correction — 2026-10-15

User-reported prototype results (not automated evidence or final P4e acceptance):

- Prototype opened correctly.
- Favourites worked; user subsequently confirmed the selectable Favourites bank works properly. No favourites semantics change requested.
- F1/F2 visually overlapped and could not be selected reliably. User exercised assignment/clear/replacement with F3/F4/F5 instead; those interactions worked.
- Cancellation/management and assigned F-key checks passed in the user's report.
- User-supplied screenshot remains local at `.local-corpus/intake/other/f1-f2_problem.png`; do not publish or commit it.

Read-only inspection identified the dedicated harness's retained `connecting.css` as a candidate cause: `body div:first-child` imposes a 200px width and other connection-screen presentation on nested slot containers. User approved the bounded correction after returning to Build. Scope: isolate dedicated personal-bank harness styling, add real layout/hit-target regressions, rerun focused/native and public checks, then request F1/F2 desktop retest. Do not alter the actual connection screen or bank/favourites behaviour; do not start Tasks 4/5 yet.

Correction checklist:

- [x] Reproduce the overlap with a failing native geometry/hit-target test.
- [x] Isolate both dedicated personal-bank harnesses from connection-screen styling.
- [x] Verify all twelve bank slots and manager F1/F2 targets; run public/configured focused checks and scoped review.
- [x] Obtain user F1/F2 desktop retest before closing the feedback gate.

Correction outcome: both `test/electron/personal-bank-harness.js` and `test/electron/personal-bank-manager-harness.js` remove only the inherited `connecting.css` link; `global.css` and the loaded Big5 stylesheet remain. No product CSS, connection-screen files, bank semantics or favourites behaviour changed. Regressions are in `personal-bank-view-tests.js` (all twelve slots, contained glyph/label bounds and center hit targets at 800/1280px) and `personal-bank-manager-tests.js` (F1/F2 selector hit targets).

Genuine RED: at 800px the F2 glyph's center hit the F1 glyph; see local `overlap-red-view.log`. Luna/medium implemented the bounded fix; Sol inspected both harnesses/tests and independently reran all three native commands below, each exit 0:

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --view --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --view
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-manager-harness.js
```

Logs beside the detailed ledger: `overlap-sol-0.log` SHA-256 `d6de730d3b316d761a9c99df106a0f75deacb2b68ac505d778a2897e9977abca`; `overlap-sol-1.log` `fb41ae466349dd984d785af3ff8dd0cc672073c2da6fa0b300db6d8e4af76f36`; `overlap-sol-2.log` `19d22390ba44c53b0bd123ecae95a4a88b6d99a3c236d62e93cf62c2f1a504b0`. View runs record the same default/local profile and pinned font/runtime identities as the checkpoint above. Existing Electron insecure-CSP warning remains; no new product error reported. Public core rerun: 878 total, 877 pass, one existing optional skip, zero failures (`overlap-public-core.log`, exit 0). Native hit-testing is not proof of real desktop acceptance; user F1/F2 retest remains pending. No commits/staging.

### Desktop retest confirmed — 2026-10-16

The user replied “confirmed” to the requested check that F1/F2 no longer overlap and both are selectable, including inside Manage banks. This is user-reported Linux prototype acceptance, not automated evidence. Together with the previously reported successful favourites, F3/F4/F5 assignment, cancellation/management and F-key checks, it clears the Task 3 early interaction-feedback gate. Earlier pending-retest statements above describe historical status and are now superseded. Task 4 production integration is next under the approved plan; Tasks 4/5, final P4e desktop acceptance and Windows/macOS validation remain pending. No staging/commits/pushes authorized.

## Production integration — 2026-10-16

Resume inspection found a clean `p4e` at user checkpoint `3f9c5bc`; that commit contains Tasks 1–3. No agent Git writes. Approved current-checkout/resource and no-commit rules remain in force.

Task 4 adds the revision-aware client, local effective proposal/draft navigation, unknown-outcome same-request reconciliation, lifecycle guard and production panel/manager/favourite wiring. Direct Open/Revert/Close/resource commands guard unsaved personal work before artwork prompts; manager and nested chooser own artwork focus. Unload/close retire subscriptions after admitted writes drain. Personal-bank changes do not enter artwork history/storage.

Focused evidence (full logs in the existing ignored workspace):

- Client/lifecycle RED: 14 missing-feature failures; GREEN 14/14. With IPC cleanup regression, final focused command `node --test test/big5/personal-bank-client.test.js test/big5/personal-bank-lifecycle.test.js test/big5/personal-bank-ipc.test.js`: 26/26, exit 0.
- Production RED: real startup lacks `#big5-personal-manage`. Production default and original-profile interaction commands now exit 0, covering explicit assignments/empty slots/all twelve trusted F keys, glyph-click insert, exact available pair aliases, Typing colours, Split Stamp/Freehand and history, manager modal gating, real disk failure, direct leave Stay, Discard before artwork Cancel, a gated leave decision, real multi-window conflict/retry, lost acknowledgement reconciliation, local navigation, profile isolation and peer deletion fallback.
- Additional genuine regressions: destroyed-window cleanup accessed `win.webContents` on `closed` (focused 11 pass/one fail → 12/12); assignment grid page input persisted navigation and blocked assignment (literal twelve-slot assertion RED→GREEN); chooser opened before a gated stroke drained (native assertion RED→GREEN); management Discard could clear a proposal during a pending leave decision (native assertion RED→GREEN).
- Existing fixed-bank sequential matrix: exit 0, renderer/view/trusted input/production persistence/authentic workflows/genuine restart retained (`task4-banks.log`). Public core: 893 total, 892 pass/one existing optional skip, zero failures, exit 0 (`task4-public.log`). These are development checks, not the final Task 5 matrix or artist acceptance.

Task 5 restart/authentic personal workflows, independent whole-change review, final matrix and final desktop feedback remain pending. Existing insecure-CSP warning remains. No Windows/macOS, IME, rights or BBS claims.

### Task 5 development and review

Genuine process restart checks now pass with both configurations. Each runner owns sequential isolated write/read Electron processes and user data under `/tmp/opencode/personal-restart-*`, preserving sentinel/config and exact persisted bank IDs/order/names/empty slots/byte identities/personal source/fixed pages, with fresh artwork history. The write phase includes a real preference-write failure and explicit retry, plus immediate native Close during a gated admitted write. Authentic B5-0021/B5-0012 personal F1/Typing/Split Stamp/Freehand/history/.mb5/PNG checks pass through two genuine Close/reopen cycles and continued editing; project schema remains artwork-only. These are integration verification of Task 4 behaviour, not invented product RED.

Oracle sensitivity is separately demonstrated: changing only F1 in the runner-owned restart fixture caused the read assertion to fail (`41 != a27e`); a test-only authentic expected-byte mutation caused its literal F1 full-state assertion to fail. No original artwork/resource or product source was mutated for either calibration. Full logs: `task5-restart-{default,original,calibration}.log`, `task5-authentic{,-calibration}.log`.

Independent whole-change Sol/medium review found one Important ingress issue: the 16 KiB limit was measured after trimming names. Padded valid-name regression RED (12 pass/one fail) → descriptor-validated **untrimmed** wire-size check → focused personal suite 43/43. Existing native Stamp regression also exposed unchanged chooser nodes being rebuilt by persistence feedback; collection/navigation content caching and feedback-only text updates preserve the pending click. Existing Stamp assertions remain intact; only failure diagnostics were enriched. Scoped independent Sol/medium correction review approved both changes, independently ran 43/43 focused tests, and reported no remaining findings or declined-to-judge items. No reviewer Electron runs, helpers or Git writes.

### Final automated verification

All **27 sequential commands exited 0** on the final product/test state. Exact commands, durations, counts and per-log SHA-256 hashes are in local `final-summary.log` and `final-results-0.json`; full output is retained as `final-00.log` through `final-26.log` beside the detailed ledger.

- Public core: 894 total, **893 passed**, one existing optional skip, zero failures.
- Configured `npm run test:big5-all`: **894/894**, zero skips/failures, plus its native checks.
- Personal view, production interaction (default/original), genuine process restart (default/original) and authentic personal-bank history/save/reopen/PNG workflows passed.
- Existing fixed-bank, Split Stamp, Freehand, Colourize, corpus and Lines/Rectangles/Ellipses/Eyedropper/Fill regression checks passed with the approved configurations and unchanged deadlines. Electron runs were sequential on the isolated headless wrapper, not the user's desktop.
- All **509 source/test/script/package/config/resource identities** matched before/after. A subsequent evidence check verified every current identity and all 27 log hashes; documentation-only updates do not change that tested state.

The first final-matrix attempt passed commands 0–7, then failed the existing fixed-bank assertion `typing colour refresh repaints previews only` at `test/electron/character-bank-view-tests.js:175`. Feedback-only updates had retained chooser nodes even when Typing colours changed. The correction retains nodes only when colours are unchanged; changed colours and empty updates still repaint. Assertions were not weakened. Focused checks passed, then the **entire** matrix was rerun. Failed-attempt output remains in `final-attempt-1/`; correction output remains in `final-bank-correction-green.log` and `final-stamp-color-green.log`.

Evidence SHA-256: `final-summary.log` = `6243bbb38ec5ef66dd189df7d20401a035943febc41136d640bd43915c1070b0`; `final-results-0.json` = `91a461ed0bedbd93812d441b26058135ae936813cb916f36bb585c61e02d2018`; both identity snapshots = `33b408c459c85ebfa18cbcd482c3d749f61fc67a264708aa9ca8aba9beb4dd49`.

Task 4 and Task 5 automated/review work are complete. The subsequent user report below closes Task 5's integrated Linux acceptance gate; automated verification and earlier prototype feedback alone did not establish this acceptance. Changes remain unstaged; no agent commits/pushes or baseline/resource updates occurred.

### Final Linux desktop checklist — user accepted 2026-10-16

Use normal `npm start`, not the prototype/diagnostic harness, with the existing valid local configuration. This is the persistent production feature; favourite/bank changes are application preferences, not artwork Undo entries.

1. Choose a two-cell brush, add/remove it beside the brush preview and in the chooser; select Favourites. Quit/relaunch and check the saved favourites remain.
2. In **Manage banks**, create/rename/reorder banks. Assign F1/F3, leave F2 empty, then replace/clear F1 without shifting F3. Cancel Delete, then confirm an intended deletion. Escape should unwind the nested chooser before closing management.
3. Select a custom bank and use F-keys/glyph clicks with Typing colours. Choose a personal-slot character as the brush and use Stamp/Freehand with dedicated Split colours. Empty slots do nothing. Switching banks/favouriting must not change the brush or Split choices unexpectedly.
4. Confirm management/favourite actions do not mark clean artwork dirty or add artwork Undo steps. Undo/Redo should still restore the complete artwork edit.
5. Open a second window using the same profile: collection changes appear there without forcing its current bank/brush navigation. If a conflict is reported, the proposal should remain visibly unsaved until explicit Retry/Discard. Deterministic disk-failure and conflict cases are automated; do not change permissions, fill a disk, or modify real preferences to manufacture a desktop fault.
6. Edit authentic artwork with the personal bank, save `.mb5`, Close/reopen and continue editing. Export a new PNG filename; it should contain artwork only, with no picker/manager/selection overlays.

Report which checks passed or the first confusing/failing action. This checklist is a feedback request, not evidence that those desktop checks have occurred. Windows/macOS, IME, asset rights and BBS compatibility remain separate.

### Integrated Linux desktop acceptance — 2026-10-16

After receiving the six-check summary above, the user reported **“all tests passed”**. This records user-reported acceptance of all six production Linux desktop checks: persistent favourites, bank management/nested chooser, personal drawing and colour separation, artwork Undo isolation, same-profile window sharing/navigation, and authentic editable save/reopen/continued editing/PNG. It is manual acceptance, not a new automated run or screenshot evidence. This supersedes earlier pending-acceptance statements and completes the approved P4e Tasks 1–5/Linux scope. P4f, overall P4, Windows/macOS, optional IME, asset rights and BBS/export gates are not completed by this report.
