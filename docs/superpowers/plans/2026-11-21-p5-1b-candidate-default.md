# P5.1b Candidate Default Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans for inline execution. Track steps and leave edits unstaged.

**Goal:** Prepare one candidate for the future artist default: the 55 visually accepted pairs and all ten PTT-style circled digits.

**Architecture:** Derive a versioned mapping from the existing Ruby data using an explicit ten-pair overlay. Bind an additive 65-pair rendering policy to that precise mapping and reuse the same four exact font resources and existing project registry.

**Tech Stack:** Existing JavaScript, Node test runner, Electron Canvas and Xvfb.

**Spec:** [65-glyph candidate design](../specs/2026-11-21-p5-1b-candidate-default-design.md).

## Global constraints

- Normal launch stays unchanged; no new UI, migration, bundling, new font, or universal PTT claim.
- Preserve original encoded bytes, the two-cell width and split attributes. Only `9841`–`984A` change Unicode identity in the candidate.
- Keep legacy mapping, renderer descriptors, and font binaries intact. Save the candidate as existing v4 with a distinct exact policy and mapping fingerprint.

## Review focus

- Off-by-one or accidentally changed mapping: exhaustive pair and reverse-encode regression (Task 1).
- Wrong mapping with the right fonts, and the reverse: candidate admission and recovery must refuse both (Tasks 1–2).
- Borrowed glyph with the same Unicode identity: only allowed exact bytes may gain supplement coverage (Task 2).
- Accidental repaint of already accepted glyphs: compare all 55 and representative baseline masks exactly (Task 2).
- PNG or project drift for right-hand colours: assert independent split pixels and exact reopening (Task 2).

### Task 1: Bind the new mapping and resource policy

**Files:** `app/big5/profile-config.js`, `app/big5/supplement-policy.js`,
`app/big5/supplement-font.js`, `app/big5/renderer.js`, `app/big5/project.js`,
`test/big5/supplement-font.test.js`, `test/big5/project.test.js`.

- [ ] Add failing assertions for a config with
  `mappingVariant: "ptt-digits-v1"` and the existing four observed-font
  paths. Require all 19,877 identities in the same order, only ten differing
  Unicode values, reverse lookups for all ten, an unchanged Ruby fingerprint,
  and refusal for unknown variants, wrong source/final fingerprints, or
  missing/incompatible font settings.
- [ ] Add codec tests proving old v4 and candidate v4 resolve independently;
  reject an attempted candidate save with the old mapping fingerprint and
  refusal of wrong font roles or unrecognized policy.
- [ ] Run `node --test test/big5/{project,supplement-font}.test.js`; verify
  RED before adding the behavior.
- [ ] In `loadLocalConfig`, derive the candidate from the existing Ruby JSON
  only after verifying the exact base fingerprint. Require the declared
  `profileHash` to match the derived variant. Use ID
  `converter-ruby-uao-ptt-digits-v1`, fingerprint
  `0ad4749b9b77e4ebd65ab3dc0ee32f31b51774890e591b15ea7f8516e8652df8`.
  Overlay `0x9841 + i` → `String.fromCodePoint(0x2776 + i)`, `i` in `0..9`;
  do not duplicate the base table or import PTT source. Keep the old path
  bit-for-bit unchanged when the variant is absent.
- [ ] Add policy `observed-ptt-digits-65-v1`: existing 55 rows plus those
  ten pairs with DejaVu Sans and baseline 18. Reuse four exact hashes and
  `converter-canvas-observed-v1`; make configuration, renderer construction,
  and v4 validation require the exact candidate ID/fingerprint with this
  policy. Keep existing policy IDs and accepted descriptors unchanged.
- [ ] Rerun focused Node tests; require all pass.

### Task 2: Verify real launch, exact visuals, and editable compatibility

**Files:** `test/electron/observed-glyph-batch-harness.js` or a focused
`test/electron/ptt-digit-candidate-harness.js`, the coverage tracker, and
ignored `.local-corpus/font-recon/p51b-observed/` assets only.

- [ ] Create a separate local `candidate-config.json` with the old base and
  opt-in configs as direct auxiliaries; keep all existing pointers intact.
  Create `candidate-circled-digits.ans` with ten exact pairs and distinct
  inter-byte SGR on every row. Verify input bytes independently.
- [ ] In Electron, compare the 55 current glyph previews byte-for-byte
  with the candidate, and check the ten new glyphs against the pinned
  DejaVu font on a padded canvas for visible ink and zero clipping. Assert
  19,201 available entries and exact-byte picker availability. Check the
  ten expected two-cell and split-colour outputs independently, not just
  by comparing two calls to the same renderer.
- [ ] Save/reopen a candidate `.mb5`, verify source bytes and PNG parity,
  and continue editing. Check an older 55-pair save in the candidate
  registry and a candidate save in the old registry; report the latter as
  blocked and verify recovery with exact resources. Check plain launch
  still uses the original base resources.
- [ ] Run the focused harness through `timeout --kill-after=5s 120s bash
  scripts/headless-run.sh node_modules/.bin/electron … --config "$P51B_CANDIDATE_CONFIG"`.
  Run the final public/core, configured `npm run test:big5-all`, and
  unchanged-base character-bank matrix. Record exact commands/counts and
  request one scoped independent Sol review.
- [ ] Provide the ignored launch command and the one ANSI test file for
  desktop review, not a secret default switch.
