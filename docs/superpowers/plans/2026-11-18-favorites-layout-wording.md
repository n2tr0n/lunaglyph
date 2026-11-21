# Favorites Layout and Wording Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development or superpowers:executing-plans. Keep this slice narrow and leave changes unstaged.

**Goal:** Make Choose character and Favorites manager feel like two parts of the same UI.

**Architecture:** Adjust the two existing views and their scoped CSS. Keep existing controls, data hooks, focus ownership, and preference operations; no new data or navigation contracts.

**Tech stack:** Existing CommonJS DOM views, CSS, and Electron headless harnesses.

**Spec:** Approved chat scope and v8 mockup. Mocking up both windows together established their shared alignment; the production pass applies the agreed presentation while retaining actual native glyph previews and workflows.

## Scope

- **Chooser:** Use **Collection**, **Type**, and a visibly accented **Favorites manager** button. Collection entries show **All characters**, **Favorites**, and custom names without a `Personal:` prefix. Use a common header/body/footer rhythm with the manager. Keep the editable page number, display it and its adjacent total as `1/1` without a duplicate current number or “Grid page,” and count actual chooser pages as `95 characters, 1 page` (plural where appropriate). An empty result shows zero characters and pages; keep page controls accessible and do not invent a result.
- **Fixed grid area:** Match the height of a full 96-entry page at the current column breakpoint, within the available viewport. The area doesn't resize between full, short, and empty pages at the same viewport and zoom. Keep scrolling when necessary, without stretching or scaling glyphs.
- **Hint:** Under the grid, aligned to its left edge, use muted themed copy: **Left-click: Set active · Right-click: Add/remove favorite**. In assignment mode use **Assign to slot** instead of **Set active**; do not expose manager entry there.
- **Manager:** Use **Favorites manager**, **Favorites**, **+ New favorite**, **Favorite name**, **Rename**, **Delete**, and **Choose F#** / **Replace F#**. Name custom collections by their name alone. Keep navigation and existing creation input/action on the left; align collection-level actions with the selected name, put slot actions below the grid, and align the footer with the chooser. Keep named inline delete confirmation and any genuine status/error. Do not add mock-only navigation or change what closing a window does.
- **Out of scope:** Copy/Cut buttons and their mutation workflow, Kana paging/count semantics on the toolbar, storage/schema keys, renderer/font, exact-byte identity, toolbar behavior, and unrelated UI. No staging or commits.

## Review focus

- A short or empty chooser page must not move the footer or resize glyphs.
- Narrow windows and 150% zoom must leave both dialogs’ actions reachable in both themes.
- The editable page control must still work, including invalid inputs and wrap navigation.
- The hint and manager entry must reflect assignment mode without changing Escape or click behavior.
- Moving controls must preserve manager focus, name drafts, exact slot assignment, and delete confirmation.

### Task 1: Implement and verify the presentation slice

**Product files:** `app/big5/character-bank-view.js`, `app/big5/panel.js` (button label only), `app/big5/personal-bank-manager.js`, `app/css/big5.css`. Keep `[data-grid-page-input]`, `[data-grid-page-label]`, `[data-grid-counts]`, and existing manager action hooks. Use a non-copy selector for manager CSS instead of tying it to its old accessible name.

**Tests:** `test/electron/character-selector-process-tests.js` for real window bounds, alignment, contrast and states; `test/electron/character-bank-view-tests.js` and `test/electron/personal-bank-manager-tests.js` for copy and behavior. Audit other test uses of the old manager name, option prefix and paging text, notably `test/electron/personal-bank-authentic-tests.js`; preserve exact identity and persistence assertions.

- [x] Add RED checks for fixed grid and dialog height across full/short/empty results, page suffix and page count, accent contrast, browse/assignment hints, and manager action placement and labels. Exercise existing modal/focus and keyboard controls alongside the new copy.
- [x] Implement the scoped presentation with no changes to saved data or active-source/page selection rules.
- [x] Run the following focused checks sequentially, using both `.local-corpus/moebius-experiment/profile-v1/config.json` and `app/big5/data/default-config.json` for `CONFIG`. Keep logs and review the production diff before asking for desktop feedback.

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-manager-harness.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/character-banks-harness.js --view --config "$CONFIG"
timeout --kill-after=5s 120s bash scripts/headless-run.sh env MOEB5_SELECTOR_CONFIG="$CONFIG" node_modules/.bin/electron test/electron/character-selector-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --authentic --config "$CONFIG"
git diff --check
```

- [x] Run `npm run test:big5-all` directly for final regression coverage. Keep later passes pending.
- [x] Record normal-launch Linux feedback on alignment and naming separately from automation.

## Execution and acceptance

- Started from `85cf07e` on `p5.1.a`. No staging or commits.
- RED verified before edits. Independent Sol review found two responsive layout gaps:
  missing reserved rows at 8/6 columns and action overflow with long names. Both
  were corrected with regressions; scoped re-review passed with no actionable issues.
- Eight fresh focused Xvfb runs passed on the corrected state: manager, chooser view,
  native selector and authentic personal workflow for each requested config. Final
  direct `npm run test:big5-all` completed with 1,395 configured core passes, 0 failures
  or skips, and all Electron/workflow groups passed. `git diff --check` passed.
- Local evidence: `/tmp/opencode/favorites-layout/`; final aggregate log
  `aggregate-final.log`, SHA-256 `ff3e88c8f39b9af519e284c2d380d2e750aaa18a0d7e61194f4f95701308cb83`.
  Config SHA-256: local `182228fc0dbaaaaf6fb5647c08f9470002c381abbcc42bba9ecaf169167ccd5a`,
  shipped `91eb2e14cf37ef50da0f62b14bb1b1a17356220e3b140bb6060fcfae1d005792`.
  Earlier nested aggregate invocation is not final verification evidence.
- Desktop check: launch with `npm start`; compare full and sparse chooser pages
  at the same window size, read the compact count and click hints, then check
  Favorites manager alignment, Choose/Replace labels, and cancel a named deletion.
  The user reported “beyond that, looks good,” requesting one correction to the
  ordinary chooser hint: **Set active row**. This is scoped first-pass desktop
  feedback, not per-case attestation or acceptance of the changed hint. The missing
  **Copy to new favorite** and **Cut to new favorite** buttons are expected; those
  actions and Kana paging remain separate follow-ups.
- Wording follow-up on `421701b`: **Left-click: Set active row** replaces
  **Set active** in ordinary browsing only. Assignment still says **Assign to
  slot**. The exact hint assertion failed before the change and passed on both
  configs afterward (`default-red.log`, `default-green.log`, `shipped-green.log`).
  The aggregate result above belongs to the preceding layout state; it was not
  rerun for this copy-only correction.

## Approved follow-up: quiet favorite toggles

The user reported a distracting bottom flash when right-clicking a character.
The production interaction test confirmed the flash is routine “Saving personal
banks…” feedback displayed during a gated toggle, not itself a save failure.
The user approved hiding it only while adding or removing a favorite; the
existing inversion, actual failure feedback and Retry/Discard remain.

- [x] In `test/electron/personal-bank-interaction-tests.js`, gate real add/remove
  preference writes and assert the bottom saving banner is hidden while each is
  pending. Keep durable identity and real-failure recovery checks.
- [x] In `app/big5/panel.js`, suppress routine saving feedback for the two
  favorite operations, alongside already-quiet navigation. Do not change
  the preference client or other operations' messages.
- [x] Verify the production interaction suite sequentially on both existing
  resource configs via the tracked headless wrapper, then review the diff.

The gated assertion first failed on the routine saving text. After the change,
both production interaction runs passed, including durable add/remove and real
save-failure recovery. Logs: `/tmp/opencode/favorites-flash-profile-v1.log` and
`/tmp/opencode/favorites-flash-default-config.log`. Scope review confirmed the
condition covers only the `saving` phase and the three specified operations.
Normal-launch confirmation of the original flash remains pending.
