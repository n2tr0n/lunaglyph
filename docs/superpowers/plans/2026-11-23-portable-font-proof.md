# Portable Font Proof of Concept Implementation Plan

**Goal:** Run the expanded character map from a Windows source checkout without system font installation, per-machine JSON, or an environment override.

**Initial proof design:** Use the same five pinned files in `assets/fonts/` and point the tracked normal-launch configuration there. Initially keep the fonts out of Git and installers while checking the rights. Keep the previous configurations available for exact-profile recovery.

## One task: checkout-local fonts

- [x] In `test/electron/private-slots-harness.js`, verify that the real normal-launch configuration loader resolves the five fonts under `assets/fonts/`. The old paths failed this assertion.
- [x] Update `app/big5/data/private-slots-default-config.json` without changing the hashes, faces, profile, or glyph policy. Retain the optional Windows legacy config as an auxiliary resource.
- [x] Exclude the binaries from Git and Electron packaging. Clear the stale config override in `winstart.bat` and launch from the checkout containing the batch file.
- [x] Populate this checkout with the matching files. Document the filenames and Windows smoke test in `assets/fonts/README.md`.
- [x] Verify on Linux: private-slot and config harnesses passed on Xvfb; all 14 production startup cases passed on the isolated rerun after a readiness deadline in the concurrent run. Public core: 1,412 passed, 3 skipped, 0 failed. Git and the installed Electron Builder matcher exclude the local font files.

## Source-checkout closeout — 2026-11-23

- [x] The [exact-file attribution audit](../../architecture/pinned-font-attribution-audit.md) matched all five fonts to their distribution sources. The five unchanged fonts, [notice index](../../../assets/fonts/NOTICES.md), and full license texts now travel together in Git. This supersedes the proof's initial Git exclusion; the package exclusion is unchanged.
- [x] Verified the staged font hashes and unaltered Arphic license. Reran the private-slot Electron harness on Linux/Xvfb successfully. The user declared the source-checkout feature and attribution review complete; no separate native Windows test log was recorded.
- [ ] Windows installer bundling and clean-install testing are explicitly deferred to the [P6 installer font bundling task](../../platform-readiness.md#readiness-checklist), along with Linux/macOS package validation and the remaining public-package compliance checks.
