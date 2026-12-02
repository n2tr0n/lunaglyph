
# LunaGlyph 月紋

LunaGlyph (formerly MoeB5ius) is a pre-alpha fork of [Moebius](https://github.com/blocktronics/moebius)
for drawing Taiwanese Big5-family ANSI art, including split-colour editing,
editable `.mb5` projects, and PNG export.

Existing `.mb5` files remain readable. When the default LunaGlyph profile has
no preferences file, it reads preferences and Favorites from the previous
default profile if present. New saves go to the LunaGlyph profile.

## PNG comparison baseline

The user confirms that the supplied corpus PNGs were generated with the local
sibling project at `../big5-ansiart-png-converter/`. That directory is not included
in this repository. Exact per-image generation options and font identities remain
unverified.

These images are the initial visual comparison target for the PNG-first experiment,
not independent evidence of PTT/PCMan compatibility. See
[converter research](docs/architecture/converter-research.md) for the documented
source defaults and limitations. Corpus artwork and PNGs remain local-only.

## Supported workflow (scoped Linux P1b accepted)

Install the project's declared dependencies with `npm install`. For normal
Linux development launch, run `npm start` without `MOEB5_LOCAL_CONFIG`. The app
uses the pinned fonts in the checkout and the reviewed expanded glyph profile,
including **Type → UMing HK glyphs**. Installer bundling is deferred. If a
required font cannot load, setup reports the error and lets you choose a local
configuration. `MOEB5_LOCAL_CONFIG` still overrides the tracked default; a
remembered setup choice does not change normal launch. See the
[normal-launch guide](docs/development/character-banks.md#normal-launch-development-default).

Launching without a file shows the welcome mockup. Choose **New** to open a
blank Big5 workspace; the other welcome controls are disabled. Opening a file
directly skips the chooser. In the editor, **File → Open…** supports `.ans`
import and `.mb5` editable-project reopen. **Open in Current Window…** uses the
dirty-work confirmation; other formats fail explicitly. Normal launch and New
load only the current setup. A project saved with another setup needs its exact
resources; use **File → Resolve Project Resources…** if it opens blocked.
Left-click a lower F1–F12 glyph to select it and overwrite at the blue cursor with
Typing colours. The cursor advances by character width without wrapping; a
two-cell character that cannot fit is not placed. **Choose character…** browses
without placing; the selected character also supplies the drawing tools.
For colour editing, use **Draw → Colorize** (or a shape's Colorize toggle) with
sidebar FG/BG and the bar's channel buttons. Draw **Split** off paints touched
physical cells; on uses sidebar-left and **Right** colours for the existing pair.
The redundant Apply colours form has been removed; shared/core colour operations
remain. **Replace** in Draw, Line, Rectangle and Ellipse finds the exact sidebar
BG colour and replaces it with FG on targeted physical cells. Shape Replace
retains outline/filled styles and does not expand a touched Big5 half to the
whole character. Safe space/block conversion keeps brights where possible without
recolouring an untargeted partner; necessary fallback darkens without adding Blink.
Shape previews leave no trail and commit one Undo step on release; cancellation
discards them. The five-part normal-launch Linux checklist received scoped
user-reported acceptance (“approved”); see the
[shape Replace record](docs/superpowers/plans/2026-11-15-shape-replace-execution.md)
for this acceptance separately from verification. No broader platform or release
acceptance is implied.
Undo/redo, editable save/reopen and artwork-only PNG work
in this narrow Linux workflow. It is not full drawing tools, Chinese IME, clipboard,
collaboration/network services, or BBS ANSI export. ANSI import is read-only source
input; the supported editable save is `.mb5`, and PNG export is artwork-only.

The user completed the requested manual guide and confirmed, “all tests passed.”
This records scoped Linux P1b interaction acceptance alongside the previously
independently reviewed automation; it does not claim per-fixture results or resolve
the documented historical startup/Close stalls. The checklist and local fixture
paths remain in the [P1b handoff](docs/superpowers/plans/2026-10-07-p1b-acceptance-handoff.md)
for reproducibility. This is not umbrella P1, P1c, BBS compatibility, full tools/IME,
or cross-platform acceptance.

Local profiles/fonts/artwork are not bundled or approved for redistribution.
See [experiment details and checks](docs/architecture/big5-experiment.md).

### Windows development launch

Requires a local Windows configuration at `.local-corpus/windows/config.json` and its matching font. From the repository root, run:

```powershell
# Run from the repository root
$env:MOEB5_LOCAL_CONFIG = "$PWD\.local-corpus\windows\config.json"
npm start
```

If PowerShell blocks `npm.ps1`, use `npm.cmd start`.

## P1a corpus tooling

**P1a scoped gate passed.** The user completed visual review of all 28 supported
candidates (“visual inspection complete - looks perfect”), explicitly accepted
deferring the three blocked cases (“yes, deferal is fine. build mode enabled -
proceed”), and accepted the documented warning. The frozen local manifest records
31 reviewed outcomes: 27 supported, one supported with a retained warning, and
three blocked deferrals. The exact-render verifier passed all reviewed outcomes.
Blocked acceptance does not make those files supported. This is not umbrella P1,
P1b, BBS compatibility, or cross-platform readiness.

With the existing private corpus/profile/font resources and isolated Xvfb on Linux:

```sh
npm run assess:big5-corpus -- --config <corpus-config> --out <new-local-directory> --check-rendering
npm run test:big5-corpus -- --config <corpus-config> --acceptance <reviewed-local-manifest>
```

The accepted manifest is
`.local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json`. With local
resources, reproduce the authentic read-only verification on isolated Xvfb:

```sh
bash scripts/headless-run.sh \
  npm run test:big5-corpus -- \
  --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json \
  --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json
```

The tracked wrapper requires compatible local Xvfb tooling and the private
corpus/profile/font resources; it does not install or acquire prerequisites. See
[headless testing setup and prerequisites](docs/development/headless-testing.md).

Verification is read-only, requires an explicit reviewed outcome for every ID, and
checks exact supported pixels/resources, warnings and blocked reasons. It never
updates or creates baselines. Public synthetic checks: `npm run test:big5`; missing
private resources/skips do not count as authentic acceptance. See
[working profile and limits](docs/architecture/p1a-working-profile.md) and
[acceptance handoff](docs/superpowers/plans/2026-10-06-p1a-acceptance-handoff.md)
for evidence and limits; the [P1b handoff](docs/superpowers/plans/2026-10-07-p1b-acceptance-handoff.md)
records scoped Linux P1b acceptance and workflow evidence. This is not full P1,
PTT/PCMan compatibility, full drawing/IME or cross-platform release readiness.

## Upstream Moebius documentation and attribution

The following product description is retained upstream history and attribution,
not a list of enabled LunaGlyph tools, network services or available fork releases.

![Upstream Moebius screenshot](docs/screenshot.png)

Moebius is an ANSI Editor for MacOS, Linux and Windows. The major feature that differentiates it from [PabloDraw](https://github.com/blocktronics/pablodraw) is the 'half-block' brush which allows editing in a style closer to Photoshop than a text editor, although you can still use the function and cursor keys to draw with, and you should find that most of the text editing features from PabloDraw are carried over to this editor. The editor is still a work in progress, but anyone who wants to try using it is also encouraged to [log feature requests and bugs](https://github.com/blocktronics/moebius/issues) on the project's GitHub page.

The upstream project offered downloads, packaging recipes and collaboration server
instructions. They are not instructions for this fork: collaboration server features
are retired. The inherited `build`/`build-mac`/`build-win`/`build-linux` and
`rebuild` scripts are configured for the fork but remain unvalidated release
workflows. LunaGlyph is pre-alpha; no packaged release or Windows/macOS
validation is claimed.

## Acknowledgements
* Sidebar icons are from [Google Material Icons](https://github.com/google/material-design-icons),
  modified by the upstream [Moebius project](https://github.com/blocktronics/moebius).
  Material Icons are licensed under the [Apache License, version 2.0](https://github.com/google/material-design-icons/blob/master/LICENSE);
  remixes are permitted under that license.
* Contains ANSI art by Alpha King (Blocktronics), Filth (Blocktronics) and burps (FUEL)
* Included fonts:
  * Topaz originally appeared in Amiga Workbench, courtesy of Commodore Int.
  * P0t-NOoDLE appears courtesy of Leo 'Nudel' Davidson
  * mO'sOul appears courtesy of Desoto/Mo'Soul

## License
Copyright 2022 Andy Herbert

Licensed under the [Apache License, version 2.0](https://github.com/blocktronics/moebius/blob/master/LICENSE.txt)

## Links
* Moebius homepage: [https://blocktronics.github.io/moebius/](https://blocktronics.github.io/moebius/)
* SAUCE: [http://www.acid.org/info/sauce/sauce.htm](http://www.acid.org/info/sauce/sauce.htm)
