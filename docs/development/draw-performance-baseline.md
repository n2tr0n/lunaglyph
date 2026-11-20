# Draw click and drag baseline

**Status: Draw performance review closed on 2026-11-19.** The idle-hover
optimization, automated verification, and the user's desktop sanity check are
complete for this scope. Broader performance work remains out of scope.

The benchmark loads a probe into an isolated Electron test
window, not a normal app launch. It uses the production Draw path, writes only
temporary diagnostic data and isolated preferences, and does not save artwork.
Do not run it alongside other Electron tests or a profiling session.

## Reproduce on Linux

From the repository root, with [the local resources and Xvfb wrapper](headless-testing.md):

```sh
for fixture in blank B5-0012 B5-0016; do
  MOEB5_DRAW_FIXTURE="$fixture" timeout --kill-after=5s 120s \
    bash scripts/headless-run.sh node_modules/.bin/electron test/electron/draw-baseline.js
done
```

Each run prints a unique `Draw baseline artifacts:` path under `/tmp/opencode`.
Reduce each run with `node test/electron/draw-baseline-summary.js ARTIFACT_DIR`.
Keep the trace and timings local; traces may contain file paths and other runtime
metadata. No screenshots are collected. The authentic input files are located by
intake ID and checked against their local manifest hashes before and after use.

Each fresh process uses one 1120×760 content area, actual-size 10×20 cells, the
configured local Big5 profile, brush size 1 and `A2 62` with split FG/BG `12/1`
on the left and `3/6` on the right. It warms each case once, then takes six
lightweight timing trials and three separate Chromium trace trials per case:

- **Click:** press and release at zero-based cell `(8, 4)`.
- **Paced drag:** start at the same cell and move through six adjacent two-cell
  glyph positions, ending at `(20, 4)`. Wait 45 ms before sending each move.
- **Unpaced drag:** the same moves without the added waits. Both drag variants
  await each CDP input acknowledgement, so this is not an open-loop load test
  or a test of high-rate physical mouse input.

Each trial checks the exact edited bytes and both cell attributes, and checks that
one Undo restores the full pre-stroke state, cursor and selection. Warm-ups also
check Redo and restore again. Undo/Redo are outside the measurement window.

## What the probes measure

| Stage | Boundary |
| --- | --- |
| Input | Trusted CDP event timestamp → renderer window capture; capture → begin command submit for down; capture → single-target extend submit before the next observed input. The last metric applies only to matched, unbatched intervals and is not general input queue latency. |
| Stroke processing | Submit → coordinator execution (includes synchronous admission); `planFreehandBatch` (target application plus snapshot validation/copying); end command (history plus its publication). |
| App rendering | `renderer.render` wall time: snapshot clone/validation, full-document pixel generation and canvas upload. |
| Publication / DOM | Session `publish` includes snapshot construction, controller notification, panel update and installation of artwork and scaled navigator canvases. The panel, stroke snapshot and install numbers are subsets, not additional costs. |
| Chromium repaint | Trace `Paint` and `Layout` durations on the marked renderer thread; renderer-process `RasterTask` events (worker-time sum, not wall time); final canvas installation → the next recorded main-thread `Paint`, if present. Paint can be deferred or combined. |

Timings are wall-clock under Xvfb with the pinned software renderer, not native
desktop or OS-input-to-visible timings. `event.timeStamp` begins inside injected
input, not at hardware receipt. Chromium paint/raster events do not establish
when a compositor presented artwork to the artist. Both the lightweight probe
and Chromium tracing can perturb timings; use separate trial sets. Percentiles
are descriptive, nearest-rank, and p90 with three samples is the maximum.

## Results — Linux headless, 2026-11-19

Product source `902acbadca5a759e743a412f02db1362fdaf63a1`, Linux
`7.0.0-43-generic`, Intel Core Ultra 7 155H, display scale 1,
Electron 28.0.0 / Chromium 120.0.6099.56, pinned software rendering, font face 0.
Configuration SHA-256 `182228fc0dbaaaaf6fb5647c08f9470002c381abbcc42bba9ecaf169167ccd5a`;
profile `d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`;
font `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`.

Click timings in ms, p50 / p90. Browser measurements are from a separate traced
set. Nested or overlapping intervals should not be added.

| Click metric | Blank 80×23 | B5-0012 80×23 | B5-0016 80×110 |
| --- | ---: | ---: | ---: |
| Down capture → begin submit | 0.5 / 0.6 | 0.5 / 0.6 | 0.5 / 1.0 |
| Stroke plan | 8.1 / 8.8 | 7.2 / 7.7 | 32.4 / 38.7 |
| Full artwork render | 12.9 / 15.5 | 12.1 / 14.7 | 53.8 / 61.8 |
| Publication incl. install | 47.5 / 56.0 | 47.6 / 51.4 | 175.6 / 184.9 |
| ↳ Panel update | 24.2 / 28.9 | 22.6 / 24.2 | 77.8 / 83.6 |
| ↳ Artwork + navigator install | 5.3 / 6.4 | 6.4 / 6.7 | 19.2 / 24.8 |
| Down capture → artwork installed | 64.0 / 74.5 | 63.0 / 66.5 | 244.6 / 254.5 |
| End command (incl. publication) | 15.5 / 18.3 | 14.3 / 17.7 | 41.8 / 51.4 |
| Installation → next main-thread paint event | 6.5 / 7.2 | 6.3 / 7.3 | 121.4 / 130.5 |
| Main-thread paint work, total per click | 0.28 / 0.28 | 0.28 / 0.34 | 0.19 / 0.21 |

- **Primary measured cost: app publication, not pixel repaint.** Panel update
  is the largest separately timed part of publication; installing artwork and
  navigator canvases is smaller. The rest includes snapshot construction and
  controller refresh/status work. This is attribution to a stage, not proof that
  any specific control update is redundant.
- **Rendering and planning also scale with document size.** The larger
  document has 4.8× as many cells and took about 4× as long to plan and render a
  single changed glyph. This is consistent with full-state validation/copying
  in `stroke-edit.js` and full-canvas rendering in `renderer.js`. The blank and
  same-size authentic document are close in these runs; size and content were
  not controlled independently on the tall case.
- **Dragging repeats the cost.** All timed drags received six held `pointermove`
  events and installed seven artwork renders. CDP event timestamp → move capture
  medians were 0.7–1.5 ms. After capture, single-target extend submission took
  about 4–5 ms at 23 rows and 17–18 ms at 110 rows. In the unpaced tall drag,
  submit → coordinator execution took another 51 ms median, almost all of it
  before the synchronous dispatch returned. Down → final install medians
  were 632, 645 and 2,322 ms unpaced; 870, 886 and 2,641 ms paced. These are
  acknowledgment-paced workload durations, not the time behind a human cursor
  or proof of a post-release backlog.
- **Waiting for paint is distinct from doing paint.** The tall click's marked
  next paint followed history/end in all three traces, even though actual
  main-thread `Paint` events totaled under 0.22 ms per click. Renderer raster
  worker-time medians were 0.9–2.1 ms per click. The installation-to-paint gap
  is not time spent painting and is not a compositor presentation timestamp.

Run logs and trace data are local: `/tmp/opencode/moeb5-draw-{blank,B5-0012,B5-0016}.log`
record the artifact directories and `*-summary.log` contains reductions.
All three fixtures completed 30 gestures each, including warm-ups. The existing
`test/electron/split-drawing-process-tests.js --authentic` check also passed under
Xvfb, covering split colours, history, editable reopen, artwork-only PNG, and
unchanged input hashes on its two authentic fixtures.

A fresh-process blank repeat completed another 30 gestures. Its click medians
were 7.8 ms planning, 12.4 ms rendering, 46.8 ms publication and 61.9 ms
down-to-install. Its unpaced drag median was 656 ms down-to-final-install.
See `/tmp/opencode/moeb5-draw-blank-repeat.log` and its summary.

## Panel refresh follow-up

Add `MOEB5_DRAW_PANEL_DETAIL=1` to the Linux command above to collect nested
panel timings and update counts. This mode adds observers in the benchmark
preload; it never suppresses any call or changes the app. The measured inputs
are the same as above (steady character Freehand with the chooser closed, not
tool changes or alternate Draw modes).

The probe times `panel.update`'s input-state callback, then the nested full
session snapshots, dirty checks and state hashing inside that callback. All
are inclusive wall times; do not add them. For the character bank it checks
that the observed epoch, blocking and selection state, navigation, and preview
colours repeat; it also compares actual slot keys and counts replaced DOM
nodes and preview render requests. A glyph-request count is not a measurement
of the yielded pixel work that follows it.

The main cost was the **input refresh invoked by the panel**, not updating the
controls themselves. A changed Draw batch calls it twice. Each callback checks
ordinary hover and Half Block hover, even when neither exists, and each of
those checks fetches a full session snapshot. The four snapshots call
`isDirty()` on the same live-stroke snapshot. That snapshot isn't yet owned by
committed history, so the existing owned-snapshot dirty cache does not apply.
`isDirty()` validates and fingerprints the document again. These measurements
cover the two callbacks inside `panel.update`, not every snapshot elsewhere
in publication or input routing.

Click medians in ms (six clicks per fixture, nested rows are not additive):

| Work inside panel refresh | Blank 80×23 | B5-0012 80×23 | B5-0016 80×110 |
| --- | ---: | ---: | ---: |
| Four input snapshots | 20.9 | 23.5 | 85.6 |
| ↳ Four dirty checks | 16.7 | 19.8 | 82.2 |
| ↳ State hashing inside those dirty checks | 9.2 | 11.5 | 50.9 |
| Synchronous character bank refresh | 1.8 | 1.9 | 2.3 |

The unpaced drag showed the same pattern: 20–21 ms at 23 rows and 84 ms at
110 rows per changed batch for the four snapshots. The final detailed run
completed 90 gestures across the three fixtures, including 27 traced trials.
Local `/tmp/opencode/moeb5-draw-panel-nested-*.log` files point to the artifacts;
the corresponding `*-summary.log` files include p90s and invocation counts.

The hidden bank also rebuilt all 12 slots even though the slot keys and
observed bank context were unchanged. It requested 24 glyph previews per
click and 96 per six-move drag, including the end publication. This is a
separate finding; the synchronous bank refresh was much smaller than the
input callback. The four drawing bars also received three updates apiece
with repeated inputs, but their measured update bodies were small.

### Approved scope

Start with the no-hover path in `app/big5/input.js` and
`app/big5/half-block-input.js`: defer the expensive document snapshot until a
hover or ownership check actually needs its data. Keep callbacks, cleanup,
active gesture ownership/revocation, and real preview checks intact. Do not
change dirty tracking, history, the panel's bank rendering, stroke batching,
or artwork rendering in this pass.

For acceptance, remeasure click and drag with the same fixtures and verify
that the idle hover refresh no longer hashes the live stroke. Compare
end-to-end timings without treating headless results as a native latency
guarantee. Test both the no-hover path and the paths that do need checks
(Fill, Eyedropper, Half Block, and Draw/shape ownership and invalidation),
alongside the authentic split-colour, Undo/Redo, reopen and PNG checks.

### After the idle-hover change

`app/big5/input.js` and `app/big5/half-block-input.js` now clear absent hover
without reading a full document snapshot. Active gesture ownership and
cleanup still run. The benchmark's opt-in `MOEB5_DRAW_EXPECT_IDLE_HOVER=1`
asserts that every Draw publication still runs both input callbacks and that
neither reads a full snapshot in the no-hover workload. The test detected
four reads before the change and none after it.

Median before → after timings (ms), using detailed mode and matching
configuration, profile, font, viewport and fixture identities:

| Workload | Blank 80×23 | B5-0012 80×23 | B5-0016 80×110 |
| --- | ---: | ---: | ---: |
| Click down → canvas installed | 79.4 → 43.9 | 85.3 → 41.9 | 309.3 → 154.9 |
| Unpaced drag down → final canvas installed | 793.2 → 506.7 | 821.4 → 488.2 | 2,925.1 → 1,764.0 |

All 540 recorded Draw publications across 90 gestures retained both callbacks
and took zero hover snapshots. The results are wall times from the instrumented
Linux harness, not native cursor tracking or presentation timings. Rendering,
history and character-bank work were not optimized in this change. Local
post-change benchmark logs: `/tmp/opencode/moeb5-draw-idle-final-r67pYi/`.

## Native follow-up

To compare with the reported desktop feel, use the existing
[profiling launcher](performance-profiling.md) in a separate session. First try
the same gesture in a normal launch; then capture short warmed click and drag
runs with the chooser closed, the same brush/colours, and the same viewport size
and zoom. Use a new document and a disposable copy of authentic artwork; undo
between repetitions. Record the actual OS, profile/font/runtime, display scale,
window size, and subjective result. A native trace can check whether the same
main-thread work and stalls recur, but is not a measurement of pixel visibility.
