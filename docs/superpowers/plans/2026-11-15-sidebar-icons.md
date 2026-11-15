# Sidebar icons — approved design and implementation plan

## Final outcome

Feature complete and accepted by the user ("perfect, wrap this feature up")
after the shape-style background correction. This is user-reported acceptance
of this sidebar feature, not broader platform or release acceptance.

Final presentation: seven bundled Material-derived icons; charcoal normal
and slate hover backgrounds in both themes; soft-white unselected and white
selected icons; consistent blue selection for all tools. Rectangle/ellipse
right-click switches hollow/filled icons without changing button colour.
Tooltips, accessible names, focus, disabled states, and drawing behaviour remain.
README records Google Material Icons, upstream modifications and Apache 2.0.
Later approved corrections below supersede the original green/black preservation.

Final focused verification: exit 0, 8 toolbox assertion groups passed via
`timeout --kill-after=5s 240s bash scripts/headless-run.sh
node_modules/.bin/electron test/electron/editing-harness.js --toolbox`.
Log: `/tmp/opencode/sidebar-icons-final-toolbox.log`.
Linux Electron 28 software rendering with the existing wrapper-supplied
`.local-corpus/moebius-experiment/profile-v1/config.json`.
`git diff --check` passed. Earlier panel/input regressions passed (8/10 groups);
the final correction changes only shape-button CSS and corresponding assertions.
No full project suite or Windows/macOS validation is claimed.
All changes remain unstaged/uncommitted on `p5.1.a`; user manages Git integration.

## Approved design

Replace the seven Big5 sidebar placeholder words with the bundled upstream
Moebius Material-derived icons. Keep the existing layout, behaviour, tooltips,
accessible names, selected/disabled/focus states, and rectangle/ellipse
outline/filled indications. Update README attribution with Google Material
Icons, upstream Moebius modifications, Apache 2.0, and source/license links.
No new icon library, artwork, or editing semantics.

Reusing upstream assets preserves the requested original Moebius look;
introducing a new library or custom artwork is unnecessary.

## Implementation

- [x] Extend `test/electron/toolbox-tests.js` to verify seven icon-only buttons,
  correct bundled image identities/loading, theme contrast, existing 48px
  buttons, accessible names, and committed shape-style icon updates.
- [x] Run the focused toolbox test and confirm new assertions fail.
- [x] Update `app/big5/toolbox-view.js` and `app/css/big5.css` with decorative
  24px icons: select, brush (Draw), fill, sample (Eyedropper), line,
  rectangle_outline/filled, ellipse_outline/filled. Preserve button state
  backgrounds; apply theme treatment to the icon, not the button.
- [x] Expand the existing Material Icons acknowledgement in `README.md`;
  retain existing attribution and link Google’s repository and Apache license.
- [x] Run `timeout --kill-after=5s 240s bash scripts/headless-run.sh
  node_modules/.bin/electron test/electron/editing-harness.js --toolbox`,
  then relevant regression checks and `git diff --check`.
- [x] Sol reviews the scoped diff and verification evidence.

### Implementation evidence

- Focused RED: `/tmp/opencode/sidebar-icons-red.log`, exit 1 as expected
  (`big5-tool-select contains an icon`).
- Focused GREEN: `/tmp/opencode/sidebar-icons-green.log`, exit 0;
  `PASS: contextual toolbox production interactions`, 8 assertion groups.
- Regression: separate `--panel` and `--input` headless runs passed
  (8 and 10 assertion groups); logs:
  `/tmp/opencode/sidebar-icons-panel.log` and
  `/tmp/opencode/sidebar-icons-input.log`. Passing harness runs require one
  stage each; the attempted combined invocation failed its stage-count guard.
- License attribution verified from Google Material Icons repository README
  and LICENSE (Apache 2.0; remixes permitted); links added to README.
- Sol scoped review: approved; checked icon identities, decorative accessible
  markup, theme/selection/disabled rules, unchanged handlers, and attribution.
  Independent focused rerun: exit 0, 8 toolbox assertion groups passed;
  `/tmp/opencode/sidebar-icons-sol-review.log`. Invocation as above,
  Linux Electron 28 software rendering, wrapper-supplied local
  `.local-corpus/moebius-experiment/profile-v1/config.json`.
- `git diff --check` independently passed. No desktop acceptance is claimed.

## Execution constraints and ledger

### Approved contrast follow-up

User reports unreadable white unselected icons on light-grey buttons and
accepts this treatment: unselected charcoal `#292c33` in both themes,
soft-white icons, unselected enabled hover slate `#3a404a`, subtle dark
separators, unchanged selected blue/green/black and cyan focus. Disabled
icons remain subdued. No image edits or new assets. CSS recolouring alone
was considered but does not satisfy the requested darker backgrounds.
Root cause: dark-theme icons retained white pixels while unselected native
buttons retained a default light background; previous tests only checked
the filter and missed actual background contrast.

- [x] Update `test/electron/toolbox-tests.js` for explicit unselected
  backgrounds in both themes, enabled hover and disabled exclusion,
  selected background preservation and icon/background contrast >= 4.5:1
  for enabled unselected normal/hover (composite icon opacity onto background).
  Sample opaque source pixels from bundled images to substantiate icon colour;
  preserve existing interaction checks. Run focused test RED.
- [x] Update only sidebar CSS in `app/css/big5.css`: explicit button
  background `#292c33`, border `#1e1f23`, no light-theme inversion,
  enabled unselected hover `#3a404a`. Use image opacity .85 for soft-white
  unselected icons, 1 for selected icons, .55 for disabled icons.
- [x] Run focused headless toolbox suite GREEN and `git diff --check`;
  retain full logs under `/tmp/opencode`.
- [x] Sol reviews delta and evidence. Leave all changes unstaged/uncommitted
  on approved current branch; preserve previous changes.

#### Contrast follow-up evidence

- Focused RED: `/tmp/opencode/sidebar-contrast-red.log`, exit 1 as expected
  (`light theme normal icon contrast is at least 4.5:1`).
- Focused GREEN: `/tmp/opencode/sidebar-contrast-green.log`, exit 0;
  `PASS: contextual toolbox production interactions`, 8 assertion groups.
  The test samples an opaque source pixel from the bundled icon and calculates
  contrast after compositing its computed opacity over the actual computed
  button background in both themes and normal/hover states. Hover is entered
  through trusted native IPC mouse movement; disabled, selected, and existing
  shape-style checks guard against state overrides.
- CSS changes are scoped to sidebar button/icon presentation. Existing README,
  toolbox markup, and prior sidebar changes were not altered by this follow-up.
- Sol review follow-up: normal/hover contrast checks now explicitly move the
  trusted pointer outside/inside the button, wait two animation frames, assert
  `:hover`, and verify exact normal/hover backdrops. The contrast input is
  verified as an opaque white source pixel with no CSS filter. A selected Draw
  hover check confirms its blue background and full icon opacity are preserved;
  selected shape-colour checks remain unchanged. Rerun GREEN:
   `/tmp/opencode/sidebar-contrast-green.log`, exit 0, 8 assertion groups passed.
- Final Sol check also explicitly hovers the disabled button and checks
  unselected opacity/filter in each theme. Independent focused run passed,
  exit 0, 8 assertion groups: `/tmp/opencode/sidebar-contrast-sol-review.log`.
  `git diff --check` passed. Scoped CSS and tests approved; desktop appearance
  remains for user acceptance.

User approved working directly on `p5.1.a`; no worktree, staging, commits,
or pushes. Initial tree clean, HEAD `10806a1`. This is a bounded presentation
change; approved chat design substitutes for additional design ceremony.
Delegate one settled implementation task to `openai/gpt-6-luna#medium`;
Sol retains independent review. Electron runs only via the headless wrapper
with its existing local resource configuration. Desktop and cross-platform
acceptance are not established by these checks.

### Shape-style background correction

The user's correction supersedes the earlier green/black selected-background
preservation note above: right-clicking rectangle/ellipse changes only the
inner/hollow-versus-filled icon. Selected shape buttons retain the generic
blue `#345064` background; unselected charcoal/slate hover styling is
unchanged. Drawing-style semantics are unchanged.

- Regression RED: `/tmp/opencode/sidebar-shape-style-red.log`, exit 1 at
  `shapeStyles`: expected selected blue, observed the outline override.
- Removed only the two selected outline/filled background rules in
  `app/css/big5.css`; `shapeStyles` now checks selected blue and unselected
  charcoal while retaining icon, style, tool-mode and content/history checks.
- Focused GREEN: `/tmp/opencode/sidebar-shape-style-green.log`, exit 0;
  `PASS: contextual toolbox production interactions`, 8 assertion groups.
- `git diff --check` passed.
- Sol scoped review approved the two-rule removal and corrected regression;
  independent focused rerun passed, exit 0, 8 toolbox assertion groups:
  `/tmp/opencode/sidebar-shape-style-sol-review.log`. Desktop appearance awaits
  user acceptance; changes remain unstaged/uncommitted.
