# P4.5 Performance and responsiveness

**Status:** In progress; dirty-check cache and single-authority history implemented
and locally verified. Native Windows responsiveness/P4.5 exit pending.

Capture preparation: the separately approved opt-in development launcher and
Windows instructions are in the [profiling guide](../../development/performance-profiling.md)
and [bounded execution record](2026-10-17-p4-5-profiling-launcher-execution.md).
This does not approve an optimization or establish a native Windows baseline.

The [first Windows trace analysis](2026-10-17-p4-5-windows-trace-analysis.md)
records user-supplied native timing/profiling observations and remaining workload/
resource-identity gaps. It identifies measured costs, not an approved fix or budget.

P4.5 sits after accepted P4 and before P5. The user reports sluggish Windows
drawing/editing. Initial native traces identify substantial repeated document
maintenance work. The user subsequently approved an instance-private dirty-check
cache and a 90% warmed repeated-query reduction target; see the
[bounded execution record](2026-10-17-p4-5-dirty-cache-execution.md).
This limited approval does not authorize other optimizations or runtime changes,
and the initial traces are not a complete matched native baseline.
The [post-cache Windows analysis](2026-10-18-p4-5-windows-post-cache-analysis.md)
records reduced status work but the user's continued sluggishness report;
responsiveness acceptance remains pending. The user subsequently approved the
single-authority history direction, guided by the supplied original Moebius
source and then approved its
[written specification](2026-10-18-p4-5-single-history-design.md), including the
slice-level performance gates. The
[implementation plan](2026-10-18-p4-5-single-history-implementation.md) was approved
and executed inline with independent Sol review. The
[execution ledger](2026-10-18-p4-5-single-history-execution.md) records passing local
performance gates and the full automated matrix. Updated native Windows acceptance
is pending; Move-preview planning/rendering remains unchanged.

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

No new API or storage changes are approved. Review each implementation approach
from measurements before coding. Beyond the separately approved bounded cache,
this scope does not authorize code implementation, broad P5 work, dependency
upgrades or asset acquisition.
