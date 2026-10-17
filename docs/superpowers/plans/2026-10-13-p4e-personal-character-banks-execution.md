# P4e personal character banks execution

Date: 2026-10-13

Approved spec and implementation plan are the adjacent `2026-10-13-p4e-personal-character-banks-{design,implementation}.md` documents. User approved Sol-led execution in the current `p4e` checkout; baseline HEAD `0ec1fcb`. No staging/commits/pushes authorized. Preserve the existing final-polish change.

## Progress

- [x] Task 1: pure bank model and validation
- [x] Task 2: durable shared preference service
- [x] Task 3: manager/chooser interaction and early artist feedback
- [ ] Task 4: production client/lifecycle integration
- [ ] Task 5: restart/authentic workflows, final matrix, independent review and Linux acceptance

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
