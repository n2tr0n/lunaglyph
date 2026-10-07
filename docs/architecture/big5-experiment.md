# Narrow Big5 experiment — implementation status

The experiment currently has a DOM-free core, a tested Canvas renderer, approved
local visual snapshots, editable-project I/O and a tested DOM-free session owner.
Workspace integration and the
full artist workflow are still in progress. This is not BBS compatibility or a
public/cross-platform release claim.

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
- Linux tests verify create/write/fsync/rename failures, concurrent ordering,
  source/alias protection, bounded reads and edits during a pending save.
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

## Session foundation (not yet connected to the workspace)

`createSession` owns mutations/history, source and project paths, owner-based
selection, blocked-resource status and lifecycle queues. It stages open candidates
before unsaved-work confirmation, captures save checkpoints, awaits save-on-close,
and rejects unsupported commands. Edits during a save remain dirty; destructive
open/revert/close/export operations block new edits until their queued work settles.
Undo/redo renders a read-only history target before committing the move, so an
awaited rendering operation cannot expose uncommitted document state.

Core lifecycle tests use a renderer adapter because Node has no Canvas. The real
renderer is tested separately in Electron. That is not a substitute for the still-
pending real-page bootstrap, menu/IPC isolation, panel/input and close-window tests.
