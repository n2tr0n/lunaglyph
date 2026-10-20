# P4.5 — native Windows post-cache traces (pair 3)

**Status:** investigation only. The user reports that the synced cache build is
still too slow. The cache reduced measured status-query work, but Windows
responsiveness is **not accepted** and P4.5 remains open. No further application
optimization or design is approved by this report.

## Provenance and build check

User-supplied files remain ignored under `.local-corpus/intake/other/`:

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `typing-trace3.json` | 9,378,625 | `2dab516204c3f38fc5c558f2540cdf427938a8751d3a4ea868d20df0e4aaaabe` |
| `moving-trace3.json` | 16,398,238 | `94099d28a80775c473b962a4fece8460700361b2632d59745b0fec144ef8e82c` |

Both parse with actual artwork-renderer CPU samples and no screenshot events.
Both retain the original trace metadata: Intel i7-10700F, 16 logical CPUs,
approximately 32 GiB RAM, Windows NT 10.0.26200, Electron 28.0.0 / Chromium
120.0.6099.56 and `--disable-gpu`. No runtime change was introduced.

Local checkout is clean `P4.5` tracking `origin/P4.5`, HEAD `dcc73aa`
(`second perf test`). Sampled source positions match the cache implementation:
`edit-history.js` `commit` starts at line 71 (formerly 56), `move` at line 65
(formerly 50), and sampled `isDirty` at line 56 (formerly 47). This and the user’s
sync/relaunch confirmation support cache-build attribution, not proof of an exact
capture commit hash. The traces do not embed the full mapping/font identities;
the [previously supplied configuration](2026-10-17-p4-5-windows-trace-analysis.md#user-supplied-resource-identity-follow-up)
remains user-supplied context, not independent capture-time resource verification.

Pair 2 is **not** a post-cache baseline: its source positions matched the old
code, and the user confirmed forgetting to commit/sync before that retest. Its
raw files are preserved; do not mix it into cache-effect claims.

## Observed timings

Original-versus-pair-3 comparisons are descriptive, not a matched statistical
experiment: counts, action pace and recording spans differ. Handler time is not
physical input-to-visible latency; tracing overhead is uncalibrated.

| Measurement | Original | Pair 3 |
| --- | ---: | ---: |
| Text `input` handlers | 30 | 31 |
| Text-handler median | 92.385 ms | 75.840 ms |
| Text-handler p95 | 107.865 ms | 84.695 ms |
| Text handlers over 50 ms | 30/30 | 31/31 |
| Pointer handlers within approximate Move-preview interval | 76 | 105 |
| Those pointer-handler median / p95 | 96.946 / 106.887 ms | 60.606 / 68.896 ms |

The Move interval spans the first through last sampled `paintPreview` stack;
pointer handlers are selected by start timestamp within that interval. It may
contain low-cost movement and other UI work, not exactly one event per cell
position. Across the entire new Move recording, 66 of 660 pointer handlers exceed
50 ms; the full-recording 0.288 ms median is dominated by cheap events and is
**not** a preview-position latency. Unlike the original Move recording, the new
one has no preparatory text-input events.

## What the cache changed, and what remains

CPU shares below exclude idle/program/root leaf samples. Inclusive rows overlap
and **must not be added together**, nor treated as stopwatch durations.

- Typing: inclusive `session.snapshot()` stacks fall from **33.7%** of attributed
  samples to **5.4%**. The read-only status-query problem is no longer the main
  typing cost. Some first-query validation/hashing remains intentionally.
- Typing now spends **43.4%** in edit-history `commit` stacks (45.1% in the
  ordinary-input interval), versus **20.7%** in rendering. Its largest leaf costs
  include structured cloning **16.8%**, freezing **12.8%**, canonicalization
  **12.5%**, renderer own work **9.5%**, and glyph painting **5.5%**.
- During the new Move-preview interval, candidate planning via `planBlockEdit`
  accounts for **47.5%**, rendering **36.2%**, and `paintPreview` as a whole
  **55.3%**. These overlap. Whole-recording snapshot stacks are only about **3.2%**
  (165.2 ms of 5,237.0 ms attributed samples), compared with **42.9%** originally.

Source paths explain the residual work:

1. `app/big5/edit-history.js:74–89` copies/validates `next`, transaction `before`
   and transaction `after`, compares full documents/contexts, and freezes them.
   `app/big5/history.js:31–34` additionally hashes document states repeatedly and
   clones/freezes the accepted state. Each actual edit still pays this cost; the
   approved cache only avoids repeating unchanged dirty queries.
2. `app/big5/session-selection.js:51–64,128–132` runs `planBlockEdit` on each
   preview position and renders both the block artifact and full candidate
   document. `app/big5/block-edit.js:70–136` repeatedly validates/detaches the
   source snapshot/block, verifies captured Move content, constructs a complete
   candidate and freezes its result. This occurs before committing artwork.
3. `app/big5/renderer.js:77–99` clones/validates the render input and repaints all
   document glyphs. Rendering remains substantial, but is not the sole cause.

The next design should address **per-edit history work for typing** and
**per-position candidate planning/rendering for Move**, rather than widening the
dirty-answer cache. This is a prioritization from measured stacks, not approval
to remove copies or validation. Any design must preserve external-candidate
validation, complete history context/order, byte/split-colour identities, preview
clipping/overlap/source-clearing semantics, save-state behavior and PNG equality.
Do not drop/coalesce edits, trust arbitrary frozen objects or change GPU settings.

## Reproduction and verification

The unchanged local analyzer and a small pair-3 driver are under
`.superpowers/sdd/2026-10-17-p4-5-performance/windows-analysis/`:

```sh
python3 .superpowers/sdd/2026-10-17-p4-5-performance/windows-analysis/round3.py
```

Exit 0. `round3-summary.json` recomputes both original and pair-3 summaries with
the same analyzer. Profile-clock reconstruction ends within 24 microseconds of
the last chunk for all four files. Nonpositive sample deltas are omitted from
attributed time but preserved in summaries. `comparison3-details.json` retains
selected inclusive times and approximate preview-handler statistics.

| Local artifact | SHA-256 |
| --- | --- |
| `analyze.py` | `e942e17878f4dafa61a64e526546e24a5de7eea22fc5affc4bc7da5e77f25320` |
| `round3.py` | `cdc3df09d75b9a8fdc0fe4123b5e84f99eb9480836954daad94bd31ddc667e1c` |
| `round3-summary.json` | `9403e0bd79156cacf6d0a2d5869e4afd99587a3d7ead9ce366aa3ff1b42cadfc` |
| `comparison3-details.json` | `e075842d373b9ffc1ab0a5bceabff1c889a70c06104567a249b7b6cd7fe999de` |

No application, test, resource or runtime files changed for this analysis. Product
tests are not rerun or claimed anew for documentation/analysis-only work. Native
Windows user acceptance, overall performance budgets and P4.5 exit remain pending.
