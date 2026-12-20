# Pinned character-map fonts: provenance and attribution

Scope: the five exact binaries referenced by
[`private-slots-default-config.json`](../../app/big5/data/private-slots-default-config.json),
for private source checkout and eventual desktop packaging. This is a technical
license review, not legal advice or release approval. It does not clear legacy
Moebius fonts, AAC/Azure assets, external mappings, user artwork, or fonts from
older optional profiles. The pinned Ruby mapping has its own
[provenance and notices](../../third-party/ruby/README.md).

The [P6.4 release-package audit](release-package-compliance.md) records
subsequent packaging evidence and open public-distribution obligations.

## Exact files and findings

### AR PL UMing — `uming.ttc`

- **SHA-256:** `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`.
  Matched both [Ubuntu's `0.2.20080216.2-11build1` package](https://archive.ubuntu.com/ubuntu/pool/main/f/fonts-arphic-uming/fonts-arphic-uming_0.2.20080216.2-11build1_all.deb)
  and the TTC in [Debian's mirror of the upstream `0.2.20080216.2` source archive](https://deb.debian.org/debian/pool/main/f/fonts-arphic-uming/fonts-arphic-uming_0.2.20080216.2.orig.tar.bz2).
  The TTC embeds version `0.2.20080216.1`; this does not conflict with the
  archive version. The four faces are CN, HK, TW and TW MBE; MoeB5ius uses CN
  and HK. Distribute the entire unchanged TTC if tracking or bundling it.
- **Attribution:** Arphic Technology Co., Ltd., © 1994–1999 for the original
  AR PL Mingti2L Big5 and AR PL SungtiL GB; Arne Goetje, © 2003–2007 for
  glyph/encoding/bitmap changes through CJK-Unifonts. The license itself credits
  Arphic © 1999. The notices are present in the exact TTC.
- **License:** Arphic Public License, **not** OFL or GPL. Section 1 requires
  the **unaltered `ARPHICPL.TXT`** with each verbatim copy. Use the English
  file at `license/english/ARPHICPL.TXT` from the matching source archive
  (SHA-256 `3a5e90c0957524a89e48203febcd4492ca4393678abaa7e5b4d70f3ff32b386d`).
  Keep relevant upstream credits and modification notices; a summary, link or
  embedded notice alone does not stand in for the file. Section 5 disallows
  additional restrictions on recipients' APL rights. The private repository
  itself can stay private; an NDA or EULA should not restrict the font rights
  granted to recipients. Section 2 excludes independently aggregated work
  from the font's terms. The package's GPL notice for Debian packaging scripts
  is distinct from the font license.

### DejaVu Sans and DejaVu Sans Mono — version 2.37

- `DejaVuSans.ttf`: `b4c632e3cdf9acc7f28758fb5a323c8524d7fc6660d46904d9b6cbe2809c419c`,
  exact match to [Ubuntu `fonts-dejavu-core 2.37-8build1`](https://archive.ubuntu.com/ubuntu/pool/main/f/fonts-dejavu/fonts-dejavu-core_2.37-8build1_all.deb).
- `DejaVuSansMono.ttf`: `a54dca07c76d6289e717e75e0a58c0128f6d7269ef3faf76417c9d7d3bba37ab`,
  exact match to [Ubuntu `fonts-dejavu-mono 2.37-8build1`](https://archive.ubuntu.com/ubuntu/pool/main/f/fonts-dejavu/fonts-dejavu-mono_2.37-8build1_all.deb).
- Neither pin matches the same-named file in the
  [upstream 2.37 binary archive](https://github.com/dejavu-fonts/dejavu-fonts/releases/tag/version_2_37).
  The name tables match, but other tables differ, including `cmap` and `glyf`.
  Ubuntu's matching [packaging source](https://archive.ubuntu.com/ubuntu/pool/main/f/fonts-dejavu/fonts-dejavu_2.37-8build1.debian.tar.xz)
  runs `make full-ttf`; the upstream binaries are not a drop-in replacement.
- **Attribution and license:** Bitstream © 2003 and its Bitstream Vera
  trademark; the DejaVu changes are public domain, not the whole font. The
  exact Sans also credits Arev glyphs to Tavmjong Bah © 2006; the Mono's
  embedded notice does not list Arev. Preserve the matching package notices and
  full Bitstream Vera and applicable Arev texts from the
  [upstream 2.37 LICENSE](https://github.com/dejavu-fonts/dejavu-fonts/blob/version_2_37/LICENSE)
  and exact binary metadata. Keeping the full common upstream license for both
  is reasonable; don't claim that unused DejaVu Math fonts ship. Terms allow
  copying and bundling, require copyright/trademark and permission notices, and
  prohibit selling the typefaces by themselves. Modified names must not use the
  names prohibited by the applicable license. There is no requirement to GPL
  MoeB5ius for bundling these fonts; the Ubuntu package also contains separate
  notices about its packaging.

### Noto Serif CJK TC Regular — version 2.003

- `NotoSerifCJKtc-Regular.otf`: `234301038e76e7c35c43113785024700c4e4fe7bdce1d1fbbc42fca7e6683798`.
  Downloaded and hashed the exact
  [upstream standalone OTF at the Serif release commit](https://github.com/notofonts/noto-cjk/blob/9b0f1436e455d902de067a2501422e5dc71ad16b/Serif/OTF/TraditionalChinese/NotoSerifCJKtc-Regular.otf).
  Not the AAC Noto Sans file or an extracted face.
- **Attribution:** binary copyright © 2017–2024 Adobe, Noto trademark of
  Google Inc. Binary designer credits include Ryoko Nishizuka, Frank
  Grießhammer, Wenlong Zhang and Sandoll's credited Hangul team; preserve
  the metadata.
- **License:** [release Serif LICENSE](https://github.com/notofonts/noto-cjk/blob/9b0f1436e455d902de067a2501422e5dc71ad16b/Serif/LICENSE)
  (SHA-256 `6a73f9541c2de74158c0e7cf6b0a58ef774f5a780bf191f2d7ec9cc53efe2bf2`),
  SIL OFL 1.1. The release text does not itself list the binary's copyright
  line or declare a Reserved Font Name; retain the binary copyright notice
  alongside the full license. The Noto trademark notice is not a Reserved Font
  Name declaration and should still be preserved.

### LXGW WenKai Mono TC Light — version 1.530

- `LXGWWenKaiMonoTC-Light.ttf`: `df2106b94c199e600f3eae6b376cc43e9cd65b4c2e6d727d0f62ab339f289b59`.
  Matched both the [v1.530 release asset digest](https://api.github.com/repos/lxgw/LxgwWenkaiTC/releases/tags/v1.530)
  and a fresh download of the [tagged TTF](https://github.com/lxgw/LxgwWenkaiTC/blob/v1.530/fonts/TTF/LXGWWenKaiMonoTC-Light.ttf).
  This is not the Azure/Google Fonts subset.
- **Attribution and license:** [v1.530 OFL.txt](https://github.com/lxgw/LxgwWenkaiTC/blob/v1.530/OFL.txt)
  (SHA-256 `1a13783bf4337242834b60309cdcdbeb566ae3f923576fdbba8b78db9d174def`)
  credits the LXGW WenKai Project Authors © 2022–2026. The binary also credits
  the Klee Project Authors © 2020 and lists LXGW / Fontworks Inc. Keep those
  notices and the [Klee OFL](https://github.com/fontworks-fonts/Klee/blob/master/OFL.txt).
  LXGW's release declares no Reserved Font Name; its README requests avoiding
  LXGW branding in further derivatives. Klee is a Fontworks trademark.
- **Inherited material:** the [v1.530 acknowledgements](https://github.com/lxgw/LxgwWenkaiTC/blob/v1.530/README.md#%E9%B3%B4%E8%AC%9D)
  credit glyph material from [Iansui](https://github.com/ButTaiwan/iansui/blob/HEAD/OFL.txt),
  [Source Han Sans](https://github.com/adobe-fonts/source-han-sans/blob/HEAD/LICENSE.txt),
  [Zhudou Sans](https://github.com/Buernia/Zhudou-Sans/blob/HEAD/LICENSE),
  [Noto Emoji](https://github.com/googlefonts/noto-emoji/blob/HEAD/LICENSE),
  [Ysabeau](https://github.com/CatharsisFonts/Ysabeau/blob/HEAD/OFL.txt), and
  [Iosevka](https://github.com/be5invis/Iosevka/blob/HEAD/LICENSE.md) /
  Nerd Fonts for Powerline glyphs. Those font-source licenses are OFL; Nerd
  Fonts has mixed licenses. Preserve the release acknowledgements, the
  applicable inherited copyright/permission notices and the actual
  [Powerline](https://github.com/powerline/powerline/blob/develop/LICENSE)
  and [Powerline Extra](https://github.com/ryanoasis/nerd-fonts/blob/HEAD/src/glyphs/powerline-extra/LICENSE)
  notices, rather than assuming everything in the Nerd Fonts tree is OFL.
  The exact glyph-source revisions are not listed in LXGW's credits. The current
  linked upstream notices are corroboration, not a complete historical
  per-glyph provenance manifest.
- The exact Light TTF still contains the Unicode CC symbols credited via
  Zhudou. The [CC Trademark Policy](https://creativecommons.org/policies/#trademark)
  expressly discusses software that incorporates Unicode marks but limits how
  the marks themselves may be used. Fonts' open copyright licenses are not
  blanket trademark permissions. Don't use the glyphs as app branding or to
  imply an endorsement or license for the app. The
  [P6.4 audit](release-package-compliance.md#fonts) records the project's
  decision to bundle the unchanged font with its existing inherited notices.
  This does not cover redistributing the glyphs as separate logo assets.

## Checkout and packaging decisions

- **Private source checkout:** the licenses support tracking the five exact,
  upstream-distributed binaries *with their notices*. Add the actual license
  files and a font-specific notice index **in the same change** as the
  binaries. Keep the `uming.ttc` license file byte-for-byte intact, separate
  font terms from the app's Apache license, and don't attach private-repo or
  collaborator restrictions that override recipients' rights in the fonts.
  Preserve the WenKai inherited credits and applicable notices rather than
  shipping a single generic OFL file. About-box credit is useful but not a
  substitute for the actual terms. No binary, notice, ignore rule or packaging
  change is made by this report.
- **Public desktop package:** all five have a plausible path to bundling as
  unchanged files with complete notices. Retain a human-readable copy in each
  shipped app, verify exact hashes and inspect actual installer contents.
  Keep `assets/fonts` excluded from app builds until this is authorized and
  validated. OFL permits bundling with software, not standalone font sales,
  and does not relicense the editor or the artwork created using these fonts.
- **Runtime font copies are a separate question.**
  [`font-resource.js`](../../app/big5/font-resource.js) rebuilds SFNT bytes
  for UMing faces and the TrueType supplements, adds a name-table note,
  removes DSIG if present and rebuilds checksums. Noto's CFF path passes the
  original bytes. The reviewed renderer uses a local in-memory `FontFace`,
  not a bundled derivative. Don't pre-extract, cache for redistribution, or
  ship these rebuilt fonts under the verbatim-file review. APL §2 treats
  format conversion as modification and requires prominent in-file change
  notices and the whole modification freely available to third parties for
  distributed modifications; its text has no express runtime exception.
  The [P6.4 audit](release-package-compliance.md#fonts) records the project's
  accepted interpretation for local in-memory UMing conversion. If distributing
  rebuilt faces, review all applicable modification, availability, naming and
  notice obligations before doing so.
- **Evidence boundary:** AAC/Azure handoff documents were consulted for
  provenance leads and risks, not as license grants. Their referenced private
  artifacts and notice files were not available in the supplied intake.
  This audit uses public upstream/package evidence for the five pins and
  does not rely on rights for the other handoff assets.
