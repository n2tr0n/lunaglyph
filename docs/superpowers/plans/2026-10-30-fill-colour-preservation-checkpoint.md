# Fill issue1 — colour-preserving partial blocks

## Accepted and closed for now — 2026-10-30

The user explicitly stated: **“nice work. fill feature is accepted and done for
now”** after the colour-preservation correction. Record current implemented Fill
as accepted and stop further feature work. This is user-reported acceptance on the
Linux development setup, separate from the automated evidence below; it does not
attest every colour/test step individually. Issue1 is closed in the accepted
current scope. Known representability skips remain part of that scope.

Historical unfinished controls, chooser/sampling proposals and legacy fixture
migration are not claimed implemented or authorized as new work by this acceptance.
They are deferred follow-ups, not blockers reopening the accepted feature.
Windows/macOS, BBS fidelity, whole-P5 completion and publication remain separate.
Leave all changes unstaged for the user's VS Code Git workflow.

## User decision and scope

Manual sheet feedback identified one shared issue in **A08, A09, A12 and A13**:
filling black background with bright yellow flattened coloured partial glyphs.
The user requested that only original source-colour fragments change when exactly
representable; otherwise the **entire block stays unchanged** and other safe work
continues. This explicitly supersedes the previously approved destructive shortcut.
The user then reported everything else looked fine for the colours tested. That
is user-reported scoped feedback, not coverage of all colours or native/platform
acceptance. After leaving Plan mode the user authorized proceeding with this fix.

Bounded current-checkout implementation; no new font, geometry, mapping, schema,
iCE/IME, BBS semantics, controls or third-party assets. Existing unstaged work and
user-managed Git state were preserved. All agent changes remain unstaged.

## Revised behavior

- Normal destinations0–7 and FG-only bright writes use original bytes/mask and
  change only selected attributes. Other physical-half colours remain exact.
- A partial needing an unrepresentable bright BG is skipped as a whole, including
  any other selected FG writes to that glyph. It is not partially committed.
- The validated full-block fallback is used only if the desired visible result
  is uniformly coloured within each physical cell. Per-half FG colours preserve
  the other visible colour; original unused BGs remain. If unavailable, skip it.
- Only a proven exactly all-destination-colour fallback can re-pair across its
  old boundaries with selected spaces. Normal partials, FG-only partials and
  skipped partials are not blank helpers.
- Original connectivity is computed before these decisions. A skipped block does
  not prevent other parts of that original component from filling safely.
- Same-colour no-op, hidden whole-unit protection, existing full-block aliases,
  helper colour preservation, skip notices and guarded render/history remain.

## Implementation and verification status

Production delta: `app/big5/fill-edit.js`; unchanged existing geometric masks and
space planner are consumed, not rewritten. New regression file:
`test/big5/fill-preserve.test.js`. Old destructive oracles were deliberately
updated, keeping exact aliases/other-colour/context/Undo invariants. Complete
acceptance-sheet oracles changed only the four affected primary cases and their
individual-foreground expectations. Other authored primary outcomes remain intact.

Evidence root: `.superpowers/sdd/2026-10-29-fill-colour-preservation/` (task began
before the date rolled over). Original baseline snapshots/identities retained.

- Observed RED:7 preservation failures/one exact-all-source control passed.
- GREEN new regression:8/8.
- Focused Fill tests:118/118, zero skips/failures.
- Configured acceptance proof:30 trusted checks including **yellow14 on all four
  affected cases**, unchanged partial pixels/identities, safe background fill and
  full-context Undo/Redo. Save/reopen, exported PNG and continued editing pass.
- Existing configured proof and exact original `visible-fill-demo2.mb5` workflow
  pass with grey partials preserved and safe background filled. Original file
  remains at SHA256 `3c21a754c27fac47205917d3a512bcb8ee751bf278befb0a70c54cea3f454b27`.
- Public suite:1072 passed/one optional skip/zero failures (1073tests),45.174s.
- Independent scoped Sol/medium review found no issues, ran focused118/118 and
  reported a separate analytical3000-case pixel-preservation probe without violations.
  Reviewer did not rerun Electron/public. No product changes followed review.
- Final commands, source/test/config/resource identities and artifact/log hashes
  are retained in the evidence root's `verification.json`; user acceptance is
  recorded separately above rather than inferred from tests.

Both proof modes use authenticated isolated Xvfb via `scripts/headless-run.sh`,
default pinned config, software Electron28/Chrome120, native10×20 cells, profile
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6` and font
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`.
Logs retain exact commands/resource identities; this does not use the user's display.

## Artist retest procedure (historical; acceptance subsequently received)

Restart the app and use the same pristine sheet. Artwork layout/bytes did not
change; the expected outcomes did. The older `.cases.json` beside the original
sheet describes superseded flattening expectations—use the updated
[legend](../../development/fill-acceptance.md), not that old manifest.

1. A08/A09/A12/A13: click black with bright yellow14. Coloured partials should
   remain unchanged, safe background spaces should turn yellow, and skipped-cell
   feedback may appear. Undo → Redo → Undo must restore/reapply the exact result.
2. Click an individual coloured partial's foreground with yellow14. Only that
   original matching-colour part should change; shape, other half and BG remain.
3. With normal red1, background fragments can change without destroying shape or
   foreground colours. A13's wider left blocks have no visible BG in their first
   physical half, so that unused BG stays unchanged.

Issue1 implementation is automatically checked and the user subsequently accepted
the current Fill feature as done for now. Follow-ups remain deferred as described
above; Windows/macOS/BBS/release are not proven.
