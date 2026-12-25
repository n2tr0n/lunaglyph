# LunaGlyph's pinned fonts

Source and desktop builds include these five artwork fonts. See
[font notices](NOTICES.md) for credits, sources and licence terms.

| File | SHA-256 |
| --- | --- |
| `uming.ttc` | `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2` |
| `NotoSerifCJKtc-Regular.otf` | `234301038e76e7c35c43113785024700c4e4fe7bdce1d1fbbc42fca7e6683798` |
| `DejaVuSans.ttf` | `b4c632e3cdf9acc7f28758fb5a323c8524d7fc6660d46904d9b6cbe2809c419c` |
| `DejaVuSansMono.ttf` | `a54dca07c76d6289e717e75e0a58c0128f6d7269ef3faf76417c9d7d3bba37ab` |
| `LXGWWenKaiMonoTC-Light.ttf` | `df2106b94c199e600f3eae6b376cc43e9cd65b4c2e6d727d0f62ab339f289b59` |

LunaGlyph loads the China face (#0) of `uming.ttc`. The Hong Kong face
(#1) and its 129 retired glyphs are unavailable. The 151 separate blank
private-use slots remain placeable in Big5-UAO `.ans` artwork.

No system font installation is needed. For [source runs](../../README.md#run-from-source),
unset `MOEB5_LOCAL_CONFIG` and `ELECTRON_RUN_AS_NODE`. Windows validation
is pending.

Desktop builds retain the default font paths and unpack `licenses/`.
The consolidated `NOTICES.md` stays in the source tree. Check fonts and
notices on clean installations before distribution.
