# Big5 ANSI Converter — Imported Research

Date: 2026-10-04

Status: Source-inspection findings, not a compatibility specification or rendering validation.

## Chosen role in PNG-first development

The user selected this converter as the **initial visual comparison target** for
Moebius drawing, split-colour characters, and PNG output. Independent BBS validation
is deferred; it is not a blocker to model/rendering or integration experiments.
This changes development priorities, not the evidence about converter correctness.

Document the configuration used for each comparison, choose explicit character
mappings, preserve originals, and retain all limitations below. A match may be
claimed against the converter baseline, not against real PTT/PCMan behavior.
Do not adopt its replacement decoding, ignored controls, or width heuristic blindly.
See the [PNG-first handoff](../superpowers/plans/2026-10-04-png-first-handoff.md).

The user will help compare useful characters and drawing workflow with
https://ansi.azurewebsites.net/ . The initial fetched page identifies itself as
“PTT ANSI共繪” but also includes an unhandled-error notice. Its interactive tools,
character repertoire, byte mappings, font, exports, and licensing were not audited.
Use user-supplied examples as character/workflow evidence; do not treat this site
as terminal authority or presume permission to import its code/assets.

The [web-drawer research intake](web-drawer-research.md) inspects subsequently
supplied local JavaScript and character-picker screenshots. It provides additional
character/workflow evidence, not a replacement converter baseline or verified codec.

## Scope and provenance

The user reports that the first batch's PNGs were generated with the local
`big5-ansiart-png-converter` project, a sibling of MoeB5ius. Its upstream is
[albb0920/big5-ansiart](https://github.com/albb0920/big5-ansiart).
This document imports useful findings and generation-context notes only.
No converter code, font, artwork, dependency, or generated image is vendored.
Artwork inventory and byte/image analysis were deferred during this import. The
subsequently authorized [first intake](test-corpus.md) records those findings
separately, without converting this source review into compatibility authority.

The upstream `master` commit observed during review was
[`f1c363273da72e89ef51ef88fad305eb68a50cf5`](https://github.com/albb0920/big5-ansiart/tree/f1c363273da72e89ef51ef88fad305eb68a50cf5)
(2013-05-09). The local directory includes Ruby 3 setup instructions, dependency
updates, tests, and a downloader not present in the upstream root listing.
The upstream commit identifies the research source; it does **not** prove that
the local directory or the PNG generation environment is an exact checkout.

SHA-256 fingerprints of local converter files inspected on this date:

| File | SHA-256 |
| --- | --- |
| `LICENSE` | `119ba1843b134c257ed2c8db059056fb7f84389b2df67aae213ff58cc606eed1` |
| `lib/ansi_art/document.rb` | `721d92db1944e3cb4fff5d580c13f389008ea936134d4ffc412d7c283e5cfcd5` |
| `lib/ansi_art/buffer.rb` | `590763affb3b9851adb62e0d1527a3cc1789fd859ab9b50ccc13db6d7bd65232` |
| `lib/ansi_art/converter.rb` | `f8813c9288c35968b3e791506fabc24941350051565093efb7433332720a02c2` |
| `lib/ansi_art/png_converter.rb` | `35075159576ff369798971eadc43681d01574aaf943d6f37cb1addbb8f76a82e` |
| `Gemfile.lock` | `a6893c4d4bc01cd97e54e4de564e682108384967980308e0ad6f1caee1ced7fa` |

These are converter-source fingerprints, not artwork hashes. They do not establish
which file versions were used when each supplied PNG was generated.

## PNG generation context

Evidence levels must stay separate: generation provenance is user-reported;
the settings below are source defaults, not verified per-image settings.

| Aspect | Observed local source/configuration |
| --- | --- |
| Input mapping | Ruby `big5-uao` to UTF-8, with invalid/unmapped replacement |
| Renderer | Ruby `AnsiArt::Document#to_png`, GD through `gd2-ffij` |
| Locked gems | `gd2-ffij` 0.4.0, `ffi` 1.17.4 (Linux), `matrix` 0.4.2; Bundler 2.6.7 |
| Font | `./uming.ttc`; local symlink resolves to `/usr/share/fonts/truetype/arphic/uming.ttc` |
| Default width | 800 pixels |
| Default geometry | Font size 20; ASCII advance 10 pixels, non-ASCII advance 20; row advance 20 |
| Image height | Initially 23 font-size rows (460 pixels at default width); may grow on newlines |
| Rasterization options | DPI 72, Unicode charmap, line spacing 1.0; baseline derived from `龜` |
| Colour | Eight normal and eight bright palette entries; brightness applies to foreground |
| Optional behavior | Reverse-colour option and fixed-height option; actual use unknown |

The renderer draws some block/triangle symbols geometrically instead of using font
outlines. Images therefore reflect both the font and converter-specific drawing.
Exact generation commands, width/options, Ruby/libgd/FreeType versions, font file
identity and selected collection face, and OS configuration remain unverified.
No conversion or regeneration was run for this documentation import.

Treat supplied PNGs as **converter-generated comparison images**, not independent
PTT/PCMan captures or golden terminal tests. They can anchor a declared working
visual baseline with limitations and reviewed comparison criteria. Matching numeric names establish candidate
raw/image links only. Their appearance may incorporate converter limitations.

## Useful research mechanisms

### Colour changes between encoded bytes

In `document.rb`, an SGR sequence encountered while a high byte is pending causes
the pending byte to be retained while prior complete text is flushed. The converter
saves the old attributes through `wait_half_char!`, then applies the new attributes.
In `png_converter.rb`, the next glyph is drawn with the current attributes and its
left half is redrawn under clipping with the saved attributes, including background.

This is a concrete implementation of one dual-colour construction, not proof of
reference-client behavior. It motivates authentic-byte/reference-client experiments
and reinforces the need to consider per-cell attributes rather than one shared pair.
It does not settle partial overwrites, repeated intervening controls, boundaries,
editing semantics, or the document model.

### Controlled placement and graphical characters

The PNG renderer explicitly advances by half/full font-size units and clips the
left glyph half. Its palette and geometric block/triangle handling are useful
comparison candidates for foundation F5. Retain the principle of controlled cell
placement. Its geometry may inform an explicitly declared working visual baseline;
its Unicode-based width heuristic is not authoritative for encoded cell occupancy.
Neither establishes historical BBS compatibility without independent evidence.

## Reasons not to adopt the production parser

| Source behavior | Conflict or limitation for MoeB5ius |
| --- | --- |
| `buffer.rb` uses replacement decoding | Invalid/unmapped byte identity is lost in output; not a preservation policy |
| `buffer.rb` changes U+00AF to U+203E | Silent mapping adjustment must not become our codec behavior |
| `document.rb` toggles pending-byte state using `b > 128` | Not validation of profile-specific lead/trail byte ranges |
| Pending byte at newline becomes ASCII `?` | Malformed source content is substituted, not retained faithfully |
| Carriage return is ignored | Not terminal carriage-return positioning |
| Only SGR 0, 1, 30–37, and 40–47 are applied | Cursor/erase controls and other attributes are not faithfully interpreted |
| Horizontal advance follows decoded Unicode ASCII status | Byte identity does not determine occupancy; no validated 80-column wrapping |
| Input mapping is Big5-UAO | Choose explicit tested mappings for the working baseline; do not silently equate them with CP950 or universal Big5/BBS support |

The local regression tests cover basic Chinese decoding, invalid-byte replacement,
and a decodable PNG with expected dimensions. They do not establish dual-colour,
control, boundary, or reference-client fidelity. Tests were inspected, not executed.

## Licensing and attribution

The converter's `LICENSE` declares Apache-2.0, copyright `[2011] [ansiProject]`;
its gemspec names albb0920 and miaout17. MoeB5ius also uses Apache-2.0. Any future
source import must retain applicable notices, include license terms, identify
modified files, and inspect the selected upstream distribution for NOTICE material.
The local modifications and newly added tooling need their own provenance check.

The converter README identifies AR PL UMing under the Arphic Public License.
The installed `fonts-arphic-uming` copyright document corroborates that license,
including retention of the unaltered license for redistribution and conditions on
modified fonts. This is useful licensing evidence, not a decision to bundle this
font or derived assets. No font is copied; a later font task must verify the exact
asset, provenance, and intended distribution against those terms.

Converter and font licenses do not establish rights to the artwork or PNGs.
Unknown artwork/image permissions keep those assets local-only.

## Deferred follow-ups

These are individually scoped evidence tasks, not completed foundation gates.
CR-1/CR-4/CR-5 inform PNG-first baseline design; CR-3 is later compatibility work,
not a prerequisite to the next experiment. CR-2's initial-batch records are now
in the completed intake; exact image/raw regeneration equivalence remains untested.

| ID | Owner | Next evidence and completion gate |
| --- | --- | --- |
| CR-1 | Joint | Record actual PNG generation command/options and software/font identities; separate confirmed settings from source defaults |
| CR-2 | Agent | During authorized intake, record converter-generated provenance for each PNG and verify numeric raw/image links; do not claim terminal equivalence |
| CR-3 | Joint | Find an authentic inter-byte colour-change case and compare named reference clients/configurations with converter output; record disagreements |
| CR-4 | Agent | Investigate Big5-UAO versus candidate CP950 mappings using authorized corpus evidence; preserve bytes and document discrepancies without expanding scope |
| CR-5 | Agent | Assess exact UMing font provenance, geometry, and distribution obligations for F5; no bundling before review |
| CR-6 | Joint | If regeneration becomes necessary, review a separately scoped attributed/pinned research-tool snapshot and dependencies; keep it outside the production core |

See the [project specification](project-spec.md) for milestone authority and the
[intake plan](../superpowers/plans/2026-10-04-corpus-intake.md) for completed first-batch
inventory and its evidence gaps. Future batches and compatibility experiments
require their own scope and authorization.
