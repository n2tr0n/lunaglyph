# P6.4 Package Notices and Source Obligations

**Goal:** Close the notice and source-sharing obligations for the exact AppImage, Windows installer and portable EXE, and universal macOS DMG intended for beta distribution.

**Baseline:** LunaGlyph 1.0.29, `f27e2751ad5ebd3e2334c682bc040a53391fc950`. The Windows and macOS builds and extraction checks are host-reported. The Linux AppImage is available locally; SHA-256 `3462a52646c2ec1d044ca45dfeba5cd613f3a01ca70808ce75af57a164b05ba6`.

The [package audit](../../architecture/release-package-compliance.md) holds the build evidence. The user approved preparing the notices without rebuilding at this stage; final artifact verification remains a separate check.

## Before beta distribution

- [ ] Start with the exact binaries. Record each included component's path, version or build identity, hash, license, provenance, required notices, and any source or relinking obligations. Track missing evidence explicitly. Include software shared across platforms as well as wrapper-only components.
- [ ] Restore the original Electron MIT and Chromium notice files in the macOS app bundle. First use the inspected DMG as the failing baseline; then rebuild the universal DMG and compare both extracted notice files byte for byte with the matching upstream runtime archives. Check that universal slices, artwork, font notices, and mapping materials remain intact.
- [ ] Resolve FFmpeg obligations wherever it ships, checking each platform's exact binary and both macOS slices. Establish the matching source revision, patches and build inputs, the applicable license option, and how to deliver any required corresponding source and meet any applicable relinking conditions. An upstream repository URL alone is not evidence that these obligations are met.
- [x] Match AppImage's outer runtime, `AppRun`, and six extra libraries to upstream, bundle their notices, and verify them in the rebuilt AppImage. Prepare the separate Ubuntu library source archive; it is available locally and verified.
- [ ] When publication is separately authorized, make the Ubuntu library source archive available alongside the AppImage.
- [ ] On Windows, resolve the notice and source obligations for StdUtils and nsis7z, verify the exact redistribution terms for SpiderBanner and WinShell, and establish `elevate.exe` source and license provenance. A bundle checksum verifies identity, not permission. Recheck both actual EXEs and their x64 and ia32 payloads.
- [ ] Check the actual font files and their accompanying notices against the font audit, including inherited glyph notices. Keep the single user-facing Acknowledgements page; restore any required material that the missing standalone index previously supplied.
- [ ] Rebuild and inspect each affected final artifact. Record hashes, required materials and their delivery method in `docs/architecture/release-package-compliance.md` once repository edits are permitted. If any included component cannot be cleared, propose replacing it or deferring the affected target. Snap remains out of the first release.

## After beta release — user decision

- [ ] Revisit unsigned macOS website-download launch and Gatekeeper behavior. The inspected DMG was unsigned and the app was rejected by Gatekeeper. No approval for signing changes; test the download-and-launch path on Apple Silicon and Intel before documenting it as supported.
- [ ] Triage the reported dependency advisories using GitHub's dependency alerts when available. Determine which apply to shipped code and track fixes. The macOS host reported 27 advisories; package applicability remains unassessed.

Package compliance, installer and desktop acceptance, and explicit authorization to publish are separate.
