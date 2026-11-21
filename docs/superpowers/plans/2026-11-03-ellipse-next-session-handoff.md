# Next session: Ellipse scoped upper-bar design

Date: 2026-11-03. Repository: `/home/me/repo/moeB5ius`.
Read `AGENTS.md` first, then this handoff. Recheck Git before acting. Preserve
user work; do not stage, commit, amend, push, discard or unstage anything.

## Checkout at handoff

Fresh read-only inspection found branch `p5.1.a`, HEAD
`c451e49d057571832d5bc4388d11f14f6de7a001` (`rectangle ui`), aligned with
`origin/p5.1.a`. Before creating this handoff the checkout was clean:
**no staged changes, no unstaged changes, no untracked files**. This handoff is
the sole new agent-created file from the handoff invocation, left unstaged.

Recent commits:

- `c451e49` — `rectangle ui`
- `bbc97bd` — `/handoff`
- `51ad867` — `line mode top bar`
- `bdafa69` — `new draw bar header`
- `6fbb07b` — `Unify character collections in picker and centre Select/Text bank`
- `eea8530` — `Refine Select/Text toolbar and move bank errors to bottom notifications`

The earlier Rectangle execution record's “unstaged” statements describe its
execution-time state. The user has since committed that work; this inspection
supersedes those checkout descriptions. No agent Git write is inferred/authorized.

## Accepted scope and authorization gates

The user approved Rectangle's bounded design, expressly including removal of its
selected-character sampled-colour/Apply controls, then said **“accepted”** after
implementation, verification and independent review. That closes the current
Rectangle UI slice only. User acceptance is separate from automated verification
and does not prove every suggested native test step or cross-platform/BBS fidelity.

**Agreed next action:** inspect Ellipse's existing flow and present its smallest
bounded chat design for approval. Ellipse is next in the proposed sequence; its
detailed design/implementation has **not** been approved. Do not start code edits
for Ellipse until that design receives scoped approval. In particular, approval
to retire Apply in Select/Text, Line and Rectangle does not authorize retiring
Ellipse's remaining Apply access. Audit it and surface the decision explicitly.

Remaining order: Ellipse, Fill presentation, Eyedropper presentation, UI-pass
closeout, one approved/tested/accepted slice at a time. Do not implement any of
those subsequent slices or deferred functions as part of handoff preparation.

## Preserve accepted outcomes

- Select/Text: centred compact F-key glyph bank/paging; one unified collection
  menu in the picker, no toolbar dropdown; exact byte aliases/unavailable entries
  retained. Bank errors/recovery at bottom; routine navigation saving quiet.
- Draw: compact rendered chooser; Split color uses sidebar LEFT FG/BG and
  independent RIGHT swatches (16 FG / 8 BG). ASCII disables right controls.
  Clicks and drags deliberately **always overwrite**, with whole-character
  integrity/history; protective artist Stamp mode intentionally retired.
- Line: compact shared bar; functional physical-cell Colorize click/drag and
  retained fg./bg. channels; neither channel means no edit. Old selected-unit
  Apply intentionally retired. No split-colour Line control integration yet.
- Rectangle: separate shared-bar view, centred 58px minimum, whole-group narrow
  wrapping; actual renderer-backed exact-byte chooser/Cancel/Manage; functional
  existing physical-cell Colorize/channels, with retained choices/no-channel no-op.
  Sidebar right-click Outline/Filled, active-style indication/tooltip and
  **corner-to-corner** geometry preserved. Upper mode/style dropdowns, full bank
  and sampled selected-unit Apply controls removed deliberately. Independent
  two-half Apply was a retired operation, not equivalent to Rectangle Colorize.
- Ellipse retains its old bar and accepted **centre-out** geometry. Do not replace
  it with Rectangle geometry while migrating presentation.

Half Block, Blink, Replace and Draw Colorize remain pending. Line/Rectangle
Split color and right swatches are disabled/pending. Shared operations and
standalone Colorize remain available. Preserve chooser ownership, modal/selection
guards, immutable capture, drain/epoch/blur/disposal invalidation, queued channel
intent retirement and truthful bottom preview-failure feedback/stale suppression.

## Deferred decisions: not implemented by this session

Confirmed future Line Colorize toggle, for clicks AND drags: Split color OFF
recolours whole characters uniformly using sidebar colours; ON permits independent
sidebar-left/right-swatch colours; respect fg./bg. channels. Current Line and
Rectangle Colorize paint physical cells and can create split colours without that
toggle. Do not silently “fix” those semantics during Ellipse presentation work.

Standalone Colorize retirement remains conditional on working/verified Draw
Colorize/channels, split recolouring and two-half Eyedropper sampling. No removal
now. Later backlog also includes picker appearance/browsing overhaul, measured
Draw performance assessment, and historical palette accuracy research. Current
artwork palette follows the converter Windows XP Console-style baseline; Big5
does not establish DOS/EGA or historical BBS palette authenticity. Do not recolour
artwork as UI polish.

## Essential reading and inspection targets

1. `docs/superpowers/plans/2026-11-03-rectangle-bar-execution.md` — approved design,
   intentional retirement, implementation/evidence and final user acceptance.
2. `docs/superpowers/plans/2026-11-03-line-bar-execution.md` and
   `2026-11-02-draw-bar-execution.md` — retained contracts, lifecycle fixes, acceptance.
3. `docs/superpowers/plans/2026-11-01-upper-bars-design-notes.md` — latest grouping,
   Rectangle/Ellipse section and required closeout items; mockups are not algorithm
   approval. Historical pending statuses are superseded by final acceptance records.
4. `docs/superpowers/plans/2026-11-01-upper-bars-rollout-checklist.md`,
   `2026-10-19-p5-1-ui-refinement-workflow.md`, `2026-10-30-shape-sidebar-execution.md`.
5. `docs/development/ui-style.md`, `docs/final-polish.md`,
   `docs/development/headless-testing.md`.
6. Visual reference:
   `.superpowers/brainstorm/984298-1793567124/content/upper-bars-v51.html`.
   Its obsolete Select/Text toolbar dropdown is superseded by unified picker.
   Original Moebius is read-only at `/home/me/repo/moebius/app/`.

Inspect current `app/big5/{panel,draw-bar-view,toolbox-view,tool-state,input}.js`,
`app/css/big5.css`, `test/electron/ellipses-{tests,harness,process-tests}.js`,
Rectangle's two new process tests and shared chooser/tool/lifecycle fixtures.
Reference arrangement:
`[Half Block | glyph | Blink | Replace] | [Colorize | fg. | bg.] | [Split color | Right: fg. swatch bg. swatch]`.
Pin working versus pending controls and Apply/style cleanup in Ellipse's design.

Follow AGENTS.md further required reading when applicable. Bounded existing-flow
bar work uses a short approved chat design; architectural changes require approved
specification and separate plan. Resolve actual model IDs/variants before dispatch:
settled isolated implementation Luna/medium, mechanical docs Luna/low; complex
shared lifecycle/history/integration Sol/medium upfront, independent Sol review.

## Verification evidence — historical product runs on 2026-11-03

No product tests were rerun by this handoff invocation. Evidence from this session:

- Coordinator **`npm run test:big5-all` completed successfully**: configured core
  **1086/1086**, zero failures/skips, then complete Electron and authentic-workflow
  stages. Existing package-script stage bounds unchanged. Log:
  `/tmp/opencode/rectangle-bar/aggregate-coordinator.log`.
- Public `env -u MOEB5_LOCAL_CONFIG npm run test:big5`: exit 0,
  **1085 passed, one optional resource skip**, zero failures (implementer).
- Implementer's affected matrix **14/14 commands exit 0**: Rectangle bar/preview,
  existing Rectangles interaction/authentic genuine Close/reopen/continued edit/PNG,
  Draw process/preview/split `--draw-controls`, Line process/preview/full Lines,
  Select/Text, Ellipse, standalone Colorize interaction/authentic, notifications.
- Independent Sol/medium review found no concrete correctness/scope/coverage
  findings. Its own commands both exited 0 (7 and 3 PASS groups, not assertions):

  ```sh
  timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/rectangle-bar-process-tests.js
  timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/rectangle-preview-feedback-process-tests.js
  ```

- Rectangle layout measured 58/58/90px at 1200/800/533 effective widths, both
  themes; 150% zoom, real chooser, channels/cancellation and failure/stale-request
  ownership covered. `git diff --check` passed after final documentation updates.
- An earlier implementer aggregate invocation added an accidental combined 120s
  outer cap and exited 124; not product GREEN. All 12 constituent harnesses passed
  separately, and the coordinator's normal aggregate later completed as above.
  Do not raise test timeouts or erase that incomplete invocation.
- Known separate legacy Fill/split/artist-new expectations, Settings Fill border
  and standalone personal/character-bank view failures remain unresolved exclusions.
  Do not describe every repository suite as green.

Exact commands/exits/counts/source/test/config/resource/log hashes are in
`/tmp/opencode/rectangle-bar/final-verification.json` (SHA-256
`5b0f9342d80d8edba35b2f3b74e19aa39ca838ec6cb21462a0e7aef70458fe87`),
`coordinator-final-verification.json`, `matrix.json`, `aggregate-stages.json`,
`resources.json`, and `review-{bar,preview}.log`. These exist now but may disappear
after environment reset. Fresh handoff **identity-only** check matched 437
source/test/config/resource/log hashes, zero mismatches. Not a new product run.
Recheck identities before evidence reuse; rerun affected checks after changes.

## Local prerequisites and limits

Shipped `app/big5/data/default-config.json` semantic profile `c7ae48e7…`;
local `.local-corpus/moebius-experiment/profile-v1/config.json` profile `d56bae3c…`;
auxiliary `profile-p1a-v1/config.json` profile `64b5f8bf…`. Font:
`/usr/share/fonts/truetype/arphic/uming.ttc`, face 0, SHA-256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`.
Pinned runtime: `linux-electron-28.0.0-chrome-120.0.6099.56-software`.
Authentic B5-0012/B5-0021 source paths/hashes are in the ignored intake manifest
and local verification manifests; preserve originals and provenance.

All automated Electron checks must use authenticated isolated Xvfb through
`scripts/headless-run.sh`, never the user's desktop display. Wrapper supplies
profile-v1/unsets inherited display/auth/Electron-as-Node state. Run orchestrators
with Node, direct Electron harnesses with Electron; inspect arguments first.
Do not install packages, acquire assets, bundle fonts or change profiles, palettes,
storage or timeout/assertion/resource rules without authorization. Restricted
artwork/fonts stay local; local availability establishes no redistribution rights.
No new Windows/macOS, optional IME, BBS compatibility/export or release claims.

## First action

Recheck checkout, inspect Ellipse's actual visible controls/geometry and shared-bar
integration points, then present its bounded design and any explicit Apply-retirement
decision for approval. Preserve accepted Draw/Line/Rectangle; do not reimplement
or reaccept them. Acceptance of Rectangle is not approval to implement Ellipse.
