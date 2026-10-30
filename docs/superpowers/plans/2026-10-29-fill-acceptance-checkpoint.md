# Fill acceptance sheet — execution checkpoint

User approved working on the proposed isolated-panel sheet plus separate legend.
Bounded test-fixture work only: no Fill/product behavior changes, new dependencies,
third-party assets, Git writes or publication. Earlier unstaged hidden-glyph changes
were preserved, not reimplemented or reverted.

## Deliverable

- Reproducible pure builder: `test/support/fill-acceptance.js`.
- Complete authored-state oracle: `test/support/assert-fill-acceptance.js`.
- Node tests: `test/big5/fill-acceptance.test.js`.
- Production pointer/lifecycle slice: `test/electron/fill-acceptance-tests.js`,
  opt-in `MOEB5_FILL_ACCEPTANCE=1` branch in existing `fill-harness.js`.
- Artist legend/checklist: [Fill acceptance sheet](../../development/fill-acceptance.md).
- Generated local file:
  `.superpowers/sdd/2026-10-29-fill-acceptance/ready/fill-acceptance.mb5`.
  Its PNG preview and cases JSON are alongside it. Generated outputs do not embed
  the font, overwrite earlier artifacts or modify the original user demo2.

The 80×80-cell sheet has20 isolated cases, A01–A18 in paired framed panels and
A19/A20 at actual canvas edges. Labels are protected borders, not accidental
background participants. Normal destination1 is **normal red**, bright10 is green.
Expected complete edits, skipped cells and protected content are authored without
calling Fill, its graph, geometry masks or pairing DP. All14 partials have separate
foreground click targets as well as background tests. The first few cases make
single-space/odd-space bright limitations explicit rather than presenting them
as successful uniform fills. No claim covers all possible edge cases.

## Verification and review

Evidence root: `.superpowers/sdd/2026-10-29-fill-acceptance/`.

- Initial RED:2 missing-builder failures; initial GREEN42/42.
- Foreground target extension RED:1 missing-metadata failure; GREEN44/44.
- Independent scoped Sol/medium review (`openai/gpt-6.1-sol#medium`,
  `ses_e752fc850fferimM08ofMWwpTt`) found an Important incomplete-outcome oracle
  and Minor confusing column-parity labels. Fixed both: a regression first failed
  because two sampled changes passed as a complete fill; expected full documents
  now reject partial fills and any unlisted cell/label corruption. Added explicit
  authored masks/pair starts, not planner-derived expected output. Labels now use
  1-based columns48/even and7/odd. No second reviewer wave or product changes.
- Documentation batch used explicit latest Luna/low
  (`openai/gpt-6-luna#low`, `ses_e7534643cffe8QfkcFS88wMCOm`); Sol corrected seed,
  normal-colour naming and Undo/Redo instructions against the actual fixture.
- An intermediate concurrent Electron run observed an unchanged state after a
  dispatched test click; input timing was suspected, not independently proven.
  The harness now uses the existing two-frame/input-idle
  fence for each down/up and targets an integer inside the desired native pixel,
  avoiding last-pixel rounding into the next cell. Assertions/timeouts unchanged.
- Final `oracle-green.log`:45/45, zero skips/failures,6.479s.
- Final `public-ready.log`:1064 passed/one existing optional skip/zero failures
  (1065tests),44.974s.
- Final `electron-ready.log`: exit0,26 trusted primary/foreground pointer checks,
  complete document/pixel/context protection, exact Undo/Redo, genuine save/reopen,
  PNG equality and continued editing. Original generated sheet bytes unchanged.

Exact headless invocation:

```bash
MOEB5_FILL_ACCEPTANCE=1 MOEB5_FILL_ARTIFACTS=.superpowers/sdd/2026-10-29-fill-acceptance/ready timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js --config app/big5/data/default-config.json
```

Authenticated isolated Xvfb, software Electron28/Chrome120, native10×20 cells,
profile`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`,
font`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`.
Every regeneration requires a fresh directory; the command above is the completed
run, not an instruction to overwrite its now-existing outputs.

## Next action

User opens the pristine `.mb5`, starts A01–A04 using the legend, and checks each
normal/bright outcome with Undo → Redo → Undo. Manual interaction/artist acceptance
remains pending. The sheet does not complete unfinished Fill controls, migrate
older BG-only/authentic test fixtures, prove BBS behavior, establish Windows/macOS
support or authorize release. Keep all changes unstaged for user review.
