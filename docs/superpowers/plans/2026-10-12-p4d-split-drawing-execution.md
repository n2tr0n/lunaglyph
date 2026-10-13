# P4d split drawing execution

Date: 2026-10-12

Approved [spec](2026-10-12-p4d-split-drawing-design.md) and [plan](2026-10-12-p4d-split-drawing-implementation.md); user chose Sol-led native execution in the current P4d branch. Baseline HEAD: `715e970`. No stage/commit/push authorized.

## Progress

- [x] Task 1: strict split-aware drawing capture, planner and session tests
- [x] Task 2: dedicated controls, preview and input routing
- [x] Task 3: authentic storage/PNG, final matrix and independent review
- [x] Scoped Linux artist feedback (user-reported acceptance on 2026-10-13)

Full task/ruling ledger and logs: `.superpowers/sdd/2026-10-12-p4d-split-drawing-implementation/`. Automated evidence is not artist acceptance. Existing authentic artwork/fonts remain local-only; Windows/macOS and BBS validation remain open.

## Focused evidence so far

- Baseline public core: 840 pass / one existing optional skip.
- Core RED: 13 pass / nine missing-feature failures / zero cancellations. Core GREEN including Stamp/stroke and shapes: 82/82. Public core after Task 1: 850 pass / one existing optional skip.
- Input RED failed actual Stamp colour capture; production UI RED failed missing controls after pinned startup. Input GREEN passes uniform and split routing.
- Production Split interaction checks passed all six groups under default full-UAO and original configured profiles: exact preview/Stamp/Freehand halves, one-stroke history, stable settings, ASCII/uniform/shapes/typing/Colorize/Fill isolation, gated control changes, stale preview ownership and activation reset.
- Historical stage note (before the 2026-10-13 report): early Linux artist feedback had been requested; acceptance had not yet been recorded.

## Independent review correction

Independent Sol/medium review found one Important controller-boundary gap: direct `ui.command(stampEncoded)` retained caller-owned data while waiting for an active Freehand drain. Pointer input was already immutable. A real production gated regression failed before correction (`review-controller-red.log`); controller now captures Stamp synchronously before waiting. The same test passed with seven production groups (`review-controller-green.log`), including nested caller mutation, exact bytes/target and accessor refusal. No Critical or Minor findings were reported.

Historical stage note: the initial final matrix was stopped only within its verified agent-owned test process subtree to avoid testing a changing state. Partial logs are retained but are not final evidence. Scoped independent Sol/medium correction re-review confirmed the original finding resolved, with no new correction-specific issues. The fresh corrected matrix and Linux artist acceptance were pending at that stage; their later outcomes are recorded below.

Historical stage note (before final verification): the corrected matrix passed its first 14 commands (including public 850 pass/one skip, configured 851/851 and 87 aggregate groups), then the existing Eyedropper stale-preview assertion failed. Sampling had queued the sampled preview before returning to the previous tool; tool-dependent preview ownership immediately invalidated it. The panel now returns to the previous tool before painting the sampled choice, using that tool's effective attributes. Existing assertion retained: default/original Eyedropper now pass 11/10 groups, and split interaction checks pass seven groups. All 21 final commands were subsequently rerun on this corrected product state; earlier partial matrices are not final evidence.

Scoped independent Sol/medium review confirmed this sampled-preview correction safe and the existing regression resolved, with no correction-specific issues. Fresh matrix completion and Linux user acceptance were pending at that historical stage; both are recorded below.

## Final technical verification

All **21 sequential final commands exited 0** on the final corrected product state. Every Electron run used isolated Xvfb through `scripts/headless-run.sh` (the banks runner wraps its own six headless stages). Existing timeout, pinned software-rendering, configuration and resource requirements were retained.

| Check | Final result |
| --- | --- |
| Public `npm run test:big5` | 851 total: 850 pass, one existing optional local-fixture skip; zero failures/cancellations; 58.804 s |
| `npm run test:big5-all` | Configured 851/851, no skips; 87 PASS groups; 328.627 s |
| Split interactions, default/original profile | Seven PASS groups each; 14.185 / 6.996 s |
| Authentic split Stamp/Freehand workflow | Nine PASS groups; 10.669 s; B5-0021/B5-0012 exact state/history, two genuine Close/reopens each, continued drawing, reset transient choices, artwork-only PNG and unchanged originals |
| Existing Freehand authentic and Colorize interaction/authentic | Seven / five / seven PASS groups |
| Lines, Rectangles, Ellipses default/original | 16/16, 15/15, 15/15 PASS groups |
| Eyedropper default/original | 11/10 PASS groups; original stale-preview assertion retained |
| Fill default/original | 13/13 PASS groups |
| Default banks | 26 PASS groups, all six sequential stages |
| Authentic P1a corpus | 31 reviewed outcomes: 28 supported exact renders (one with diagnostics), three unchanged exclusions; exit 0 |
| `git diff --check` | Exit 0 |

Exact commands, exits, durations, counts and individual log SHA256s are in
`.superpowers/sdd/2026-10-12-p4d-split-drawing-implementation/verified-final-results.json`
(SHA256 `4bdc61331dd46c8eadf8043073515f07f4042932a244f5839d3083fe102d2920`). Full logs are `verified-final-00.log` through `verified-final-20.log` alongside it.

All **460** captured source/test/script/config/resource/original identities stayed unchanged during the final matrix; all 21 log hashes matched. Inventory `verified-final-identities-before.json` SHA256 `97b9874dd94120b081539ea62a7fcf4b6813ea9305fbaf08b7c25e9ef2a194fd`; recheck `verified-final-identity-recheck.json` SHA256 `1b0899ce227abf70233dc53dcbfcbd8f63456acdb8ddaaf961d85f01bb6be124`. Default full-UAO checks used `app/big5/data/default-config.json`; original checks used `.local-corpus/moebius-experiment/profile-v1/config.json`; reviewed corpus used the existing P1a config and acceptance manifest. Exact font hash/face/runtime are printed in harness logs, without substitution. Subsequent changes are documentation only.

Independent whole-change Sol/medium review and scoped controller/preview correction re-reviews are complete, with no remaining findings or deferred minors. Review is distinct from the user-reported Linux artist acceptance recorded below.

## Changed files

- Product: `app/big5/{drawing-attributes,stamp-input,freehand-command,stroke-edit,session-freehand,session,panel,input,controller}.js`.
- Core tests: `test/big5/{drawing-attributes,split-drawing}.test.js`.
- Electron tests: `test/electron/{freehand-input-tests,split-drawing-harness,split-drawing-tests}.js`.
- Documentation: the P4d design, implementation plan and this execution record; P4d's scoped status in `docs/architecture/project-spec.md`.

No model, mapping, font, renderer algorithm, storage format, dependency or third-party asset change. All changes remain unstaged; no stage/commit/amend/push occurred.

## Process rulings and limits

- Use the approved current checkout and existing dependencies rather than create another worktree/install; shared-checkout risk is bounded by status/identity checks and no Git writes.
- Retain this plan's ignored logs/workspace because no commits preserve its evidence; cost is local scratch only.
- New is validated through fresh production-window defaults plus Open activation reset, not a nonexistent session `new` command; main New-menu routing remains covered by existing startup tests rather than a new split-specific menu test.
- Correct invalid bare banks/corpus aliases to their established required config/acceptance arguments; missing or mismatched resources would stop verification, never regenerate acceptance or weaken bounds.

This closes technical implementation/verification of the first P4d drawing slice only. Existing split editing remains distinct. Whole P4, Windows/macOS, IME support, public-release rights and BBS/ANSI fidelity are not established.

## Linux artist checks requested

Normal `npm start`, using the existing valid local configuration:

1. Choose a two-cell character, select Stamp, enable Split drawing and set visibly different left/right FG **and** BG. Confirm preview and one-click output agree; occupied Stamp targets remain refused.
2. Switch to Freehand and drag. Confirm settings remain, each glyph has both chosen pairs, and one Undo/Redo restores the whole stroke. Change a colour, then confirm the next stroke uses it.
3. Choose ASCII: Left applies and Right is marked unused. Disable split: Typing colours apply uniformly. Shapes and ordinary typing/F-key placement should still use Typing colours. Selection/Eyedropper must not overwrite dedicated split choices.
4. Save `.mb5`, Close/reopen, confirm artwork is preserved and split drawing settings reset; continue drawing and export a new PNG containing artwork only.

## Scoped Linux artist acceptance — 2026-10-13

The user reported exactly: **“1-6 passed”**, after the following six checks in a normal Linux desktop launch:

1. In a new blank document, Blocks lower-half `▄` (2 cells) was selected. Split drawing Stamp with Left FG 9/BG 4 and Right FG 10/BG 3 showed matching preview/output; holding Stamp did not repeat, and occupied targets were refused.
2. Split Freehand produced an entire-stroke Ctrl+Z/Ctrl+Shift+Z undo/redo. Changing Right FG to 14 affected only the next stroke.
3. Selection/Eyedropper preserved dedicated split settings. Eyedropper may update typing/character and return-tool state.
4. ASCII `A` used Left only and marked Right unused. With split off, Typing FG 15/BG 0 was uniform and did not recolour existing work.
5. Character Line preview/output used uniform Typing FG 15/BG 0 despite retained split settings.
6. A new `p4d-test.mb5` was saved, closed and reopened with artwork preserved and split off/reset pairs 7/0. Continued split drawing, save, and a new PNG completed cleanly.

This is user-reported, scoped Linux desktop acceptance, not independently observed evidence, screenshots, or automated proof. It accepts the first P4d Stamp/Freehand drawing slice only; it does not complete whole P4, future existing-character convenience work, cross-platform/IME validation, or BBS/ANSI compatibility. The headless automation and platform limitations above remain distinct and unchanged.
