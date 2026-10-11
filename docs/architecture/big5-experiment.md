# Narrow Big5 experiment — implementation status

The DOM-free core, renderer and editable-project/session APIs now connect to the
existing workspace. Both authentic fixtures pass an automated real-page artist
workflow with a legacy window open concurrently. Independent review found five
important issues, now corrected with failing regressions and a green full suite.
This is not BBS compatibility, full artist tooling or cross-platform release.

## Rendering baseline

See `../superpowers/plans/2026-10-06-big5-rendering-review.md`. The user approved
UMing face 0 with 10×20 cells, baseline 17, explicit ANSI palette, geometric masks,
Canvas font alpha and strict cell clipping. Local acceptance requires exact pixels
against frozen investigated snapshots, not a global converter-image tolerance.
The original converter's font bleed and alpha differences remain documented.

## Editable storage

`.mb5` is UTF-8 JSON with `{format:"moeB5ius-experiment", version:1, state}`.
State retains fixed-cell ownership, exact encoded byte identities, each cell's
foreground/background, mapping identity, rendering metadata and complete original
ANSI bytes/hash separately. Font blobs, paths and undo history are not persisted.
Source metadata is immutable historical input, not regenerated from edited cells.

The codec validates structure, sizes and source integrity before resolving resources.
`decodeProject(bytes, resolver)` is synchronous; the resolver receives validated
immutable state and returns `{profile,font:{fontHash,faceIndex},runtimeFingerprint}`.
Absent or mismatched resources retain the state with explicit blocked reasons.
Unknown rendering settings also block use rather than becoming silent defaults.
`encodeProject(state, profile)` requires the exact mapping profile.

`createProjectIO({fs,resolveResources})` resolves resources asynchronously on open
after structural validation, then performs exact resource checks. Reopened projects
start fresh history; callers own dirty status and successful path updates.

## Atomic-write scope and limitations

- Saves capture immutable state before joining a serialized queue. Only the exact
  successfully written snapshot may become the history's saved checkpoint.
- `.mb5` only: reject a symbolic-link destination and any original-source identity
  found through canonical paths or hard-link device/inode checks.
- Create an exclusive random sibling with mode 0600, write and fsync it, close it,
  check the destination again, then rename atomically. Failure cleans only that
  operation's created temp and propagates to the caller; the existing file is kept.
- Linux tests verify create/write/fsync/close/rename failures, secondary
  close/cleanup errors, second destination-check failure, concurrent ordering,
  source/alias protection, missing/moved source paths, bounded reads and edits
  during a pending save. Session tests verify failed Save/Save As/save-on-close
  retain exact edited state, populated Undo/Redo targets, dirty state and paths,
  with successful same-session retry after the fault/source path is restored.
- If temporary cleanup fails, lower-level I/O retains that secondary error and
  may leave its operation-owned sibling behind. Retry does not sweep other
  operations' files. Existing artist-visible session errors show the primary
  failure; this slice does not add secondary-error or source-relocation UI.
- A live import still uses its original path for overwrite protection. A reopened
  `.mb5` retains the historical source bytes inside the project and can continue
  editing/saving without the old ANSI path. See the
  [P3b execution record](../superpowers/plans/2026-10-10-p3b-save-failure-execution.md).
- This is **not universal crash durability or race-proof filesystem security**.
  The parent directory is not fsynced; power loss may affect rename durability.
  Concurrent hostile namespace changes, other processes, unusual/network filesystems
  and platform-specific rename behavior are not proven safe. Windows/macOS require
  independent validation before public release. Missing original-source paths can
  make protection checks fail explicitly; active work must remain available.

Current checks: `npm run test:big5` (enable `MOEB5_LOCAL_CONFIG` for authentic inputs),
`npm run test:big5-render`, and `npm run compare:big5 -- --config <local-config>`.
Local renderer checks require a real display or the explicitly prepared temporary
Xvfb runner; they do not silently install dependencies or substitute mocks.

## Guarded workspace and session

### PNG file delivery — P3a hardening

PNG export keeps the existing artwork-only rendering and requires a new separate
`.png` destination (`.PNG` is also accepted). It never replaces an existing file,
link or directory. The writer captures the encoded bytes, writes/syncs/closes a
private exclusive sibling file, then publishes the completed image with a
no-overwrite hard link. A file appearing at publication wins; the export fails
without replacing it. Unsupported hard-link/filesystem operations fail explicitly,
with no unsafe direct-write fallback.

Write, sync, close or publication failure leaves the chosen destination absent or
unchanged and removes only the operation's temporary file where cleanup succeeds.
If cleanup also fails, the error reports that limitation. If the PNG was already
published, a cleanup failure explicitly says **PNG saved** and warns about the
remaining temporary file; it does not claim the delivered image was lost. Export
does not change project paths, artwork, history, dirty state or floating previews.

This does not promise parent-directory sync/power-loss durability, hostile namespace
protection, universal filesystem support or Windows/macOS acceptance. `.mb5` and
ANSI import/export contracts are unchanged. See the
[P3a execution record](../superpowers/plans/2026-10-10-p3a-png-delivery-execution.md).

### Original integration checkpoint

`createSession` owns mutations/history, source and project paths, owner-based
selection, blocked-resource status and lifecycle queues. It stages open candidates
before unsaved-work confirmation, captures save checkpoints, awaits save-on-close,
and rejects unsupported commands. Edits during a save remain dirty; destructive
open/revert/close/export operations block new edits until their queued work settles.
Undo/redo renders a read-only history target before committing the move, so an
awaited rendering operation cannot expose uncommitted document state.

Backend selection happens before loading either controller. The experimental
require graph excludes legacy doc/keyboard/palette/tools and upstream ui.js. Both
backends use shared dependency-injected viewport/preview/zoom helpers. Ordinary
`.ans` opens remain legacy; explicit import launches Big5, and `.mb5` routes to it.

Picker: ▁ A262, ▄ A265, ▇ A268, █ A269, ◢ A2A8, ◣ A2A9, ◤ A2AB, ◥ A2AA, ─ A277,
│ A278. Click selects the owner and retains the clicked half. Stamp requires spaces;
replacement preserves same-width split attributes. Linked Apply changes both halves;
split Apply commits all four colours as one history step. Control changes alone
never edit. Arrows navigate owners; form-focused shortcuts stay in forms.

Legacy tools, function-key stamping, Alt-sampling, clipboard, backups, resize,
mirror, font changes, duplicate/network and legacy serializers are not registered
by this backend. Restricted menus send experimental commands. Scoped legacy IPC
registration rejects experimental senders and forged window IDs. Big5 status has
a separate sender/backend-validated route; legacy `set_file` cannot clear its dirty
state. Even clean close awaits the session, avoiding status-in-flight races.

Blocked projects retain validated data, clear old artwork/preview and reject edits,
save and export. **Resolve Project Resources…** requires exact identities before
enabling the retained state. Startup requires a usable local configuration; absent
bootstrap resources report an explicit error, never a system-font fallback. PNG
export currently requires a new separate `.png` destination and refuses overwrite.

### Verification and limits

57 local-enabled Node tests pass without skips at this checkpoint. Real Electron
tests cover actual page/main/menu isolation, pointer mapping at 0.5×/1×/1.5×/2×,
native undo once, form focus, title/status and canceled/failed/successful save-on-close.
Dialog responses are injected at Electron's dialog boundary; actual files and
close events are tested. A concurrent legacy window stamps, saves ANSI and exports PNG.

Both B5-0021 and B5-0012 execute import → pointer selection → picker replacement →
four-colour Apply → undo/redo → save → actual close → `.mb5` reopen → continued
edit/undo → PNG. Decoded PNG equals editor artwork pixels exactly at 800×460 despite
zoom/scroll/reference/guide/selection overlays. Source bytes remain unchanged.
This is automated display-backed exercise, not human usability sign-off.

`npm run test:big5-all` combines core, renderer, UI and mandatory local workflows.
`test:big5-local` requires both authentic fixtures/resources; absence fails, not skips.
Optional authentic Node tests use `MOEB5_LOCAL_CONFIG`; without it those tests skip
and a Node-only run is not local acceptance. `compare:big5` additionally requires
separately frozen approved snapshots. Software rendering is now enforced before
Electron initialization by the application, including concurrent legacy windows.
Stored runtime identity includes platform; GPU/other platform/runtime results are
not covered by the Linux acceptance. Old experimental projects with the earlier
platform-less identity remain retained but runtime-blocked, not silently upgraded.
Tests require a usable display or the prepared temporary Xvfb runner.

Review regressions additionally cover registered legacy resize/fkey-modal channels,
software configuration without user flags, exact resource restoration followed by
ANSI import and refreshed picker use, pre-load window registration, pre-boot Close,
closable startup failures and visible zero-based byte offsets on rejected imports.
Only registered legacy modals can target their parent on approved modal channels;
this does not weaken foreign-window or experimental-sender rejection.
