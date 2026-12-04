# P5.8 canvas limits

The approved maximum is **200 columns × 800 rows (160,000 physical cells)**.
This supersedes the earlier 500 × 2,000 target. The new-document default is
80 × 23. Raw ANSI import retains its existing profile. In-document selection
and floating blocks use the canvas bounds; the native clipboard keeps its
24,000-cell transfer budget and existing byte caps. Oversized Cut is refused
before clearing artwork.

- [x] Share the grid bounds across resize, drawing tools, and block operations.
- [x] Keep `.mb5` versions, exact resource matching, atomic save, and the 16 MiB
  cap. The compact writer's conservative upper bound is about 12.7 MiB at
  160,000 cells, including 2 MiB original bytes in base64, maximum escaped
  diagnostics, and the project envelope. A same-machine save/reopen at this
  size does not settle cross-computer portability.
- [x] Share immutable cell records across edits and keep large artwork's
  raster buffers limited to viewport strips. Export one full-size PNG from
  strips using the same glyph, palette, and split-colour raster path.
- [x] Complete the Linux verification matrix and independent review.

## Performance evidence

Local Linux software rendering, configured `profile-v1`, 200 × 800 dense
Blink fixture. These are measurements of the local setup, not platform
requirements or absolute performance guarantees.

| Probe | Original implementation at raised dimensions | Revised path |
| --- | --- | --- |
| Four repaint samples, isolated renderer | 1,400–1,442 ms; 715 MiB RSS after fourth | 38–55 ms; 195 MiB RSS after fourth |
| Full 2,000 × 16,000 PNG, same renderer probe | 1,737 ms; 803 MiB RSS after export | 704 ms; 211 MiB RSS after export |
| Four colour edits, session with rasterization stubbed | 1,224–1,266 ms; 538 MiB RSS after fourth | 22–35 ms; 144 MiB RSS after fourth |

The focused Electron workflow passed with dense Blink pixels in both phases,
viewport resize/scroll, a floating block over the native clipboard budget, a
refused oversized Cut, four repeated split-colour edits, Undo/Redo, a
2,000 × 16,000 PNG with strip and corner pixel checks, and save/close/reopen/
continued editing with the original source hash retained. It also exercises
a trusted bottom-edge Half Block drag, and a full-canvas Half Block candidate
through the session, overlay, commit and Undo:

```bash
timeout --kill-after=5s 120s bash scripts/headless-run.sh \
  node_modules/.bin/electron test/electron/authentic-workflow-harness.js --large-canvas-only
```

The post-review focused run recorded 133–156 ms per edit and 443 ms for PNG
export (`/tmp/opencode/p58-half-shape-final.log`). The seed was `503.ans`
(`B5-0021`, checked against the intake manifest); the harness generated dense
Blink artwork with that source metadata and exact profile. Linux/Xvfb
verification is separate from desktop acceptance and Windows/macOS checks.

Independent Sol/medium review found missing tool coordinate guards,
unbounded Half Block shape marks, insufficient ownership validation before
caching state, stale bands after viewport resize, and repeated validation of
live stroke status. The implementation now uses the shared coordinates,
viewport-sized shape marks, transitive own-data sealing, viewport resize
observation, and per-candidate live dirty-status reuse. Regressions cover these
cases, including the full 320,000-quarter Half Block rectangle.

The editing harness caught a resize-observer layout warning when the observer
also ran on ordinary artwork. Observation now runs only for artwork rendered
in viewport strips; DOM updates are deferred to an animation frame. The
focused editing and maximum-canvas runs passed after that change.

The final `npm run test:big5-all` run exited 0: 1,464 core tests passed with
zero failures or skips, followed by the configured Electron and authentic
workflows (`/tmp/opencode/p58-verified.log`). Its maximum-canvas workflow
recorded 115–123 ms per edit and 400 ms for PNG export.

The standalone Half Block shape process suite also passed its trusted-input,
gesture/lifecycle interruption, resource recovery, and literal raster checks:

```bash
timeout --kill-after=5s 120s bash scripts/headless-run.sh \
  node_modules/.bin/electron test/electron/half-block-shape-process-tests.js
```
