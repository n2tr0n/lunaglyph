# P5.1b 65-Glyph Normal Default Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans for the coupled startup and project verification. Follow AGENTS.md for scoped delegation and independent review; leave edits unstaged.

**Goal:** Make the desktop-approved 65-glyph profile the normal Linux development default without changing any existing project's saved resources.

**Architecture:** Select a new tracked config in `app/moebius.js`; use the existing profile overlay, font validation, setup UI, and exact project-resource registry unchanged. Keep the old tracked default and ignored opt-ins intact.

**Tech Stack:** JavaScript, Electron, Node test runner, and the tracked Linux Xvfb wrapper.

**Spec:** Approved chat design: promote the reviewed candidate for plain launch, New, and raw ANSI import; keep explicit overrides, exact `.mb5` reopen, and visible setup errors. See the [candidate design](../specs/2026-11-21-p5-1b-candidate-default-design.md) for the resource contract and the [coverage tracker](../../architecture/p5-1b-glyph-coverage-research.md#65-glyph-candidate-for-desktop-review) for prior acceptance. This plan supersedes their historical no-switch scope only for normal Linux development launch.

## Global constraints

- Keep `app/big5/data/default-config.json` unchanged as the legacy Ruby/UMing config and explicit baseline. Do not change ignored local configs, artwork, or font files.
- New default mapping `converter-ruby-uao-ptt-digits-v1`, hash `0ad4749b9b77e4ebd65ab3dc0ee32f31b51774890e591b15ea7f8516e8652df8`, with policy `observed-ptt-digits-65-v1` and the five pinned fonts. Only mapping identities for `98 41`–`98 4A` differ; original bytes, two-cell width, and split colours are retained.
- Preserve explicit > `MOEB5_LOCAL_CONFIG` > tracked default precedence. The remembered setup preference does not select normal startup. Missing or wrong default fonts show the existing setup UI; no silent downgrade.
- `.mb5` resolves by saved mapping and exact rendering contract; no migration, substitution, format change, or change to the runtime check.
- No font bundling, downloading, publication, or full PTT compatibility claim. Keep the existing uncommitted P6 checklist edits and do not stage or commit.

## Review focus

- A remembered old config does not override the new default; explicit and environment overrides still take precedence.
- A digit imported at plain launch has candidate identity but the source byte stream and split attributes are unchanged.
- Legacy or opt-in `.mb5` uses its old rendering, and opening one does not change subsequent New/ANSI behavior.
- An otherwise valid candidate config with absent or altered fonts lands in setup rather than opening a legacy session.
- Existing candidate `.mb5` files resolve under the new tracked config; auxiliary discovery is direct, not recursive.

## Task 1: Promote the candidate and verify exact resource selection

**Files:** Create `app/big5/data/ptt-digits-default-config.json`; modify `app/moebius.js`, `test/electron/startup-process-tests.js`, `test/electron/startup-child.js`, `test/electron/config-tests.js`, and `test/electron/ptt-digit-candidate-harness.js`.

**Interfaces:** Reuse `new_document_window({configPath})`, `selectConfigPath`, `loadResourceBundle(configPath)`, `createResourceRegistry`, and the existing controller setup flow. No new public API.

- [ ] Write startup regressions before changing product code. For all three existing `normal-default-*` cases assert the new config path, candidate hash, `observed-ptt-digits-65-v1`, 19,877 mapped entries, and unchanged preferences. Add a no-override CLI import using bytes `1b 5b 33 31 6d 98 1b 5b 33 32 6d 41`; assert the complete source bytes survive, `98 41` resolves to `❶`, and the two cells have independent foregrounds 1 and 2. Check that normal New still selects the candidate, and assert explicit vs environment precedence in `config-tests.js`.
- [ ] Add a production setup regression with a scratch candidate config selected through `MOEB5_LOCAL_CONFIG`, first with a nonexistent supplement path and then with a different font at that path. Keep all other paths canonical and valid. Assert a visible resource error, no active session, no silent base fallback, and an enabled setup chooser. Do not move or modify real resources.
- [ ] Extend the candidate harness to exercise the tracked root as well as the original opt-in root. Save a project using the original opt-in and reopen it under the tracked root with unchanged state, source bytes, and PNG. Under the same tracked root, reopen legacy Ruby base and existing available opt-in bundles with exact saved descriptors, bytes, and PNG; exercise blocked/recovery behavior and verify New after legacy Open still uses the candidate. Keep the 55-glyph pixel comparison and ten-digit split/PNG tests intact.
- [ ] Run the first focused command with `MOEB5_STARTUP_CASE=normal-default-0` prefixed; confirm RED for the old config/profile, not a prerequisite error.
- [ ] Add `ptt-digits-default-config.json` using the same `ruby-uao-v1.json`, mapping variant, hashes, and five font paths as the desktop-reviewed config. Use repo-relative paths for the two local corpus fonts and the existing Linux system paths for UMing and both DejaVu files. Directly list `default-config.json`, both `moebius-experiment` configs (`profile-v1`, `profile-p1a-v1`), `p51b-supplement/config.json`, and `p51b-observed/config.json` and `review-config.json` from `.local-corpus`. Keep the root alone as the default. Point `new_document_window` at the new file without changing precedence, loaders or renderer code.
- [ ] Run the focused commands below sequentially; expect zero exit and all startup scenarios and candidate harness assertions passing.

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/startup-process-tests.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/ptt-digit-candidate-harness.js --config .local-corpus/font-recon/p51b-observed/candidate-config.json
```

## Task 2: Document provisioning and verify the tested state

**Files:** `docs/development/character-banks.md`, `README.md`, `docs/final-polish.md`, the [coverage tracker](../../architecture/p5-1b-glyph-coverage-research.md), and this plan for verification evidence. Do not rewrite historical acceptance as new desktop evidence.

- [ ] Update the active normal-launch guide with the exact font roles, paths, and hash references, Linux setup failure and explicit override behavior, and exact `.mb5` reopen rules. Add a dated switch note to the coverage tracker and link P6 for packaging and portability.
- [ ] Run public core without `MOEB5_LOCAL_CONFIG`, the configured aggregate via its own wrapper, and the six-stage banks for the legacy base and new default. Keep verified local input and software runtime fixed; record exact commands, exits, counts, resource identities and full log paths. Check existing tests that assert production default identity or startup behavior, including config tests exercised by the UI/workflow suites. Request a scoped independent Sol review before reporting completion.

```sh
env -u MOEB5_LOCAL_CONFIG npm run test:big5
npm run test:big5-all
npm run test:big5-banks -- --config app/big5/data/default-config.json
npm run test:big5-banks -- --config app/big5/data/ptt-digits-default-config.json
git diff --check
```

- [ ] Provide a normal Linux desktop launch smoke path with no override: open the local `candidate-circled-digits.ans`, then open a known older `.mb5`. Distinguish headless verification from any later user desktop confirmation.

### Verification record

- Production startup: 13 scenarios passed, including byte-preserving split ANSI
  import and visible missing/wrong-font errors. The default-selection regression
  first failed against the old production route.
- Candidate and config harnesses passed: exact 55-glyph pixel parity, ten digit
  fits, split colours, exact current/old project and PNG round trips, original
  candidate recovery, and config precedence.
- Public core: 1,411 passed, 3 optional skips. Configured core: 1,414 passed.
  Configured Linux Electron and authentic workflows passed. Both character-bank
  matrices passed; the affected legacy renderer stage was also rerun after the
  candidate-only fixture failure was corrected without changing product code.
- Independent Sol review found no resource or project-reopen blocker. The
  README was updated to reflect actual startup. Linux is the verified support
  boundary, not a platform guard in the selector. The production New test and
  legacy-open/import test are separate; a combined production-menu test was not run.
- Local logs: `/tmp/opencode/p51b-default-*.log`. No post-switch real desktop,
  Windows, or macOS acceptance is claimed.
