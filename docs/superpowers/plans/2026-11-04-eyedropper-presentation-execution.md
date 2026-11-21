# Eyedropper presentation execution

## User acceptance — 2026-11-04

After the58px follow-up and final verification summary, the user explicitly
replied **“approved”**. The scoped Eyedropper presentation, including the matching
Fill/Eyedropper58px height adjustment, is accepted. This supersedes pending
visual-acceptance statements below. Acceptance is user-reported, not per-case
attestation or Windows/macOS/BBS validation. Readout/two-half wiring remains
deferred. UI-pass closeout remains separately gated; no Git actions authorized.

## Approved follow-up: matching 58px bar height

After desktop feedback that Eyedropper differs from Line/Rectangle, the user
approved raising **both Fill and Eyedropper** from48 to58px minimum height so
unwrapped tool switches do not shift the artwork. This supersedes the historical
48px visual choice and related test expectations below, not other accepted Fill
behavior. Keep fields vertically centered, whole-group wrapping, measured viewport
sizing, native cell dimensions and all pending Eyedropper markers/placeholders.

- [x] Confirm bounded scope and approval in chat; preserve existing unstaged work.
- [x] Observe updated height/parity regression RED, then change scoped sizing.
- [x] Run affected focused checks and project suite; review correction.
- [x] Record evidence; request visual acceptance separately.

Follow-up implementation: resolved `openai/gpt-6-luna#medium` implemented the
settled CSS/test/documentation changes; Sol synchronized the two measured-height
floors in `panel.js`. The only production changes relative to the previous
verified state are `--big5-tool-compact-height: 58px` and those two floors.
Fields remain centered; native cell/well dimensions, 48px Code-group spacing,
sidebar icons, inputs and sampling are unchanged. Tests migrated height oracles
in Fill hover/wrap, Eyedropper and Select/Text; new actual-geometry parity
coverage compares Fill/Eyedropper/Line/Rectangle artwork top and full session
preservation. `docs/development/ui-style.md` records the superseding convention.

TDD evidence: `/tmp/opencode/readout-height-58/red.log` fails with actual48,
expected58 before CSS changes. Focused implementer checks then passed. Final
coordinator verification reran **all 13 commands**, without reusing earlier
48px-state evidence; every command exited0. Public core1085 passed/one optional
skip; configured core1086 passed/no skips or failures, full aggregate Electron
and authentic workflows passed (244.828s), both-profile Eyedropper sampling and
Fill hover, Fill wrap, new height/parity fixture and all five other bars passed.
Fill wrap retains real **58→114→58px** growth/reset in both themes.

Exact commands, durations, exits and source/config/resource/log hashes:
`/tmp/opencode/readout-height-58/final/coordinator-matrix.json`, SHA-256
`2d8d537add63263c54206519ac558a2e3c08aa4d8ffec6b43d2a5fedde3ff7d8`.
Coordinator freshly verified498 source/config/resource identities and all final
logs, zero mismatches. Same authenticated sequential headless invocations and
local/shipped pinned resources documented below; unchanged deadlines.

Independent `openai/gpt-6.1-sol#medium` read-only review,
`ses_e5605fde4ffeLK1e8Vu6i4J47e`, found no actionable findings; reviewer launched
no tests and did not assume then-running matrix completion. This58px follow-up
is implemented and automatically verified; user visual acceptance remains pending.

## Approved scope

The user confirmed the existing running `upper-bars-v51.html` mockup is the
design reference and authorized proceeding with this UI-only slice. Adopt the
compact bank-free Code/glyph, Foreground and Background groups, with short yellow
development underlines on all three groups because readout wiring is pending.
Use matching 12px theme ink, square 22px wells, native fixed-cell preview geometry
when eventually wired, and exact encoded hexadecimal without `0x` when available.
Do not invent sample data or implement hover/two-half sampling. Preserve existing
click sampling, exact brush bytes, return-tool/Escape behavior and safeguards.
Fill and other accepted bars remain unchanged. UI-pass closeout is separately gated.

## Checklist

- [x] Read AGENTS, handoff, running mockup source and current Eyedropper flow/tests.
- [x] Confirm existing visual design and scoped approval in chat.
- [x] Add presentation regression; observe meaningful RED before product edits.
- [x] Implement marked, unwired presentation; integrate measured compact sizing.
- [x] Run focused local/shipped Eyedropper, wrap and other-bar checks plus project suite.
- [x] Independent scoped review and corrections, if needed.
- [x] Record verification evidence and desktop acceptance status.

## Initial state and constraints

Branch `p5.1.a`, HEAD `880e920` (`fill mode new ui`), clean initial working tree,
no staged files. No staging/commits/push, package installation, asset acquisition,
configuration/profile/storage/palette changes or publication authorized.

Readout fields are not currently provided to Eyedropper: `panel.updateHover` is
Fill-only. Existing `captureSample` changes brush/typing colours and returns to the
previous tool; it is not a persistent inspector. This slice leaves that contract
alone. Deferred fields show unavailable placeholders, not illustrative mockup values.

Implementation: `openai/gpt-6-luna#medium`, resolved from available models;
coordinator owns shared sizing and integration. Electron checks run sequentially
through authenticated isolated Xvfb using `scripts/headless-run.sh`, focused
120s bounds, pinned software runtime and the existing local/shipped resources.
The aggregate uses its own per-stage 240s bounds without a combined outer timeout.
Evidence directory: `/tmp/opencode/eyedropper-presentation/`.

Resource configuration: wrapper-provided local
`.local-corpus/moebius-experiment/profile-v1/config.json`, semantic profile
`d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`;
shipped `app/big5/data/default-config.json`, semantic profile
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`.
Font `/usr/share/fonts/truetype/arphic/uming.ttc`, face0, SHA-256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`;
runtime `linux-electron-28.0.0-chrome-120.0.6099.56-software`, cells10×20,
configured converter-aligned palette unchanged. Sampler fixtures verify authentic
raw source hashes before and after each run. Restricted resources remain local.
Exact commands/exits/durations/raw config hashes and log hashes are recorded in
the manifests. Focused commands use
`timeout --kill-after=5s 120s bash scripts/headless-run.sh` followed by `node` for
Eyedropper/Fill process wrappers and `node_modules/.bin/electron` for bar/wrap
fixtures; they run sequentially, never on the user's display.

## Implementation and focused evidence

- `luna-red.log`: new real-Electron fixture failed because no Eyedropper readout
  existed. `luna-green.log` (historical filename, **not a passing run**) then
  failed at the expected missing shared sizing: 264px instead of 48px.
- Coordinator integrated the existing resize observer with a separate
  `--big5-eyedropper-toolbar-height`, corresponding viewport CSS, and disposal
  cleanup. Fill's existing height path is unchanged.
- Scoped correction caught readout visibility outside Eyedropper, actual light
  theme selection, first-marker-only coverage, direct bank-host targeting and
  modal overlay preservation. All were corrected before final verification.
- Initial integration runs diagnosed a syntax error inside the fixture's
  injected renderer script; `vm.Script` now preserves that diagnostic rather than
  Electron's generic rejection. No application workaround was introduced.
- `coordinator-bar-integration-3.log`: focused presentation command exited 0;
  actual markers/ink, empty wells, wide/real wrapped geometry, viewport/status,
  native hover snapshot preservation and cross-tool visibility passed.
- Implementer reported a sampler timeout despite its log reaching all final PASS
  groups. A coordinator diagnostic run of the unchanged sampler exited 0 with
  all ten PASS groups (`coordinator-eyedropper-local-diagnostic.log`). The earlier
  reported timeout was not reproduced; its cause remains unknown. No deadlines
  or assertions were relaxed and no sampling code changed.
- Only Eyedropper's obsolete 264px expectation in the Fill hover fixture was
  migrated to its new 48px compact contract. Other Fill oracles remain unchanged.
- The first final matrix passed public core and configured core (1086/1086),
  runtime/render/UI, then stopped in aggregate editing at
  `toolbox-tests.js:78`: its old assertion required Eyedropper's bank to remain
  visible. This contradicts the approved bank-free presentation. Luna changed
  exactly that assertion: among Fill/Eyedropper/Colorize, only Colorize shows the
  bank. Snapshot/focus/control guards remain intact. Original failing evidence
  stays in `aggregate.log` and `coordinator-matrix.json`; the entire matrix is
  rerunning into `final/`, without reusing earlier partial results.
- That rerun passed public core (1085 passed, one optional-resource skip), the
  configured aggregate (1086 core passed, all aggregate Electron/authentic
  workflows), new Eyedropper bar, local/shipped sampling, Fill wrap and both
  Fill hover profiles. It then reached an obsolete Select/Text cross-bar height
  oracle at `select-text-bar-process-tests.js:97` (Eyedropper actual48/expected264).
  Only that ternary was migrated to include Eyedropper with Fill's 48px group.
  The independent reviewer found no findings in this second fixture correction.
  No other obsolete Eyedropper bank/264px oracle was found in the read-only audit.
- Final verification retains the first eight passing stages only after checking
  their recorded source/config/resource/log identities: the sole changed input
  is the separately executed Select/Text fixture, which none of those eight
  stages consumes. Select/Text and all remaining drawing bars are run anew.
  Original failed-stage evidence remains intact; reuse and commands are explicit
  in `final/coordinator-final-verification.json`, not an unrun edited-test claim.

## Independent review

Resolved `openai/gpt-6.1-sol#medium`, read-only session
`ses_e564b472affe9H3dSWZJHDttSn`, found no actionable scoped defects. Review covered
presentation, truthful unavailable values, observer sizing/disposal, cross-tool
isolation, shared modal/critical/bottom-feedback preservation and fixture quality.
Reviewer ran no Electron checks and did not assume the coordinator matrix passed.
The same independent reviewer checked the one-line toolbox correction and found
no findings; it matches the approved bank-free contract without weakening other
guards. No Electron runs were launched by that correction review.
Live readout/two-half functionality is deliberately deferred; desktop appearance
and native accessibility, Windows/macOS and BBS compatibility are not established.

## Acceptance

Final verification: all **13 commands exited 0**. Public core: 1085 passed,
one optional-resource skip, zero failures. Configured aggregate: 1086 core passed,
zero failures/skips and all aggregate Electron/authentic workflow checks passed
(269.303s, unchanged per-stage bounds). Focused Eyedropper presentation,
local/shipped existing sampling, Fill wrap/local+shipped hover, and all five
Select/Text/Draw/Line/Rectangle/Ellipse bar checks passed. The two obsolete
cross-bar expectations were migrated as documented above; original failures
remain recorded, not silently described as green.

Final manifest:
`/tmp/opencode/eyedropper-presentation/final/coordinator-final-verification.json`,
SHA-256 `1346c2799e0877c85305fbc024978e03c26bd40573547b188474c6315b410b76`.
Coordinator freshly rechecked all **498** source/config/resource identities and
every final-stage log hash, zero mismatches. Reuse is scoped explicitly above;
documentation updates intentionally postdate the manifest. No desktop,
Windows/macOS or BBS/export acceptance is implied. Historical legacy Fill
algorithm-oracle exclusions remain unchanged; they were not claimed passing.

Implementation was approved; scoped user visual acceptance is still pending.
The separately gated UI-pass closeout has not been started or declared complete.

## Changed files

- `app/big5/panel.js` — unavailable readout groups, tool visibility, measured sizing.
- `app/css/big5.css` — scoped compact presentation, yellow markers and viewport sizing.
- `test/electron/eyedropper-bar-process-tests.js` — new production presentation regression.
- `test/electron/fill-tests.js` — migrated Eyedropper height expectation only.
- `test/electron/fill-wrap-process-tests.js` — matching58px minimum/growth/reset assertions.
- `test/electron/toolbox-tests.js` — migrated Eyedropper bank-visibility expectation only.
- `test/electron/select-text-bar-process-tests.js` — migrated Eyedropper height expectation only.
- `docs/development/ui-style.md` — Eyedropper placeholder/marker convention.
- This execution record — authorization, evidence and acceptance boundaries.
