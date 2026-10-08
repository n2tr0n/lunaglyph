# P1b — Big5-only workflow and exact-resource lifecycle

Date: 2026-10-07
Status: Written addendum approved by the user (“looks good”). Implementation plan review is the next gate; no implementation authorized by this document alone.

## 1. Intent and authority

Make the accepted Big5 workflow the sole normal MoeB5ius application workflow, without losing original project compatibility, source identities, split attributes, undo/history, editable storage or PNG output. Artists should not need to choose an encoding backend.

This addendum refines the approved umbrella specification at `docs/superpowers/plans/2026-10-06-p1-big5-only-design.md`, especially sections 5–7, 9 and the P1a/P1b/P1c stage split. Product authority remains `docs/architecture/project-spec.md`. P1a's accepted rendering/interpretation profile is not reopened.

The user approved remembering the chosen default configuration, with explicit launch configuration taking precedence, then approved the resource/document lifecycle and application/verification sections. Written design approval and a separately reviewed implementation plan remain required before building P1b.

This file was prepared externally under Plan mode and moved into the repository after the user approved the implementation plan and enabled Build execution. The user handles Git actions; do not stage, commit or push.

## 2. Accepted starting point

- Branch `p1b`, clean and tracking `origin/p1b` at inspection. HEAD `6d54501` merges P1a; milestone commit `625df9b`. Recheck status/branch/log before implementation.
- P1a accepted 31 outcomes: 27 supported, one supported with diagnostics, three deferred exclusions. The 28 rendered candidates received user visual approval and exact verification.
- Local accepted corpus manifest: `.local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json`. Old proof snapshots remain separately immutable.
- Original resources: `.local-corpus/moebius-experiment/profile-v1/config.json`; expanded resources: `.local-corpus/moebius-experiment/profile-p1a-v1/config.json`.
- P1a acceptance handoff: `docs/superpowers/plans/2026-10-06-p1a-acceptance-handoff.md`; resource/visual contract: `docs/architecture/p1a-working-profile.md`; preservation inventory: `docs/architecture/p1-dependency-audit.md`.
- Historical intermittent original modal-workflow timeouts remain unexplained despite final passing headless runs. Do not label them fixed, increase timeouts blindly, or conceal recurrence.

Current code still defaults startup/New and ordinary ANSI file opening to legacy. `app/big5/controller.js` assumes one configured profile, fails startup when configuration is missing, and does not expose source warnings persistently. `session.js` prepares candidates before dirty-work confirmation, but candidates do not yet own independent resource bundles. These are the focused integration gaps.

## 3. Selected approach and boundaries

Proceed resource-first: exact-resource registry → atomic session activation → setup and warning presentation → unified routing/working menus → full lifecycle acceptance.

Alternatives are less suitable: routing first risks exposing unusable old projects before resource switching exists; migrating artist tools or physically deleting legacy modules alongside routing expands this gate into P2/P4 or P1c.

P1b changes the live application workflow, not the accepted model or interpretation. Preserve fixed 80-cell ANSI rows, 10×20 rendering, baseline 17, byte aliases, independent half attributes, strict clipping and existing resource bounds. Preserve project version 1 and its diagnostic strings; no structured diagnostic schema migration is required.

Out of scope: legacy/module/package deletion, blanket preference cleanup, full tools or IME, enlarged picker/repertoire, ANSI serialization, support for the three excluded files, asset downloads/bundling, BBS fidelity and cross-platform release acceptance. Keep useful legacy tool algorithms available but unloaded; audited retirement is P1c.

## 4. Exact resources and default selection

Maintain a bounded registry of explicitly configured local resource bundles. A bundle owns a validated profile, font, supported rendering settings and renderer. Match projects by their complete saved identity and rendering compatibility—not profile name alone. Preserve access to both original and expanded resources without reinterpreting either profile.

The implementation plan must specify registry bounds, canonical path deduplication, auxiliary configuration discovery, nonrecursive loading, failure reporting and exact matching tests. No automatic directory scanning, dependency installation, asset acquisition or generic plugin system.

Default configuration precedence is explicit launch configuration, then remembered user-selected configuration, then setup. Preserve the existing explicit launch mechanisms. A stale or invalid higher-priority choice leads to visible setup/recovery rather than silently falling through to another profile.

A successfully validated user-selected setup configuration is remembered in local application settings for later windows and restarts. An explicit launch override is temporary and does not itself rewrite the remembered choice. Paths are not embedded in project JSON. Preserve unrelated settings on disk; report persistence failure rather than falsely claiming the selection was remembered.

New documents and ANSI imports use the configured default bundle. Opening an old project selects its exact saved bundle and does not change that default. Registering resources to recover a project is not an implicit default switch. No system-font or CP437 substitution.

## 5. Atomic document and resource lifecycle

Opening follows classification → bounded input validation → exact resource resolution → candidate rendering → dirty-work confirmation → activation. The prepared candidate owns its state and resource references; the active document and resource-dependent controls switch together only after preparation and confirmation succeed.

Failure or cancellation preserves current state, resource references, undo/history, selection and file paths. If saving is chosen before replacement, a successful save may legitimately update the current saved marker/path; cancellation or save failure must prevent replacement and preserve unsaved work. Existing serialization and busy-state rules must protect delayed resolution/rendering from intervening edits or lifecycle requests.

Malformed projects and unsupported ANSI imports fail without partial activation. A structurally valid project lacking exact resources may activate in a clearly blocked recovery state, with editing and PNG export disabled and no stale artwork/preview. Recovery validates and renders exact resources before clearing the block; it does not modify saved identities or create dirty edits.

Saving always uses the active project's exact profile/resources. Revert restores that project's saved state through the same candidate lifecycle. Save/Save As produce editable `.mb5`; PNG export remains artwork-only and protects source/project paths. No `.ans` Save until a genuine serializer has its own approved contract.

## 6. Setup and persistent diagnostics

Startup with absent, missing or mismatched resources displays a local-configuration chooser with a clear error/retry state, rather than failing permanently or substituting resources. Cancellation leaves setup visible. One successful setup creates one session; retries cannot duplicate listeners, ready notifications or command execution.

File-open requests received during setup are retained and processed in order after resources become usable. Close works before a session exists and must not wait forever on readiness. The implementation plan must define request ownership/readiness and test concurrent startup, retries and Close explicitly.

Persisted source warnings are shown separately from transient command errors and blocked-resource reasons. Selection, successful commands and error clearing must not erase them. Editable save/reopen retains their exact strings and original source bytes; presentation may add explanatory labels without rewriting stored data.

Keep resource-dependent picker/colour controls synchronized with the active bundle. Preserve the current supported narrow edit operations; do not advertise pending tools as usable. Setup/recovery can remain utilitarian; public-release installation is not this milestone.

## 7. Sole Big5 application workflow

Startup without a file and New create Big5 documents. No normal application entry point selects legacy, including an obsolete backend query. Legacy implementation remains in place for later audit, not as a user-selectable mode.

Dialog, command-line, applicable OS file-open and recent-file entry points share a pure classifier: case-insensitive `.ans` is ANSI source; `.mb5` is an editable project; other formats fail explicitly. Do not sniff content to reinterpret unsupported extensions or silently inherit the proof's `.txt` import convenience.

Open in Current Window uses the existing dirty-work confirmation. Separate-window opens leave existing work untouched. Multiple requests must not be lost, reordered unpredictably or delivered twice; the plan defines disposition for failed/duplicate requests. Errors identify the requested file and reason.

Menus and visible controls expose only working file lifecycle, undo/redo, supported edit controls, zoom, PNG export, configuration/setup recovery, and required help/attribution. Remove experiment-specific routing labels and misleading legacy/network actions from the live UI. Preserve required licences and acknowledgements. Do not launch legacy preferences, splash/network or tool routes through alternate menus or shortcuts.

Every surviving IPC handler validates sender/window ownership and relevant payload fields. Modal/static windows receive only necessary permissions; a forged document ID is not authorization. Consolidation does not remove security validation along with the dual-backend facade. The plan must inventory live channels and menu/shortcut/OS routes before changing them.

## 8. Verification and gate

Public core tests remain runnable without private assets. Missing local resources cannot count as mandatory acceptance. Automated Electron checks use isolated authenticated Xvfb, TCP disabled, `ELECTRON_RUN_AS_NODE` unset, pinned software rendering and explicit local resource configuration. Reuse the established wrapper; recheck temporary tooling availability without system installs or desktop-display use.

Required coverage:

- Exact old→expanded→old project resource selection, distinct picker/resource identities, supported edits after each switch and exact metadata save/reopen; default ANSI import remains independent of active project resources.
- Delayed resolution/rendering, failure, cancellation, dirty save/discard/cancel, revert and close preserve the documented lifecycle invariants.
- Missing/stale explicit and remembered configurations; setup retry/cancel; successful remembered configuration across restarts; temporary launch override; unrelated preference retention and persistence failure reporting.
- Multiple pre-ready file requests, setup Close, destroyed windows, shared case-insensitive routing and unsupported formats; no legacy activation through startup/New/Open/OS/menu/shortcut paths.
- Warning visibility through successful commands, errors, undo, save/reopen; blocked resource controls, exact recovery and cleared preview.
- Sender/payload rejection, form-focus shortcut isolation and supported menu state.
- Authentic ordinary/split-colour and tall artwork, chunk boundaries, continued edit/history/save/reopen and artwork-only PNG export.
- All 31 reviewed P1a outcomes remain exact; all three exclusions stay explicit. Original two snapshots and recorded corpus/resource hashes remain unchanged. Never regenerate accepted baselines to hide failures.

P1b passes when the sole Big5 workflow, exact-resource lifecycle, setup/remembered selection, persistent warnings and safe document lifecycle are independently reviewed and verified on Linux. It does not complete umbrella P1; P1c still requires a reviewed exact retirement list and final acceptance. Desktop IME and Windows/macOS readiness remain later gates.

## 9. Next review and implementation planning

Review this written addendum first. Then prepare a separately reviewed implementation plan with bounded tasks for registry/configuration persistence, session activation, diagnostics/setup, routing/menu/IPC integration and acceptance. Name concrete files/APIs, unchanged-compatibility requirements, RED→GREEN tests, authentic headless invocations and independently reviewable checkpoints.

Keep planning/coordination/final review with Sol. Delegate small, fully specified implementation tasks and fixes to the latest available Luna, selecting its model per invocation. Complex integration remains with Sol. No implementation delegation in Plan mode.

No implementation, test run, asset acquisition, repository edit or Git mutation occurred while preparing this addendum. Its design approval does not authorize execution of an unwritten implementation plan.
