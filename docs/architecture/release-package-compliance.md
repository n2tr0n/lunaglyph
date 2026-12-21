# P6.4 release-package compliance

**P6.4 workstream closed by user decision; not license clearance.** The user
permanently closed the macOS native-notice follow-up, Windows installer-helper
review, FFmpeg source work, and separate font-notice recheck. This decision does
not establish clearance for any unverified material or authorize redistribution.
Retain the evidence and limitations below as historical audit records. No ZIP
switch, configuration change, rebuild, or renewed attribution work is part of
this phase.

Final artifact inspection, including configured macOS Electron/Chromium notice
copies, and offering verified Ubuntu sources alongside the AppImage are later
beta packaging/publication activities, not P6.4 work now. The Ubuntu source
archive evidence below remains; no offering or upload is approved here. Snap is
deferred. Public source-repository rights disposition remains separate and
open. Public release still requires separate explicit approval.

## Artifact evidence

Initial baseline: `ed945ce4bd6a0e598133246aee03c8abfed6d66a`, LunaGlyph 1.0.29,
Electron 28.0.0, electron-builder 24.9.1, using the existing checkout (including
its pending roadmap edits) and unmodified packaging configuration unless noted.
Builds were local with `--publish never`. Logs, extracted file manifests, and
probe output are under `/tmp/opencode/lunaglyph-p64-qAZolN/`. The Windows
portable build includes an interim snapshot of the audit documentation.

- **Linux x64:** `npm run build-linux -- --x64 --config.directories.output="$audit" --publish never`
  exited 0. Inspected the unpacked build and independently extracted both
  `LunaGlyph.AppImage` (`--appimage-extract`) and `LunaGlyph.snap` (`unsquashfs`).
  Artifact SHA-256:
  - AppImage: `c357e3f6ac4d835875f07d4fba49af63cb82e7fa8e0afdde90ecaff05c769b41`
  - Snap: `b5277aaf9576fadf60ac000d1aba0d9d38a056952d51b071c35345ce8ba05319`
- **Windows:** the configured build stopped at x64 executable resource editing
  because Wine was absent. The already-created `win-unpacked` payload was
  inspected; the configured NSIS installer was not produced. A diagnostic
  `build-win -- portable --x64 --ia32` build with
  `--config.win.signAndEditExecutable=false` initially failed writing the
  outer executable. A retry with temporary and output files on `/dev/shm`
  exited 0. Extracted the actual portable executable with 7-Zip and both inner
  x64/ia32 payloads. The extracted packages matched their respective staging
  directories. Both have matching loose notices, extra art, Electron and
  Chromium notices, and a 1,036-file app archive (SHA-256
  `355ac3c8e8002d97a227b81177d296353e6486a42e9bbdb3ab38657e8d4e6cb0`).
  Only the three audit documentation files differ from the Linux app payload.
  The diagnostic portable EXE SHA-256 is
  `f963b012e44e540fb6e3a0ad3a0123bc29c75149c5f2038f9c365c259df9b3cd`.
  This covers asset/notice inspection, not a normal Windows build or launch.
- **macOS:** the configured universal DMG build failed on the Linux host before
  producing a payload (`dmg-license` unavailable). No DMG was inspected.

`$audit` is the local evidence directory above. The Linux artifacts and the
initial Windows x64 staging payload each had the same `resources/app.asar`
(SHA-256 `b6d2ebdff21d4302c2f20df0e052851408de9071db35e596c73ecc2732f91850`).
Extracting each archive with the installed `asar` CLI, including its loose
sidecar files, produced 1,035 byte-identical files. Independent sidecar checks
matched 16 font notice files (index plus 15 license/credit files) and the four
Ruby notice/provenance files. All eight `resources/ans` and one `resources/png`
files matched the checkout. The app Apache license, Roboto OFL and eight
production npm dependency license files are inside the app archive. No
`.local-corpus`, `.git`, `.superpowers`, `.opencode` or `.rtk` entries were found.
The archive still contains 345 test files, 255 documentation files, and 11
scripts. These are part of the audited payload.

## Fonts

The [original exact-file audit](pinned-font-attribution-audit.md) supplies the
five pins. All five package hashes matched it. The only other standalone SFNT
in the extracted app archive was the pinned UI Roboto. The package has no
pre-extracted UMing faces or rebuilt supplement font files.

- **UMing, original TTC:** re-extracted the TTC and English `ARPHICPL.TXT` from
  the matching Debian mirror of the upstream archive. Both matched the package
  byte for byte. Keep the full collection and unaltered license together, and
  preserve the recipients' APL rights in any distributor terms.
- **UMing, runtime — closed:** the loader extracts a standalone SFNT, adds a name-table
  description, removes DSIG if present and rebuilds checksums. In the reviewed
  app path, the bytes are passed to `FontFace` in memory; no path was found that
  writes, exports, or distributes the resulting fonts. APL §0 explicitly treats
  format conversion as modification. The project reads §2's redistribution
  conditions as applying when a modified font is distributed. LunaGlyph
  distributes the complete, unchanged TTC with its unaltered license; it
  prepares a face in memory only for local rendering. The user accepted this
  reading and closed the item without requiring external legal review or a
  renderer change. A Linux Xvfb probe in Electron 28.0.0 loaded both standalone TTF
  controls (binary and file URL), but the exact packaged TTC was rejected as a
  binary and failed at a file URL both without a fragment and with `#UMingCN`
  and `#UMingHK`. Thus these paths cannot replace conversion in the tested
  runtime. Reopen this review if a future package ships, exports, or otherwise
  distributes a converted face.
- **DejaVu and Noto:** fresh Ubuntu downloads matched both packaged DejaVu
  binaries and the common Ubuntu copyright file. A fresh upstream Noto OTF
  matched the packaged font. The full DejaVu and Noto license texts matched
  upstream and the font notice index retains the associated copyright and
  trademark credits. Noto's CFF bytes pass through to the renderer; DejaVu
  and WenKai go through the same in-memory TrueType rebuild as UMing. That
  shared path inserts a UMing-specific sentence claiming the APL accompanies
  the local resource even for non-APL fonts. Resolve that inaccurate runtime
  notice in any public runtime solution; the shipped original font binaries
  and their correct license texts are unaffected.
- **WenKai, inherited material — closed:** the v1.530 release asset digest, original OFL
  and packaged Light TTF matched. The package index credits Klee, Iansui,
  Source Han Sans, Zhudou Sans, Noto Emoji, Ysabeau, Iosevka, Powerline and
  Powerline Extra. The nine packaged inherited texts matched the linked upstream
  notices; the last two are MIT notices, separate from the OFL texts. The pinned
  WenKai primary name does not use the Source Han Sans or Zhudou reserved names
  found in those texts. The v1.530 README, `AUTHORS.txt` and `CONTRIBUTORS.txt`
  identify authors and additional contributors, including Zonz's early TTX
  contribution (the original source link is reported unavailable); they do not
  give a complete revision-to-glyph notice chain. Retain the release credits
  and the inherited notices already bundled. The exact Light font contains all seven CC
  symbols identified by [Zhudou](https://github.com/Buernia/Zhudou-Sans),
  plus Powerline points U+E0A0–E0A3 and U+E0B0–E0BF. The
  [CC trademark policy](https://creativecommons.org/policies/#trademark)
  expressly contemplates use through Unicode-enabled software and limits the
  use of the marks. Creative Commons also
  [encourages font developers to include these Unicode symbols](https://creativecommons.org/2020/03/18/the-unicode-standard-now-includes-cc-license-symbols/).
  None occurs among the 19,782 Ruby mapping pairs or the 461 default supplement
  routes. LunaGlyph uses WenKai for `ˏ`, `☷`, `Å`, and `ɸ`. The user accepted
  unchanged bundling of the pinned font with its existing notices, based on
  upstream's app-bundling permission and the symbols' presence as unused
  Unicode glyphs. This is a project decision, not a grant for the specific
  outlines from Creative Commons. Reopen the review before using the marks
  in LunaGlyph's branding or UI, or distributing them as separate assets.
- **Roboto:** the packaged variable TTF and its OFL both matched the pinned
  Google Fonts revision documented in [its README](../../app/fonts/roboto/README.md).
  TTF SHA-256: `d7598e12c5dbef095ff8272cfc55da0250bd07fbdecbac8a530b9b277872a134`.

## Big5-UAO mapping data

**Accepted source change:** the generator uses the exact
[Firefox 40.0 decode table](../../third-party/mozilla/README.md) under MPL 2.0.
All 19,782 two-byte mappings match the former Ruby data. The profile ID,
filename, and output bytes are identical, so the source change does not alter
the saved profile identity. The readable package materials include the MPL,
the exact Mozilla source used to regenerate the JSON, and its provenance.
The Ruby source is no longer vendored; the existing Ruby notices remain.

The project accepted using Mozilla's file-level license for this published
source. [Mozilla's import record](https://bugzilla.mozilla.org/show_bug.cgi?id=310299)
and [But Ko's account](https://but.tw/2014/03/the-story-of-big5-uao-zhtw/) document
UAO contributor involvement. No separate downstream permission statement was
found. The [UAO 2.50 installer](https://ftp.ntu.edu.tw/cpatch/u/unicodeaton/)
limits redistribution of its package, including its encoding tables, to the
complete unchanged package under its terms. The project does not rely on the
installer terms as permission to extract or distribute raw tables. The four
standalone reference copies are excluded from desktop packages; their
disposition in a public source repository remains open.

**Package recheck for this change:** the Linux x64 unpacked build, extracted
AppImage and extracted Snap each contain the unchanged runtime JSON, the
same Mozilla source and MPL/provenance files, and the historical Ruby
notices. None contains the four standalone reference tables or the Ruby
source table. The local build ran with `--publish never`; verification logs
and package paths are recorded under
`/tmp/opencode/lunaglyph-mozilla-uao-packages-Jg76bo/`.

### Earlier Ruby-based package evidence

- The packaged Ruby table, `COPYING`, `BSDL` and `LEGAL` matched Ruby tag
  [`v3_3_8`](https://github.com/ruby/ruby/tree/v3_3_8) byte for byte. `COPYING`
  permits the two-clause BSDL route. `LEGAL` lists separate notices for some
  other Big5 files (including the UCM data); `enc/trans/big5-uao-tbl.rb` is not
  among those exceptions. The packaged BSDL reproduces Matsumoto's copyright,
  conditions and disclaimer in readable form. Preserve the accompanying
  provenance index and notices with any derived mapping. Regenerating
  `ruby-uao-v1.json` from the packaged Ruby source reproduced the JSON exactly:
  19,782 pairs and ten LunaGlyph picker keys.
- The [Ruby import commit](https://github.com/ruby/ruby/commit/e0436c54c21343580d5fa6b9334fbfa20e10c646)
  credits Tatsuya Mizuno. [Ruby issue #1784](https://bugs.ruby-lang.org/issues/1784)
  discusses the MozTW-hosted UAO tables. Comparing normalized byte-to-Unicode
  pairs showed Ruby matches MozTW's `uao241-b2u` and `moz18-b2u` exactly, and
  differs from `uao250-b2u` at precisely `9841`–`984A`. This establishes data
  correspondence, independently of the import thread's UAO 2.50 discussion.
  [MozTW](https://moztw.org/docs/big5/) credits UAO / witchfive and material
  extracted from the UAO installer. Neither the files' simple table header
  nor the site's general content terms establish the applicable grant for the
  underlying table. Ruby's BSDL notice covers the Ruby attribution path; it
  does not settle the upstream data rights question. Establish the applicable
  terms or a documented rights assessment for the Ruby-derived mapping before
  release. Preserve the current supported Big5-UAO profile during this review.
- All four separate UAO 2.41/2.50 reference files in
  [`docs/big5-official-architecture/`](../big5-official-architecture/big5-uao-reference.md)
  are also in the actual packages. All four matched the corresponding current
  MozTW downloads after newline normalization. Their redistribution rights are
  unverified and the app uses the separately generated Ruby profile. Exclude
  these reference copies from public packages pending a file-specific grant,
  and track the public source repository separately. See the accepted source
  change above for the current package treatment.

## Artwork, other assets, and outstanding package work

The artwork inventory below records the earlier package audit. The subsequent
[P6.7–8 closeout](../platform-readiness.md#readiness-checklist) removes the
obsolete inherited media, retired bitmap font binaries, and optional reference
images from the current source tree. The historical inventory and credits
remain evidence of what was inspected; removal does not establish a grant.

### Bundled-assets cleanup

**Credits:** Help → Acknowledgements displays one bundled, scrollable document
(`app/html/acknowledgements.html`). Readers can see the credits and license
identifications together. The original license texts and required historical
notices still ship. The checkout's font index remains an audit reference.

**Retained:** LunaGlyph's welcome artwork and the four Keyboard Shortcuts pages
are used by the app. The retired shortcut artwork files and the visual mockups
formerly under `.superpowers/brainstorm/` are documented in pre-cleanup commit
`73d8646`. `third-party/pb4.png` is checkout material. The retained inherited interface
PNGs and GIFs in `app/img/` match
[Moebius revision `1f624d6`](https://github.com/blocktronics/moebius/tree/1f624d62654d614177635ab18a288253c3b917eb/app/img)
byte for byte. Moebius's README credits modified Google Material Icons and
identifies Apache 2.0 terms, also used by the
[Material Icons upstream](https://github.com/google/material-design-icons).
The package retains the Apache license and credits the modified icons.

**Replaced or excluded:** The application uses the original LunaGlyph
pixel-art moon icon from `build/lunaglyph/icon.png`, SHA-256
`21aa3ca7eb1b4449ae75779a4ae130b79905759076bb1a222b8d8d4389c746b5`.
Windows and macOS file associations are configured to fall back to the app
icon; their installed behavior remains to be verified.
The inherited app/document icons, ANSI artwork (including the prior
Acknowledgements animation), splash audio, control-character PNG, connection
status graphics, and 70 IBM/Amiga/C64 bitmap fonts are outside the release
payload. Their original files remain in the checkout; exclusion from binaries
does not settle rights for a public source repository. Tests, docs, and
development scripts are excluded. The Mozilla mapping regeneration script
ships with the covered source; the runtime mapping, pinned fonts, and notices
are retained.

**Linux package evidence:** `npm run build-linux -- --x64
--config.directories.output="$audit" --publish never` exited 0, with
`$audit` set to `/dev/shm/lunaglyph-assets-verified-DuV6qY`. The x64 unpacked
app, extracted AppImage and selected files extracted from the Snap contain
identical app archives with 323 files and 22 loose license/provenance/source
files. The app archive SHA-256
is `591500cf6f20af33bd74630820da4dc53adb32d8d78f275036a7849179fc06d6`.
All retained font, art and mapping pins and notice files checked against the
checkout match. Both Linux artifact icons match the new source PNG. The
packaged runtime mapping SHA-256 remains
`7dec0290b1f39dd55dba246aaf418edc744afebe0fc71d2388030b5f0e49407f`.
The unpacked app and AppImage include the Electron and Chromium notices;
the Snap still lacks both, as confirmed by its complete archive listing.
Evidence: `/tmp/opencode/lunaglyph-assets-evidence-KZa6Mw/`.
Final Windows and macOS installer evidence is pending.

- AppImage SHA-256: `9a911160df4d8c30e8c36911fa25ccdc18debe0c09c63a61ddb7712faff041a1`
- Snap SHA-256: `af63ef318016150d6161c8ff388e25622af53590a24d431611b585eaca0f6db6`

The revised unpacked app and the executable extracted from the AppImage
passed the Xvfb clean-profile smoke check with `--no-sandbox`, a temporary working
directory and no `MOEB5_LOCAL_CONFIG` in the app process: welcome artwork,
New, tool icons, Acknowledgements and its Close button, and rendered Keyboard
Shortcuts. See `unpacked-smoke-final.log` and `appimage-smoke-final.log`. This does not
cover the native AppImage wrapper, Snap installation, or desktop acceptance.
The final `npm run test:big5-all` exited 0 after clearing redundant build copies
that hit local temporary-storage limits. It passed 1,512 core tests, the
headless Electron matrix, and the configured authentic artwork workflows,
including Help → Acknowledgements, Escape, and the four editable shortcut
pages. Full log: `/tmp/opencode/lunaglyph-assets-final-suite-8ueHNr.log`.
The packaged script also regenerated all 19,782 mapping pairs byte for byte
from the bundled Mozilla source.

### Windows and macOS host handoffs

The user reported these results for `f27e2751ad5ebd3e2334c682bc040a53391fc950`;
the artifacts were inspected on the respective hosts and were not transferred
to the Linux checkout.

- **Windows 11 x64:** The configured build produced the NSIS installer
  (`284225fd4f2d7a429ff8eac84de25b1c71f861b66c38ffdd1b6fd825aa46b9bb`)
  and portable executable
  (`de1948933d65e0167dcf816b084997eddcf9cfa07d3824fdbd1007a96384a282`).
  Both extracted successfully and contained byte-identical x64 and ia32 app
  payloads across the two targets. Both runtime notices were present. Resolve
  StdUtils and nsis7z notice and source obligations, SpiderBanner and WinShell
  redistribution terms, and exact source/license provenance for `elevate.exe`.
  Both EXEs are unsigned; install, uninstall, and portable launch are untested.
- **macOS Apple Silicon:** The verified and mounted DMG
  (`912410296cc910ca851e244fc91f716b64409bfe39773eff54d1c72a4879baab`)
  contained 15 universal Mach-O files, including the app executable. Both
  runtime notices were absent even though the original runtime archives
  contained them. Native inventory includes Squirrel/ShipIt, ReactiveObjC,
  Mantle (including the Proton notice), ANGLE, SwiftShader, Crashpad, and FFmpeg.
  The inspected app was unsigned and Gatekeeper rejected it. No desktop launch
  or workflow was tested.
- **Both hosts:** The shipped fonts and their license files, icon, credits, and
  Mozilla mapping source/notices were checked. Confirm the required inherited
  font credits remain available in the package after removal of the standalone
  font index. This is distinct from maintaining one user-facing credits page.

### Packaging changes awaiting artifact verification

- **macOS:** The package configuration copies `LICENSE` (as
  `LICENSE.electron.txt`) and `LICENSES.chromium.html` from the installed
  Electron distribution into `Contents/Resources`. Both files matched
  byte-for-byte between the checksum-verified official Electron 28.0.0
  Darwin x64 and arm64 archives. Their respective SHA-256 values are
  `5154e165bd6c2cc0cfbcd8916498c7abab0497923bafcd5cb07673fe8480087d`
  and `91ca1acb281e9af814eabaa322ec6dec72349af022089c9b28bf2c4d73e1ec7a`.
The macOS change still needs verification in a rebuilt, mounted universal DMG.

### Linux AppImage launcher and Ubuntu libraries

The rebuilt x64 AppImage contains the `AppRun` MIT notice, the AppImageKit 12
runtime and dependency notices, and all six Ubuntu package notices and their
referenced license texts. [The packaged notice index](../../third-party/appimage/notices/README.md)
records the exact runtime, library and source identities.

The local build used `npm run build-linux -- --x64` with an isolated output
directory and `--publish never`. All 16 notice-tree files extracted from the
actual AppImage matched the checkout byte for byte, both Electron/Chromium
notices matched the runtime distribution, and the outer runtime matched the
official x64 AppImageKit 12 release binary. Evidence:
`/tmp/opencode/lunaglyph-linux-notices-n5VYZf/`. AppImage SHA-256:
`fa8525bfc72ab48d7bb84debbbc20b5396e102ab08d50fd5525c7d0339b38390`.

The separate source download, `/tmp/opencode/lunaglyph-ubuntu-sources.tar.gz`,
contains the six matching Ubuntu source descriptors and all 12 referenced
upstream and packaging files, verified by size and SHA-256 against the
descriptors. Archive SHA-256:
`e87d344db0166c83127cb8f4174d06bf2828f6e62edfdf69ac6ba57fb07517c9`.
When publication is authorized, offer it next to the AppImage as **Source for
bundled Ubuntu libraries**. No upload was made. Keep the archive separately
available or regenerate it from the descriptors and reverify it before
publication. This archive does not supply FFmpeg corresponding source.

### FFmpeg provenance and historical unverified limits

The Linux AppImage's `libffmpeg.so` matches the installed Electron 28.0.0
binary by SHA-256:
`7f20972a03c016b6011aa13e556108ede0bb51ee60b5f888fe7417baa5b106f8`.
Its embedded library license strings report LGPL 2.1 or later; both macOS
slices reportedly do as well. Electron's [pinned dependencies][electron-deps]
identify Chromium `120.0.6099.56`, which [pins FFmpeg][chromium-deps] to
`e1ca3f06adec15150a171bc38f550058b4bbb23b`. Electron applies a [macOS FFmpeg
loader-path patch][ffmpeg-patch] to that tree.

This identifies a source baseline only. Matching every shipped FFmpeg binary to
build inputs, collecting corresponding source/build materials, and verifying
replacement or relinking conditions were not completed. The user permanently
closed this source work in P6.4; do not treat it as an active or post-beta task.
The exact upstream source reference is
[`e1ca3f06adec15150a171bc38f550058b4bbb23b`](https://chromium.googlesource.com/chromium/third_party/ffmpeg/+/e1ca3f06adec15150a171bc38f550058b4bbb23b).
It is retained as a reference only; no FFmpeg source bundle or matching build
materials were prepared. The [FFmpeg project checklist](https://ffmpeg.org/legal.html)
recommends offering the matching source alongside binary downloads.

[electron-deps]: https://github.com/electron/electron/blob/v28.0.0/DEPS
[chromium-deps]: https://chromium.googlesource.com/chromium/src/+/120.0.6099.56/DEPS
[ffmpeg-patch]: https://github.com/electron/electron/blob/v28.0.0/patches/ffmpeg/link_with_loader_path.patch

### Baseline findings and remaining obligations

- **New artwork:** `app/img/welcome-art.png` is the original LunaGlyph
  composition generated by `scripts/render-welcome-art.js`. The package hash
  matches the accepted artwork (`2d5bafd782a05fb71bb2ba0616095a386da6faa4e6541e2493f3cce41d464fed`).
  It is a fixed composition, with no reusable font or glyph atlas. Retain
  author credit and the associated UMing attribution. The five shortcut
  `.mb5` files are LunaGlyph instructional drawings introduced at P5.7 and
  revised in the Big5 ANSI work; all matched checkout bytes. They store cells
  and rendering identifiers, with no embedded font file or original source
  payload. The four paged examples ship; the standalone example,
  `docs/lunaglyph.png` guide image and `third-party/pb4.png` P4d acceptance image
  are excluded from packages.
- **Inherited assets:** the 8 extra `.ans` files, `controlcharacters.png`,
  Linux icons, and 70 legacy IBM/Amiga/C64 bitmap fonts came from the
  inherited tree. The AppImage icon sizes and the Snap icon matched the
  corresponding checkout artwork. Keep the source credits in SAUCE where
  present; they identify authors but do not establish a grant. For example,
  `MB4K.ans` credits Alpha King & Burps, `anst-moebius.ans` credits
  aNACHRONiST, and `6.5.ans` is actually splash audio in an M4A container,
  without an identified redistribution grant. See the bundled-assets cleanup
  above for the current package treatment.
- **Runtime and installer notices:** the unpacked Linux and Windows x64
  payloads, diagnostic Windows portable executable, and AppImage contain
  `LICENSE.electron.txt` and `LICENSES.chromium.html`. Neither runtime notice
  is present in the extracted Snap, even though its runtime executable matches
  `linux-unpacked`. Snap was removed from the first-release configuration;
  restore the notices before distributing a future Snap. Inventory and review
  notices and any corresponding-source obligations for the extra native
  libraries and launchers added by each wrapper, separate from Electron's
  own notices. Examples are the AppImage's `libappindicator`, `libgconf` and X11
  libraries, the Snap's NSS, indicator and desktop-helper components, and the
  Windows portable wrapper's NSIS plug-ins and `resources/elevate.exe`.
- **Final candidates:** inspect the exact final AppImage,
  Windows NSIS/portable and universal macOS DMG artifacts for supported
  targets, with actual extraction, hashes and notice checks. Keep P6 installer
  and desktop workflow validation separate from this audit. Re-run the audit
  for asset, mapping, wrapper, runtime or notice changes before sign-off.

The task-scoped AAC and ansi.azure handoff text was read. The AAC artifact
manifest, archive, `THIRD-PARTY.md` and underlying Azure font/table provenance
files were absent from that intake. If an AAC/Azure asset is ever proposed,
acquire its exact manifest, bytes and terms before review; this audit relies on
the package, repository, and upstream release evidence above.
