# Private-Use Drawing Slots Implementation Plan

> **For agentic workers:** Execute with TDD and independent integration review per AGENTS.md. Leave all changes unstaged.

**Goal:** Make the 151 remaining private-use Big5 pairs deliberately placeable without assigning them a visible glyph.

**Architecture:** Add a versioned rendering policy derived from the expanded default, with an exact list of background-only pairs. In the picker, distinguish a placeable blank slot from a glyph and from an unsupported entry. Keep the previous rendering policies available for exact `.mb5` reopen.

**Tech Stack:** JavaScript, Electron Canvas, Node tests, existing Xvfb wrapper.

**Spec:** Approved chat design: separate **Type → Private-use slots**, dim question-mark diamond and explanatory tooltip, exact bytes and two-cell split backgrounds, no marker in artwork or PNG. See the [recorded replay](../../architecture/p5-1b-glyph-coverage-research.md#ptt-term-visual-replay-of-the-remaining-151-pairs).

## Global Constraints

- Preserve every mapping and saved rendering policy. Do not replace a pair with ASCII spaces, invent an outline, use system fallback, or change old project rendering.
- Keep the 129 UMing HK glyphs available and separate. The new policy still has 19,726 visible glyph entries, plus 151 deliberately blank slots.
- Treat the feature as editor/PNG behavior, not evidence of PTT compatibility. No ANSI writer, font bundling, publication, or Git writes.

## Review Focus

- Exact byte matching: an arbitrary PUA mapping or an unsupported pair in another policy must not become placeable.
- Blank foregrounds must not hide either background, even after editing or reopen.
- A legitimate blank slot may be selected and placed, but must not appear in ordinary chooser views or change saved F-key or personal-bank indices.
- Same mapping with a different rendering policy must not silently resolve an old project or admit a blank-slot document.
- Entering, leaving, and switching projects must not leak a stale filter, placeholder, or selected brush into another project.

### Task 1: Bind blank rendering to exact saved resources

**Files:** `app/big5/{supplement-policy,renderer,project,profile-config,supplement-font,resource-bundle}.js`, new exact-pair data under `app/big5/data/`, `test/big5/{project,supplement-font}.test.js`.

- [ ] Derive the 151 exact pairs from the residual manifest minus the pinned 129 HK pairs. Assert equality to the replay's 151 keys and matching profile identities; keep third-party artifacts local.
- [ ] Add failing tests for exact v4 support, policy mismatch in both directions, wrong font resources, and old policies remaining unchanged. Run the focused Node suites and confirm RED for missing policy support.
- [ ] Register `observed-ptt-digits-defined-hk-private-slots-v1`. Derive its glyph table and pinned face roles from the expanded policy, with a separate exact blank-pair set. Keep the existing v4 schema. In the renderer expose a blank-slot predicate and report such pairs as placeable via the existing availability checks. Render a zero foreground mask but paint both backgrounds through the same path as every other glyph; never pass the slot to `fillText`. Keep strict rejection for every other missing glyph.
- [ ] Rerun focused Node tests and verify exact old policy matching.

### Task 2: Wire the picker and verify editing

**Files:** `app/big5/{character-banks,character-bank-view,panel}.js`, chooser styling, config under `app/big5/data/`, `app/moebius.js`, startup and config tests, a focused Electron harness, and `docs/development/character-banks.md`.

- [ ] Add failing catalog and picker cases: the private-use filter contains exactly 151 enabled entries; the ordinary All/Other chooser pages exclude them; HK membership is unchanged; the filter does not appear for legacy projects. Keep full inventory and existing bank indexing unchanged. Verify the separately dimmed icon and tooltip `Private-use slot · Big5 82 64. Normally appears blank. A compatible font may display a glyph.` using the actual pair for each entry.
- [ ] Implement the catalog distinction and Type option. Keep the icon a UI element, not text passed to the artwork renderer. Enable normal deliberate slot selection and drawing; test placement from the existing chooser workflow, rather than adding a second input route.
- [ ] Add the new normal-launch config and directly register the previous expanded, defined-only, 65-glyph, and known legacy configs for reopen. Keep all old configs intact; preserve explicit override precedence.
- [ ] In the focused headless harness, verify all 151 preview tiles contain backgrounds only; place a slot, assert two-cell ownership and exact bytes, test split backgrounds, Undo/Redo, exact `.mb5` reopen, and PNG pixels. Validate an imported exact pair with split SGR, legacy resource reopen, blocked reopen without the new policy, and unchanged representative HK/defined glyph pixels. Verify filter removal on project switch and that normal launch selects the new policy. Run the configured test aggregate and affected bank/startup checks with existing bounds. Record results, request independent review, and leave desktop acceptance separate.

## Execution evidence

- Started on the existing feature checkout at `8a311ab`. No Git writes.
- Exact asset derived from the manifest minus HK additions; all 151 byte
  and Unicode identities matched the pinned replay. Only the versioned new
  policy admits them.
- RED logs: `/tmp/opencode/private-red.log` (unknown v4 policy),
  `/tmp/opencode/private-picker-red.log` (missing catalog membership),
  `/tmp/opencode/private-startup-red.log` (old default path).
- Focused Node: 24/24 (`/tmp/opencode/private-node.log`). Focused Electron:
  all 151 blank split tiles, picker position and selection, PNG comparison,
  Undo/Redo, and exact legacy reopen passed (`/tmp/opencode/private-focused.log`).
- Ruling: leave the underlying All bank index unchanged so existing page and
  F-key positions are stable; ordinary chooser grids omit the slots, but a
  user-selected slot can still be shown by its icon in the active bank row.
- Independent review identified wrong chooser page offsets and repeated
  full-catalog filtering per grid tile. Assignment chooser RED is recorded
  in `/tmp/opencode/private-review-red.log`. Use visible-grid offsets for
  the chooser, retain inventory offsets for the strip, and use each
  rendered tile's availability without rescanning the catalog.
  It also noted that the focused harness uses the actual chooser callback
  and the session stamp separately, not production pointer wiring.
- Production startup passed 14 cases (`/tmp/opencode/private-startup.log`).
  The first aggregate found the retirement scan treating the startup
  harness's browser-context bank import as a local Node require. The scan
  now declares that literal browser-context path alongside the existing
  controller exception; no production module was missing.
- After the review corrections, the focused Electron harness and the
  retirement test (7/7) passed. The configured `test:big5-all` completed
  (1,415/1,415 core, Electron and authentic workflows). The separate
  six-stage bank matrix passed renderer/view/input/persistence but timed
  out in its authentic stage after four corpus cases; its process stage
  did not run. Logs: `/tmp/opencode/private-{review-green,retirement,all-final,banks-final}.log`.
- Isolated process stage passed (`/tmp/opencode/private-bank-process.log`).
  Isolated authentic stage reproduced the 120 s timeout after the same
  four cases (`/tmp/opencode/private-bank-authentic-isolated.log`). The
  stage opens and reopens multiple full-resource windows; the exact
  timeout cause has not been established. No deadline or assertion was
  changed. Startup performance remains a separate backlog item; these
  results do not establish a green six-stage bank matrix.

## Closeout (2026-11-23)

The user accepted the feature and the available verification as sufficient
for closeout. The authentic bank timeout and the production pointer/project-
switch coverage gap are accepted as non-blocking; no further testing is
required for this feature closeout. They are not automated passes: the
timeout and test scope remain recorded above. Startup lag, picker Type
consolidation, and PTT rendering validation remain separate backlog items.
