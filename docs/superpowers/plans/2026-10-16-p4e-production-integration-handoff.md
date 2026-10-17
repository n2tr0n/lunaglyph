# P4e handoff — prototype accepted; production integration next

Date: 2026-10-16

## Next action

Resume **Task 4** of `2026-10-13-p4e-personal-character-banks-implementation.md`, using the adjacent approved design and execution record. Task 3's early human-feedback gate is cleared. Do not rebuild Tasks 1–3 or mistake prototype acceptance for final P4e acceptance. Recheck Git status, branch and log before work; read the approved design, plan constraints and Task 4 contracts plus changed authoritative sections. Project AGENTS.md required reading still applies.

## Workspace and authorization

- Last checked: current checkout `p4e` tracking `origin/p4e`; HEAD `0ec1fcb`. All P4e changes remain unstaged, including untracked new modules/tests/docs. No agent staging, commits, pushes, resets or branch/worktree creation occurred.
- User approved the P4e written spec, five-task plan, Sol-led execution and this current checkout. Preserve local resources; no fresh worktree is required.
- User manages commits through VS Code. A checkpoint commit is optional, not required for a new session. If one occurs after this note, inspect its actual contents and new HEAD rather than assuming this baseline remains current.
- Preserve the unrelated requested addition in `docs/final-polish.md`: refined keyboard drawing controls. Never discard existing work.

## Accepted outcomes and implemented scope

- Task 1: pure exact-byte personal-bank model/validation in `app/big5/personal-banks.js` with tests.
- Task 2: shared queued durable preference service and strict owned subscription/revision/request-ID IPC; production main registration/profile cache and prefs exports exist. This is not complete renderer integration.
- Task 3: personal sources and explicit assignment chooser in `character-bank-view.js`, separate manager DOM, and a user-launched **in-memory-only** demonstrator in `test/electron/personal-bank-prototype.js`. Normal startup does not yet show the complete personal-bank feature.
- User reported successful prototype opening, favourites (including selectable Favourites bank), assignment/clear/replacement using F3–F5, cancellation/management and F-key activation. F1/F2 initially overlapped.
- Screenshot `.local-corpus/intake/other/f1-f2_problem.png` confirmed the layout problem. Cause: both dedicated harnesses retained connection-screen `connecting.css`; its broad `body div:first-child` rule imposed 200px width on F1.
- Bounded correction removes only that stylesheet from both personal-bank harnesses, leaving global/Big5 styles and actual connection-screen files intact. Added real geometry/center-hit regressions rather than relying only on programmatic clicks.
- On **2026-10-16**, user confirmed F1/F2 no longer overlap and both are selectable, including Manage banks. This clears **early Linux prototype interaction feedback only**. Final integrated P4e, restart/sharing/recovery, artwork/history/PNG and cross-platform acceptance remain pending.

## Verification and review

See `2026-10-13-p4e-personal-character-banks-execution.md` for exact commands, hashes and distinctions. Full local evidence remains under `.superpowers/sdd/2026-10-13-p4e-personal-character-banks-implementation/`; retain it because there are no commits carrying the work.

- Stable pre-overlap checkpoint: public core 878 total/877 pass/one optional skip; configured core 878/878; manager, default/local personal view/demonstrator and existing fixed-bank production/authentic matrix passed. All seven commands exit 0; 403-file identity snapshot unchanged across that run.
- Independent Sol/medium checkpoint review found no blockers for Tasks 1/2 and early demonstrator feedback; focused model/preferences/IPC checks 27/27. This was not final whole-P4e review.
- Overlap regression RED: at 800px, F2's center hit F1. After the isolation fix, coordinator independently reran default/local personal view and manager checks under Xvfb, each exit 0. Tests cover all twelve bank slots at 800/1280px and manager F1/F2 center targets. Logs `overlap-sol-{0,1,2}.log`.
- Overlap public core rerun: 878 total/877 pass/one existing optional skip, zero failures, exit 0 (`overlap-public-core.log`). Whitespace checks passed.
- Existing Electron insecure-CSP warning remains. No claim that native hit testing alone established desktop acceptance; the user's later confirmation is the separate desktop evidence.
- No fresh whole-P4e final matrix has run; Tasks 4/5 do not exist yet. Do not reuse historical fixed-bank acceptance as proof of personal production workflows.

## Task 4 integration boundaries

Sol owns client/controller/lifecycle integration. Follow exact plan interfaces for new `personal-bank-client.js` and `personal-bank-lifecycle.js`, with TDD. Required behaviours include canonical versus unsaved effective state, one captured pending operation, unknown-outcome same-request reconciliation, known-failure/conflict retry, local-only draft bank IDs, local navigation independent of peer navigation, and invalid saved state preserved without silent repair.

Wire production panel/controller with modal/nested-chooser focus ownership, stroke drain, direct command leave guards and close-ready/unload retirement. Stay/Discard defaults to Stay; do not dispatch lifecycle work before approval. Management/favourites never mutate artwork or its history; retain Typing/Split colour separation, fixed-bank semantics, exact byte aliases and `.mb5` format. Add production `--interaction` harness coverage before product wiring; current personal harness deliberately refuses unimplemented modes. Task 5 adds genuine process restart, multi-window recovery, authentic personal-bank workflows, independent final review and final Linux acceptance.

## Resources and operating constraints

- Linux Electron checks use `scripts/headless-run.sh` and pinned software rendering; never the user's desktop display. Run native suites sequentially with exact existing deadlines; do not raise timeouts or weaken assertions.
- Shipped config: `app/big5/data/default-config.json`; local original config: `.local-corpus/moebius-experiment/profile-v1/config.json`. Existing authentic manifest/resources are local and ignored; use established acquisition/provenance records, do not reacquire or commit assets/screenshots.
- Default/local profile fingerprints and pinned font/runtime identities are in the execution record. Check identities before evidence reuse; rerun affected checks after source changes.
- No new architecture/design approval is needed merely to resume the existing approved plan. New semantics or scope still require agreement. Delegate only narrow settled work to explicitly resolved latest Luna variants; keep integration/trust/lifecycle work and final independent review with Sol per AGENTS.md.
