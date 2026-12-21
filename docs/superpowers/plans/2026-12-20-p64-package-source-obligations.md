# P6.4 Package Notices and Source Obligations — Closed

**Status:** The user permanently closed this P6.4 workstream by decision, not
as license clearance. Retain this plan as a record of historical evidence and
unverified limits. No ZIP switch, configuration change, rebuild, renewed
attribution work, or source bundle is authorized in this phase.

**Baseline:** LunaGlyph 1.0.29, `f27e2751ad5ebd3e2334c682bc040a53391fc950`. The Windows and macOS builds and extraction checks are host-reported. The Linux AppImage is available locally; SHA-256 `3462a52646c2ec1d044ca45dfeba5cd613f3a01ca70808ce75af57a164b05ba6`.

The [package audit](../../architecture/release-package-compliance.md) holds the
historical build evidence. Final artifact inspection, including configured macOS
Electron/Chromium notice copies, and offering verified Ubuntu sources alongside
the AppImage are later beta packaging/publication activities, not current P6.4
work. Snap remains deferred. Public source-repository rights disposition is
separate and open; no publication is approved.

## Permanently closed P6.4 follow-ups

- [x] Permanently close the macOS native-notice follow-up, Windows installer-helper review, FFmpeg source work, and separate font-notice recheck by user decision. This is not clearance; retain the evidence and unverified limits in the audit.
- [x] Match AppImage's outer runtime, `AppRun`, and six extra libraries to upstream, bundle their notices, and verify them in the rebuilt AppImage. Prepare the separate Ubuntu library source archive; it is available locally and verified.
- [x] Close this workstream without a ZIP switch, configuration changes, rebuild, renewed attribution work, or FFmpeg source bundle.

## Later beta packaging/publication activities — not P6.4 work now

- [ ] Inspect exact final artifacts, including configured macOS Electron/Chromium notice copies, if and when beta packaging requires it.
- [ ] Offer the verified Ubuntu library source archive alongside the AppImage only as a later publication activity. No upload or publication is approved.

## After beta release — user decision

- [ ] Revisit unsigned macOS website-download launch and Gatekeeper behavior. The inspected DMG was unsigned and the app was rejected by Gatekeeper. No approval for signing changes; test the download-and-launch path on Apple Silicon and Intel before documenting it as supported.
- [ ] Triage the reported dependency advisories using GitHub's dependency alerts when available. Determine which apply to shipped code and track fixes. The macOS host reported 27 advisories; package applicability remains unassessed.

Package compliance, installer and desktop acceptance, and explicit authorization to publish are separate.
