# P4.5 Performance and responsiveness

**Status:** Planned; implementation design still required.

Capture preparation: the separately approved opt-in development launcher and
Windows instructions are in the [profiling guide](../../development/performance-profiling.md)
and [bounded execution record](2026-10-17-p4-5-profiling-launcher-execution.md).
This does not approve an optimization or establish a native Windows baseline.

P4.5 sits after accepted P4 and before P5. The user reports sluggish Windows
drawing/editing. No diagnosis has been reproduced and there are no performance
results yet. This plan authorizes baseline, profiling and bounded optimization
design; it does not approve particular implementation or runtime changes.

## Phases

1. **Establish comparable baselines.** Define a reproducible native Windows
   drawing/editing workload and run the same workload dimensions, actions, zoom,
   resource set and application version on Linux as a reference. Include a small
   new document and representative legally available authentic artwork. Separate
   cold and warm runs. Record hardware, OS, CPU, RAM, display scale, zoom,
   app/Electron/Chrome versions, runtime configuration and resource hashes.
   Measure action timings, input-to-visible latency where measurable, frame
   stalls, CPU and memory. Keep native subjective interaction reports distinct
   from automated measurements.
2. **Profile before selecting a cause.** Use DevTools Performance without
   artificial CPU throttling. Inspect renderer pixel loops, clone/validation/
   history work, panel and character-bank preview rebuilding, canvas publication/
   minimap work, and input backlog. These are suspects to investigate, not
   established Windows causes. Retain local logs and profile recordings with
   resource identities; do not put third-party artwork in Git.
3. **Set budgets, then optimize measured work.** After baseline, propose
   measurable latency/throughput and memory regression budgets and review them
   before optimization. Limit changes to demonstrated costs, potentially
   redundant panel/previews, dirty-region rendering/caching, avoidable copies,
   or input scheduling where measurements justify it. Preserve bytes, cells,
   per-half colour, history contents/order, save/reopen, and the exact documented
   editor rendering and PNG output. Do not assume coalescing or dropping edits is
   safe, weaken validation, or pre-render the entire repertoire. Keep GPU
   disabling/software runtime unchanged by default. GPU/runtime/identity or
   migration changes need a separate reviewed design and correctness checks;
   this plan does not select them as a fix.
4. **Verify and report.** Run focused tests and the relevant final matrix for
   affected changes. Compare frozen authentic rendering and PNG output; do not
   update baselines to hide speed-related visual changes. Cover history,
   selection, split-colour edits, save/reopen and continued editing. Use the
   isolated Xvfb Linux Electron wrapper (`scripts/headless-run.sh`) for Linux
   automated regressions; it is not a proxy for native Windows timing. Repeat
   the workload natively on Windows and obtain scoped user confirmation of
   improved interaction. macOS, public packaging and portability remain P5 work.

## Evidence and exit

Keep full logs/profile recordings locally and record resource identities. Add a
concise tracked summary with before/after measurements, workload/configuration,
profiling overhead and limitations. Do not claim success before measurements and
checks exist. Exit requires the reviewed budgets to be met, correctness
regressions to pass, independent review for meaningful product changes, Linux
regression checks and scoped Windows user confirmation. If blocked, defer P4.5
only by explicit user decision; do not silently skip it.

No new API or storage changes are approved. Review the implementation approach
from measurements before coding. This scope does not authorize broad P5 work,
dependency upgrades, asset acquisition or code implementation.
