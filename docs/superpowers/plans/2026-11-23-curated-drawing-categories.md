# Curated Drawing Categories Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development or superpowers:executing-plans. Steps use checkbox syntax for tracking.

**Goal:** Give the chooser a single artist-ordered Drawing glyphs filter and ensure no non-private-slot identity is left uncategorized.

**Architecture:** Project named chooser categories from the exact active character catalog. Use the same Drawing glyphs list for the chooser and the built-in 12-slot strip, with versioned, profile-scoped navigation.

**Tech stack:** CommonJS, Node test runner, Electron and the tracked Xvfb wrapper.

**Spec:** [Curated drawing categories](../specs/2026-11-23-curated-drawing-categories-design.md).

## Global constraints

- Preserve exact Big5 byte identities and resource/profile fingerprints.
- Keep unavailable mapped entries visible but disabled; blank private-use slots remain exclusive to their dedicated chooser filter.
- Accept existing saved navigation and preserve unaffected positions. Do not change personal assignments. Do not stage, commit or push.

## Review focus

- Distinct encoded aliases and repeated full-block placements: Task 1 asserts two alias keys survive and neither repeats within a filter.
- Missing glyphs and old profiles: Task 1 checks a disabled synthetic entry and every exact key in both expanded and older catalogs.
- Fixed-bank or private-slot choice, personal filters, and Cancel: Task 3 checks actual picker behavior and unchanged navigation on browsing/cancellation.
- An obsolete structural page must not be interpreted as the same page in Drawing glyphs: Task 2 checks all three predecessor categories, unaffected pages and a fresh-process restore.

## Task 1: Establish the catalog and drawing order

**Files:** `app/big5/character-banks.js`, a dedicated chooser-category module/data file alongside it, and `test/big5/character-banks.test.js`.

- [ ] Produce a native-grid comparison of cross-category line, diagonal and detail candidates using the shipped resources. Compare each stroke against a true box/diagonal neighbor; record exact byte keys, including alternatives of different weights or placements. Get early user feedback on the concrete results before full UI integration.
- [ ] Add tests for `catalog.chooserGroups`: compare the union of every named, non-private-slot category against `catalog.all` minus `catalog.privateSlots` for the full default and previous Ruby profiles. Assert no duplicate byte keys in each category, preserve both exact aliases in a sample category, and prove a mapped disabled fixture remains categorized and disabled. Assert the original three structural sets are subsets of Drawing glyphs; check representative ordering across all five drawing sections and cardinal/diagonal order in Arrows & pointers.
- [ ] Run `node --test test/big5/character-banks.test.js` and confirm the new assertions fail because chooser groups do not exist yet.
- [ ] Implement `chooserGroups` as frozen lists of existing entry records. Use `chooserGroups.drawing` as the source for the new Drawing glyphs fixed bank; retain legacy structural data as needed to test coverage, not as user-facing filters. Build `other` from the complement of named filters by exact byte key; include no `privateSlot` in ordinary categories.
- [ ] Rerun the focused Node test. Confirm no changes to unrelated built-in slot orders.

## Task 2: Restore saved navigation safely

**Files:** `app/big5/bank-preferences.js`, `app/big5/preference-store.js`, `app/big5/bank-navigation.js`, `app/big5-bank-ipc.js`, `test/big5/bank-preferences.test.js`, `test/big5/bank-navigation.test.js`, `test/big5/bank-ipc.test.js`.

- [ ] Add tests for strict version-1 decode and normalized version-2 records. For each old active `blocks`, `lines`, and `triangles` group, assert new `group: "drawing"` with `pages.drawing === 0`; `symbols`, `punctuation`, `ascii` and `all` keep their pages. Verify mixed/unknown keys, invalid page ranges, foreign senders and the existing profile cap still fail. Verify a read does not mutate disk and an authorized write persists the new navigation without disturbing other preferences.
- [ ] Run `node --test test/big5/bank-preferences.test.js test/big5/bank-navigation.test.js test/big5/bank-ipc.test.js`; confirm the new migration assertions fail on the old schema.
- [ ] Implement version 2 for the stored preference record, keeping the outer `group`/`pages` navigation structure. Strictly validate legacy keys before projecting, preserve unaffected pages, and emit canonical version-2 records only on a successful write through the existing transaction. Preserve ownership and all existing error boundaries.
- [ ] Rerun the focused Node navigation and IPC tests.

## Task 3: Wire chooser filters and the shared Drawing glyphs strip

**Files:** `app/big5/character-bank-view.js`, `app/big5/panel.js`, `test/electron/chooser-controls.js`, `test/electron/character-bank-view-tests.js`, `test/electron/unified-picker-tests.js`, `test/electron/character-banks-process-tests.js`, `test/electron/character-selector-process-tests.js`, `docs/development/character-banks.md`.

- [ ] Add chooser checks for the new labels and personal intersection by exact key. Pick glyphs on opposite sides of a 12-slot boundary and assert the visible F-key page follows the chooser order; click or type the selected F-key and verify the exact bytes. Assert choosing alone doesn't type, Escape restores navigation, a fresh process restores a nonzero Drawing glyphs page, and unavailable entries do not type. Preserve Hiragana, favorites, custom assignments and the dedicated private-slot filter. Run the affected harnesses before wiring to see the new behavior fail.
- [ ] Use the chooser projection for grid entries and filter labels; commit `drawing` navigation only when a built-in Drawing glyph is chosen. Drive strip labels, page counts and key input from the same ordered entries. Keep personal filtering in personal order, and route non-Drawing choices to the existing supported bank or All. Update legacy fixtures for retired structural labels without weakening exact-byte or interaction assertions.
- [ ] Document filter order, overlap, fallback, migrated built-in navigation and private-slot behavior. Run `env -u MOEB5_LOCAL_CONFIG npm run test:big5` and `npm run test:big5-banks -- --config .local-corpus/moebius-experiment/default-uao-v1/config.json`. Run the focused production selector check for each of `app/big5/data/private-slots-default-config.json` and `app/big5/data/default-config.json`: `timeout --kill-after=5s 120s bash scripts/headless-run.sh env MOEB5_SELECTOR_CONFIG="$config" node_modules/.bin/electron test/electron/character-selector-process-tests.js`. Retain separate configured/default/desktop evidence; get scoped desktop feedback before marking the backlog item complete.

## Execution notes

- The user authorized working on the existing feature branch. Preserve the
  pre-existing `docs/final-polish.md` edit. No stage, commit or push.
- Task 1: `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/drawing-glyph-grid-probe.js /tmp/opencode/moeb5-drawing-glyph-grid-review.png`
  uses the tracked default pinned fonts. The tested horizontal dashes stop
  short of both cell edges; `＿` provides a bottom-edge stroke, `｜ ∣ ∥` provide
  vertical variants, and `／ ＼` are inset variants of the structural diagonals.
  The probe exposes byte-distinct arrows and circle aliases.
- The named-category test failed first because `chooserGroups` did not exist.
  After adding the category projection, the focused Node suite passed 12/12,
  including complete exact-byte coverage on both full profiles.
- Early visual review precedes activating these categories in the chooser and
  migrating saved bank preferences.

## Verification — 2026-11-24

- The user accepted the visual candidate choices before UI wiring. Drawing
  chooser and strip now show the same sequence; existing Favorites and custom
  slot assignments are unchanged. The old structural bank pages migrate on
  read without rewriting the preferences; a subsequent navigation save writes v2.
- Independent Sol/medium review found three issues. Fixed each with observed
  failing coverage before the correction: blank private slots in personal
  All types, an exact F-key slot outside its former chooser filter, and an
  out-of-range legacy Blocks page.
- Final public core: 1,415 passed, 3 optional skips, 0 failed. Configured
  character-bank matrix: 6/6 stages, including authentic workflows and real
  restart. The default-profile private-slot/curated picker harness and both
  production selector runs (expanded default and earlier Ruby) passed on Xvfb.
  No native desktop acceptance or Windows/macOS test is claimed.
- [x] User accepted the integrated chooser and F1–F12 workflow on 2026-11-24
  after the [shared-order follow-up](2026-11-24-picker-strip-order.md).
