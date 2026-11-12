# Half Block — throwaway design probe

Date: 2026-11-11. **Research evidence, not an approved product design or plan.**

## Authorization and scope

The user approved the probe described in the
[design conversation record](2026-11-11-half-block-design-progress.md).
It uses unchanged production mappings, rectangular geometric masks, resource
loading and renderer. All solver/harness code and generated images remain under
`/tmp/opencode/half-block-design-probe/`, explicitly throwaway. No product code,
controls, dependencies, font, clipping, geometry or storage format changed.

The probe answers whether the proposed representation and preservation rules
can produce authored synthetic patterns. It does **not** implement or validate
production pointer gestures, interpolation, preview lifecycle, stroke history,
clipboard, editable reopen, authentic workflows, performance, native compositor
visibility, Windows/macOS, ANSI export or BBS behavior. These remain future
approved-design/implementation validation work. Neither a pixel result nor this
sheet is artist acceptance. No product RED/GREEN or all-tests-green claim.

## Method

- Candidate shared glyphs: active-profile entries in U+2581–U+258F, with original
  integer geometric masks. Original source eligibility is spaces or these
  rectangular blocks. Font-rendered marks and triangles are not candidates.
- For each candidate, solve per-physical-cell FG/BG constraints. Preserve each
  cell's Blink flag and every untargeted pixel in both visible and hidden phases.
  Only selected bright pixels assigned to BG may use the corresponding dark
  index. No unrelated colour may be approximated.
- Rank feasible candidates by substituted-pixel count, retaining source bytes,
  fewer attribute changes, then byte order. This ranking is a research hypothesis,
  **not** final approved product behavior; its shortcomings are findings below.
- Matrix per profile:8 original background colours ×16 requested colours ×16
  selected-quarter subsets ×4 physical Blink-flag combinations =8,192 cases.
  Exact/no-op/approximate/refused are expected classifications, not test failures.
- Additional authored checks cover mixed-colour preservation, Blink BG conflicts,
  unrepresentable three-colour cells, existing odd-origin owners, fixed blank
  pairing, text barriers and an isolated final column. Pairing operates on one
  row only; there is no cross-row partner search.
- Native checks load the existing production resource bundle. They independently
  assert rectangular mask dimensions, compare every visible/hidden pixel against
  the analytical result, and compare decoded PNG pixels with the visible render.
  Every native case is2 cells ×1 row; this is not maximum-size/chunk validation.
- The enlarged sheet adds explanatory labels/grid/target overlays **after** pixel
  assertions. It is not an artwork-export baseline or a proposed final UI.

## Initial probe evidence (before the approved refinements)

All three final commands exit0. Exact argv, duration, log hashes:
`/tmp/opencode/half-block-design-probe/verification-results.json`.

```sh
node /tmp/opencode/half-block-design-probe/probe.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron /tmp/opencode/half-block-design-probe/harness.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh env MOEB5_LOCAL_CONFIG=/home/me/repo/moeB5ius/app/big5/data/default-config.json node_modules/.bin/electron /tmp/opencode/half-block-design-probe/harness.js
```

| Check | Result |
| --- | --- |
| Shipped full-UAO analytical matrix |8,192 classifications:4,056 exact /1,464 approximate /1,680 refused /992 no-op; assertions pass |
| Existing local subset analytical matrix |8,192 classifications with the same status counts; assertions pass. Candidate bytes/approximation geometry can still differ. |
| Additional pairing/preservation checks |Five pairing and four focused preservation checks per profile, plus explicit stroke-order/invisible-change assertions |
| Native local subset |92 cases, exact visible/hidden and decoded static PNG checks, exit0 |
| Native shipped profile |93 cases, same checks, exit0; one additional available rectangular glyph |

Final log names: `analytical-final.log`, `native-local-final.log`,
`native-shipped-final.log`. Machine-readable results: `analytical-results.json`,
`native-results-{local,shipped}.json`. No existing product suites were rerun;
historical separate Fill fixture failures remain unchanged/unclosed.

Initial reconciliation: all82 captured production source/config/font identities
match their pre-probe hashes. `final-reconciliation.json` binds the three scratch
scripts, generated sheets and result manifests. New-document links/whitespace
checks pass; Git shows only the two new design-research documents, unstaged, at
unchanged `p5.1.a` / `b1dcf4f52a8de85565bf7036b6c7f076d18126a9`.

The complete initial source/log/result/image set was copied to the new
`initial-v1/` directory before any refinement edits. Consult that directory for
the initial `analytical-results.json`, native manifests, sheets and reconciliation;
root-level manifests/sheets now describe the refined probe below. Initial logs
remain recorded, not relabelled as evidence for later source changes.

Both native runs use authenticated isolated Xvfb through the tracked wrapper;
the explicit shipped override occurs **after** the wrapper. Software runtime:
`linux-electron-28.0.0-chrome-120.0.6099.56-software`;10×20 cells, baseline17,
`converter-shapes-v1`, unchanged16-colour palette, UMing CN face0, source font
SHA256 `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`.
Shipped mapping fingerprint:
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`;
local subset:
`d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`.

## Findings needing decisions

1. **Retained same-stroke intent versus literal previous pixels.** On black,
   painting top-left cyan14 first needs dark cyan6. Painting bottom-left later
   can make that physical cell entirely cyan14 using full-block FG. If each visit
   treats previous approximations as untargeted artwork, the top remains6. If the
   same stroke retains the accepted requested-colour intents, both quarters can
   become14 without changing pixels outside that stroke's accepted targets.
   Sheet rows13/14 compare these outcomes. **Recommendation, not approval:**
   retain successful requested intents within each stroke; protect earlier
   strokes/artwork, and keep the previous successful result if a new target is
   refused. This needs precise no-op, retry and prefix-publication contracts.
   **Subsequent user decision:** approved (“sounds good”); see conversation
   decision9 in the progress record. Earlier strokes remain protected.
2. **Pixel minimization can fragment a gray quarter.** When gray8's permitted
   dark0 equals the underlying black, a narrow left-block candidate can preserve
   more bright pixels than `▄`, but produces a stripe inside a nominal10×10 tip.
   Row15 shows the shipped8-pixel-wide `▌`; the local subset instead has a narrower
   available candidate. The earlier exact-quarter guarantee for dark colours is
   unaffected. **Recommendation, not approval:** require the new painted10×10
   area to be uniform (requested colour or its allowed dark approximation), then
   minimize substitution within that constraint. Preserve untargeted original
   partial-mask pixels exactly; do not round existing artwork to quarters.
   **Subsequent user decision:** approved (“sounds good”); see conversation
   decision10 in the progress record. The original probe intentionally retains
   row15 as the motivating counterexample, not the approved final output.
3. **A fully invisible approximation should not create edit churn.** Gray8
   top-left on black may approximate entirely to black0. The current throwaway
   solver can replace spaces with a block while changing no pixels in either
   phase (row8). This is an exposed deficiency of the probe ranking, not an
   approved product edit. **Recommendation, not approval:** keep bytes/attributes,
   history, Redo and dirty state unchanged when the accepted result changes no
   visible/hidden pixels; still show approximation feedback. Decide whether such
   an attempted target retains transient intent in the same stroke.
   **Subsequent user decision:** approved (“sounds good”): no document/history
   churn, approximation feedback remains, and transient requested intent survives
   until stroke end. See conversation decision11. The original probe row8 remains
   a counterexample, not the final approved no-op implementation.

The probe confirms ordinary horizontal/vertical halves, quarter/three-quarter
and opposite-diagonal patterns for BG-representable colours. It also demonstrates
localized bright approximation, preserved partner colours, and intentional
Blink/three-colour refusals. It does not claim every mixed-colour pattern fits.

## Example sheets for user feedback

- `/tmp/opencode/half-block-design-probe/examples-shipped.png`
- `/tmp/opencode/half-block-design-probe/examples-shipped.html`
- `/tmp/opencode/half-block-design-probe/examples-local.png`
- `/tmp/opencode/half-block-design-probe/examples-local.html`

All artwork is authored geometric test content, not copied corpus material.
Labels correctly call14/6 cyan/dark cyan. Earlier conversation called14 yellow;
that was the assistant's naming error. The actual pinned yellow pair is11/3;
no palette or corresponding-dark rule is being changed.

## Refined probe — approved rules, not product implementation

After explicit user approval of findings1–3, the throwaway solver now rejects
fragmented painted quarters, keeps original bytes/attributes for visually
invisible results in both phases, and includes a transient stroke-intent model.
The latter is research code, not the production queue/history/input coordinator.
Tests assert bright approximation→exact improvement within a stroke, gray
invisible intent→visible exact output, repeat-visit idempotence, and an unchanged
successful prefix/intent set after a later refusal. Earlier-stroke pixels remain
protected by the separate-stroke comparison.

Fresh refined commands (same argv/configurations/bounds as above) all exit0:

- `analytical-refined.log`:8,192 cases per profile,16,384 total. Exact/approximate/
  refused/no-op classification counts remain identical to the initial matrix;
  output geometry and no-document-change handling are deliberately corrected.
- `native-local-refined.log`:92 exact visible/hidden/decoded-PNG case checks.
- `native-shipped-refined.log`:93 such checks.
- Exact argv, exits, durations and log hashes:
  `/tmp/opencode/half-block-design-probe/verification-results-refined.json`.

Current root-level sheets show gray row8 retaining original spaces (`20 20`),
and row15 using clean quarters rather than a thin stripe. Rows13/14 still compare
separate-stroke preservation with retained same-stroke intent. Initial
counterexample sheets remain in `initial-v1/`. The user approved the three stated
semantic refinements, **not** blanket acceptance of either entire sheet, production
gestures, lifecycle/history behavior or an unwritten design/implementation plan.

## Invocation and probe corrections retained

- First native attempt: exit124. The scratch harness imported the absolute
  `node_modules/electron` package (executable path), so `app` was undefined and
  startup failed before the harness timer. This was a harness invocation/import
  failure, not a product timeout. Log: `native-local.log`.
- Correcting that import to Electron's runtime `require('electron')` exposed an
  explicit `Unsupported unit bytes` rejection (exit1): the throwaway solver had
  selected shipped-only `▌` while testing the local subset. Log:
  `native-local-corrected.log`. A focused read-only reproduction identified
  gray8/quarter subset7. Candidate filtering now uses the active profile;
  the production validator was correct and unchanged.
- Final reruns additionally use production `loadResourceBundle` rather than
  synthetic helper rendering metadata. No resource, assertion or timeout policy
  was relaxed. Earlier logs remain; final evidence uses the corrected scratch
  source identities only. Research limitations above are not silently fixed or
  treated as approved semantics.

Subsequent status: all three refinements and preview/lifecycle direction were
resolved; the user approved the [written design](2026-11-11-half-block-design.md)
after its requested summary, explicitly including normal-release draining to
avoid losing quick clicks. A separate
[implementation plan](2026-11-11-half-block-implementation.md) is now written for
review. Plan approval/execution choice are still pending; no product implementation,
staging or commits are authorized by the probe or design approval alone.
