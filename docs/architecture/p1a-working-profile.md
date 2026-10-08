# P1a corpus working profile

Date: 2026-10-07
Status: **P1a scoped gate passed (2026-10-07).** The user visually accepted all 28
supported candidates (“visual inspection complete - looks perfect”), explicitly
accepted deferring the three blocked cases (“yes, deferal is fine. build mode enabled
- proceed”), and accepted the documented warning. The frozen local manifest received
an authentic read-only verification pass for all 31 reviewed outcomes. This does not
complete umbrella P1 or authorize/implement P1b; it establishes neither BBS fidelity
nor Windows/macOS readiness.

Current P1b status: **scoped Linux P1b accepted** after the user completed the
requested manual guide and confirmed, “all tests passed.” This general confirmation
is recorded without attributing specific manual results to individual fixtures.
P1b acceptance combines this user interaction confirmation with the previously
independently reviewed automation; it does not close umbrella P1, P1c, BBS fidelity,
full artist tools/IME, or cross-platform readiness. The earlier P1a identity and
accepted outcomes above remain unchanged.

Authority: [approved P1 design](../superpowers/plans/2026-10-06-p1-big5-only-design.md)
§§5, 8–10 and [P1a plan](../superpowers/plans/2026-10-06-p1a-corpus-implementation.md).
Research observations are not universal encoding or BBS rules.

## Provisional scope and resources

- `converter-corpus-v1` covers the 393 distinct starter-corpus byte pairs using
  documented AAC/Ruby-UAO agreement. Encoded aliases remain distinct; this is not
  unrestricted UAO or CP950 support. Printable ASCII remains one byte/cell.
- The proof's ten picker choices are unchanged. Expansion does not implement an
  artist picker, drawing tools, IME or ANSI export.
- ANSI import uses 80 physical cells per row, not browser text advance or automatic
  wrapping. Bounds remain 300 rows. Exact source bytes are retained separately
  from edited cells; unsupported files do not partially activate.
- Rendering is fixed 10×20 cells, size 20, baseline 17, traditional 16-colour palette,
  `converter-shapes-v1`, strict Canvas clipping and independent half attributes.
  Linux Electron 28/Chromium software runtime and exact font identities are pinned.
- Original resources: `.local-corpus/moebius-experiment/profile-v1/config.json`;
  corpus resources: `.local-corpus/moebius-experiment/profile-p1a-v1/config.json`.
  Each references its exact profile and the local UMing TTC, face 0; the renderer
  pins the derived face too. Private hashes/provenance are in the local evidence.
  Fonts, mappings, artwork and generated assets are not bundled or licensed by this
  document. Missing resources cannot count as local acceptance.

## Accepted outcomes and limits

The frozen, ignored-only artifact is
`.local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json`; its companion
`provenance.json` records the review decisions and exact comparison evidence. The
manifest covers exactly 31 bijectively paired raw/reference IDs: **27 supported,
one supported with diagnostics, and three blocked**. The 28 supported images were
visually reviewed and accepted; the three blocked cases are accepted deferrals, not
supported/editable files. All 31 reviewed outcomes passed the verifier; 28 were
reported `reviewed-exact-match`.

| ID | Accepted outcome / retained limitation |
| --- | --- |
| B5-0005 | Accepted blocked deferral: missing pinned-font glyph `戦`; retained final incomplete-escape warning. No candidate/editable import. |
| B5-0022 | Accepted blocked deferral: SGR 5 unsupported, byte offset 137. No candidate. |
| B5-0027 | Accepted blocked deferral: physical-row overflow, byte offset 2549. No invented wrapping/cropping. |
| B5-0030 | Supported and visually accepted with retained incomplete final escape at byte offset 16848. Warning must survive editable save/reopen. |

Tall supported artwork includes B5-0018 at 800×5320 (266 rows). The user accepted
the reviewed visuals; exact verifier checks additionally pin the rendered RGBA and
resource identities. Converter bleed/rasterization differences remain diagnostic;
no global tolerance hides placement, colour, split-boundary or geometry errors.
This profile does not establish PTT/PCMan behavior or Windows/macOS readiness.

## Assessment and read-only verification

Assessment creates a **new** evidence directory exclusively. It validates all 62
inventory assets, containment, hashes, exact IDs and bijective references before
generating candidates. Resource/renderer failures abort rather than becoming
ordinary blocked content.

```sh
npm run assess:big5-corpus -- --config <corpus-config> --out <new-local-directory> --check-rendering
npm run test:big5-corpus -- --config <corpus-config> --acceptance <reviewed-local-manifest>
```

On Linux, run every Electron command on isolated authenticated Xvfb with TCP
disabled, unset `ELECTRON_RUN_AS_NODE`, and use the pinned software setup. The current
local execution wrapper is
`.superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-headless-run.sh`;
prepend `bash <wrapper>` to these commands. It supplies original proof config via
`MOEB5_LOCAL_CONFIG`; **explicit `--config` selects corpus resources**. Temporary
Xvfb tooling must be checked for availability; do not install prerequisites or use
the desktop display without authorization.

`run({mode: "verify", acceptancePath, configPath, manifestPath?, intakeRoot?})`
requires a reviewed manifest and rejects `out`/rendering-check write options.
`verifyCorpus` is the resource-injected Node test boundary; it never uses an output
directory. Both modes share inventory, importer, glyph checks and renderer; there
is no second ANSI interpreter. Verification writes no candidate, report, acceptance
manifest or baseline. Its JSON result is emitted to stdout by the CLI.

### Reviewed-manifest contract and accepted artifact

- Header `{version: 1, id: "p1a-canvas-clipped-v1", fixtures: [...]}` contains exactly
  B5-0001–B5-0031 once each. Every entry needs `review: {accepted: true, note: ...}`
  with a nonempty user-decision note. Missing/false/string flags and blank notes
  reject verification. These flags record a human decision, not a computed result;
  tooling cannot authenticate who made that decision.
- Every entry has `status`, `diagnostics`, `rawHash` and `referenceHash`.
- Supported entries also have flattened snapshot fields `width`, `height`,
  `profileHash`, `fontHash`, `derivedFontHash`, `faceIndex`, `baselinePx`,
  `geometryVersion`, `runtimeFingerprint`, `rgbaHash`. Verification reuses the
  original `verifySnapshot`: exact pinned identities and decoded RGBA, including
  alpha, with no tolerance. Warning strings/order must match exactly.
- Blocked entries have the primary `diagnostics[0]` code/offset (nullable for a
  font-coverage failure). Verification requires the same status, source/reference,
  primary code/offset and any retained warning strings. Accepting an exclusion
  **does not** make that file supported or editable.
- Assessment reports expose snapshot context/hashes but never set review flags. The
  older Task 4 report predates per-row source/reference and flattened snapshot fields;
  the freeze compared those source hashes with the intake inventory, image RGBA with
  reviewed candidate files, and fresh snapshot identities with the old report's root
  rendering/resource context. No mismatches were found.

The accepted manifest is local-only; candidate images, font resources and corpus
artwork have not been copied into public documentation or bundled. Verification
re-renders supported outcomes and is read-only; it does not create or update the
manifest.

### Acceptance verification

On Linux, run Electron through the authenticated isolated Xvfb wrapper described
above, with the explicit corpus config and accepted manifest:

```sh
bash .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-headless-run.sh \
  npm run test:big5-corpus -- \
  --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json \
  --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json
```

The controller's authentic run passed all 31 outcomes (28 `reviewed-exact-match`,
three matching blocked outcomes). Evidence logs are
`task-5-authentic-accepted-verify.log`, `task-5-accepted-full-suite.log`, and
`task-5-accepted-original-compare.log` under
`.superpowers/sdd/2026-10-06-p1a-corpus-implementation/`. The full suite passed
108 configured tests and Electron/authentic workflows; both original snapshots
matched exactly. `task-2-verify-resources.js` confirmed all 62 originals and 12
recorded resources unchanged, including 393 pairs. `git diff --check` passed.
These checks are scoped evidence, not BBS/cross-platform validation.

## Next gates

Public synthetic tests cover review rejection, pixel/resource changes, blocked and
warning drift, parser/package wiring and no-write behavior. Synthetic review flags
are not authentic acceptance. The earlier `test:big5-local` modal workflow timed out
twice; an observation-only diagnostic run and the final uninstrumented full suite
passed, but the intermittent timeout's cause remains unconfirmed (not fixed).
Detailed provenance and next action are in the
[acceptance handoff](../superpowers/plans/2026-10-06-p1a-acceptance-handoff.md).
P1b was subsequently approved for implementation via its separate design/plan.
Its Linux automated workflow evidence is recorded in the
[P1b handoff](../superpowers/plans/2026-10-07-p1b-acceptance-handoff.md);
independent implementation review and the user's scoped interaction acceptance
are complete. P1a acceptance metadata and baselines are unchanged. P1a is not
umbrella P1 completion. Historical preboot-Close/modal stalls remain unresolved;
successful user tests do not establish their root cause or a fix.

## P1b application reproduction

Launch `npm start` without an environment override and select the prepared,
ignored `.local-corpus/moebius-experiment/p1b-resource-setup/config.json` in setup.
That pointer-only configuration has expanded default resources and the untouched
original config as an auxiliary. Existing remembered choices are respected;
explicit configuration overrides are temporary. Quit/restart without an override
to check remembering, then reopen an original-profile `.mb5` and continue editing.
Projects resolve their saved exact identity without changing the ANSI/New default.
No resource path is embedded in the editable file.

Ordinary Open supports `.ans`/`.mb5` only. B5-0030's stored warning is shown
persistently, separately from transient errors and unavailable-resource reasons.
B5-0005/0022/0027 stay excluded. Do not confuse a blocked-project recovery panel
with support for excluded ANSI. Full drawing/IME/clipboard/ANSI export remain
deferred; physical legacy retirement remains P1c.

The mandatory local suite now includes `npm run test:big5-authentic-workflow`.
Run it, and all Electron suites, through the isolated authenticated Xvfb wrapper
above. The focused harness creates new scratch pointer configs for both
original-default/expanded-auxiliary and expanded-default/original-auxiliary routes,
uses production main/controller/session and untouched authentic input, and retains
its scratch paths in the log. It checks normal Open, warning/save/close/reopen,
continued editing, exact resources, real 100-row chunks and accepted tall RGBA,
plus exclusion atomicity and supported Help. Its results are automated evidence,
not new visual review flags or desktop/cross-platform acceptance.
