# P4.5 — first native Windows trace analysis

**Status:** measured investigation, not an approved optimization, matched final
baseline, performance budget or P4.5 exit. No application code changed by this
analysis. Native direct saving is user-supplied evidence; viewer import and
input-to-visible latency are not established.

Subsequent approved work: the [bounded dirty-check cache execution](2026-10-17-p4-5-dirty-cache-execution.md)
records the later design approval, implementation and separate Linux measurements.
This report retains the original trace-analysis scope and limitations.

## Provenance

The user supplied these two recordings under ignored `.local-corpus/intake/other/`:

| Recording | Bytes | SHA-256 |
| --- | ---: | --- |
| `typing-trace.json` | 19,652,610 | `b0c7ca3ff60040740ca4d35702cdde90e4375deed92e26638867bf244ff3016a` |
| `moving-trace.json` | 14,815,356 | `5f92431a46a101f3d149d9a4c75513fee3bc7d0823f80b9373aedef1e43f0d5e` |

Both parse as native trace JSON with renderer CPU ProfileChunks. Metadata agrees:
Electron 28.0.0 / Chromium 120.0.6099.56, Windows NT build 10.0.26200,
Intel Core i7-10700F @ 2.90 GHz, 16 logical processors, approximately 32 GiB RAM,
and the `--disable-gpu` command-line flag. These are recorded metadata, not a
cross-platform resource-equivalence check or direct hardware-utilization reading.
Full command lines, absolute source URLs and raw recordings remain local.

Checkout inspected: clean `P4.5` tracking `origin/P4.5`, HEAD `8b474b2`
(`big5-diag v2`), committed by the user. The recordings do not encode Git HEAD,
so this does not independently prove the exact capture revision. Existing artwork
intake records and the unrelated image in `other/` were not modified.

### User-supplied resource identity follow-up

The user subsequently pasted the diagnostic session's complete identity:

```json
{
  "columns": 80,
  "rows": 23,
  "profileHash": "c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6",
  "rendering": {
    "id": "converter-canvas-v1",
    "fontHash": "fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2",
    "faceIndex": 0,
    "cellWidth": 10,
    "cellHeight": 20,
    "fontSize": 20,
    "baselinePx": 17,
    "palette": [
      "000000", "800000", "008000", "808000",
      "000080", "800080", "008080", "c0c0c0",
      "808080", "ff0000", "00ff00", "ffff00",
      "0000ff", "ff00ff", "00ffff", "ffffff"
    ],
    "geometryVersion": "converter-shapes-v1",
    "runtimeFingerprint": "win32-electron-28.0.0-chrome-120.0.6099.56-software"
  }
}
```

This records the queried session's configuration, not an independently verified
binding to both earlier recordings. The user confirmed that both captures used
fresh documents at View → Actual Size. This is user-reported capture context,
not independently measured zoom evidence. Capture revision and tool/edit mode
still need confirmation.

## Method and measurement limits

Reproducible local analysis and full numerical output:
`.superpowers/sdd/2026-10-17-p4-5-performance/windows-analysis/{analyze.py,summary.json,analysis.log}`.
Run `python3 .superpowers/sdd/2026-10-17-p4-5-performance/windows-analysis/analyze.py`.
Summary SHA-256: `8ec7f560f3cd4013f3c643e16d1f5256cd13e88ba11a15415b1724c4642a9d1f`.
Final checks revalidated both input hashes, renderer-main thread identities and
input-event medians directly from the raw recordings. Documentation links and
`git diff --check` passed; app/scripts/tests/packages were unchanged. No product
tests were rerun for this documentation/analysis-only change.

- Select the artwork renderer by CPU frames in `app/big5/session.js`, not the
  separate DevTools renderer. Trace chunks are emitted on sampler threads;
  the corresponding `Profile` event identifies the sampled renderer-main thread.
- Reconstruct nodes/parents and sample times from Profile start/timeDeltas.
  Reconstructed end times agree with final chunk timestamps within 1 ms.
  Five typing/three moving nonpositive deltas are omitted from attributed time;
  the tiny raw values are retained in the local summary.
- Self time assigns each positive sample interval to its leaf. Percentages use
  sampled intervals excluding `(idle)`, `(program)` and `(root)`; they include GC.
  These are sample attribution estimates, not OS CPU percentages or stopwatch
  timings of individual function calls. Inclusive time deduplicates recursive
  frames per stack and **must not be summed across rows**.
- The moving recording includes 26 preparatory text-input events. Separate its
  preview-planning interval (first through last sampled `paintPreview` stack)
  from that typing. This approximate interval may include selection, placement,
  gaps and overlapping UI work; it is not a pure per-position command benchmark.
- Native EventDispatch durations below describe handler intervals, not physical
  keypress-to-visible-pixel latency. DevTools/tracing overhead is not calibrated.
  No screenshot events were observed in either recording.

## Observations

### Input handlers are doing substantial main-thread work

Nearest-rank p95, durations in milliseconds:

| Recording / event | Count | Median | p95 | Maximum | Over 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Typing / `input` | 30 | 92.4 | 107.9 | 108.6 | 30 |
| Typing / `keydown` (mixed keys) | 67 | 101.5 | 107.6 | 118.4 | 35 |
| Moving / preparatory `input` | 26 | 92.2 | 103.3 | 106.0 | 26 |
| Moving / `pointermove` (mixed phases) | 247 | 6.8 | 101.2 | 109.0 | 52 |

The later heavy keydown sequence is consistent with the user's F-key exercise;
the trace events themselves do not identify every physical key. Low-cost
pointer events dilute the moving median, so it must not be described as a
6.8 ms preview-position cost. The captures contain more actions than the
guide's twelve-keystroke examples; do not silently equate their workloads.

### Repeated document maintenance is a major measured cost

Whole-typing artwork renderer, approximately 7,594.9 ms of attributed sampled
time across a 16,712.6 ms CPU-profile span:

| Leaf/self work | Share of attributed sampled time |
| --- | ---: |
| History canonicalization, `history.js:4` | 19.9% |
| Recursive freezing, `util.js:12` | 13.6% |
| `structuredClone` | 11.0% |
| State validation, `model.js:7` | 7.2% |
| Renderer `render` own work, `renderer.js:77` | 7.0% |
| Profile lookup, `profile.js:49` | 6.8% |
| Pixel painting, `renderer.js:46` | 4.0% |

Inclusive `session.snapshot()` stacks account for **33.7%** of that typing
sample attribution; inclusive rendering is **15.2%**. In the ordinary-text
input interval specifically, snapshot stacks are **30.9%**, and edit-history
`isDirty` stacks **24.6%** (overlapping, not additive).

The approximately 6,144.5 ms preview-planning interval has 4,510.7 ms of
attributed samples. Inclusive snapshot stacks account for **42.5%**, preview
painting/planning stacks **30.7%**, and rendering **21.0%** (also overlapping).
Its prominent leaf costs include freezing (21.8%), lookup (12.2%), state
validation (11.4%), renderer own work (11.4%) and canonicalization (8.3%).

### Source explanation

- `app/big5/session.js:37–42`: every status snapshot computes `history.isDirty`.
- `app/big5/edit-history.js:47`: that dirty check validates the editor snapshot;
  `app/big5/history.js:22` validates state again and computes content identity.
- `app/big5/history.js:4–9`: content identity recursively sorts/copies the entire
  state, JSON serializes it and hashes it. Commit also checks several identities.
- `app/big5/input.js:292–301,343–410` and controller ingress/publication repeatedly
  request status, including during pointer movement. Thus an apparently read-only
  status query can trigger document-wide work, without any artwork change.
- `app/big5/edit-history.js:30–35,56–74` clones/validates/freezes complete
  snapshots/transaction context. `session-selection.js:55–64` additionally plans
  and renders both block and candidate document at each preview position.

The evidence supports excessive repeated document maintenance as a common cost
for typing and movement. It does **not** establish a single exclusive cause,
make rendering free, or identify a GPU toggle/encoding-specific key fix.

## Recommended next bounded design — not implementation approval

Investigate avoiding repeated dirty/identity/status computation for **internally
owned immutable snapshots**, before changing the renderer or input scheduling.
This directly targets measured work shared by both reported interactions.

The design must keep validation of external/mutable candidates, exact-byte and
per-half attributes, saved-state identity, complete-context Undo/Redo and history
order unchanged. `Object.isFrozen()` alone is not proof of deep immutability or
trusted ownership. Mark-saved, historical save completion, Undo/Redo, uncommitted
strokes, resource/document changes and caller mutation need explicit tests.
Do not introduce global identity caches, skipped ingress checks, dropped/coalesced
edits, new storage/API semantics or GPU changes by implication.

Before approving optimization, confirm capture revision and capture-time
zoom/tool/edit mode and association with the supplied session identity; repeat a
matched workload to assess variation. The user supplied dimensions and exact
mapping/font/rendering identities above, but these are not fully encoded by the
traces themselves. Linux command-completion probes and Windows
handler durations are different metrics and cannot be directly compared.
Propose latency/throughput/memory regression budgets from that matched baseline
and review them alongside the bounded design before implementation, as required
by the [P4.5 plan](2026-10-17-p4-5-performance-plan.md).
