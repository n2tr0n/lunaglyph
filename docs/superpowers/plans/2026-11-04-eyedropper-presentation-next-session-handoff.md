# Next session: Eyedropper presentation design

Prepared 2026-11-04 in the existing conversation. Repository:
`/home/me/repo/moeB5ius`. Read `AGENTS.md` first. This note records state and
authorization; it is not approval to implement Eyedropper.

## Next action and approval gate

The user explicitly **accepted** the scoped Fill presentation after verification
and review. Do not seek repeat acceptance or reimplement Fill. The next identified
rollout slice is **Eyedropper presentation**, followed by a separately gated
UI-pass closeout. No detailed Eyedropper design or implementation was approved.

Inspect the actual Eyedropper presentation, sampling/state ownership and tests;
audit any working controls/access that the proposed compact bar would remove.
Present the smallest bounded chat design and exact proposed tests, then **wait
for scoped approval before product edits**. Intended direction: compact bank-free
Code/glyph/Foreground/Background readout, prefix-free exact encoded hexadecimal,
matching label/value typography, square wells and native fixed-cell glyphs.
Determine which samples actually exist before choosing hover/click/readout wiring;
do not assume Fill's hover mechanism is already available to Eyedropper.

Two-half Eyedropper sampling/readout expansion is later functional work, not this
presentation slice. Never invent second-half sample data to match the mockup.
Likewise, split-colour Colorize and retirement of standalone Colorize remain
separate future work; preserve current shared painting and shape behavior.

The last user message also asks whether `/handoff` can be shorter/more efficient
without losing safeguards. The coordinator proposed removing repetition and
using reference-first handoffs; **no replacement command text was approved or
installed**, and no OpenCode configuration was changed. This workflow discussion
does not authorize Eyedropper implementation. Finish any requested command-text
discussion without confusing it with product approval.

## Fresh checkout inspection

- Branch `p5.1.a`, status aligned with `origin/p5.1.a`.
- HEAD `f1a07a1bf9a3b2aea8c415931e3a95d671a63a13` (`planning`).
- Recent commits: `f1a07a1 planning`, `dc1c199 ellipse`, `856b3af planning`,
  `c451e49 rectangle ui`, `bbc97bd /handoff`, `51ad867 line mode top bar`,
  `bdafa69 new draw bar header`.
- **Staged:** none (`git diff --cached --name-status` empty).
- **Unstaged tracked:** `app/big5/panel.js`, `app/css/big5.css`,
  `docs/development/ui-style.md`, `test/electron/fill-harness.js`,
  `test/electron/fill-tests.js` are accepted Fill work. Also preserve the unrelated
  pre-existing `.superpowers/brainstorm/984298-1793567124/state/server-stopped`.
- **Untracked before this note:**
  `docs/superpowers/plans/2026-11-04-fill-presentation-execution.md`,
  `test/electron/fill-wrap-process-tests.js`. This handoff adds exactly one file.

Prior Ellipse work is now in user commit `dc1c199`; Fill remains dirty, not
committed. Do not stage, unstage, commit, push, discard or assume a merge occurred.
The unrelated state file retained SHA-256
`b258c841b0490b21b86ad5fb560299d3236807a1aeb93a47a0034e478b9065f5`.

## Accepted outcomes and implementation traps

- Fill: labels and values share existing Roboto Regular **12px and identical
  subdued theme ink**. Code is exact uppercase byte hex (`41`, `A262`, `A2CC`),
  no `0x`; tooltip explains encoded-byte meaning. No Unicode normalization.
- Native glyphs stay 10×20/20×20 within 22px surrounds. The glyph preserves both
  split attributes; numeric colours follow the hovered physical cell. Flat 22px
  square colour wells, 48px/24px outer gaps and 6px internal gaps remain.
- Fill remains 48px high when inline. Whole fields wrap when needed. Existing
  ResizeObserver publishes `--big5-fill-toolbar-height`, used by viewport sizing
  and removed on panel disposal. A real narrow case grows to 114px and restores
  to 48px when widened. Preserve current observer lifecycle and other-bar sizing.
- Review caught and corrected two issues: mismatched label/value ink, and actual
  wrapped height not reaching viewport sizing. Testing only a 533px toolbar did
  **not** force wrapping. The dedicated min-window/150%-zoom regression does.
- No Fill algorithm/input/sampling/chooser/preservation/skip/storage/palette/font
  changes. Fill's algorithm was already accepted as done on 2026-10-30.
- Select/Text, Draw, Line, Rectangle and Ellipse remain accepted. Preserve exact
  aliases, working chooser/Cancel/Manage access, modal/selection guards, immutable
  captures, stale-preview suppression, history and bottom notifications/status.
  Shapes retain physical-cell Colorize and sidebar styles; Ellipse is centre-out,
  Rectangle corner-to-corner. Retired selected-unit Apply is not equivalent to
  gesture Colorize. Pending Half Block/Blink/Replace/split controls are not newly
  authorized. Do not alter Draw overwrite/sidebar-left split decisions.

Fill acceptance is user-reported and scoped, not proof that every suggested
manual check was individually performed or that all platforms/BBS behavior pass.

## Essential references and inspection map

Read by task; older pending statuses are superseded by explicit acceptance appendices:

1. `docs/superpowers/plans/2026-11-04-fill-presentation-execution.md` — current
   contract, corrections, verification, exclusions and final User acceptance.
2. `docs/superpowers/plans/2026-11-01-upper-bars-rollout-checklist.md` — Eyedropper
   boundary, per-slice gates and required UI-pass closeout (especially lines 121–149).
3. `docs/superpowers/plans/2026-11-01-upper-bars-design-notes.md` — readout rules,
   mockup-vs-functional distinction and closeout; especially sections at 237–256
   and 302–330. Later text supersedes obsolete Split-badge proposals.
4. `docs/development/ui-style.md`, `docs/final-polish.md`, P5.1/later-P5 sections
   of `docs/architecture/project-spec.md`, and
   `docs/superpowers/plans/2026-10-19-p5-1-ui-refinement-workflow.md`.
5. `docs/superpowers/plans/2026-10-30-fill-colour-preservation-checkpoint.md` and
   `docs/development/headless-testing.md` for accepted behavior and test rules.

Visual reference: `.superpowers/brainstorm/984298-1793567124/content/upper-bars-v51.html`.
Mockup data is illustrative, not proof of sampling or approval of new behavior.
Original Moebius is read-only at `/home/me/repo/moebius/app/`.

Inspect `app/big5/panel.js`, `app/css/big5.css`, Eyedropper routes in
`app/big5/input.js`/session/controller as needed, and
`test/electron/eyedropper-{tests,harness,process-tests}.js`. Compare the accepted
Fill hover and wrap fixtures; do not blindly reuse their test-only IPC or mutate
state directly instead of exercising visible controls. Pin actual harness
arguments and sampling contracts after reading them. Architectural expansion
requires full AGENTS architectural reading plus separate spec/plan approval;
bounded existing-flow work uses short approved chat design, not redundant plans.

Closeout must audit Manage-banks/empty-bank access, removed Choose-character
buttons with retained chooser access, Move/Copy previous-bar/no-placement-buttons
behavior, Eyedropper, prefix-free Code, cross-bar state/layout and honest deferred
markers. Some items may already work; inspect rather than assume all are pending.

## Historical verification — 2026-11-04

These are runs from the completed Fill slice, **not new runs by this handoff**.
Evidence root: `/tmp/opencode/fill-presentation/`. All 12 coordinator commands
exited 0. Exact commands/exits/durations/hashes and scoped reuse are in
`coordinator-matrix.json`; the execution ledger summarizes each stage.

```sh
env -u MOEB5_LOCAL_CONFIG npm run test:big5
npm run test:big5-all
node --test test/big5/fill*.test.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/fill-wrap-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js --hover-only
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js --hover-only --config app/big5/data/default-config.json
MOEB5_FILL_ACCEPTANCE=1 MOEB5_FILL_ARTIFACTS=/tmp/opencode/fill-presentation/coordinator-acceptance-final timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js --config app/big5/data/default-config.json
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/eyedropper-process-tests.js
```

Five other matrix commands used the same focused headless prefix with
`node_modules/.bin/electron test/electron/{select-text,draw,line,rectangle,ellipse}-bar-process-tests.js`
(one expanded path per command, sequentially).

- Public: 1085 passed, one optional-resource skip, zero failures.
- Aggregate: configured core 1086/1086, zero failures/skips; complete Electron and
  authentic workflows; 234.565s, normal per-stage bounds, no combined outer timeout.
- Pure Fill: 108/108. Authored acceptance: 20 cases/30 trusted native checks,
  yellow14 preservation, save/reopen/PNG/continued edit/history.
- Wrap: six PASS groups; hover local/shipped six each; Eyedropper ten.
  PASS groups are log summaries, not assertion counts.
- Independent Sol/medium read-only review ultimately found no remaining findings;
  reviewer did not independently run the matrix. Coordinator ran it.
- Final all-three-field ink assertion strengthened only `fill-tests.js` after
  the matrix. Both affected hover consumers were rerun and passed. Other inputs
  remained identical; accepted-Fill branch and unrelated stages do not invoke
  that fixture. Prior matrix is retained as
  `coordinator-matrix-before-colour-coverage.json`; reuse is explicit, not an
  unrun edited-test claim. Latest hover logs are `coordinator-fill-hover-{local,shipped}-all-fields.log`.
- Final manifest `coordinator-final-verification.json`, SHA-256
  `29932582b54ddf74147ed9685cc6da5f25c99c84648e88efc8d4a506af74657d`.
  Handoff identity-only inspection freshly matched **510** source/test/config,
  resource and final-stage-log hashes, zero mismatches. Acceptance documentation
  postdates the manifest intentionally. This identity check is not a new test run.

Known legacy full Fill `interactions()`/`authentic()` oracles include obsolete
algorithm expectations; intentionally excluded, not claimed green or silently
rewritten. Other historical split/artist-new Fill, Settings-border and standalone
bank-view exclusions were not closed by this slice. The implementer `manifest.json`
predates integrated sizing; use the final coordinator manifest for product identity.
`/tmp` evidence is ephemeral: if absent later, report unavailable and rerun needed
checks. Recheck identities before any permitted reuse. Never weaken assertions,
resource checks or deadlines. Acceptance-note checks were documentation-only.

## Resources, test rules and rights

Existing shipped config: `app/big5/data/default-config.json`, semantic profile
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`;
local `.local-corpus/moebius-experiment/profile-v1/config.json`, semantic profile
`d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`.
Raw JSON hashes are distinct from semantic fingerprints and recorded in manifests.
Font `/usr/share/fonts/truetype/arphic/uming.ttc`, face 0, SHA-256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`.
Runtime `linux-electron-28.0.0-chrome-120.0.6099.56-software`, 10×20 cells,
current converter-aligned XP-console-style palette (not proven historical PTT/EGA).
Authentic 376/503 raw paths/hashes/provenance remain in ignored intake resources.

Every automated Electron check must run **sequentially**, on authenticated isolated
Xvfb via `scripts/headless-run.sh`, never the user's display. Wrapper supplies
mandatory local config and clears inherited display/auth/Electron-as-Node state;
fallback `$HOME/.local/share/moeb5ius/headless/usr/bin`. Retain pinned software
rendering and 120s focused bounds; aggregate runs directly with existing per-stage
240s bounds. Read Node-vs-direct-Electron entry points before choosing commands.
Acceptance artifact directories must be new because fixtures enforce `wx` writes.

No package installation, asset acquisition/bundling, profile/palette/storage/config
changes are authorized. Restricted artwork/fonts stay local; availability does not
prove redistribution rights. No new Windows/macOS, optional IME, BBS/export or
release claims. Do not reopen accepted Fill or implement the next slice while
writing/reading a handoff. Resolve available model IDs/effort before later approved
delegation; Luna for settled isolated work, Sol upfront for coupled lifecycle,
history/shared sizing or trust boundaries, with independent review as required.
