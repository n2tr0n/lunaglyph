
![Moebius Screenshot](docs/screenshot.png)
# MoeB5ius

MoeB5ius is an experimental fork of Moebius that is limited to drawing 'Big 5' style ANSI art, popular in Taiwan and other parts of Asia, seen in places like the PTT BBS system and the defunct ansiart.org archive. It is currently in the pre-alpha state.

## PNG comparison baseline

The user confirms that the supplied corpus PNGs were generated with the local
sibling project at `../big5-ansiart-png-converter/`. That directory is not included
in this repository. Exact per-image generation options and font identities remain
unverified.

These images are the initial visual comparison target for the PNG-first experiment,
not independent evidence of PTT/PCMan compatibility. See
[converter research](docs/architecture/converter-research.md) for the documented
source defaults and limitations. Corpus artwork and PNGs remain local-only.

## Narrow Big5 workspace experiment

With the previously prepared local resources (not included in clones):

```sh
MOEB5_LOCAL_CONFIG=.local-corpus/moebius-experiment/profile-v1/config.json npm start -- --disable-gpu
```

Create a normal document, then choose **File → Import Big5 Experiment…**. Ordinary
`.ans` opens still use the legacy backend; saved `.mb5` projects open as Big5.
Click a unit, choose a picker glyph, then **Stamp into spaces** or **Replace unit**.
Colour controls change artwork only on **Apply colours**; enable **Split colours**
for independent halves. Undo/redo, editable save/reopen and artwork-only PNG work
in this narrow Linux experiment—not full drawing tools, IME, clipboard or BBS export.

Local profiles/fonts/artwork are not bundled or approved for redistribution.
See [experiment details and checks](docs/architecture/big5-experiment.md).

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
bash .superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-headless-run.sh \
  npm run test:big5-corpus -- \
  --config .local-corpus/moebius-experiment/profile-p1a-v1/config.json \
  --acceptance .local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json
```

Verification is read-only, requires an explicit reviewed outcome for every ID, and
checks exact supported pixels/resources, warnings and blocked reasons. It never
updates or creates baselines. Public synthetic checks: `npm run test:big5`; missing
private resources/skips do not count as authentic acceptance. See
[working profile and limits](docs/architecture/p1a-working-profile.md) and
[acceptance handoff](docs/superpowers/plans/2026-10-06-p1a-acceptance-handoff.md)
for evidence, limits, and the next P1b plan-review action. This is not full P1,
PTT/PCMan compatibility, full drawing/IME or cross-platform release readiness.

# Moebius

Moebius is an ANSI Editor for MacOS, Linux and Windows. The major feature that differentiates it from [PabloDraw](https://github.com/blocktronics/pablodraw) is the 'half-block' brush which allows editing in a style closer to Photoshop than a text editor, although you can still use the function and cursor keys to draw with, and you should find that most of the text editing features from PabloDraw are carried over to this editor. The editor is still a work in progress, but anyone who wants to try using it is also encouraged to [log feature requests and bugs](https://github.com/blocktronics/moebius/issues) on the project's GitHub page.

## Download packages
Packaged binaries are available through Github [Releases](https://github.com/blocktronics/moebius/releases) or from the direct links below:

* [MacOS](https://github.com/blocktronics/moebius/releases/latest/download/Moebius.dmg)
* [Windows Installer](https://github.com/blocktronics/moebius/releases/latest/download/Moebius.Setup.exe)
* [Windows Portable](https://github.com/blocktronics/moebius/releases/latest/download/Moebius.exe)
* [Debian Linux](https://github.com/blocktronics/moebius/releases/latest/download/Moebius.deb)

## Installation & building
```
git clone git@github.com:blocktronics/moebius.git
npm install
npm start
```

Moebius packages can be built easily with [electron-builder](https://github.com/electron-userland/electron-builder). Note that a build for MacOS must be made on MacOS.

```
npm run-script build-mac
npm run-script build-win
npm run-script build-linux
```

## Moebius Server
Moebius features collaboration by multiple users on the same canvas through a server instance. Users connect to a server which allows them to draw and chat. The server will also create hourly backups.

To start a server:
```
git clone git@github.com:blocktronics/moebius.git
npm install
node ./server.js
```

This will start a server with default settings. In this case a password will not be set and any value entered in the Moebius client will be accepted by the server. The server runs by default on port 8000, Moebius clients can modify the port by entering the server as hostname:port

The following parameters can be set:

* `--file=filename.ans` load an initial ANSI file after the server starts
* `--pass=password` set a server password which clients need to provide to logon to the server
* `--server_port=8000` set the server port, defaults to 8000.
* `--web` and `--web_port=80` run the webserver for external viewing (default port: 80). This enables live preview of the canvas, the preview and SAUCE information in a browser, the URL would be http://hostname.tld:web_port
* `--path=pathname` set a path for this server: users and webviewers would connect to hostname.tld/path
* `--quiet=true/false` suppress console output after the server has been started
* `--discord=url` Mirrors server joins and chat activity via a [Discord Webhook](https://support.discord.com/hc/en-us/articles/228383668-Intro-to-Webhooks)

## Acknowledgements
* Uses modified Google's Material Icons. https://material.io/icons/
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
