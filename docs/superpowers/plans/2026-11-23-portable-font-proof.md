# Portable Font Proof of Concept Implementation Plan

**Goal:** Run the expanded character map from a Windows source checkout without system font installation, per-machine JSON, or an environment override.

**Agreed design:** Use the same five pinned files in a local `assets/fonts/` directory and point the tracked normal-launch configuration there. Do not ship or track the binaries until the [P6 redistribution review](../../platform-readiness.md) is complete. Keep the previous configurations available for exact-profile recovery.

## One task: checkout-local fonts

- [x] In `test/electron/private-slots-harness.js`, verify that the real normal-launch configuration loader resolves the five fonts under `assets/fonts/`. The old paths failed this assertion.
- [x] Update `app/big5/data/private-slots-default-config.json` without changing the hashes, faces, profile, or glyph policy. Retain the optional Windows legacy config as an auxiliary resource.
- [x] Exclude the binaries from Git and Electron packaging. Clear the stale config override in `winstart.bat` and launch from the checkout containing the batch file.
- [x] Populate this checkout with the matching files. Document the filenames and Windows smoke test in `assets/fonts/README.md`.
- [x] Verify on Linux: private-slot and config harnesses passed on Xvfb; all 14 production startup cases passed on the isolated rerun after a readiness deadline in the concurrent run. Public core: 1,412 passed, 3 skipped, 0 failed. Git and the installed Electron Builder matcher exclude the local font files.
- [ ] Confirm on native Windows by copying the five exact files into the checkout and running `winstart.bat`.
