# P3 — scoped Linux closeout

## Accepted outcome and limits

The user reported exactly: “requested p3 check complete; all passed”. The requested
desktop checks were:

1. Open artwork; change a character and split colours.
2. Save as `.mb5`, close, and reopen.
3. Confirm appearance is unchanged and continue editing.
4. Export using a new PNG filename; confirm it contains artwork only, without
   selection, guides, or previews.

This is user-reported scoped Linux desktop acceptance, not automation, screenshots,
named-file proof, or per-fixture proof. It does not establish full-corpus support,
Windows/macOS readiness, font/mapping redistribution rights, BBS compatibility,
faithful ANSI export, or IME support.

The accepted scoped storage contract is existing `.mb5` v1 UTF-8 JSON
`{format: 'moeB5ius-experiment', version: 1, state}`, retained without migration.
It preserves encoded identities, grid, per-half foreground/background attributes,
source bytes/hash and import diagnostics, and rendering metadata. Font/mapping assets and
Undo history are not embedded; a reopened project starts with fresh history. Exact
mapping, font, face, geometry, palette, and OS/Electron/Chrome software-rendering
runtime are required. If required resources are missing or mismatch, valid project
state is retained but render/edit/save/export are blocked with the existing recovery
path; there is no silent substitution or automatic upgrade.

Acceptance is limited to the current Linux setup, not blanket storage-architecture
approval. Portability across computers and application/runtime upgrades is required
before public release; see the explicit P5 follow-up in
[`project-spec.md`](../../architecture/project-spec.md). `.ans` remains read-only
import. Editable ANSI serialization is a P6 item; independent BBS fidelity is a
separate later gate.
Validation of the full approximately 7,000-file ANS collection (user-reported size)
is recorded in [P6 final polish](../../final-polish.md), not performed or accepted
by this selected-fixture P3 closeout.

## Automated evidence (separate from desktop report)

P3a and P3b automation/review evidence remains in the linked
[P3a execution record](2026-10-10-p3a-png-delivery-execution.md) and
[P3b execution record](2026-10-10-p3b-save-failure-execution.md); refer there for
exact commands, logs, hashes, configuration and retained limitations. P3b results:
public 716 total (715 pass, one optional skip), configured 716/716, and all six bank
stages passed, including authentic workflows and two second true Close/reopen cycles.
All native regression stages passed. These checks are not the user's desktop
acceptance and do not claim support beyond their test scope.

Evidence was reused rather than rerunning the matrix. Sol rechecked that all 1,125
captured source/test/script/config/resource/font identities match the P3b baseline
and that final log hashes match; summary:
`/tmp/opencode/p3-closeout-identity-recheck.json`. Original logs and JSON records:
`/tmp/opencode/p3b-verified-{public,configured,banks}.{log,json}`. The P3b record
contains the pinned config identity and exact invocation details. The scoped
resource config is `.local-corpus/moebius-experiment/profile-v1/config.json`;
restricted local corpus/font resources remain separate from redistribution approval.

## State and next action

At closeout, the reported base was `main` at `dd56aae`. No commits, merge, staging,
or other Git writes were performed or assumed. The pre-existing pending
`docs/final-polish.md` change is outside this task and must be preserved.

Next, perform the P4 gap audit and prepare a reviewed narrow design; this closeout
does not authorize P4 implementation. Preserve the current default configuration
and `.local-corpus/` provenance/rights boundaries. Do not claim portability or
public-release readiness from this scoped acceptance.
