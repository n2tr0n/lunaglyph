# Fresh-session handoff — accepted Draw bar, next UI slice undecided

## First action

Read `AGENTS.md` and this note, then recheck Git status, branch and recent log.
Do not reimplement or ask the user to reaccept Draw. Resolve the next scope:
the original rollout continues with **Line**, but the user most recently raised
removing standalone **Colorize**. Explain the replacement dependency and agree
whether to continue the UI pass or bring that functional work forward. Removal
has **not** been authorized; Draw's Colorize controls are still placeholders.

## Checkout checkpoint

- Repository: `/home/me/repo/moeB5ius`; branch `p5.1.a`.
- Last checked HEAD: `6fbb07b` — `Unify character collections in picker and centre Select/Text bank`.
- Earlier user commits: `eea8530` — Select/Text/bottom bank errors;
  `a700bc9` — coordinated mockup design; `aa1585a` — earlier design notes.
- **Draw implementation, acceptance notes and later backlog additions remain
  unstaged/uncommitted.** Do not assume the user committed them after this note.
- Production delta: `app/big5/{draw-bar-view,panel,character-bank-view}.js` and
  `app/css/big5.css`; `draw-bar-view.js` is new. New Draw/control/preview-failure
  fixtures and migrations of existing Electron fixtures accompany it.
- There is also untracked preview-server bookkeeping at
  `.superpowers/brainstorm/984298-1793567124/state/server-stopped`.
  Do not delete unrelated files or include runtime bookkeeping in a commit blindly.
- User manages commits in VS Code. No staging, commit/amend, push, reset or
  discarding user work without explicit authorization for that Git action.

## Accepted outcomes and decisions

- Compact bottom status bar remains accepted and unchanged.
- Select/Text compact F-key glyph bank/paging and chooser entry cleanup accepted.
  The bank/category dropdown was subsequently **removed from the toolbar** and
  unified with the character picker's script dropdown. Remaining glyphs/paging are
  centred together. All characters is the single catch-all; Other characters is
  retained because it is not redundant. All catalogue byte identities, aliases
  and unavailable-glyph entries remain accessible. Picker aesthetics were deferred.
- Bank-navigation saving is quiet: no transient “Saving personal banks…” toolbar
  row. Personal-bank save failures and Retry/Discard live in persistent bottom
  recovery; transient dismissal/expiry cannot strand an unresolved change.
  Fixed-bank navigation read/write warnings use the bottom transient queue.
- **Draw was explicitly accepted by the user** after delivery. This is scoped
  user-reported acceptance, not detailed desktop receipts or platform validation.
- Draw's compact three-group bar replaces its F-bank/paging and Stamp selector.
  Actual rendered glyph opens the same unified chooser, including Cancel/Manage.
- User explicitly approved **“always overwrite”** for both Draw clicks and drags
  after being told the protective Stamp mode refused occupied cells. Draw now uses
  existing Freehand overwrite, with whole-character integrity and one-gesture Undo.
  Strict `stampEncoded` command/core validation remains; it is not a visible Draw mode.
- Split color's **left half uses sidebar FG/BG**; right swatches remain independent.
  Right palettes use existing two-column/eight-row order, 16 FG / 8 BG. ASCII has no
  right half; Split off is uniform sidebar colour. Preview matches placed pixels.
- Half Block, Blink, Replace and **Draw-specific Colorize/fg./bg. integration are
  disabled pending controls**, marked with short yellow underlines/tooltips.
  Standalone Colorize still works. No new split recolouring or two-half sampling.
- Draw preview failures now have a distinct crossed failure marker, explanatory
  tooltip/accessibility state and bottom warning; stale/retired failures cannot
  report ghost warnings or change the brush. No-fit feedback visibility coverage
  was retained after independent review correction.

## Verification — historical runs, identities rechecked for this handoff

Authoritative detail: `2026-11-02-draw-bar-execution.md` beside this note.
Local logs/manifests remain in `/tmp/opencode/draw-bar/` at this checkpoint;
temporary evidence can disappear after environment/server resets.

- Corrected source: `npm run test:big5-all` exited 0; configured core **1086/1086**
  plus complete Electron and authentic-workflow stages (`aggregate-final.log`).
- Four independent coordinator focused checks exited 0: preview-failure lifecycle,
  Draw production, gated split controls, and authentic split workflows
  (`corrected-focused-results.json`, `preview-final.log`,
  `draw-final-coordinator.log`, `controls-final-coordinator.log`,
  `split-authentic-final-coordinator.log`). Authentic checks include exact state,
  Undo/Redo, genuine Close/reopen, continued editing, PNG and preserved originals.
- Layout: centred at 1200/800/533px, heights **58/58/90px**, both themes and 150% zoom.
- Public core before the review correction: **1085 pass / one existing optional
  skip / zero failures** (`public-coordinator.log`). Final configured core above
  is fresh for corrected production; do not claim the public run was later.
- Nine additional coordinator checks passed: Lines, Rectangles, Ellipses,
  Colorize interaction/authentic, artist ordinary/split/comparison, notifications
  (`affected-results.json`). Those ran alongside review correction and are marked
  intermediate, not blanket final-state proof for every subsystem.
- Independent Sol review and scoped correction review resolved both findings.
  Reviewer did not independently rerun the full suite; coordinator verification
  is separate. TDD RED/focused GREEN and initial invocation/fixture errors are
  disclosed in `verification.json` and `review-verification.json`.
- `final-verification.json` records final source/test/resource/log identities.
  At handoff, the files in that snapshot still match except the Draw execution
  document, subsequently updated only to record user acceptance. Later backlog
  additions and this new handoff are documentation, not new product test runs.
- **No product tests were rerun just to write this handoff.** Recheck affected
  source/test/config/resource identity before relying on older evidence.

Known separate exclusions remain: legacy BG-only Fill expectations in Fill,
split-drawing interaction (`0 !== 4`) and artist-new; Settings Fill swatch-border
expectation; standalone personal-bank-view brush-selection assertion. Do not
weaken them or call every test green. The accepted Fill feature is not reopened
by a toolbar task. See earlier execution/handoff evidence for baseline reproduction.

## Remaining work and deferred scope

- Original next UI bar: **Line**, then Rectangle, Ellipse, Fill presentation,
  Eyedropper presentation and UI-pass closeout. Work one scoped bar at a time,
  with short approved design, tests/review and user acceptance between bars.
- Preserve existing shape character/Colorize algorithms and Rectangle corner /
  Ellipse centre-out geometry and sidebar right-click style switching.
- UI-pass closeout still includes Move/Copy retaining the previous tool bar
  without placement buttons, compact bank-free Eyedropper, hexadecimal Code
  readouts without `0x`, and final consistency review. Historical unchecked
  checklists are not proof an already delivered item needs reimplementation.
- **Standalone Colorize retirement:** currently scheduled after working Draw
  Colorize/channels, split recolouring and two-half Eyedropper sampling. User
  asked whether to remove it next; response explained current feature loss and
  offered reprioritizing replacement work. No choice/implementation approval
  followed. Do not delete it or implement the replacements without scoped approval.
- Newly recorded in `docs/final-polish.md`, explicitly **after the current UI pass**:
  1. Separate character-picker layout/appearance/browsing overhaul.
  2. Draw performance assessment: user says Draw feels slow. Profile responsiveness,
     stroke processing and rendering before proposing optimizations.
- Historical colour-accuracy pass is also later P5. Current palette intentionally
  matches the converter/Windows XP Console-style baseline, not Moebius DOS/EGA.
  Big5 encoding does not define RGB shades; PTT/PCMan palette authenticity is not
  established. Do not silently swap palettes during UI work.
- Faithful BBS ANSI export, optional IME, Windows/macOS validation and publication
  remain separate; no milestone or this acceptance authorizes release.

## Essential references and local resources

- `docs/superpowers/plans/2026-11-02-draw-bar-execution.md` — scope, overwrite
  approval, tests, review corrections and user acceptance.
- `docs/superpowers/plans/2026-11-01-upper-bars-{design-notes,rollout-checklist}.md`
  and `docs/development/ui-style.md` — agreed bar contract and remaining slices.
- `docs/final-polish.md` — later tasks and Colorize retirement dependencies.
- `docs/superpowers/plans/2026-10-19-p5-1-ui-refinement-workflow.md` and
  `docs/architecture/project-spec.md`; before architectural work also follow
  AGENTS.md's required reading. Do not replay completed research/intakes.
- Mockup: `.superpowers/brainstorm/984298-1793567124/content/upper-bars-v51.html`.
  Its Select/Text dropdown predates the unified-picker change; production decision
  notes supersede that portion. Draw remains the visual reference, not feature proof.
- Upstream read-only aesthetic reference: `/home/me/repo/moebius/app/`.
- Resources: `.local-corpus/moebius-experiment/profile-v1/config.json` and
  `app/big5/data/default-config.json`, local pinned UMing. Their semantic profile
  fingerprints begin `d56bae3c…` and `c7ae48e7…`; font hash begins `fe952e55…`.
  Originals/fonts stay local; do not acquire or bundle assets without rights review.
- Automated Electron: isolated authenticated Xvfb using
  `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/NAME.js`.
  Wrapper defaults to local profile-v1/software rendering; Draw process fixture
  explicitly uses shipped config. Never test on the user's desktop display.
- Preview server is opt-in, local and idle-times out after four hours. Do not
  assume a previously shared link is live. Saved content survives. Read runtime
  connection settings from `.superpowers/brainstorm/.last-port`, `.last-token`
  and session state; do not copy its access key into handoff documentation.

## Collaboration preferences

User prefers low ceremony and short prompts; “handoff” means write this repository
note plus a short fresh-session prompt. They asked about `/handoff`, but no custom
slash command was created or authorized. Do not mistake this handoff request for
permission to edit global OpenCode configuration.

Follow project delegation preferences: latest available Luna with explicit effort
for small settled work; Sol for design, coupled integration/trust boundaries and
independent review. Resolve available model IDs/variants before dispatch. Keep
briefs scoped and continue approved execution unless genuinely blocked. Leave all
changes unstaged for user review; do not assume commits or change release scope.
