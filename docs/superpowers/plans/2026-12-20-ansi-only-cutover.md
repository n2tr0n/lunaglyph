# ANSI-only Desktop Cutover Implementation Plan

> **For agentic workers:** Execute the coupled application changes in order with test-driven verification. Leave all changes unstaged.

**Goal:** Make Big5-UAO `.ans` the only artwork format LunaGlyph opens or saves.

**Architecture:** Keep the ANSI importer, writer, document lifecycle and PNG export. Remove the native project entry points and packaged shortcut art; keep the built-in text shortcut reference. Retire the project resource path without weakening live font and rendering validation.

**Spec:** Approved in the cutover conversation: no `.mb5` portability, migration, reader, writer, or association in the app. Existing artwork files are out of scope. P6.4 stays closed, and platform/installer validation is last.

## Tasks

- [x] Assert `.mb5` rejection at routing and at the session save/open boundary; keep native `.ans` Save, Save As, Revert and Close tests.
- [x] Remove `.mb5` application routes and packaging in `app/file-routing.js`, `app/moebius.js`, `app/menu.js`, `app/big5/controller.js`, `app/big5/session.js`, and `electron-builder.yml`. Retain non-project setup validation and make Keyboard Shortcuts use the text layout directly.
- [x] Retire the project codec and persistence in `app/big5/project.js`, `app/big5/project-io.js`, and `app/big5/resources.js`. Keep the existing safe ANSI file writer and preserve valid state and dirty history on errors.
- [x] Update current support docs and verify edited `.ans` round trips, failure retention, and production routing through focused Linux tests. See the closeout for the broader suite status.

## Review focus

- File dialogs, OS launch and direct artwork commands all reject the old format.
- A failed save on Close or Revert preserves the open artwork and dirty state.
- Recoverable or changed sources cannot silently overwrite the original.
- Matching artwork dimensions, byte identities, per-half colours and blink survive real reopen.
- No project parser, writer, artwork or file association ships.

## Review rulings

- Accept matching installed resources regardless of configuration path. Stop at
  setup if a different mapping, font face or glyph policy would leave the user
  unable to save editable ANSI. Keep the verified font loader and setup chooser.
- Preserve explicit spaces when trimming restored short rows on wide canvases.
- Open artwork through a bounded regular-file read; a named pipe must not hold
  the session's lifecycle queue. Keep existing reads through regular symlink
  aliases and the stricter in-place save checks.

## Verification to date

- `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5`:
  1,440 passing, zero failures or skips, with
  `app/big5/data/private-slots-default-config.json`. Log:
  `/tmp/opencode/ansi-only-configured-core-final.log`. The bounded child-process
  variant of the named-pipe regression subsequently passed in isolation.
- `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/ansi-save-harness.cjs "$PWD/.local-corpus" "$OUT/edited.ans"`:
  real Linux/Xvfb Save, Save As, conflict/retry, close/reopen/edit, dimensions,
  glyph resources and retired-extension refusal all passed. Evidence:
  `/tmp/opencode/ansi-only-verified.i0yO4M/native.log`.
- The source-warning native harness passed on the same packaged configuration,
  preserving original bytes and redisplaying the retained escape warning on
  actual ANSI reopen. Log: `/tmp/opencode/ansi-only-source-warning.log`.
- The reference-image native harness passed on the shipped profile, including
  isolation from saved ANSI and exported PNG. Log:
  `/tmp/opencode/ansi-only-reference-image.log`.
- `npm run test:big5-settings` passed under the tracked headless wrapper.
  The two authentic samples passed real Close/reopen and continued edits with
  exact artwork, ANSI output, and PNG isolation from preference changes. Log:
  `/tmp/opencode/ansi-only-settings-final.log`.
- `env -u MOEB5_LOCAL_CONFIG npm run test:big5`: 1,437 passed, three optional
  configured tests skipped, zero failures. Log:
  `/tmp/opencode/ansi-only-public-core-final.log`.
- First `npm run test:big5-all` run: configured core, runtime, renderer and
  native PNG-delivery checks passed. It stopped in the UI request fixture
  because a nonexistent file was rejected in the main window before the
  intended renderer-rejection test. The fixture requires a regular file with
  invalid ANSI bytes. Log: `/tmp/opencode/ansi-only-aggregate.log`.
- Independent Sol review found a configuration acceptance problem, an
  explicit-space loss and a blocking read. All three were corrected and their
  focused regression checks passed. The correction review noted one minor
  follow-up: a valid incompatible setup can register unused fonts before
  presenting the setup error; they live until the window closes.
- No Git integration or final platform or installer validation was done as
  part of the cutover.

## Closeout

The user accepted the desktop results and closed P6.6. `.ans` is the only
editable artwork format. The separate ANSI copy command was removed; Save As
writes a new file and makes it active. Existing `.mb5` artwork was left alone.

After the copy command removal, the public core passed (1,437 passed, three
optional skips), and the focused Linux/Xvfb ANSI save/reopen, editing, and
Settings suites passed. This closeout does not assert a passing aggregate desktop
suite. P6.4 stays closed. Platform and installer validation remains the final
P6 step.
