# P1a accepted-gate handoff

Updated: 2026-10-07. The October 6 filename is retained from the approved Task 5
plan; this is an October 7 execution handoff, not a backdated acceptance.
Status: **P1a scoped gate passed (2026-10-07).** The user stated “visual inspection
complete - looks perfect” for all 28 candidates and “yes, deferal is fine. build mode
enabled - proceed” for the three exclusions, and had explicitly accepted the
documented warning. The controller's authentic verifier and required regression
checks passed. This handoff does not mark umbrella P1/P1b complete or claim BBS or
cross-platform compatibility.

## Accepted versus automated

- The user previously accepted the narrow Linux proof for B5-0021/B5-0012 under
  the original profile. The later expanded-profile review is now complete too.
- Tasks 1–4 were independently reviewed complete, including Task 4's exact-31
  bijective inventory/canonical-output-parent fix. Task 5 added read-only verification
  and documentation; controller acceptance verification is recorded below.
- Accepted authentic manifest:
  `.local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json`; local provenance:
  adjacent `provenance.json`. It contains 31 reviewed outcomes: 27 supported, one
  supported with diagnostics, three blocked. All 28 supported candidates received
  the user's visual approval; the three blocked cases were explicitly accepted as
  deferrals. The verifier reported 28 `reviewed-exact-match` plus three matching
  blocked outcomes. The user accepted the documented warning; B5-0030's retained
  warning must still be preserved in future editable save/reopen.

## Review provenance and local-only evidence

Original reviewed candidates and references remain local-only; no assets were
copied into public documentation. The new accepted directory is ignored/local-only
and was created exclusively, without modifying earlier evidence.

The freeze compared all 31 rows' status, diagnostics, dimensions, and fresh source
hashes; raw/reference hashes matched the authentic intake inventory. Fresh supported
snapshot identities matched the older report's root rendering/resource context.
All 28 old/new PNG candidates were decoded and compared byte-for-byte as RGBA,
including alpha, with identical dimensions and pixels; all comparisons had zero
mismatches. B5-0005 (missing glyph plus retained warning), B5-0022 (SGR 5 at 137),
and B5-0027 (overflow at 2549) remain blocked deferrals, not supported outcomes.

## Verification evidence and constraints

Exact tooling history and earlier diagnostics belong to
`.superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-5-report.md`; freeze
comparison details are in `task-5-freeze-report.md` in the same workspace directory.
Public Node tests run without private assets, with an optional authentic-resource
skip explicitly not treated as acceptance. Synthetic Electron reviewed/unreviewed
manifests exercise CLI wiring, not real artwork acceptance. Original proof checks
and any invocation failure/retry are recorded separately in that report.

Fresh controller verification logs:

- `task-5-authentic-accepted-verify.log`: accepted corpus CLI pass, all 31 reviewed
  outcomes (28 exact supported matches plus three matching blocked outcomes).
- `task-5-accepted-full-suite.log`: `npm run test:big5-all`, exit 0; configured test
  count 108 and Electron/runtime/render/UI plus authentic workflows passed.
- `task-5-accepted-original-compare.log`: `npm run compare:big5`, exit 0; both
  original snapshots exact.
- `task-5-resources-final.log`: read-only resource verification; all 62 originals,
  12 recorded resources, and 393 pairs unchanged.
- `task-5-diff-check.log`: `git diff --check`, exit 0.

The earlier two `test:big5-local` modal-workflow timeouts remain a concern. An
observation-only diagnostic run and final uninstrumented full run passed, but the
intermittent timeout cause is unconfirmed; do not describe it as fixed. No
timeout/assertion/UI changes were made to obtain passing evidence.

All Electron execution uses:

```sh
bash .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-headless-run.sh <command>
```

The wrapper supplies original absolute `MOEB5_LOCAL_CONFIG`, authenticated isolated
Xvfb, TCP disabled and no inherited desktop display. Corpus CLI commands need
`--config .local-corpus/moebius-experiment/profile-p1a-v1/config.json` explicitly.
Use original `.local-corpus/moebius-experiment/profile-v1/config.json` for old
snapshots; retain all exact old profile/font/baseline resources. Resource hash
inventory is `task-1-resource-hashes.md` and its read-only verifier is
`task-2-verify-resources.js` in the execution workspace. Assets/provenance are local
only and absent from clones. No dependencies were installed or assets acquired.

## Next action: P1b plan review only

Review the separate P1b application/resource-lifecycle plan based on these accepted
corpus outcomes. Scope that review to the proposed sole Big5 routing, visible warning
presentation, resource setup/recovery, and exact old/new project/profile selection.
Never reinterpret old projects with the new profile. Consult the
[initial dependency/tool inventory](../../architecture/p1-dependency-audit.md) and
preserve useful brush/shape/fill/sample/select/clipboard/overlay/transform candidates;
the inventory is not deletion approval. This handoff authorizes plan review only,
not implementation or further design decisions.

Read [working profile](../../architecture/p1a-working-profile.md), approved P1
design and P1a plan first. On a fresh session recheck Git status/branch/log and read
the execution ledger. All edits remain unstaged; user manages commits. No staging,
commits, pushes, legacy retirement, UI/core-model consolidation, universal Big5/BBS
claims or cross-platform release acceptance belongs to this task.
