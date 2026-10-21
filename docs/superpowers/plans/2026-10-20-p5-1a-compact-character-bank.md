# P5.1.A — compact functional character bank

## Approved slice

The user selected the lower, functional character bank first and approved this
bounded presentation change in chat on 2026-10-20:

- Compact inline `F1 [glyph] … F12 [glyph] ‹number›`, with subdued clickable
  F-key labels before each glyph and original-Moebius-style bank navigation
  immediately to the right.
- Mostly borderless 22×22px black glyph boxes: native 20×20px two-cell glyphs
  with 1px black padding; native 10×20px one-cell glyphs centered in the same
  boxes, with a tight pale cyan outline around the one-cell canvas.
- Keep the upper standalone glyph row unchanged for later discussion. Keep
  category/chooser functionality, exact-byte placement, F-key bindings and
  editing behavior unchanged. This approval authorizes no other bank or slice.

No new assets, font choices, storage changes or architecture decisions are
introduced. Existing tracked Moebius arrow assets are reused. The palette and
fixed-cell artwork rendering are unchanged; only bank controls are restyled.

## Implementation and review

- `app/big5/character-bank-view.js`: label/glyph DOM order and adjacent bank
  navigation; preserve disabled/modal states after moving the navigation.
  The blank Space preview keeps its accessible name and byte tooltip.
- `app/css/big5.css`: compact inline presentation, native glyph sizes and
  one-cell outline, scoped away from chooser-grid/personal-manager previews.
  Overflow remains scrollable within the existing top panel.
- `test/electron/character-bank-view-tests.js`: runtime geometry under the
  actual document/toolbar/panel styles, alongside existing behavior checks.

Luna/medium implemented the initial delta; coordinator Sol corrected layout and
test gaps. Independent Sol/low read-only review found no blocking issues.
Desktop inspection remains necessary for visual appearance and focus visibility.

## Verification configuration

All Electron checks use `scripts/headless-run.sh`: authenticated isolated Xvfb,
1280×1024×24, TCP disabled, inherited display/authentication cleared, and the
harness's pinned software-rendering runtime. No desktop display is used.

The focused bank matrix requires explicit
`.local-corpus/moebius-experiment/default-uao-v1/config.json`, with profile
`converter-ruby-uao-v1`, semantic mapping fingerprint
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`, font hash
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, face 0,
and 10×20 artwork cells. The wrapper's mandatory original `profile-v1` config
remains unchanged and is used by the aggregate regression matrix.

Local full logs: `.superpowers/sdd/2026-10-20-p5-1a-bank/` (ignored).

- RED: `red.log` records the missing label-first order before implementation.
  `review-red.log` records the incorrectly stacked F-label geometry before the
  coordinator's layout correction.
- The first focused command omitted `--config` and used the wrapper's small
  original profile. After reaching the existing script-filter test it failed
  because that profile does not contain `十`. This is a wrong-resource invocation,
  not product evidence; no repertoire assertions were weakened.
- `npm run test:big5-banks -- --config .local-corpus/moebius-experiment/default-uao-v1/config.json`
  exited 0: all six sequential stages passed (renderer, view, trusted input,
  persistence, six authentic original/UAO workflows, actual process restart).
  The runner wraps each stage with
  `timeout --kill-after=5s 120s bash scripts/headless-run.sh …`.
  Log: `banks-matrix.log`.
- `npm run test:big5` exited 0: 924 pass, one optional configured-resource skip,
  zero failures, 925 total. Log: `public-core.log`.
- Broader configured regressions and final focused layout checks remain in
  progress; their final results will be recorded here.

## Desktop feedback and acceptance

**Early desktop feedback: pending. Final user acceptance: pending.** Design
approval is not visual acceptance, and automated Xvfb checks do not establish
native desktop or Windows/macOS readiness.

Ask the user to inspect the compact row, native-size double/single-cell examples,
tight pale outline, F-label/chooser interaction and bank navigation during normal
desktop launch. Keep this slice open for that feedback. Let the user choose the
next bank; do not remove the upper row or implement another backlog item.

Git work remains unstaged. No staging, commit, push or publication is authorized.
