# Fresh-session handoff — Copy/Cut to new favorite

## Start here

Work in `/home/me/repo/moeB5ius`. Read `AGENTS.md`, this handoff, and the relevant
sections of `docs/final-polish.md` and the [layout and wording execution
record](2026-11-18-favorites-layout-wording.md). Recheck Git status, branch and log.
At handoff: `p5.1.a` at `421701b` (user commit, “character picker second pass -
refinement”). Unstaged follow-ups touched `app/big5/character-bank-view.js`,
`app/big5/panel.js`, `test/electron/character-selector-process-tests.js`,
`test/electron/personal-bank-interaction-tests.js`, and the layout execution
record. Preserve all existing work. Do not stage, commit, push or switch branches.

## User-confirmed outcomes and next scope

- The user liked the revised selector/manager layout, requested **Set active row**
  in ordinary browsing (assignment still says **Assign to slot**), and then
  said “looks good” after the routine favorite saving banner was silenced.
  The latter is scoped feedback, not a new per-case desktop or platform test.
- Next: **Copy to new favorite** and **Cut to new favorite** in Favorites manager.
  Both use exactly the first twelve positions, F1–F12, as-is. No number selector
  or item selection. The only input is the name. Empty positions stay empty;
  retain unavailable entries' exact bytes in their positions without making
  them selectable for drawing. Never skip a position, substitute a glyph,
  or pull in #13 to fill a gap. Existing Favorites is a dense ordered list,
  so a short or empty list supplies empty trailing positions.
- **Copy** leaves the source entirely unchanged. **Cut** removes just the
  transferred entries only after the save is confirmed. Remaining entries
  shift forward in order (old #13 becomes #1). Cancel or a confirmed save
  failure must not change either collection; for an uncertain acknowledgement,
  reconcile the same request without risking duplicates or a second cut.
- UI terms: **Favorites manager**, **Copy to new favorite**, **Cut to new
  favorite**. No ellipses, no Paste. The approved naming/placement came from
  browser mockup v8; the mockup was temporary and its count prompt and fake
  data are not requirements. The written rules above supersede them.
- Kana paging (Katakana blank page and Hiragana toolbar count) is a later
  pass. No unrelated layout, fonts, curated sets, artwork or Git actions.

## Integration starting point

The agreed direction is one atomic preference mutation, not a chain of create,
assign and remove operations. Existing `app/big5/personal-banks.js` defines
exact-byte state and operation validation, `app/big5/personal-bank-client.js`
handles optimistic publications/retry, `app/big5-personal-bank-ipc.js` handles
authorization and request deduplication, and `app/big5/preference-store.js`
checks revisions and owns durable writes. The manager presents the actions.
Inspect these before designing. In particular, existing optimistic publication
must not make a pending Cut look committed; protect the captured source
positions across peer edits and retry, and preserve real recovery controls.
Retaining an already-stored unavailable identity in a transfer must not weaken
ordinary assignment or drawing validation. No new storage format is implied.

Write the reviewed design and separate implementation plan before coding for this
cross-layer change. The user approved the behavior above, not a specific API.
Sol owns the transaction, identity and recovery design and integration review;
delegate only settled isolated implementation according to `AGENTS.md`.

## Verification context

Previous layout: eight focused Xvfb checks on both profiles and direct
`npm run test:big5-all` passed (1,395 configured core passes; all aggregate groups
passed). Independent layout review closed after focused corrections. The wording
follow-up passed both native selector checks. Quiet-toggle follow-up passed
both production interaction runs with durable add/remove and real save failure
recovery. Full aggregate was for the layout state, not a fresh final run for the
two follow-ups. Logs: `/tmp/opencode/favorites-layout/` and
`/tmp/opencode/favorites-flash-{profile-v1,default-config}.log`.

Use the tracked `scripts/headless-run.sh` wrapper for focused Electron runs,
sequentially on isolated Xvfb, with the existing local and shipped resource
configs. Run `npm run test:big5-all` directly. New coverage should distinguish
exact bytes, sparse/trailing slots, #13 staying out, Copy vs Cut, peer changes,
known write failure, lost acknowledgement/retry, restart persistence, and no
artwork/history effects. No transfer implementation or tests exist yet.
