# Fill presentation execution record

## Approved bounded contract

Approved in chat on 2026-11-04: preserve the existing compact 48px Fill hover
readout and native glyphs; use matching subdued label/value typography at 12px
in the existing Roboto face, theme-appropriate ink, exact uppercase encoded-byte
hex without a displayed `0x` (`41`, `A262`, `A2CC`), flat square 22px wells,
48px/24px outer and 6px internal spacing. Keep whole fields together and allow
wrapping/growing height rather than clipping when constrained. Make the byte
meaning accessible. Labels and values must use exactly identical computed theme
ink. No Fill algorithm, sampling, chooser, preservation/skip,
bottom status, other-tool or profile/config/palette/storage behavior changes.

The audit found the existing read-only hover fields, glyph preview, colour
swatches, async stale/lifecycle guards and compact toolbar were already present;
this implementation only changes presentation and makes the byte display
explicit. No Fill editing/access operation was found missing in the inspected
flow. The intentionally retired sampled Apply controls remain retired.

## Implementation and TDD evidence

- [x] RED: before production edits, the isolated real-Electron hover path failed
      at `fill-tests.js:301` with `14px !== 12px`, the expected old typography.
      Full log: `/tmp/opencode/fill-presentation/red-local.log`.
- [x] GREEN: isolated hover check passed on local profile and shipped profile;
      checks cover 1200/800/533 measured toolbar CSS widths, both themes, 150%
      browser zoom, no horizontal overflow, exact one-/two-byte hex values,
      conditional shipped-profile `A2CC` alias, 10×20/20×20 native renderer
      pixels, split physical-half colours, flat 22px wells, field spacing,
      tooltip, unchanged session/focus/artwork, history refresh, and hover
      lifecycle/modal/disabled guards.
- [x] Color-contract correction RED/GREEN: a real computed-style equality
      assertion failed before the correction (`rgba(0, 0, 0, 0.55)` caption
      versus `rgb(51, 51, 51)` value). After correction, exact caption/value ink
      equality and subdued light/dark theme colors pass on both profiles. RED
      log: `red-ink-equality.log`; GREEN logs are the two hover logs above.
- [x] GREEN: the independently authored Fill acceptance proof passed using the
      shipped configuration: 20 authored cases, 30 trusted native checks,
      yellow14 cases, save/reopen, PNG equality, continued editing and
      Undo/Redo. This is preservation evidence, not new user acceptance.
- [x] Migrated only obsolete migrated-tool height expectations in the existing
      Fill hover test: Draw/Stamp, Line, Rectangle and Ellipse use their current
      compact-bar contracts; Colorize/Eyedropper retain 264px expectations.
      Legacy `interactions()` and `authentic()` algorithm assertions were not
      rewritten or run as passing.

Exact commands (run sequentially on isolated authenticated Xvfb via the tracked
wrapper; each has its normal 120s outer bound):

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js --hover-only
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js --hover-only --config app/big5/data/default-config.json
MOEB5_FILL_ACCEPTANCE=1 MOEB5_FILL_ARTIFACTS=/tmp/opencode/fill-presentation/acceptance-20261104-03 timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js --config app/big5/data/default-config.json
```

The two final hover commands and the acceptance command exited 0. Logs are in `/tmp/opencode/fill-presentation/`
as `green-hover-local.log`, `green-hover-shipped.log`, and `accepted-fill.log`;
the initial typography RED is `red-local.log`, and the subsequent ink-equality
RED is `red-ink-equality.log`. The headless wrapper retained its pinned
software runtime and reported `linux-electron-28.0.0-chrome-120.0.6099.56-software`,
cell geometry 10×20, palette from the configured profile, and font SHA-256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`. Local
profile hash: `d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`;
shipped profile hash: `c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`.
Detailed source/test/config hashes and command exits are in the local manifest
`/tmp/opencode/fill-presentation/manifest.json`.

The legacy full `fill-process-tests.js` path is deliberately excluded: its
`interactions()` / `authentic()` coverage includes outdated algorithm outcomes
that are outside this presentation authorization. The test-only `--hover-only`
selector invokes the existing production hover proof and does not add a product
hook. Public core, coordinator aggregate, cross-tool matrix and independent
review are pending with the coordinator. No native desktop, Windows/macOS, BBS,
or release acceptance is claimed. User acceptance of this Fill presentation
slice remains pending.

## Coordinator follow-up boundary

The 12px labels/value color correction scopes both changed CSS variables to
`#big5-fill-hover`; the value inherits the label ink. CSS usage was audited:
these changed properties have no other consumers, and the remaining shared tool
roles were not changed. A subsequent independent review identified coupled
responsive sizing still needing integration: `--toolbar-height` remains reserved
at 48px and `updateCompactHeight` does not include Fill. The measured 533px
toolbar and 150% zoom checks did not produce a genuine wrapped case, so they do
not prove toolbar/viewport growth or prevent overlap if wrapping occurs. No
additional sizing/geometry change is authorized in this color correction.
Coordinator assigned that integrated sizing and a genuinely narrow wrapped-case
test to Sol. The acceptance proof above was run per the earlier instruction
before this sizing gap was surfaced; Sol/coordinator must decide and run final
acceptance evidence after the integrated sizing change. Do not treat it as final
integrated evidence.

## Sol integrated sizing correction

The independent Sol/medium review identified two Important findings: label/value
ink differed, and wrapping did not propagate actual toolbar height to the
viewport. The ink correction above resolves the first with computed equality in
both themes. The coordinator verified the sizing cause against the existing
compact-height observer and viewport CSS before editing production.

- [x] Added a genuinely wrapped production case before the sizing fix:
  `test/electron/fill-wrap-process-tests.js`. It uses the supported minimum
  800px content window with 150% zoom, not the non-wrapping 533px toolbar case.
- [x] Observed RED (`wrap-red.log`): actual toolbar height 114px, reserved height
  48px; viewport bottom 644px versus fixed status top 578px. This demonstrates
  the lower-artwork clipping rather than merely a CSS constant mismatch.
- [x] Minimal correction: reuse the panel's existing ResizeObserver to publish
  a Fill-specific measured height, minimum 48px. Fill's toolbar-height CSS reads
  that value; disposal removes it. Other tools keep their existing sizing path.
- [x] Focused GREEN (`wrap-green.log`), six PASS groups: actual wrapping at
  approximately 185px toolbar width/114px height, 1200px/48px wide restoration,
  both themes; complete field and child containment, unchanged session, viewport
  immediately below toolbar and ending above the fixed status strip.
- [x] Final coordinator public/aggregate/affected-tool matrix.
- [x] Independent Sol correction review.
- [x] Scoped user desktop acceptance.

Exact RED/GREEN invocation (each run sequentially on isolated authenticated Xvfb):

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/fill-wrap-process-tests.js
```

The original 533px/150%-zoom checks alone were not wrapping proof. The dedicated
case supersedes that coverage limitation, without claiming native desktop or
cross-platform validation. No Fill algorithm or editing semantics changed.

## Final coordinator verification and review

All **12/12 final matrix commands exited 0**, sequentially on isolated
authenticated Xvfb for Electron, retaining the normal focused 120s and aggregate
per-stage 240s bounds. `npm run test:big5-all` ran directly, without a combined
outer timeout. Exact commands, durations, source/test/configuration identities
and log hashes are recorded in `/tmp/opencode/fill-presentation/coordinator-matrix.json`.

| Check | Result |
| --- | --- |
| Fill genuine wrapped geometry | 6 PASS groups, both themes, 114px wrapped / 48px wide |
| Fill hover, local and explicit shipped configuration | Both exit 0, 6 PASS groups each |
| Authored accepted-Fill preservation proof | 20 cases / 30 trusted native checks; save/reopen/PNG/continued editing |
| Public `env -u MOEB5_LOCAL_CONFIG npm run test:big5` | 1085 passed, 1 optional-resource skip, 0 failures |
| Configured `npm run test:big5-all` | 1086/1086 core, 0 failures/skips, complete Electron/workflow stages; 234.565s |
| Select/Text, Draw, Line, Rectangle, Ellipse bar checks | All five exit 0 |
| Existing Eyedropper process check | Exit 0, 10 PASS groups; no Eyedropper implementation changes |

Additional coordinator pure Fill checks: `node --test test/big5/fill*.test.js`,
108/108, zero failures/skips (`coordinator-fill-core.log`). PASS groups summarize
logs, not assertion counts. The aggregate includes authentic resources and editing
workflows, but is not a passing claim for the excluded legacy full Fill fixture.

Independent `openai/gpt-6.1-sol#medium` review confirmed both Important findings
resolved. Its final scoped check found no remaining findings. The reviewer did
not rerun Electron or the final matrix. Two minor review corrections were also
completed: matching-ink assertions now cover all three fields in both themes, and
the style guide describes integrated sizing as implemented rather than pending.

The ink-coverage addition was the **only test/source/configuration delta** after
the 12-command matrix. Both affected local/shipped hover checks were rerun and
passed; all other recorded source/test/configuration identities were unchanged.
The accepted-Fill branch does not invoke `fill-tests.js`, and the aggregate/other
bar checks do not import it. This scoped evidence reuse, prior matrix snapshot,
and replacement hover logs are explicit in `coordinator-matrix.json`; no edited
test is claimed passing without rerunning its consumers. The implementer manifest
predates integrated sizing and remains historical, not the final source identity.

Final coordinator identity reconciliation is recorded separately in
`/tmp/opencode/fill-presentation/coordinator-final-verification.json` (including
resource/document/log hashes). Local config and font are unchanged; no assets,
dependencies, profiles, palettes or storage changes. The unrelated dirty brainstorm
`state/server-stopped` retains its session-start hash. All agent edits remain
unstaged; no stage/unstage/commit/push/reset/discard operation was performed.

Changed product files: `app/big5/panel.js`, `app/css/big5.css`. Changed fixtures:
`test/electron/fill-harness.js`, `test/electron/fill-tests.js`, new
`test/electron/fill-wrap-process-tests.js`. Documentation: `docs/development/ui-style.md`
and this execution record. Syntax checks and `git diff --check` pass.

### Scoped desktop acceptance requested

Restart normally and select Fill. Hover ASCII and both halves of a split-colour
Big5 character: confirm prefix-free Code, matching readout typography and square
wells; the glyph keeps both halves while numeric colours follow the hovered cell.
Try the minimum window with 150% app zoom, then widen it: fields should wrap
without hiding artwork behind the status strip and return to the compact row.
Confirm ordinary Fill and Undo/Redo still feel unchanged.

**User acceptance remains pending.** This is not Windows/macOS, optional IME,
BBS/export validation, whole-UI-pass completion or release approval. Eyedropper
presentation and UI-pass closeout still require separate scoped approval. Accepted
Fill algorithms stay closed; chooser/sampling features remain deferred.

## User acceptance

The user subsequently said **“accepted”**, closing the scoped Fill presentation
slice and superseding pending-acceptance wording above. This is user-reported
acceptance, separate from automated verification; it does not attest every
suggested desktop check individually or establish Windows/macOS or BBS fidelity.
Eyedropper presentation and UI-pass closeout remain separately gated; no further
implementation or reopening of accepted Fill behavior is authorized by this
acceptance. These acceptance-note edits are documentation-only and postdate the
sealed product-verification manifest.
