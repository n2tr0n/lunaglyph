# P5.11 ANSI-first Save Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for this coupled save lifecycle, with independent Sol review per `AGENTS.md`. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `.ans` the ordinary editable Save format and verify that a failed save leaves both the last good file and the pending edits intact.

**Architecture:** Reuse the accepted ANSI encoder and new-file writer, and add a guarded in-place write for the active ANSI file. The session owns the active path, the last-known file digest, and the saved history checkpoint. The controller and main process expose that state through the existing file commands and window status.

**Tech Stack:** Existing JavaScript Big5 editor, Node file I/O and tests, Electron/Xvfb.

**Spec:** Short design approved in chat on 2026-12-08. Builds on the [accepted ANSI copy round trip](../../development/ptt-term-replay.md#verify-an-edited-ansi-round-trip) and the [canvas-size follow-up](2026-12-08-ansi-canvas-size-round-trip.md).

## Approved workflow

- New artwork uses `.ans` on first **Save**. Opening a supported `.ans` makes it the active file; later Save updates that path. A clean, already-backed ANSI document need not rewrite its bytes.
- Ordinary **Save As…** uses a new `.ans` path and adopts it after success. Existing destinations are refused. The existing copy-only action remains available as **Save a Big5 ANSI Copy…**; it does not switch paths or mark edits saved.
- Opened `.mb5` projects continue saving in place. **Save As Editable Project…** offers the existing `.mb5` path explicitly, including when ANSI cannot represent the work.
- Save from a Close, Open, or Revert confirmation uses the same destination rules. Cancel or failure retains the active document.

## Global constraints

- Keep the accepted encoder, packaged default resource requirement, ANSI source-diagnostic refusal, 3 MiB import limit, 200×800 canvas limits, and over-80-column warning.
- Keep exact cell bytes, dimensions, both halves' colours and blink. ANSI serializes the current artwork; it does not preserve the spelling of the original control stream, undo history, or rendering configuration. Refuse in-place replacement of a footer with metadata the writer cannot retain, and direct the user to Save As.
- No automatic format fallback. Preserve `.mb5` compatibility and the existing explicit project-save callers. Keep `.mb5` retirement, final PTT/BBS acceptance, and cross-platform acceptance separate.
- Work in `p5.11`. Do not stage, commit, or push. Keep authentic input and generated artifacts local and test in-place saving on temporary copies only.

## Review focus

1. A changed, removed, or redirected destination must not silently become an acceptable write target (Task 1).
2. A short ANSI file with LunaGlyph's dimensions footer can save again; an external footer with comments or other metadata cannot be overwritten (Task 1).
3. Edits completed after the saved snapshot was captured remain dirty; failed writes preserve the exact Undo and Redo targets (Task 2).
4. Save from Revert must read the file after the confirmed Save; a queued Save must not attach to a different activation (Tasks 2–3).
5. After Save As switches to a new ANSI path, opening the former file must show that file, not focus the window with the new path (Task 3).

## Task 1 — Guarded ANSI publication

**Files:** `app/big5/project-io.js`, `app/big5/ansi-sauce.js`, and `test/big5/ansi-write.test.js`. Reuse `app/big5/new-file-io.js` for new destinations. Factor the existing staged-write machinery only where its existing callers' behavior can be preserved.

**Interface:** Extend `createProjectIO().saveAnsi({state, defaults, destination, expectedSha256?, expectedCanonicalPath?}) → Promise<{path, canonicalPath, sha256, cleanupError?}>`. Omitting the digest means new path only; supplying it means replace that existing file version at the pinned path. The file digest returned is calculated from the encoded bytes before publication.

- [ ] **Add failing file tests.** Cover successful replacement with exact reopened cells; an existing destination on the create-only path (`EEXIST`); stale bytes, a vanished file, a symlink and a late destination change after staging. Assert the rejected operations do not alter the existing file or symlink target. Inject write/sync/rename failures using the existing injected filesystem and verify byte-exact retention, no stray owned temp under normal cleanup, and success on retry. Exercise both a LunaGlyph dimensions footer and a valid external SAUCE footer with a title or comments.
- [ ] **Run the focused tests for RED.** `node --test test/big5/ansi-write.test.js`. The new replacement cases must fail against the current create-only implementation.
- [ ] **Implement guarded publication.** Validate extension and encode before staging. For replacement resolve the parent, require a regular non-symlink destination matching the last-known digest, and verify again immediately before replacing it. Reuse the bounded reader; check the resolved parent and file identity during revalidation. Stage, flush, close, then rename within the same directory. Before commit, a failed operation cleans up only its own temp file; after commit do not report a save failure for ancillary cleanup. Report a changed/missing file with a Save As recovery message. Recognize the writer's dimensions-only footer by comparing with the canonical footer for the existing artwork and its declared dimensions; refuse other recognized footers in place, with a Save As message. Keep this check separate from the retained import provenance. The recheck detects changes seen before replacement; it does not promise an OS-level compare-and-swap against an unrelated process racing the rename.
- [ ] **Run for GREEN.** `node --test test/big5/ansi-write.test.js test/big5/project-io.test.js test/big5/project-save-failures.test.js`. Existing `.mb5` failure, source and cleanup assertions must still pass.

## Task 2 — Session ownership and save checkpoints

**Files:** `app/big5/session.js`, `test/big5/session.test.js`, and new `test/big5/ansi-save-lifecycle.test.js`. Keep the copy-only `saveAnsi` command intact.

**Interfaces:** Publish `snapshot().savePath` as the active editable path (`string | null`), retaining `projectPath` for `.mb5` and `sourcePath` for original ANSI provenance. The private ANSI backing record is `{path, canonicalPath, sha256}`. Route ordinary `save`/`saveAs` and explicit project Save As through `saveActive`; preserve trusted in-process explicit `.mb5` destinations used by existing commands. Return the saved snapshot's `columns` on successful ANSI writes so the controller can warn.

- [ ] **Add failing session cases.** Assert new Save acquires an ANSI path only on success, Save As switches to the new file, and a reopened ANSI uses in-place Save without a chooser. Check cancellation and failure preserve `savePath`, state, dirty status, exact Undo/Redo targets and disk bytes; successful retry writes that retained state. Gate I/O to assert a later edit stays dirty after the older snapshot is saved. Assert Save-on-Close failure keeps the session open, Save-on-Revert rereads the newly saved ANSI, and stale queued saves cannot apply to another epoch. Keep explicit `.mb5` round trips and new-path-only ANSI copies covered.
- [ ] **Run for RED.** `node --test test/big5/ansi-save-lifecycle.test.js`. The new active-path and ANSI checkpoint assertions must fail before the session change.
- [ ] **Implement the lifecycle.** On ANSI activation seed the backing digest from the imported raw bytes. Use the active path on ordinary Save and the chooser for an unbacked document or Save As. Pass `expectedSha256` only when updating the active ANSI path. After success, update path/digest and mark the captured snapshot saved without replacing history or editing the original `state.source`. Use the open/revert lifecycle queue and reprepare a candidate after confirmation saves, including an ANSI Revert. Ensure failure resets the saving flag without changing checkpoint or ownership. Retain existing format-specific `.mb5` behavior and explicit access to it.
- [ ] **Run for GREEN.** `node --test test/big5/ansi-save-lifecycle.test.js test/big5/ansi-write.test.js test/big5/session.test.js test/big5/project-save-failures.test.js`.

## Task 3 — File commands and authentic verification

**Files:** `app/big5/controller.js`, `app/big5/status-view.js`, `app/menu.js`, `app/moebius.js`, `test/electron/ansi-save-harness.cjs`, affected existing native tests, and `docs/development/ptt-term-replay.md` / `docs/final-polish.md` for evidence.

**Interfaces:** Keep `save` and `saveAs` as the regular menu commands and accelerators. Add an explicit `saveAsProject` menu route; `saveAnsi` remains the copy-only action. Main receives the active `savePath` in the existing `big5_session_status.path` field and validates the two allowed artwork extensions, retaining existing window/main-frame authorization.

- [ ] **Extend the production-route harness.** Stub native dialog responses only for destination/confirmation. Verify New → File → Save prompts for `.ans`, cancellation leaves the window unsaved, and the successful route sets title, path and Saved status. Copy authentic `B5-0022` to scratch, open it, edit a Big5 character and one half of a blinking split cell, Save via the normal route with no dialog, close, reopen, compare every cell and both dimensions, and edit and save again. Assert failed in-place publication leaves the good bytes and dirty edit, then retry; inject at the filesystem boundary in the harness or pair the production-route conflict/retry assertion with the deterministic OS fault test in Tasks 1–2. Assert the original corpus bytes remain exact. Also cover Save As adoption and opening the previous file separately, stale native Save delivery, the explicit `.mb5` menu path, and the existing no-warning/80-column and wide-warning cases.
- [ ] **Run the headless ANSI harness for RED.** Use the bounded invocation below before the native routing changes; expect the new assertions to fail at the old Save route.
- [ ] **Wire normal native Save.** Select format through trusted commands and native choosers, with the existing modal, epoch, readiness and document-change guards. Keep supplied test destinations on trusted paths; when an existing native test meant to create a project, exercise the explicit project action or stub the appropriate dialog without dropping its original assertions. Use active backing for title, represented filename, saved indicator, recent-file handling and Revert. For a window backed by ANSI, match only its active path when deduplicating Open; retain existing `.mb5` source association. Report ANSI refusal and the saved-snapshot width warning through existing feedback.
- [ ] **Run the final matrix** and obtain independent Sol review of the lifecycle, destination checks, and evidence. Record the actual results in the P5.11 backlog and development notes. Keep any Linux manual sign-off separate and leave final PTT/BBS acceptance open.

### Verification commands

```bash
REPO=/home/me/repo/moeB5ius
OUT=$(mktemp -d /tmp/opencode/lunaglyph-ansi-first-save.XXXXXX)
timeout --kill-after=5s 120s bash scripts/headless-run.sh \
    "$REPO/node_modules/.bin/electron" test/electron/ansi-save-harness.cjs \
    "$REPO/.local-corpus" "$OUT/edited.ans"
env -u MOEB5_LOCAL_CONFIG npm run test:big5
npm run test:big5-all
git diff --check
```

The focused ANSI harness intentionally boots with packaged defaults. The
aggregate uses the headless wrapper's local configuration for the configured
core, Electron, and authentic workflow groups. Keep full logs locally; record
exit codes, counts, configuration, and evidence locations. Run any changed
standalone native harnesses under the same wrapper and their documented bounds.
The public core baseline before changes was 1,475 passed, 4 skipped, 0 failed.

### Execution evidence

- Final `npm run test:big5-all` exited 0: configured core 1,493 passed, one
  optional `demo2` fixture skipped, and the headless Electron and authentic
  workflow groups reached their completion markers. The previous aggregate
  had once reached the existing 120-second authentic workflow limit; the
  final two aggregate runs passed without changing the limit.
  Local final log: `/tmp/opencode/ansi-first-verified-all.log`.
- Guarded-write, session, project, and PNG regressions: 95 focused passes. The public
  core passed 1,490 tests with 4 skips and no failures.
- Packaged-default ANSI harness: all three completion markers, including
  authentic in-place Save → close → reopen → edit → Save and conflict/retry.
  Local log: `/tmp/opencode/lunaglyph-ansi-first-verified.uukqun/run.log`.
- Standalone headless compact status and notifications both passed. The
  independent Sol review's destination and recovery findings have regression
  coverage: late same-file changes, redirected folders, Save As adopting the
  published file, and new `.mb5` recovery after the source is missing.
