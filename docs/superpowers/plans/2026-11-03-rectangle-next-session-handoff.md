# Next session: Rectangle upper bar

Date: 2026-11-03. Work in `/home/me/repo/moeB5ius`.
Read `AGENTS.md` first, then this handoff. Recheck Git status, branch, HEAD and
recent commits before acting. Preserve user work. The user owns commits: do not
stage, commit, amend, push, discard or unstage changes without specific permission.

## Current checkout and authorization

At handoff creation, branch `p5.1.a`, HEAD
`bbc97bd10eeb355225e7775ceb89d6543a494240` (`/handoff`). Working tree was clean:
no staged or unstaged changes. This new handoff is the only agent-created change
from this invocation and is left unstaged. Recent commits:

- `bbc97bd` — `/handoff`
- `51ad867` — `line mode top bar`
- `bdafa69` — `new draw bar header`
- `6fbb07b` — `Unify character collections in picker and centre Select/Text bank`
- `eea8530` — `Refine Select/Text toolbar and move bank errors to bottom notifications`

Earlier conversation references to uncommitted Draw/Line work are superseded by
this fresh inspection. Do not infer any future commit or branch operation.

The user selected **Rectangle next**, in a new session, after accepting Line.
Start with current-flow inspection and a short bounded chat design for Rectangle
alone; obtain scoped approval before implementation. No detailed Rectangle
integration brief has been approved. Do not start another tool or deferred feature.

## Accepted outcomes — preserve, do not reimplement/reaccept

- Select/Text: compact centred F-key glyph bank and paging. One unified collection
  menu inside the picker, no toolbar dropdown. Drawing/script/personal collections,
  All characters and Other characters preserve exact byte aliases and unavailable
  entries. Bank errors/recovery live at the bottom; routine navigation saving is quiet.
- Draw explicitly accepted: compact rendered glyph chooser; Split color uses sidebar
  LEFT FG/BG and independent RIGHT swatches. ASCII disables right controls; right
  palettes permit 16 FG / 8 BG. Clicks and drags **always overwrite**, intentionally
  retiring protective artist Stamp mode. Keep whole-character integrity and history.
- Line explicitly accepted (“line accepted i gues”): compact centred shared bar,
  rendered chooser, functional Colorize and fg./bg. channels. Click without moving
  paints one physical cell; dragging paints the existing line path. Channels persist
  across mode toggles; no channels means no edit. User explicitly approved removing
  old selected-unit Apply controls from Line. Shared operations and other tools remain.
- Half Block, Blink, Replace and Draw Colorize remain pending. Line Split color/right
  controls remain disabled/pending. Standalone Colorize still works and must remain.

Acceptance is user-reported scoped UI acceptance, not evidence of every native test
step, Windows/macOS support or historical BBS fidelity. Some older document sections
still say acceptance pending; the final acceptance sections and this handoff supersede
those historical statuses. Local verification manifests also predate user acceptance.

## Important future Colorize decision — not implemented

User observed current physical-cell Line Colorize can create split colours without
the yellow deferred Split color button governing it. Confirmed intended follow-up,
for clicks AND dragged lines: Split color **OFF** recolours whole characters
uniformly using sidebar colours; **ON** permits independent left/right colours via
sidebar-left and right swatches. Respect fg./bg. channels. This future contract is
recorded in `docs/final-polish.md` and the Line record; do not claim it works now or
silently implement it in Rectangle presentation work.

Standalone Colorize retirement remains conditional on implemented/verified Draw
Colorize/channels, split recolouring and two-half Eyedropper sampling. Removal was
discussed but not authorized now. Preserve shared painting and shape Colorize routes.

## Rectangle direction and inspection targets

Reference layout: `[Half Block | glyph | Blink | Replace] | [Colorize | fg. | bg.] |
[Split color | Right: fg. swatch bg. swatch]`, centred 58px minimum with group
wrapping at narrow widths. The mockup's appearance is not proof or approval of new
algorithms. Preserve Rectangle's existing character/Colorize behaviour and sidebar
right-click Outline/Filled switching, active-style indication, tooltip and corner
geometry. Proposed cleanup removes redundant upper-bar style toggles; pin exact
functional/pending controls in the scoped design first.

Inspect `app/big5/{panel,draw-bar-view,toolbox-view,tool-state,input}.js`,
`app/css/big5.css` and `test/electron/rectangles-{tests,harness,process-tests}.js`.
Line now reuses a configurable Draw presentation with a separate view. Preserve
chooser ownership, modal/selection guards, queued control invalidation, preview
failure feedback and stale-request/disposal suppression when reusing it.
Audit Rectangle's old selected-unit Apply controls before removing them: Line's
explicit retirement approval is not automatic authorization for Rectangle.

Remaining order: Rectangle, Ellipse, Fill presentation, Eyedropper presentation,
then UI-pass closeout, one approved/tested/accepted bar at a time. Later backlog:
picker appearance/layout/browsing overhaul; Draw feels slow—profile before optimizing;
historical colour accuracy. Current colours match converter Windows XP Console-style
baseline, not DOS/EGA shades; Big5 encoding does not establish palette authenticity.
Do not recolour artwork as UI polish.

## Essential references

1. `docs/superpowers/plans/2026-11-03-line-bar-execution.md` — actual Line design,
   removed-Apply decision, lifecycle fix, verification, future toggle and acceptance.
2. `docs/superpowers/plans/2026-11-02-draw-bar-execution.md` — accepted Draw contracts.
3. `docs/superpowers/plans/2026-11-01-upper-bars-design-notes.md` — especially latest
   grouping and Rectangle/Ellipse sections; historical pending statuses need context.
4. `docs/superpowers/plans/2026-11-01-upper-bars-rollout-checklist.md` — per-slice gates,
   source/test map and required closeout items, not blanket implementation approval.
5. `docs/development/ui-style.md`, `docs/final-polish.md`.
6. `.superpowers/brainstorm/984298-1793567124/content/upper-bars-v51.html` — visual
   reference; obsolete Select/Text dropdown superseded by unified-picker decision.
7. Read-only original Moebius reference: `/home/me/repo/moebius/app/`.

Follow AGENTS.md's further required reading when applicable. Architectural work
requires the living specification/research and separate approved artifacts; a bounded
existing-flow bar slice uses the short chat design, not repetitive spec ceremony.
Follow delegation rules: resolve actual model IDs/variants; settled isolated work
Luna/medium, mechanical docs Luna/low; complex shared lifecycle/history/integration
Sol/medium upfront, independent Sol review for meaningful changes. No blind retries.

## Verification evidence and resources

Historical product verification in this session on 2026-11-03, not newly rerun by
the handoff command:

- Coordinator `npm run test:big5-all`: exit 0, configured core **1086/1086**, zero
  failures/skips, followed by complete Electron/authentic-workflow stages.
- Public `env -u MOEB5_LOCAL_CONFIG npm run test:big5`: implementer exit 0,
  **1085 passed, one optional resource skip**, zero failures.
- Coordinator focused commands, both exit 0:
  `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/line-bar-process-tests.js`
  and the same invocation with `test/electron/line-preview-feedback-process-tests.js`.
  They cover 1200/800/533px, both themes, 58/58/90px heights, zoom, real chooser,
  click/drag channels, cancellation/isolation, bottom preview errors and lifecycle.
- Implementer 12-command affected matrix passed: full Lines interaction/authentic
  save/Close/reopen/PNG, Draw process/preview/split-controls, Select/Text, Rectangles,
  Ellipses, standalone Colorize interaction/authentic and notifications. Exact commands
  are in `/tmp/opencode/line-bar/final-verification.json`.
- Independent Sol/medium review: no findings; own Line bar and preview/channel checks
  exited 0. No product test assertions were weakened. Product code unchanged afterward.
- Known separate legacy Fill/split-drawing/artist-new expectations, Settings Fill
  swatch-border and standalone personal-bank-view coverage failures remain unresolved.
  Standalone character-bank `--view` also failed its 480px scroll assertion; reproduced
  with baseline `bdafa69` CSS, left unchanged. Do not describe every suite as green.

Logs/manifests: `/tmp/opencode/line-bar/{final-verification,coordinator-final-verification}.json`,
`aggregate-coordinator.log`, `line-coordinator.log`, `preview-coordinator.log`.
At handoff time a fresh **identity-only** check matched 204 source/test/config/resource
and coordinator-log hashes, zero mismatches. This is not a new product test run.
Logs currently exist but may disappear after environment reset. Recheck identities
before reusing evidence and rerun affected checks after changes.

Existing resources validated previously and present at handoff:
- Shipped `app/big5/data/default-config.json`, semantic profile `c7ae48e7…`.
- `.local-corpus/moebius-experiment/profile-v1/config.json`, semantic profile `d56bae3c…`.
- Auxiliary `.local-corpus/moebius-experiment/profile-p1a-v1/config.json`.
- Font `/usr/share/fonts/truetype/arphic/uming.ttc`, SHA-256 `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, face 0.
- Authentic B5-0012/B5-0021 raw files remain in ignored intake; exact paths/hashes
  are in local manifests. Runtime `linux-electron-28.0.0-chrome-120.0.6099.56-software`.

All automated Electron checks MUST use `scripts/headless-run.sh` on isolated
authenticated Xvfb, never the user's desktop. Wrapper supplies local profile-v1 and
unsets inherited display/auth/Electron-as-Node state; retain software runtime. Run
process orchestrators with Node, direct Electron harnesses with Electron; inspect
arguments first. No timeout increases/assertion weakening. No system package installs,
palette/profile/storage changes, new asset acquisition or font bundling without approval.
Restricted artwork/assets remain local; no redistribution rights inferred. No new
Windows/macOS, IME, BBS fidelity or release claims.

## Handoff command

Project-local `.opencode/commands/handoff.md` was added, then appears in the user's
`bbc97bd` commit. `/handoff` uses current context; arguments are optional. It saves
one detailed handoff, displays only a short summary/path and a brief next-session
starter, not the full file. This invocation successfully reached the current session.

## First action

Recheck Git, read the scoped references, inspect Rectangle's existing flow and
present its smallest production design for approval. Do not reaccept Line or Draw,
implement the future Colorize split toggle, or remove standalone Colorize. Continue
approved work through verification/review, then request Rectangle-only acceptance.
