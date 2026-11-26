# P5.3 Selection Contour Implementation Plan

> **For agentic workers:** Use the scoped implementation and verification workflow in `AGENTS.md`. Leave changes unstaged.

**Goal:** Show a single cyan perimeter around the selected cells, including whole-glyph extensions, without seams or tint.

**Architecture:** When whole-glyph cells extend beyond the requested rectangle, render the existing row-wise selection footprint as a closed stepped SVG path. Keep the current overlay's requested rectangle geometry for diagnostics and preserve plain outlines for unextended rectangles, including post-placement contexts that already use a bounds outline.

**Tech Stack:** JavaScript, CSS, SVG, Electron headless compositor checks.

**Spec:** Approved in chat. Use the exact footprint rather than a bounding box, which would surround unselected cells on shorter rows. Keep colour, selection semantics, status dimensions and floating previews as before.

## Implementation and checks

- [x] Extend the existing held-pointer compositor regression in `test/electron/selection-revision-tests.js` to check a stepped outline at both glyph extensions, no cyan internal seams, and no artwork tint. Keep the requested geometry, live drag, and authentic/zoom checks.
- [x] Run `timeout --kill-after=5s 120s bash scripts/headless-run.sh ./node_modules/.bin/electron test/electron/selection-harness.js --interaction`; confirm the old overlay fails the seam or tint check.
- [x] Update `app/big5/preview.js` and `app/css/big5.css` to render one outline from the footprint, replacing the per-cell overlay and rectangular border when glyphs extend the box. Preserve the cursor, hover hit testing, and overlay hide/show behavior.
- [x] Run the focused check, the production selection diagnostic, and `npm run test:big5-all`. Record evidence separately from desktop acceptance.

## Execution record

- Baseline `b7daedf`; the focused Linux Xvfb run exited 1 on the new native pixel assertion “No internal selection seam at 9,10.” Full log: `/tmp/opencode/p53-contour-red.log`. Local profile: `.local-corpus/moebius-experiment/profile-v1/config.json`.
- First contour implementation passed the focused run, including the stepped cyan perimeter, seam, untinted-pixel assertions, and the authentic `503.ans` held-drag checks at normal size and zoom. Log: `/tmp/opencode/p53-contour-focused.log`.
- Independent Sol review confirmed the path and clipping geometry and found a redundant full-footprint scan and a stale per-cell fallback. The final implementation checks only the edge cells of each row when the footprint extends the box and reuses one SVG across updates. The final focused run exited 0; log: `/tmp/opencode/p53-contour-focused-final.log`.

- Final production selection diagnostic and `npm run test:big5-all` exited 0. The aggregate passed 1,421/1,421 core tests plus Electron and workflow checks. Logs: `/tmp/opencode/p53-contour-diagnostic-final.log` and `/tmp/opencode/p53-contour-aggregate-final.log`.

## Desktop acceptance

The user accepted the outer contour (“perfect”) and later confirmed that marching ants should be the next, separate P5.3 item.

In Select/Text, drag a narrow selection across several rows, catching one half of a wide glyph on one or both sides. Check that the cyan line follows the resulting steps while held and after release, with no tint or lines through the glyphs. Shrink or reverse the drag, then try a plain box and a floating Move/Copy to compare their appearance.
