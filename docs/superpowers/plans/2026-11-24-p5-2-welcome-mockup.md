# P5.2 — Default Welcome Screen Mockup

**Goal:** On a normal launch with no file argument, show a Moebius-style chooser with original Big5 artwork. This is a working mockup, not completion of the Welcome screen backlog item.

**Approved scope:** Use the current branch, no opt-in flag. Use a `720 × 600` welcome window with a `640 × 480` image (`64 × 24` cells at the existing `10 × 20` geometry). Draw a `#` border and center the full-width **ＬｕｎａＧｌｙｐｈ** wordmark inside it. No imported art, new font, animation, network access, or name change outside the artwork. **New** is the only active chooser action. **Open…**, **Settings**, **Connect**, and the server fields are disabled. No Recent files implementation.

**Approaches:** Use a separate welcome window, like upstream, so the chooser need not initialize an editor before New is clicked. Do not replace the editor's compact loading status or reactivate the old upstream splash renderer; it is tied to retired ANSI, network and update behavior. Keep direct CLI/OS file opens and File → New in an existing editor on their current paths.

## Work and verification

- [ ] Add a real-startup regression before wiring the chooser. On plain launch, assert one welcome window, no editor, the native-size artwork with drawn border and title, and the disabled placeholder controls. Activate New twice while it is pending and assert exactly one real Big5 editor becomes ready, with the welcome window closing on readiness. Retain CLI and simulated OS file-open checks that assert no chooser is opened first.
- [x] Add a new local welcome page and artwork renderer using the existing pinned Big5 profile, font and fixed-cell drawing path. Encode the border as `23` and the title as explicit full-width pairs, centered by terminal cells. Keep New usable if the artwork cannot render; let the real editor surface its normal setup error. The chooser does not need to wait for artwork to accept New.
- [x] Wire the no-file startup route in `app/moebius.js` to the welcome window. Use a dedicated New request that accepts no path or resource overrides and only trusts the current welcome window's main frame. Prevent duplicate windows on repeated New clicks. Keep the chooser until the editor reports readiness; on an editor startup error, show the existing setup UI and let the user recover or close and retry. Do not add new network, Open, Settings, or Recent routes.
- [ ] Update process fixtures that assumed a no-argument launch meant an editor; use the real chooser's New action for production startup assertions and direct editor construction for editor-only fixtures where appropriate. Do not add a production bypass solely for tests. Verify main-frame sender checks, close while loading, setup recovery, and exact resource behavior. Run the startup process suite and configured aggregate through the existing headless setup, then get separate desktop feedback on the mockup and latency.

Leave changes unstaged. No Git rollback, commit, or publication is authorized.

## Execution notes

- Baseline `8ed8eec`. The first production startup regression failed because no
  chooser existed; the focused case then passed with the real Big5 raster and
  New path. Logs: `/tmp/opencode/p52-welcome-red.log` and
  `/tmp/opencode/p52-welcome-focused.log`.
- Independent review identified a close-versus-ready race. The controlled
  case failed because the chooser closed with the editor already closing
  (`/tmp/opencode/p52-welcome-close-red.log`). The readiness handler now leaves
  the chooser open in that ordering, so the user can retry.
- Final headless rerun: 17/17 startup cases, profiling, trace, selection,
  and the configured aggregate passed (1,421 core tests, no skips, plus
  Electron and authentic workflows). Logs: `/tmp/opencode/p52-welcome-*.log`.

## Next-session handoff — 2026-11-25

The user liked the mockup except for two items and explicitly deferred them
until tomorrow. Do not treat this as acceptance of those items or of the
complete Welcome screen. No follow-up behavior changed in this session.

- [ ] **Slow logo appearance:** measure launch to chooser visibility and
  visibility to logo paint separately. Compare with New-to-editor readiness.
  The mockup currently draws from the full pinned Big5 resource bundle; confirm
  the measured bottleneck before changing anything. Keep exact editor
  font/profile/project checks intact.
- [ ] **Top window bar:** remove the native title bar from the welcome window
  only. Confirm there is still a usable way to move and close the chooser.
  Do not change document window chrome.

Start by checking Git status, branch and log; do not assume the mockup was
committed. Read this plan and the welcome files (`app/window.js`,
`app/html/welcome.html`, `app/css/welcome.css`, `app/windows/welcome.js`).
Review the completed test logs under `/tmp/opencode/p52-welcome-*.log` if
available. Keep the current New-only scope and direct-file bypass.

### Approved follow-up — 2026-11-25

- [x] Measure the three stages independently. In three default Linux/Xvfb
  runs, median launch-to-visible was 379 ms, visible-to-logo frame 1,598 ms,
  and New-to-editor-ready 2,278 ms. Of the logo delay, 1,576 ms was pinned
  bundle preparation; artwork rasterization took 22 ms.
- [x] Use the same original Big5 composition as a local 640 × 480 PNG. Keep
  the offline generator at `scripts/render-welcome-art.js`. This is rendered
  artwork, not a redistributable font or extracted face; retain the
  [pinned UMing attribution and license](../../../assets/fonts/NOTICES.md#ar-pl-uming).
  The asset does not participate in editor font or project validation.
- [x] Reveal 24 rows over 480 ms, top to bottom, without gating New. Reduced
  motion shows the complete image. Make only the chooser frameless, with a
  drag region, an accessible close button, and Escape.
- [x] Startup 19/19 under Xvfb, including reduced motion, close button, Escape,
  New, and direct-file bypass (`/tmp/opencode/p52-reveal-green.log`). PNG
  regenerated byte-identically (SHA-256
  `2d5bafd782a05fb71bb2ba0616095a386da6faa4e6541e2493f3cce41d464fed`).
  Three paired samples: median launch-to-visible 376 ms, visibility-to-first
  reveal frame 8 ms (8–20 ms), full reveal 475 ms (475–488 ms), and New-to-ready
  2,270 ms. Animation timings are renderer frame observations, not native
  compositor timings.
- [x] Final startup rerun: 20/20, adding pointer input on Close and New
  with the reveal paused at the first row (`/tmp/opencode/p52-reveal-final.log`).
  Configured aggregate passed with 1,421/1,421 core tests, zero skips, and
  Electron/authentic workflows (`/tmp/opencode/p52-reveal-aggregate.log`).
- [x] User feedback on the welcome mockup follow-up, 2026-11-25: “looks good.”
  This is scoped acceptance of the mockup, not a separate report for each
  interaction or approval of the full Welcome screen feature.
