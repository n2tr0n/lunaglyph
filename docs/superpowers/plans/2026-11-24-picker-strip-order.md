# Picker and F-key Strip Order Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans or superpowers:subagent-driven-development. Leave changes unstaged.

**Goal:** Choosing a glyph from any built-in picker category takes F1–F12 to the matching twelve entries of that same list.

**Architecture:** Give the picker, strip and keyboard one ordered source per built-in Type. Keep browsing separate from the committed strip source, and migrate older saved navigation without reinterpreting old page numbers.

**Tech Stack:** CommonJS, Node test runner, Electron/Xvfb.

**Spec:** Follow-up to the [curated drawing design](../specs/2026-11-23-curated-drawing-categories-design.md). The user selected shared order for all built-in categories, superseding the original Drawing-only scope.

## Global constraints

- Preserve exact Big5 keys, disabled positions, existing chooser category membership and order, personal assignments, and artwork.
- The chooser displays 96 entries per page; the strip displays 12. For zero-based category index `i`, choose strip page `floor(i / 12)` and slot `i % 12`. Choosing does not type. Cancel does not save.
- All types shares the ordinary list; blank private-use slots use their dedicated list. Both special filters remain conditional on the active profile. A saved special source unavailable in the current rendering policy should open All types without changing preferences on read.

## Task 1: One source for browsing and typing

- [ ] In `test/electron/private-slots-harness.js`, reproduce the reported case using the expanded profile: select Decorative symbols tile `91f3` (`♂`), assert the strip uses the first 12 Decorative symbols keys and F1 owns `91f3`. Extend to every named filter with an available glyph, both special lists, and the second 12-entry row; retain cancellation, alias, missing-glyph, and personal-bank checks. Watch the Decorative assertion fail on the existing All-bank fallback.
- [ ] In `app/big5/character-banks.js` and `app/big5/character-bank-view.js`, use a single built-in bank lookup for chooser grids, strip rendering, initial F-label focus, and exact-key placement. In `app/big5/panel.js`, compute page bounds with that same lookup. Keep personal collection/assignment behavior separate. Remove the legacy Symbols/Punctuation/All routing fallbacks and the now-redundant special Hiragana strip routing while retaining Hiragana’s exact order.

## Task 2: Saved navigation and regression checks

- [ ] Add Node migration tests in `test/big5/bank-preferences.test.js` for both saved versions; assert invalid records are rejected, unchanged Drawing/ASCII pages survive, and v3 writes remain atomic and profile-scoped. Verify actual Electron restart on a nonzero Decorative symbols page (or another new multi-page category if Decorative has no second available page in the fixture).
- [ ] In `app/big5/bank-preferences.js` and `app/big5/preference-store.js`, add v3, preserving Drawing/ASCII pages. Legacy Symbols opens Decorative symbols page 1; legacy Punctuation and All open their new lists on page 1 because positions may have changed. V1 structural sources open Drawing glyphs page 1. Backfill new pages at zero; preserve strict record validation and no writes on read. Do not migrate Favorites or custom-bank records.
- [ ] Run `env -u MOEB5_LOCAL_CONFIG npm run test:big5`, `npm run test:big5-banks -- --config .local-corpus/moebius-experiment/default-uao-v1/config.json`, and `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/private-slots-harness.js`. Run the production selector against the expanded and earlier default profiles. Document the picker/strip behavior in `docs/development/character-banks.md`.

## Execution record

- The user's exact `91f3` → F5 case failed the new F1 regression on the old
  fallback, then passed with shared ordering. The expanded-profile harness
  verifies the actual strip keys for all 15 selectable Types.
- Independent Sol/medium review exposed three edge cases. Added failing
  coverage and fixed the page readout after a Type switch, the All page bound
  when the same mapping gains a dedicated private-slot list, and cancellation
  after late navigation restore. Saved page numbers are still positional, not
  saved glyph identities, when switching rendering policies.
- Public core: 1,418 passed, 3 optional skips, 0 failed. Configured bank matrix:
  6/6 including actual Decorative page 2 restart. Isolated input rerun and
  sequential matrix passed after a concurrent run failed the input selection
  assertion. Production selector passed on expanded and older profiles.
- Personal-bank interaction passed on the older Ruby default. The expanded
  run passed exact-key personal input after updating fixture indexing, then
  stopped at a transfer fixture whose explicit unavailable `8264` assumption
  only applies without private-slot rendering. The expanded dedicated harness
  verifies slot categorization and existing Favorite key placement.
- The user accepted the delivered picker/strip and Favorites manager follow-up
  on 2026-11-24 (“features look great”). This is scoped desktop feedback, separate
  from the automated evidence; no per-test desktop or platform claim is inferred.
