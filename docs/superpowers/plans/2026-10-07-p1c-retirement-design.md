# P1c — Audited retirement and umbrella P1 acceptance

Date: 2026-10-07
Status: Written design and implementation plan approved by the user; subagent-driven
execution authorized in the current `p1c` checkout. Umbrella P1 acceptance remains
pending implementation, verification, independent review and user acceptance.

This artifact was prepared externally in Plan mode and moved into repository plans
after execution approval. No competing external authority remains. Do not stage,
commit, push or change the checkout.

## 1. Intent and authority

Complete P1's audited legacy retirement while preserving the accepted Linux Big5
workflow and useful upstream artist-tool code for later adaptation. P1a and scoped
Linux P1b, including the PR #7 corrections, are accepted and merged. Their acceptance
does not itself approve P1c implementation or establish umbrella P1 completion.

Authority and required evidence:

- `AGENTS.md` and `docs/architecture/project-spec.md`.
- `docs/superpowers/plans/2026-10-06-p1-big5-only-design.md`, especially §§7, 9–10.
- `docs/architecture/p1-dependency-audit.md`.
- `docs/superpowers/plans/2026-10-07-p1b-acceptance-handoff.md`.
- `docs/superpowers/plans/2026-10-07-p1b-pr-review-fixes.md`.
- Required architectural research, intake and PNG-first handoff listed in AGENTS.md.

The dependency audit's initial inventory and pending-review wording are historical;
its P1b addendum is not a completed retirement audit. Preserve historical evidence
and add a current P1c disposition rather than rewriting earlier findings as approvals.

## 2. Inspected baseline

Read-only inspection found a clean checkout on `p1c` at `0cbd2d6`, the PR #7 merge.
Local `main` and `origin/main` point to the same commit. This is an observation, not
a guarantee for future execution; recheck status, branch and log before editing.

The PR corrections are present: invalid configuration selection reaches recoverable
setup, and Save-before-Open/Revert cannot activate stale pre-save content. Recorded
post-correction verification passed 170 configured core tests, Electron/authentic
stages and nine production startup cases. Planning did not rerun those tests.
Historical Close/modal stalls remain unexplained, not fixed by subsequent passes.

Current dependency findings:

- `app/controller.js` unconditionally loads the Big5 controller.
- `app/moebius.js` and `app/menu.js` retain inert legacy registrations and unreachable
  branches, even though supported routes use Big5 exclusively.
- `app/window.js` still imports `backend-ipc.js` for parented windows. The facade has
  no observed active application registration consumer; live Big5 IPC owns its guards.
- Acknowledgements loads `libtextmode.animate` and `build/ans/anst-moebius.ans`.
  The aggregate eagerly imports font, ANSI, BIN, XBin, palette, encoding and UPNG
  dependencies. This remains a necessary live static-rendering graph.
- Artist tools eagerly import legacy document/input/UI/palette helpers; the document
  and canvas import chat. These supporting modules and Linkify dependencies cannot
  be deleted while preserving a complete source reference graph without extraction.
- `test/electron/config-tests.js` uses `rendering.html` through `new_modal` to verify
  unauthorized configuration requests. Generic parented-window infrastructure and
  this assertion must survive.
- Server CLI and browser bundle have exclusive network consumers. Browserify's
  package script targets that bundle. No tracked JS consumer of jQuery, React or
  React DOM was observed; non-JS/dynamic references require final verification.

## 3. Selected approach and scope

Use conservative physical route retirement, not maximum source deletion. Separate:

1. Supported application: one validated Big5 workflow.
2. Preserved migration material: unloaded upstream tools and their supporting graph.
3. Static attribution renderer: necessary SBCS rendering, not a document backend.

Rejected alternatives:

- Extract all algorithms and isolate attribution before deleting legacy internals:
  larger refactor, premature P2/P4 contracts, unnecessary regression risk.
- Leave all dormant orchestration and network entry points indefinitely: insufficient
  retirement evidence for P1c.

No new model, profile, mapping, font, schema, rendering, tool, IME or serialization
behavior. No full artist-tool adaptation, BBS export, cross-platform release work,
dependency upgrades, package installations or third-party asset acquisition.

## 4. Retirement inventory

### Remove dormant application implementation

- In `app/moebius.js`, remove inert legacy registration bodies, disabled legacy menu
  subscriptions, legacy preferences/network/splash/auxiliary-window launchers,
  impossible backend branches and unused helpers/state. Remove legacy touchbar and
  Discord dispatch imports. Preserve the supported acknowledgement launcher.
- In `app/menu.js`, remove legacy templates/font lists, inert IPC registrations,
  chat-menu implementation and redundant backend bookkeeping. Keep supported
  application/document/dock/static-window menus and state-dependent enablement.
- Remove `app/legacy-controller.js`, the obsolete backend orchestration module.
  Before deletion, record useful save/close/error/tool-lifecycle references and their
  accepted Big5 replacements or future-stage disposition in the audit.
- Remove `app/backend-ipc.js` and its registration hook in `app/window.js`. Preserve
  generic parented-window creation, remote setup and static-window lifecycle.
- Remove superseded `test/electron/legacy-tests.js` and `modal-tests.js`; record each
  assertion as superseded by supported coverage or retired with its legacy feature.
  Do not remove any active supported-workflow or sender-validation assertion.

### Remove exclusive network implementation

- Root `server.js` and `app/server.js`.
- `app/web_client/{script,web_canvas,web_doc}.js`.
- `server/{index.html,script.js,style.css}`, including the generated browser bundle.
- `app/discord.js`.
- `package.json`'s `build-script` entry.

### Dependency pruning

After consumer verification, remove direct Browserify, Express, `ws`, `discord-rpc`
and `discord.js` declarations and their exclusively required lockfile entries.
jQuery, React and React DOM may be pruned only after checking tracked HTML/scripts,
dynamic references and build configuration, not merely absence of literal requires.

Retain Electron, electron-builder, remote, JSON5, minimist, UPNG and the Linkify
packages. Retained package versions must not change. Lockfile reconciliation must
respect shared transitive consumers; do not hand-delete dependencies by name or
perform a broad dependency refresh. Concrete safe reconciliation belongs in the
implementation plan.

Every actual retirement requires a final evidence row: path/package, consumers,
side effects, disposition, preserved responsibility/replacement, affected tests and
verification. If a necessary consumer appears, preserve the candidate and return
the changed boundary for review rather than inventing an adapter during execution.

## 5. Preservation inventory

Preserve live:

- Big5 core/controller/panel/input, exact-resource setup/recovery, file classification,
  validated IPC, project I/O and rendering.
- `app/document/ui/workspace-view.js` and `workspace-controls.js`.
- Supported startup queues, deduplication/request ownership, shell readiness, dirty
  Close, setup recovery, Save/Open/Revert freshness, title/recents and form focus.
- Acknowledgements HTML/JS/CSS, required textmode dependencies, fonts and artwork.
- All active Node/Electron/authentic/corpus comparison tests and resource verifiers.

Preserve unloaded in existing locations:

- All `app/document/tools/` modules: brush/brushes, line, rectangle and ellipse
  variants, fill, sample, select, cursor, clipboard, overlay and shifter.
- `app/document/doc.js`, palette, input, legacy UI/canvas/chat and `app/senders.js`.
- `app/libtextmode/`, including serializers/encoding/transform helpers required by
  attribution's aggregate or preserved tool imports.
- `app/hourly_saver.js` and `app/touchbar.js` as source references; no application
  activation or new backup/touchbar feature is implied.
- Auxiliary HTML/window/modal/CSS source not explicitly retired above. In particular,
  keep the rendering-modal fixture and generic parented-window test capability.
- Existing document HTML/shared CSS and artist-tool icons/overlay assets. Removing
  hidden legacy DOM or restructuring layout is unnecessary for this stage.

Keep the existing 60 obsolete-channel deny-only listeners returning false. These
are rejection infrastructure, not supported legacy routes. Removing them could
leave old synchronous callers waiting indefinitely. No handler may regain permission.
Live Big5 sender/window/frame/payload guards remain unchanged.

Preserve all licence/copyright notices, README acknowledgement text, `build/` assets,
font assets and local resources. There is no asset-deletion sweep in this design.
No accepted snapshot/profile/font is regenerated or replaced.

The migration register must identify reusable geometry, traversal, gesture,
selection, sampling, clipboard and overlay responsibilities, their unsafe imports,
future P2/P4 stage and unresolved Big5 semantics. Source preservation is not an
endorsement of its correctness or permission to import singleton tools into Big5.
Raw-cell writes, CP437 identities, transforms, half-block semantics and incomplete
legacy undo records remain unsuitable Big5 contracts.

## 6. Behavior and failure contracts

P1c changes reachability and maintenance surface, not supported data flow:

raw ANSI/project → validated candidate → exact-resource/render preparation → session
activation; commands → serialized session operations → complete history/I/O.

Invalid or cancelled requests must preserve active artwork/history/resources.
Valid resource-blocked projects retain the accepted recovery state. Invalid setup
must remain recoverable without lower-priority fallback. A Save that changes an
Open/Revert backing file must still trigger the corrected freshness behavior.

Startup/New/Open use Big5 regardless of obsolete backend options/query. No CP437
fallback, legacy save/export route, network launcher or font-choice menu survives.
ASCII within Big5 documents remains supported. Attribution's static ANSI rendering
does not relax normal file-routing or document-backend restrictions.

## 7. Verification gates

### A. Fresh baseline and dependency evidence

- Recheck Git; preserve unrelated work. Verify local tool/resource prerequisites.
- Establish current configured baseline before retirement, including post-PR tests.
- Audit transitive/dynamic imports, HTML/script/CSS asset references, IPC, tests,
  package scripts and builder configuration for every deletion.
- Require no broken references in retained source and no useful tool/resource loss.
- Review package/lockfile diff for exclusive removal and unchanged retained versions.

### B. Public/core and application isolation

- Public Node suite remains runnable without private assets; expected optional
  resource skips cannot satisfy mandatory local acceptance.
- Configured checks preserve the existing 170-test baseline plus added retirement
  tests; counts are evidence, not permission to substitute weaker assertions.
- Assert normal main/document startup does not load preserved legacy tools/backend,
  touchbar, Discord, server or web-client implementation.
- Preserve sender/frame/payload, foreign/static/modal/logical-close/destroyed-owner
  rejection, all obsolete sync rejections, setup/error recovery, pending request
  ownership, and corrected Save-before-Open/Revert coverage.
- Run all nine production startup subprocess cases and real Help/Escape checks.

### C. Electron and authentic regression

Use the established authenticated isolated Xvfb wrapper after verifying availability:

`bash .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-headless-run.sh <command>`

No Electron suites run concurrently or on the desktop. Supply explicit
`MOEB5_LOCAL_CONFIG`, unset `ELECTRON_RUN_AS_NODE`, retain pinned software rendering,
and record exact invocation/resource identities in the execution ledger.

Required command families: public `test:big5`, configured `test:big5-all`, focused
configuration/startup subprocess tests, authentic workflow, reviewed corpus verifier,
original comparisons, original/resource integrity verifier and `git diff --check`.
Exact arguments and available local paths belong in the implementation plan.

- Preserve all 31 outcomes: 27 supported, one diagnostic-supported, three excluded.
- Require unchanged reviewed artwork comparisons and both original snapshots.
- Verify byte/source/warning integrity, split attributes, history, save/close/reopen,
  continued editing and old→expanded→old exact-resource resolution.
- Verify tall/chunked artwork, preview/zoom and artwork-only exported PNG equality.
- Preserve all 62 original assets, accepted profile/font resources and frozen baselines.
- Require harness completion markers; early application exit is not a passing run.

### D. Human and umbrella acceptance

After independent implementation/diff review, request a focused Linux manual check:
normal startup/setup, ordinary Open, supported edit/split/undo/save/close/reopen/PNG,
dirty-close cancellation/success and Acknowledgements/Escape. Preserve existing
accepted visual decisions; do not ask for new baselines unless behavior unexpectedly
changes, in which case pause and investigate.

Umbrella P1 completion requires current retirement evidence, passing mandatory
regressions and explicit user acceptance. Historical Close/modal stalls remain in
the risk register. A recurrence pauses acceptance for focused diagnosis; no timeout
increase, weakened assertion or passing retry establishes a fix. Any eventual
acceptance with an unresolved historical risk must state that limitation explicitly.

Completion is scoped Linux P1, not P2–P5, universal Big5 support, BBS fidelity or
cross-platform readiness. No fresh manual result is asserted by this design.

## 8. Documentation and next review

Update the dependency audit with final path/package dispositions and tool migration
register; update README supported usage and remove or clearly separate retired
server instructions while preserving notices/acknowledgements. Record umbrella P1
acceptance and a concise next-session handoff under repository plans after execution.
Do not silently rewrite historical acceptance records or claim foundations completed.

Builder file associations currently advertise unrelated legacy formats. Inventory
them and retire those unsupported declarations as routing metadata; preserve `.ans`
and identify `.mb5` as provisional editable storage. Do not redesign packaging,
branding, platform targets or the builder/runtime version mismatch in P1c. Any
additional builder metadata change requires a specific scope decision.

Design self-review: no new APIs/semantics, no unexplained asset deletion, explicit
source-retention and IPC boundaries, conditional dependency pruning, preserved
test-modal coverage and known Close risk. Final consumer verification is an
execution gate, not a claim that this preliminary inspection proved all reachability.

Execution follows `2026-10-07-p1c-retirement-implementation.md`, separately approved
by the user. Retain scoped task reviews and final manual acceptance; execution
approval is not a claim that P1c or umbrella P1 is complete.
