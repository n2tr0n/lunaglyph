# P5.1.A — Compact centered Fill previews

Date: 2026-10-25

Status: **Implementation, automated verification and independent review complete; desktop acceptance pending.**

## User direction and approved slice

The user approved the readout (“that's brilliant”), then requested centered
readouts, typography matching the new glyph-bar/selector style, character and
colour previews like Moebius, and a smaller upper bar **only while Fill is active**.
The user accepted the proposed 48px Fill height, reused bank typography/preview
style and incremental conventions with “add top-bar sameness enforcement across
all tool tabs to final-polish, then proceed”.

The requested cross-tab enforcement was appended to `docs/final-polish.md` before
implementation. It is deferred; other tools remain at their current toolbar
height in this slice. No global restyle or Fill algorithm change is authorized.

Scope: centered Code / Foreground / Background groups, existing bundled Roboto
Regular 20px values and subdued glyph-bar labels, native rendered glyph preview
in a black 22×22 surround with pale-cyan guide, physical-half colour swatches,
48px Fill-only toolbar, reusable style roles/properties for later incremental use.
See [UI style conventions](../../development/ui-style.md).

The glyph preview represents the complete hovered unit with both split attributes;
the byte ID and physical-half numeric colour readouts remain exact. Preview work
must be latest-wins and inert after leave/tool/document/modal/blur/blocked/closed/
resource/disposal invalidation. Same-document edits/history update valid hover.
No artwork, cursor/selection, palette/brush, focus, history, fill-click semantics,
storage, export geometry, fonts/mappings or asset dependencies change.

## Workspace and ownership

Current `p5.1.a`, starting HEAD `e17b9e1` (`fill v1`), committed by the user.
Pre-product snapshot: `/tmp/opencode/fill-polish-baseline.json` (329 source/test
file identities and contents). The backlog addition is coordinator-owned work.
No staging, commits, branch/worktree changes, pushes or publication.

Cross-layer async-preview/lifecycle and viewport geometry work assigned upfront
to resolved `openai/gpt-6.1-sol#medium`. No worker helpers/reviewers. Coordinator
Sol owns independent final review, evidence verification and documentation.

## Verification and acceptance

### Implemented delta and TDD

Five source/test files changed relative to `fill v1`:
`app/big5/{controller,panel}.js`, `app/css/big5.css`, and
`test/electron/{fill-tests,freehand-faults}.js`. No input/core Fill algorithm,
model/storage/export, font assets or original bank metrics changed.

The controller captures both unit-half attributes; the panel renders through
existing `renderer.renderGlyph`, with deduplication, latest-generation ownership,
lifecycle retirement and production idle tracking. Physical-half text/swatch
values remain distinct from the full-glyph preview. Errors clear the preview,
remain visible and do not fail artwork edits. CSS applies shared tool-context
tokens to centered Fill only, preserving 264px for other tools. Diagnostics are
scrollable; Fill's chooser uses window-scoped positioning to avoid 48px clipping.

Expected initial RED: toolbar was 264px instead of 48px (`red.log`). A separate
chooser RED exposed its inherited 32px overlay (`chooser-red.log`); only Fill's
overlay positioning changed. Final tests cover actual native glyph pixels and
split attrs, black/coloured swatches, loaded Roboto, centering, ASCII preview
placement, aliases, reuse across halves, direct/native history updates, gated
latest-wins and failure/stale/tool/blur/modal/document/resource retirement,
asynchronous manager opening, and target-cell/scale invariants. Original Fill
literal region/refusal/history/save/reopen/PNG oracles remain.

### Final sequential verification

All **15 correctly invoked final checks exited 0**. Exact commands, exits, elapsed
times and log paths: `/tmp/opencode/fill-polish/results.json`. This file also
retains one invalid combined-stage invocation, explicitly excluded from passing
checks. Complete report: `/tmp/opencode/fill-polish/implementation-report.md`.

| Check | Command after focused prefix / log |
| --- | --- |
| Configured Fill | `node_modules/.bin/electron test/electron/fill-harness.js` / `fill-configured.log` |
| Full-UAO Fill | Same with `--config app/big5/data/default-config.json` / `fill-fulluao.log` |
| Toolbox / panel / input | Separate `node_modules/.bin/electron test/electron/editing-harness.js --toolbox`, `--panel`, `--input` / `editing-*.log` |
| Eyedropper | `node_modules/.bin/electron test/electron/eyedropper-harness.js` / `eyedropper.log` |
| Line / Rectangle / Ellipse | Separate corresponding `test/electron/{lines,rectangles,ellipses}-harness.js` Electron invocations / matching logs |
| Full-UAO artist new / ordinary / split | Separate `node_modules/.bin/electron test/electron/artist-workflow-harness.js --new --config app/big5/data/default-config.json`, then `--ordinary` and `--split` / `artist-*.log` |

Focused prefix: `timeout --kill-after=5s 120s bash scripts/headless-run.sh`.
Remaining top-level checks:

- `env -u MOEB5_LOCAL_CONFIG npm run test:big5`: **932 passed, no failures, one
  labelled optional local-fixture skip** (`public-core.log`).
- `npm run test:big5-all`: **933 configured Node tests passed, no failures/skips**,
  plus all Electron/workflow stages (`aggregate.log`); existing three separate
  240s headless group bounds retained.
- `npm run test:big5-banks -- --config app/big5/data/default-config.json`: all
  six sequential bounded headless stages passed (`banks-six-stages.log`).

Coordinator independently reran configured Fill successfully
(`coordinator-fill.log`) and verified all **338** source/script identities around
the matrix (329 baseline files plus nine existing scripts), all 15 successful
command/log hashes, and configuration/mapping/font/Roboto/OFL identities.
Before/after source manifest SHA-256 is identical:
`23f886e8de977f571559dc0573ba7d3b68b7c76c5a7cdeeaf4c19ccd0e7e0f6b`.
The supplied baseline delta contains only the five files listed above.

Configured profile fingerprint:
`d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`;
explicit full-UAO:
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`.
Artwork uses the same UMing face 0, font SHA-256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`,
10×20 cells and Linux Electron28/Chrome120 software renderer. UI Roboto remains
the screened bundled asset, SHA-256
`d7598e12c5dbef095ff8272cfc55da0250bd07fbdecbac8a530b9b277872a134`.

Two invocation errors are disclosed, not counted as product failures or hidden
retries: unavailable `python` (corrected to `python3`), and passing three mutually
exclusive stages to the editing harness (corrected to separate stage commands).
No assertions, resources or timing limits were relaxed. The earlier unexplained
F-key-repeat bank transient did not recur; this bank matrix passed without retries.

Independent Sol review reports **Spec PASS / Quality PASS**, with no actionable
blocking or nonblocking findings. It verified all 338 source/script identities,
five resource records and 29 report evidence hashes; inspected async preview
retirement/dedup/failure, exact split preview pixels, Fill-only compact geometry,
modal recovery and the added asynchronous manager regression. Local report:
`/tmp/opencode/fill-polish/review-report.md`.

User-reported desktop acceptance remains pending. Try normal `npm start`:

1. Enter Fill and check the centered 48px toolbar, bank-style typography, native
   character preview and foreground/background swatches, including black.
2. Hover both halves of split-colour artwork: full preview retains both colours;
   numeric colours/swatches follow the hovered half. Move away/change tools and
   verify old previews do not linger.
3. Switch Fill ↔ other tools: other tools retain their old height, artwork scale
   stays unchanged, and drawing/filling still targets the intended cells.

These are requested checks, not manual pass evidence. A separate concurrent
change in `docs/platform-readiness.md` was not made by this task and is preserved
untouched. All task changes remain unstaged; no Git write action. Cross-tab
sameness remains in final polish, not implemented globally. Headless results do
not establish Windows/macOS readiness or BBS fidelity.
