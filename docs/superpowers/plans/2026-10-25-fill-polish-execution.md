# P5.1.A — Compact centered Fill previews

Date: 2026-10-25

Status: **Latest 14px typography refinement implemented, verified and independently reviewed. Desktop acceptance pending.**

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

## Approved inline-balance refinement

After testing the compact preview version, the user reported the Code /
Foreground / Background presentation still felt unbalanced and the font small.
Read-only comparison confirmed original Moebius uses an inline, vertically
centered sample row rather than our stacked captions. The user approved:

`Code: 0xA262 [glyph]   Foreground: 7 [swatch]   Background: 0 [swatch]`

- Center the whole row horizontally/vertically in the artwork toolbar area.
- Keep each caption, value and preview on one centered horizontal line.
- Labels increase from 10px to **12px**; values from 20px to **22px**, retaining
  Roboto Regular. Native glyph/swatch previews and 48px Fill height stay unchanged.
- Other tool heights, original bank typography, geometry, bytes, preview lifetime
  guards, history, rendering/export and filling behavior remain unchanged.

Status: **implemented and independently reviewed; earlier inline-state aggregate
passed**, separate from the original compact-polish matrix above. The additional
user-requested separation refinement below is now in progress.
Starting clean HEAD `7396cbf` (`fill tuning 1`), committed by the user. Settled
CSS/test refinement assigned to resolved `openai/gpt-6-luna#medium`; Sol owns
independent scoped review and documentation. No worker helpers or Git writes.
Exact baseline/delta and TDD/final evidence will be under
`/tmp/opencode/fill-inline/`. No new desktop acceptance is inferred.

Implementation changes only `app/css/big5.css` and
`test/electron/fill-tests.js`. The first typography RED failed the old 20px value
against 22px. Coordinator review then caught `display: contents` flattening the
three fields: global child ordering could group captions before all values and
previews. A second genuine RED pins inter-group order, exact 24px gaps and visible
first-caption-to-last-preview centering. The fix keeps real flex field wrappers,
6px intra-field gaps and no asymmetric trailing margin.

Corrected configured and explicit full-UAO Fill harnesses both pass, retaining
the original native pixel/split/lifetime/target-cell/authentic/history/save/reopen/
PNG oracles (`review-green-default.log`, `review-green-uao.log`). Public Node
verification reports 932 passed, no failures, one labelled optional local-fixture
skip. The initial aggregate's outer tool invocation timed out at 240 seconds;
captured pass messages alone are not treated as a clean aggregate result.
Coordinator is rerunning `npm run test:big5-all` with an outer tool allowance
covering the script's existing three separate 240s stage limits; no product test
timeout or assertion is increased or relaxed. Final log:
`/tmp/opencode/fill-inline/coordinator-aggregate.log`.

Corrected source identities: CSS
`c7cf40e1a88ee33f5ce3aaac1df908642d128121c65fb79dff026a19b911eee2`;
Fill test `f3300f5f2f7734c96fbb0af72accb77dcc631cfe74741a8f8108f4a5aa265c45`.
The style guide now records 12px/22px inline roles; original bank font sizes,
native preview sizes, 48px Fill height and non-Fill toolbar heights are unchanged.

Independent scoped Sol review: Spec PASS / Quality PASS, no actionable findings
(`/tmp/opencode/fill-inline/review-report.md`). Coordinator aggregate completed
with exit 0: 933 configured tests passed, no failures/skips, and Electron/workflow
stages completed (`coordinator-aggregate.log`). Those results cover the corrected
12px/22px inline state, not subsequent source changes.

### User-requested Code separation and punctuation

The user asked for colons on the labels, then paused further edits to provide
additional feedback. No edits were made during that pause. After clarification,
the user approved keeping **Code: → value → glyph** together, shifting that whole
group left with more separation before Foreground, and keeping the two colour
groups closer together. Values reduce from 22px to **21px**; labels stay **12px**.
The user explicitly said “proceed” after this summary.

Implementation target: 48px Code-to-Foreground gap and existing 24px
Foreground-to-Background gap, complete visible row still centered with no trailing
offset. Native previews, compact height, typography family and editing behavior
stay unchanged. Only CSS, caption punctuation in `panel.js`, and focused Fill
layout/copy assertions change. Status: **implemented, verified and independently
reviewed; desktop acceptance pending**.

Pre-refinement current-state baseline is
`/tmp/opencode/fill-separation-baseline.json`; prior inline work is still unstaged
and must be preserved. Luna/medium implements; Sol owns review/documentation.
New expected RED/GREEN, final source identities, correctly bounded aggregate and
public verification will be recorded under `/tmp/opencode/fill-separation/`.
No Git write action or new desktop acceptance is authorized/inferred.

Expected new RED: old 22px values against approved 21px. Corrected configured and
full-UAO Fill harnesses pass (`green-configured.log`, `green-uao.log`), including
native previews, authentic history/save/reopen/PNG. New assertions pin visible
colon text, caption/value/glyph associations, 48px/24px gaps and visible-row
centering. All pre-existing geometry/pixel/lifecycle/history oracles remain.

Final `npm run test:big5-all` **exited 0**, configured 933 passed/no failures/no
skips plus Electron/workflow completion (`/tmp/opencode/fill-separation/big5-all.log`).
The script's existing three 240s stage limits were unchanged; its outer tool
allowance covered their combined runtime. Public check
`env -u MOEB5_LOCAL_CONFIG npm run test:big5`: 932 passed, no failures, one labelled
optional local-fixture skip (`big5-public.log`). `git diff --check` passes.
Exact commands/exits and scoped source hashes:
`/tmp/opencode/fill-separation/implementation-report.md`.

Final identities: CSS
`0f5df3cf5553dfb326ed76058901b598c05e73e4f5869ce737843525ec882958`;
panel `feab9fe015eaf0379c8702ed154267b76b7a920f4409f443ec7e03d78bc8fd5d`;
Fill test `b63cb4409dfb7070180543b5e0203402fb8f4765582c7f09f48a318bcfbfd24f`.
Current style documentation now records the 12px/21px typography and extra Code
separation. Earlier 22px evidence remains historical, not final-state evidence.

Independent scoped Sol review reports **Spec PASS / Quality PASS**, no actionable
findings (`/tmp/opencode/fill-separation/review-report.md`). It checked current
hashes, actual field ordering/colons/visible centering, exact inter-group gaps and
preserved preview/history/lifecycle oracles, plus successful final aggregate
completion. All changes remain unstaged. Native visual acceptance is still
requested for the final Code-group separation and smaller values.

### Approved subtle typography and shared baseline

The user found 21px values still too large and requested values only slightly
larger than the captions, with aesthetic alignment. The user approved **14px
values / 12px captions**, both Roboto Regular, captions and values on a shared
text baseline, and previews vertically centered beside them. Colons, group order,
48px/24px separation, native previews, 48px toolbar and filling behavior stay
unchanged. This supersedes the earlier 21px typography, not its spacing choices.

Checklist:
- [x] Short in-chat design approved (“proceed”).
- [x] Regression RED for actual baseline and preview alignment; font-size assertions updated.
- [x] Minimal CSS adjustment and configured/full-UAO Fill GREEN.
- [x] Relevant aggregate/public verification and scoped Sol review.
- [x] Final evidence recorded; changes left unstaged for visual feedback.

Resolved implementer: `openai/gpt-6-luna#medium`; no helpers or Git writes.
Sol owns documentation and independent review. Preserve pre-existing unstaged
changes at HEAD `7396cbf`. Logs, baseline and exact evidence belong under
`/tmp/opencode/fill-typography/`. Current style/artist guides describe the approved
14px target; implementation and verification remain pending until recorded below.

Luna escalated after demonstrating the actual-baseline RED and changing the CSS:
the shared baseline passed, but preview/text-pair centering failed. No final GREEN
or aggregate evidence was claimed. Coordinator inspection identified the flex
baseline layout can leave the 18px text pair at the top of a 22px preview-height
group. Sol/medium now owns focused geometry diagnosis and completion within the
same approved design. A test demanding preview/value centers differ by more than
1px was not part of that design; actual baseline equality and preview/text-pair
centering remain the required independent assertions.

Final implementation uses three-column CSS grid: a baseline-aligned middle text
row and equal outer rows center the text pair against the spanning native preview.
No product DOM/JS changes, transforms or guessed positional offsets were needed.
Persisted preview RED measured text center22 versus preview24; independent
test-only center-alignment mutation RED measured caption baseline28 versus value29.
Both focused GREEN runs measure baseline29 for captions/values and center24 for
text pairs/previews, centered in the 48px toolbar. Earlier Luna RED logs were not
persisted; they are not claimed as recovered font-size execution evidence.

Final commands and resource identities are recorded in
`/tmp/opencode/fill-typography/implementation-report.md`:
- Configured and local full-UAO Fill harnesses: exit0, including native pixels,
  split attributes, history, authentic editable reopen and PNG checks.
- `npm run test:big5-all`: exit0; 933 core passed, zero failures/skips,
  90 line-leading Electron PASS records. Existing per-stage limits unchanged.
- `env -u MOEB5_LOCAL_CONFIG npm run test:big5`: exit0; 932 passed,
  one labelled optional local-resource skip, zero failures.
- `git diff --check`: clean.

Independent Sol/low review: **Spec PASS / Quality PASS**, no findings
(`/tmp/opencode/fill-typography/review-report.md`). Exact tested CSS SHA256
`8ff20468606dce114e191f9b129c2360c3af52f17d815591377854df1d139e12`;
Fill tests `bd13e896192e069e89db3781c2da8abd7bc354a1daca98eef78e71eded76ecbe`.
Style and artist guides now describe 14px/12px shared-baseline typography.
Spacing, colons, order, preview geometry and filling behavior remain unchanged.
All changes remain unstaged; automated geometry is not native visual acceptance.
