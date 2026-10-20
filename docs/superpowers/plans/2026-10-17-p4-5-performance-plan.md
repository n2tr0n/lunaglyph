# P4.5 Performance and responsiveness

**Status:** P4.5 closed on 2026-10-19 against the agreed usable-performance scope.
Implementation and approved local gates are complete; user-reported Windows
acceptance is “fast enough to use for now.” See the [closeout and P5 handoff](2026-10-19-p4-5-closeout-p5-handoff.md).
Broader native matched/cold and input-to-visible/frame/full-app-memory profiling,
Moebius parity, and further optimization are not claimed; further optimization is
deferred to P6.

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
records reduced status work but the user's continued sluggishness report at that
time. Subsequent feedback after the single-history change was that Windows "feels
pretty speedy"; the user confirmed this covered both typing/F-key typing and
selection Move. This is scoped user-reported interaction acceptance, not updated
measurements or broad Windows release validation; the launch mode was not explicitly
identified. Before that acceptance, the user had approved the
single-authority history direction, guided by the supplied original Moebius
source and then approved its
[written specification](2026-10-18-p4-5-single-history-design.md), including the
slice-level performance gates. The
[implementation plan](2026-10-18-p4-5-single-history-implementation.md) was approved
and executed inline with independent Sol review. The
[execution ledger](2026-10-18-p4-5-single-history-execution.md) records passing local
performance gates and the full automated matrix. Scoped native Windows interaction
acceptance is recorded; no new traces or matched latency figures are available, and
Move-preview planning/rendering remains unchanged. This feedback does not establish
Moebius parity. The user's subsequent explicit closeout request closes P4.5 with
the broader measurement work deferred, as recorded in the handoff.
The user's clarified acceptance is **fast enough to use for now**; further speed
and optimization remain desirable, but no additional implementation is authorized.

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

**Closeout decision (2026-10-19):** the user explicitly requested full P4.5 closure
and transition to P5 after accepting both Windows interactions as usable and moving
further optimization to P6. Approved local budgets, correctness tests and independent
review are recorded; native usability acceptance is user-reported. Broader matched/
cold native workloads, presentation timing and full-app memory profiling are
explicitly deferred, not silently counted as passing. The requirements below are
the original plan; the closeout handoff records the final accepted scope.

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
