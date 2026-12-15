# LunaGlyph's pinned fonts

A source checkout includes these five pinned font files. See
[font notices](NOTICES.md) for authorship, sources, and license terms.

| File | SHA-256 |
| --- | --- |
| `uming.ttc` | `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2` |
| `NotoSerifCJKtc-Regular.otf` | `234301038e76e7c35c43113785024700c4e4fe7bdce1d1fbbc42fca7e6683798` |
| `DejaVuSans.ttf` | `b4c632e3cdf9acc7f28758fb5a323c8524d7fc6660d46904d9b6cbe2809c419c` |
| `DejaVuSansMono.ttf` | `a54dca07c76d6289e717e75e0a58c0128f6d7269ef3faf76417c9d7d3bba37ab` |
| `LXGWWenKaiMonoTC-Light.ttf` | `df2106b94c199e600f3eae6b376cc43e9cd65b4c2e6d727d0f62ab339f289b59` |

`uming.ttc` remains bundled for the base China face (#0); the Hong Kong face (#1)
is not loaded. Installing the fonts into the OS is not needed. With the app's
dependencies installed, run `winstart.bat` on Windows or `npm start` from the
checkout root with `MOEB5_LOCAL_CONFIG` unset. The 129 UMing HK glyphs are
retired. The 151 other blank private-use slots remain placeable;
retired HK glyphs are unavailable and are not part of that group. Existing
`.mb5` files that depend on the retired HK repertoire have no supported migration
or reopen path.

Desktop builds include the same five binaries at the default configuration's
paths, with the notices and license texts readable in the packaged resources.
Editable `.mb5` files record the required font identities without embedding the
binaries. Clean-install validation and public-package compliance are tracked in
[P6 platform and distribution readiness](../../docs/platform-readiness.md).
