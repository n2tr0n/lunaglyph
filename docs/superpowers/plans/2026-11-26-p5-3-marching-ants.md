# P5.3 Marching Ants Implementation Plan

**Approved design:** Classic stepped from the chat mockup. Draw black and white dashes on the same rectangular or stepped perimeter, advancing one artwork pixel every 100 ms. Reduced motion shows the same pattern stationary.

**Approach:** Use the existing clipped SVG contour for both normal and extended selections. Put a white dashed stroke over a black stroke and animate only its dash offset with CSS. Preserve cursor, floating previews, selection geometry and diagnostic publications. Do not stage or commit.

- [x] Add a deterministic Electron regression in `test/electron/selection-revision-tests.js`: sample the running CSS animation at known times, verify stationary intra-step pixels and one-pixel advance, and keep the no-seam/no-tint checks. Verify motion is scoped to active rectangle mode and respects reduced motion.
- [x] Observe RED with `timeout --kill-after=5s 120s bash scripts/headless-run.sh ./node_modules/.bin/electron test/electron/selection-harness.js --interaction`.
- [x] Implement in `app/big5/preview.js` and `app/css/big5.css`. Keep one SVG mounted, hide it during previews and unit mode, and preserve its animation phase across drag updates.
- [x] Run the focused check, production selection diagnostic and `npm run test:big5-all` on isolated Xvfb. Record desktop acceptance separately.

## Execution record

- Baseline `9af4431`: focused test exited 1 at “Selection perimeter has one marching-ants animation.” Log: `/tmp/opencode/p53-ants-red.log`. Configured profile: `.local-corpus/moebius-experiment/profile-v1/config.json`.
- The inherited `app/img/selection_border.gif` has eight 100 ms frames (blob `182413a51aa473cf4cc7cb36869e56bd973b1f7c`). Its cadence is the reference; no GIF is used in the Big5 outline.
- Focused interaction run exited 0, including the held-drag pixel and reduced-motion checks. Log: `/tmp/opencode/p53-ants-focused.log`.
- Independent Sol review found no implementation defect. Added pixel checks immediately outside the stepped contour and a reduced-motion frame comparison against phase zero.
- Production selection diagnostic exited 0 (`/tmp/opencode/p53-ants-diagnostic.log`). The first aggregate reached the strengthened reduced-motion check, where Chromium still enumerated a WAAPI-paused object after the CSS animation was removed. The check now requires the emulated preference, the applied `animation-name: none`, and the exact static compositor frame.
- Final `npm run test:big5-all` exited 0: 1,421/1,421 core tests plus configured Electron and authentic workflow checks. The aggregate includes the final contour and reduced-motion pixel assertions. Log: `/tmp/opencode/p53-ants-aggregate-final.log`.

## Desktop acceptance

The user confirmed desktop acceptance: “desktop acceptance done - accepted.” This closes the marching-ants slice.

Drag a plain rectangle, then a stepped selection that catches half of a wide Big5 glyph. Look for black and white dashes moving around the perimeter during and after the drag. Verify that switching tools dismisses the rectangle and that floating Copy/Move still shows its own preview.
