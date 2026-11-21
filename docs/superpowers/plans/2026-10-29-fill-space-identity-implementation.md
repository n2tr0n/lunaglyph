# Genuine Spaces and Hidden Glyph Protection Implementation Plan

> **For agentic workers:** Used the selected Sol-led inline method with `executing-plans` and TDD, then one independent scoped Sol review. Project Git rules override generic commit steps. **Approved bounded implementation and automated verification complete; desktop feedback pending.**

**Goal:** Fill real spaces according to background colour without treating invisible non-space characters as empty space, for every supported colour.

**Architecture:** Correct classification in the existing original-state surface graph before region discovery. Admit ASCII spaces first; keep fully hidden non-space units out of the graph, including block characters. Remove the hidden-ordinary-glyph fallback. Preserve the existing safe partial-fill planner and protected-unit pairing boundaries; no new renderer, document representation or API.

**Tech Stack:** Existing CommonJS, Node tests, Electron28/Chrome120 software rendering, authenticated Xvfb wrapper; no dependencies/assets.

**Spec:** User-approved chat distinction: a genuine empty space matching the source background is eligible; a non-space glyph with matching FG/BG is not, **for any colour**. This supersedes hidden-nonblock eligibility in the [current Fill design](2026-10-28-visible-colour-fill-design.md). The user approved this written plan after its summary, including the mixed two-cell boundary rule.

**Inspected baseline:** clean checkout, HEAD `b0ae54a` (`closing in on fill logic`); recheck branch/status/log before execution. Earlier test results are historical, not evidence for this change.

## Global Constraints and Exact Rules

- A genuine space means the existing one-byte `0x20` identity, not any visually blank glyph or Unicode alias. No new encoding exception for Big5/fullwidth space.
- Classify spaces **before** testing attribute equality. A space remains eligible when FG equals BG; match its BG, never its unused FG.
- A non-space unit is fully hidden when **every occupied physical cell has FG equal to its own BG**. Protect the entire byte-owning unit: no nodes, no traversal bridge, no writes, no pairing-helper use. This includes ASCII text, Big5 Han/symbol aliases, full blocks and all14 approved partial blocks.
- The two physical halves may have different colours while each independently satisfies FG=BG; the entire non-space unit is still protected.
- Ordinary text/lines/frames/triangles remain barriers regardless of whether their attributes match. Remove their current all-hidden flat-surface exception.
- **Mixed Big5 boundary, reviewed and approved:** a supported block with at least one contrasting half is not fully hidden under this plan. Retain existing supported-block traversal and approved whole-partial replacement, including its intentional overwrite of the other colour. Do not silently introduce per-half protection or a new split-glyph editing rule.
- Protected glyphs are barriers, not failed selected cells: do not include them in `FILL_SKIPPED` counts. The defensive conversion-planner handling of nonspace BG requests may remain, but ordinary region discovery must no longer generate those requests.
- Source connectivity is computed before edits. Keep four-way adjacency, same-source-colour no-op, safe maximum-coverage bright pairing, skipped unrepresentable spaces, prerequisite errors, and one render/guard/history commit for changed results.
- Full blocks created from bright spaces are now actual non-space content. If a later colour edit makes all their FG/BG pairs equal, this rule protects them too; do not add provenance-based exceptions.
- Equality cases cover colours0–7 because stored BG is0–7; destinations may remain0–15. Do not admit invalid bright BG data merely to test equality.
- Preserve byte aliases, source metadata, per-cell attributes, cursor/selection context, save/reopen and PNG behavior. No font/mask/model/storage/iCE/IME changes.
- Leave changes unstaged; no commits, staging, reset, push, user-file overwrites, publication or dependency installation.

## Review Focus

1. All eight valid equality colours: actual spaces still fill, matching-attribute nonspaces do not (Task1).
2. Hidden continuation cells/aliases cannot bridge disconnected islands, including differently coloured flat halves (Task1).
3. Invisible blocks cannot bypass the protection via geometric-mask classification or bright pairing (Tasks1/2).
4. A protected seed leaves bytes, context, dirty checkpoint and Redo unchanged and reports a barrier rather than skipped work (Tasks1/2).
5. Updated proof must use real desktop-input routing and preserve the exact supplied file; old BG-only/hidden-bridge fixtures are not evidence of success (Task2).

## Task 1: Correct Eligibility and Pin Core/History Semantics

**Files:** modify `app/big5/fill-surface.js`; tests in `test/big5/fill-surface.test.js`, `fill-edit.test.js`, `session-fill.test.js`, `fill-partial.test.js`, `fill-conversion.test.js`, `fill-skip.test.js`. Inspect `fill-input.test.js` and `fill-pointer.test.js` for affected fixtures; do not rewrite unaffected routing tests.

**Interfaces:** `findFillRegion(state, point, profile)` remains `null | {color,writes:[{index,channels}]}`. `null` yields existing `FILL_BARRIER` in `planFill`. No changes to Fill request, session API or history diagnostic admission. Bright conversion may only use real spaces and partial owners actually selected by the revised graph.

- [x] Add RED table tests for each colour0–7: ASCII space with equal and unequal FG/BG fills to a different ordinary destination; equal-attribute ASCII `A`, Big5 ordinary glyph, `█`, and each approved partial block remain unchanged barriers. Test both physical Big5 seeds. Add one bright-space pair case with equal FG/BG to catch accidentally classifying spaces as protected.
- [x] Add RED topology literals: a one-row hidden text/glyph/block between matching spaces cannot connect them; a two-cell hidden unit cannot bridge rows through either half. Both halves `{fg:2,bg:2}` / `{fg:4,bg:4}` remain whole-unit barriers. Contrast control `{fg:2,bg:0}` retains existing visible-block behavior.
- [x] Add RED session case with an existing Redo/saved checkpoint: clicking a fully hidden unit reports `FILL_BARRIER`, creates no render/history change and preserves exact bytes/context/dirty/Redo. Clicking an adjacent actual space changes only its original connected component; one Undo/Redo restores exact context.
- [x] Run `node --test test/big5/fill*.test.js test/big5/session-fill.test.js`; save full RED log under the existing evidence root in a new `space-identity/` subdirectory. Expected: new hidden-text/block assertions fail because the old graph admits those units; space controls pass. Investigate fixture errors separately.
- [x] Implement the minimal classifier correction: handle `0x20` first; exclude a fully hidden nonspace unit before known-block geometry; remove the final hidden-nonblock `add(...,["fg","bg"],flat)` branch. Do not change geometry or the graph's adjacency/BFS algorithm.
- [x] Deliberately replace superseded hidden-glyph fill/bridge oracles with unchanged/barrier and disconnected-component assertions. Keep literal byte/alias/context coverage. End-to-end hidden BG cases no longer produce skipped notices; retain a direct defensive conversion test if useful. Retain mixed visible-block tests per the explicit rule above.
- [x] Run the same focused command. Expected: zero failures and no unexpected skips; preserve full log/count. Run `env -u MOEB5_LOCAL_CONFIG npm run test:big5`; report failures by name, not merely final counts. No product GREEN claim from documentation checks.

## Task 2: Production Proof, Scoped Review and Checkpoint

**Files:** `test/electron/fill-tests.js` (`visibleProof` and a dedicated hidden-vs-space proof slice), `test/electron/fill-harness.js` only if routing that slice requires it; current Fill design/checkpoint and execution ledger for status. Reuse the proof runner rather than building another harness.

**Interfaces:** use production `ui.command`, trusted pointer injection, exact context helper and pinned renderer. Keep optional `MOEB5_FILL_USER_DEMO` proof pinning; never modify its source file. Preserve existing `visibleProof` return shape and complete marker.

- [x] Build a small synthetic proof project with separately connected space regions and fully hidden non-space barriers. Include FG=BG spaces, hidden ordinary ASCII/Big5, hidden full/partial blocks, and one split hidden unit. Use at least nonblack colour2 as well as black; cover other equality colours in Node tests.
- [x] Before implementation, run this slice against the old classifier if added first; otherwise rely on Task1's observed RED and label this as integration verification, not a second RED claim. Pointer clicks on each hidden seed must preserve full state/context/pixels/Redo; matching actual spaces must fill without revealing or crossing the hidden glyphs. Assert one full-context Undo/Redo for changed work.
- [x] Confirm the existing actual-user-file proof still fills safe background and all five grey blocks while preserving labels, isolated spaces and protected existing blocks. Its SHA256 is `3c21a754c27fac47205917d3a512bcb8ee751bf278befb0a70c54cea3f454b27`; a changed/unavailable file is a named fixture prerequisite, not a substituted synthetic pass.
- [x] Run genuine save/reopen, continued edit and exported PNG pixel comparison for the hidden-vs-space proof. A hidden glyph must still have its exact encoded identity/attributes after reopen; the proof must not rely on visual equality alone.
- [x] Run the command below with a fresh artifact directory. Expected: exit0, new hidden-vs-space assertions and existing actual-file complete markers. Use pinned software rendering, authenticated isolated Xvfb; no user-desktop display, timeout increases or weakened assertions.

```bash
MOEB5_FILL_PROOF=1 MOEB5_FILL_USER_DEMO=.superpowers/sdd/2026-10-28-visible-colour-fill/proof-green/visible-fill-demo2.mb5 MOEB5_FILL_ARTIFACTS=.superpowers/sdd/2026-10-28-visible-colour-fill/space-identity/proof timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js --config app/big5/data/default-config.json
```

- [x] Inspect old `interactions`/`races`/`authentic` fixtures in `fill-tests.js`: several still assume BG-only Fill and hidden-glyph bridges from earlier work. Do not count them as tested by proof mode or silently relabel them GREEN. Record their remaining migration as whole-feature work; this bounded task does not authorize implementing missing controls or inventing authentic region literals.
- [x] Run the relevant final focused/public/proof checks after changes. Record exact commands, exit/counts/config/resource hashes and user-file unchanged hash; run `git diff --check`.
- [x] Resolve the latest available Sol ID/medium variant explicitly and request one read-only scoped review of classifier, topology/history tests and production proof. No per-task reviewer waves or reviewer helpers. Fix important findings with observed RED→GREEN and rerun affected matrix.
- [x] Update the current design with precedence of this approved rule, checkpoint with exact file/procedure/results, and existing progress ledger. Do not claim desktop acceptance, complete Fill controls, full authentic acceptance, Windows/macOS or BBS compatibility.
- [x] Return the plan's scope changes and concise verification to the user; request a focused same-file desktop check only after automated proof. Leave code unstaged and user material untouched.

## Execution Handoff

Checklist: [x] inspect classifier/tests and Git baseline; [x] user clarification “for any color”; [x] written plan/self-review; [x] user approval including mixed Big5 rule; [x] bounded implementation; [x] focused/public/production proof; [x] independent scoped review; [ ] user desktop acceptance.

Final automated result: focused65/65, public1019 passed/one existing optional skip/
zero failures, configured proof including new space-identity slice and exact user
demo2 workflow exit0. Independent Sol/medium review: no findings and own focused65/65.
Final logs/artifacts/identities/config/resource hashes:
`.superpowers/sdd/2026-10-28-visible-colour-fill/space-identity/verification.json`.
Final proof uses a fresh `space-identity/proof-final/` artifact directory in the
command above. Original user file hash unchanged. No code changes after review.

This is a completed bounded semantic correction, not approval to complete unrelated Fill work or a claim of desktop/full-feature acceptance. Changes remain unstaged; the user manages commits.
