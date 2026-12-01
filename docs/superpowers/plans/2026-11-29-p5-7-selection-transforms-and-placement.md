# P5.7 Selection Transforms and Placement

The user approved the revised design and implementation plan in chat on
2026-11-29, then authorized execution on `p5.7`. This records the approved
P5.7 [Selection slice](2026-11-26-p5-7-workflow-and-polish.md#selection-transforms-and-placement).

## Design

- While a selection floats, **X** flips left/right and **Y** flips top/bottom,
  including holes. The outer footprint stays anchored at its top-left.
  A relocated pair remains horizontal with its original byte order
  unless replaced by a reviewed same-width glyph. On verified horizontal mirrors
  the physical halves exchange their attributes; unmirrorable glyphs retain
  their bytes and attributes. Audit the supported encoded repertoires. Prefer
  reviewed counterparts, use foreground/background inversion where needed,
  and darken a bright colour only where it must become a background. Preserve
  Blink behavior or leave the glyph alone. Show proposed geometric near-matches
  with pixel examples before inclusion.
- The modes are mutually exclusive and start in **Over** (**O**). Over writes
  fitting whole source characters. **Transparent** (**T**) skips source
  black-background ASCII spaces. **Underneath** (**U**) admits a whole source
  unit only when all of its destination cells are black-background ASCII
  spaces, evaluated after any pending Move clear. Holes never write. Coloured
  spaces and Big5 spaces count as artwork. Preserve whole-unit clipping and
  destination cleanup. If mode filtering leaves nothing to write, retain the
  preview and source. Preserve existing completely off-grid Over Move behavior.
- **Stamp** (**S**) places and retains the preview, its position and its mode.
  A first successful Move stamp clears its original source once in the same
  history step; subsequent stamps copy. Each changed stamp is one Undo step.
  Escape discards the pending preview and retains completed stamps. **Center
  Horizontally** (**=**) centers the outer footprint without changing its row,
  with its left edge at column zero if wider than the canvas. Enter/click
  place and end the preview. The Selection menu exposes these floating actions;
  plain keys keep their normal behavior elsewhere.

## Implementation and verification

- [x] Audit active repertoires and renderer coverage. Add a validated whole-unit
  `transformBlock(block, transform, profile, renderer)` and reviewed lookup. Test
  direct mirrors, inversion/darkening, Blink, split attributes, byte aliases,
  holes and unchanged glyph fallback. No runtime repertoire scans
  per interaction.
- [x] Extend `planBlockEdit` with a placement mode defaulting to Over. Verify
  transformed Move provenance against the exact captured source, distinguish
  filtering from clipping, and retain the planner as the preview and commit
  authority. Test mode rules, overlap, whole-pair boundaries and spill.
- [x] Queue transform, mode, center and stamp in `session-selection.js`.
  Reuse the block render across motion and mode changes when its payload is
  unchanged. Prepare renders and rebase a stamped preview before publishing
  the single history transition; test repeated stamps, stale work, failure
  atomicity, Escape, undo/redo, and committed-only save and PNG.
- [x] Add floating-only input and Selection menu controls through existing
  controller gates. Keep the shortcut reference consistent. Verify trusted
  input, menu state, modal admission, preview pixels and save/reopen on shipped
  resources and local profile-v1 with authentic `503.ans` using the isolated
  headless wrapper and its existing 120-second focused bound.
- [x] Run focused Node tests, measure matched baseline and candidate large
  selection and authentic workloads, run `npm run test:big5-all`, and obtain
  independent Sol review. Leave changes unstaged.
- [x] Obtain separate desktop feedback.

No mapping, project or clipboard format changes are authorized. Drawing Grids
remains closed.

## Glyph audit and approved exceptions

- Inventories checked under the production renderer in isolated Xvfb: the
  shipped private-slots configuration had 19,877 encoded identities; local
  profile-v1 had 171. The shipped mapping is based on the pinned Ruby repertoire,
  with the PTT digit overrides. Unlisted, unavailable and private-slot
  glyphs are relocated with their byte identities and attributes intact.
- The user approved explicit directional partners, such as `┌` ↔ `┐` and
  `╱` ↔ `╲`, even when a font renders the equivalent connections or slope
  with slightly different edge pixels. This does not authorize replacing
  arbitrary glyphs based on visual similarity.
- The approved geometric near-matches are X `▎` ↔ `▉`, `▍` ↔ `▊`, and
  `▌` ↔ `▋`, and Y `▃` ↔ `▅`, with the foreground/background roles
  exchanged. They differ from a literal mirror by one column or row
  (20 of 400 pixels); unavailable counterparts leave the original alone.
  In the shown `▌` example, the ideal mirrored fill spans 8 columns and
  the substitute spans 9; the two counts were transposed in the chat card.
  Their difference and the approved substitution are unchanged.
- Exact checked examples: horizontal `◢` ↔ `◣`, and vertical `▄` with
  exchanged foreground/background before palette darkening. Inversion observes
  which channels actually draw in each half. It keeps a blinking half's
  original background in the hidden phase or skips the substitution.
- The independent review reproduced a missing font counterpart for `⇧`
  under the plain base font. The lookup now checks available targets under
  the active renderer and preserves the source if no target can be drawn.

The first aggregate run exposed a test fault tied to an implementation detail:
reposition used to render the unchanged block and then the candidate, so the
second injected fault formerly still occurred during reposition. The focused
regression still proves a click cannot place after failed reposition. It now
also proves that a transform remains atomic when either of its two required
renders fails.

The independent Sol correction review found no remaining blockers. The
production regression exercises a focused form blocking trusted key and native
menu routes, the actual displayed visible and hidden Blink canvases, and a
mapped but unrenderable arrow counterpart in the plain base-font configuration.

## Verification

- Final Linux/Xvfb `npm run test:big5-all` exited 0: **1,460/1,460** core tests,
  zero failures or skips, plus the Electron and authentic workflow stages.
  It also verified that the edited Keyboard Shortcuts artwork reopens and saves.
  Log: `/tmp/opencode/p57-selection-final-matrix.log`.
- `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron
  test/electron/selection-transform-process-tests.js` passed serially on the
  shipped private-slots configuration, with `--authentic` on local profile-v1
  and authentic `503.ans`, and with `--base-font` on the plain default
  configuration. Logs: `/tmp/opencode/p57-selection-final-{shipped,authentic,base-font}.log`.
  The SHA-256 of `503.ans` is
  `c81d64f4b269847e10609d3b8a4e9b0b377dd2a979eaf0ef9733d85026b9a3e0`.
- In an isolated software-rendered benchmark against `6f85f55`, median preview
  repositioning fell from 54.8 to 38.1 ms on `503.ans` and from 716.4 to 522.0 ms
  on a large shaped selection on an 80×300 canvas (10 observations per version
  and workload). On the large case, X and Stamp took 779.6 and 1,238.9 ms
  respectively (two observations each; no baseline command). This measures
  command and raster time, not desktop compositor latency.
  Log: `/tmp/opencode/p57-selection-final-benchmark.log`.

On 2026-11-30 the user dropped Rotate after trying cell-grid and visual
quarter-turns, including a cell-grid fallback. The edge cases outweighed its
artistic value. The command, shortcut, and supporting code were removed;
Rotate is not a pending acceptance task.

After removal, the focused Linux/Xvfb checks passed with shipped resources,
authentic `503.ans`, and the plain base font. They cover the missing menu
command, rejected obsolete direction, no floating transform on R, and normal
`r` typing. `npm run test:big5-all` exited 0 with 1,459 core tests, no failures
or skips, and all Electron and authentic workflow stages. Logs:
`/tmp/opencode/p57-drop-rotate-{shipped,authentic,base-font,matrix}.log`.

On 2026-11-30 the user reported that desktop acceptance was complete and
accepted the remaining selection tools. This is user-reported acceptance
separate from the automated checks. Drawing Grids remains accepted.
