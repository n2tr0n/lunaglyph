# Big5 character banks

The paged chooser organizes built-in entries under **Type**. **Drawing glyphs**
is one ordered set: horizontal then vertical blocks, lines and junctions,
triangles and diagonals, geometric shapes, then spacers and detail marks.
Choosing from any built-in Type opens the matching twelve-slot F1–F12 page
in that category's order. The first entry is F1; unavailable entries keep
their position but cannot be typed. Distinct byte aliases remain separate,
even when they look alike.

**Arrows & pointers**, **Punctuation & brackets**, **ASCII**,
**Full-width Latin & digits**, **Math & technical symbols**, and
**Decorative symbols** sit alongside Han, Hiragana, Katakana, Bopomofo and
**Other characters**. Han includes shared Chinese/Japanese identities, not
language guesses. An entry can belong to more than one useful category;
Other contains entries not covered elsewhere. **All types** still shows the
complete ordinary repertoire. Blank **Private-use slots** keep their
dedicated filter. All 129 UMing HK glyphs are retired; they
are unavailable and are not reclassified as blank private-use slots.
Browsing alone does not change the strip. Personal Favorites and custom
slot order do not change. Bank arrows wrap and page numbers are one-based.

- With artwork focus, F1–F12 types the corresponding slot. Click its glyph to
  type at the cursor. Typing colours and Insert/Overwrite mode apply.
- Click an F-key label or **Choose character…** to browse 96-entry grid pages.
  Choosing navigates/highlights the fixed slot and selects the existing
  Stamp/Replace choice; it does **not** insert or reassign a slot.
- Cancel/Escape restores the prior navigation. Chooser/form focus, composition
  quarantine, rectangular selection, floating previews, and document replacement
  protect artwork from inappropriate bank input.
- A two-cell glyph cannot partially fit at the last column. Refusal is visible
  in input feedback; Undo/Redo restores exact bytes and independent attributes.
- All includes every encoded identity, including aliases. Two identical-looking
  characters can have different bytes: selection retains those exact bytes.
- Entries without the pinned font/geometric glyph are visibly disabled. No font
  fallback or substitute byte is used.

## Full repertoire configuration

The pinned Ruby 3.3.8 Big5-UAO profile contains 19,877 byte identities (including
95 printable ASCII entries), 1,657 All banks and 208 grid pages. The configured
UMing face-zero baseline provides 19,136 available entries; 741 are disabled.
The mapping source and notices are in [`third-party/mozilla/`](../../third-party/mozilla/README.md).
The font is local and is not bundled by this work.

Create a **new** configuration; the generator exclusively creates its output
and never overwrites an existing configuration or resource:

```bash
node scripts/create-big5-uao-config.js \
  --source-config /absolute/path/to/original-config.json \
  --output-config /absolute/path/to/new-uao-config.json \
  --resource-config /absolute/path/to/other-exact-profile-config.json
MOEB5_LOCAL_CONFIG=/absolute/path/to/new-uao-config.json npm start
```

Additional exact-profile resource configurations are optional. The source
configuration is automatically retained as an auxiliary resource. Relative font
and profile paths become absolute; font hash, face and rendering settings stay
unchanged. A clone needs its own valid authorized resources; see
`docs/development/headless-testing.md`.

Old `.mb5` projects retain their saved exact profile, bytes and resources. Opening
them with a full-profile launch configuration does **not** upgrade their repertoire.
All banks show only that project's saved profile. A future upgrade requires its
own approved design.

## Normal-launch development default

The welcome screen appears on plain `npm start`. **New** from the welcome
screen or editor, and raw ANSI imports, use the expanded profile from
[`private-slots-default-config.json`](../../app/big5/data/private-slots-default-config.json).
It combines the 65-glyph profile and 396 defined additions. Retiring
the 129 UMing HK glyphs reduces the visible count from 19,726 to
19,597 without changing profile enumeration or raw ANSI byte handling.
**Type → Private-use slots** lists 151 separate, deliberately blank, placeable
pairs; retired HK glyphs are not included or newly placeable. Standard
configured `.ANS` opening validates rendering before commit. In the normal
profile, the 129 retired pairs render blank as import-only, two-cell content:
their raw bytes and independent cell backgrounds are preserved without loading
the HK face or placing them in the picker. The dim
question-mark diamond is a picker cue only. Each slot retains its exact two
Big5 bytes and cell backgrounds; the artwork and PNG have no foreground glyph.
A compatible font elsewhere may display a glyph. The earlier
`98 41`–`98 4A` PTT-style circled digits are unchanged,
as are Big5 bytes, two-cell width, and split colours. This is not a full PTT
compatibility claim.

An explicit launch configuration takes precedence, then `MOEB5_LOCAL_CONFIG`,
then the tracked default. The old Ruby/UMing
[`default-config.json`](../../app/big5/data/default-config.json) remains available
as an explicit override. If a required default font is missing or mismatched,
the setup screen reports the error and lets you choose a local configuration;
the app does not silently fall back to the old profile.

The source checkout includes the five pinned files and their notices in
[`assets/fonts/`](../../assets/fonts/README.md). The default uses paths relative
to the configuration, so Windows and Linux can use the same JSON without
installing fonts. Installer bundling is deferred.
The welcome artwork and new editor load only the current setup by default. Earlier experiment
configurations are not registered automatically. A `.mb5` project still
requires its exact saved mapping and rendering resources; if they are not
available, the project stays blocked rather than using the current setup.
Use **File → Resolve Project Resources…** to select a matching configuration
if you have one. Projects saved under either retired HK policy are no longer
supported. [P6](../platform-readiness.md) tracks packaging and
cross-platform project portability separately.

## Navigation storage

Main owns a bounded `big5_character_banks` preference record, version 4, keyed by
exact profile fingerprint. It stores the selected bank and page for each
built-in bank, not custom assignments. An old Blocks, Lines, or Triangles
selection opens Drawing glyphs page 1. An old Symbols selection opens
Decorative symbols page 1; old Punctuation and All positions reset to page 1.
Drawing glyphs and ASCII positions carry forward. A saved HK bank opens
All types. When the same mapping has fewer renderable entries, saved page
positions are clamped to the available pages.
Migration is written only on a successful navigation save. Up to 32 profiles can be remembered; overflow,
malformed records and failed disk writes produce visible warnings without eviction
or artwork changes. Configuration/navigation writes share the same serialized
atomic transaction and preserve unrelated settings. Multiple windows use the
last serialized write; there is no automatic live synchronization.

## Verification and limits

```bash
npm run test:big5
npm run test:big5-banks -- --config /absolute/path/to/new-uao-config.json
timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-all
```

The bank matrix gives every native stage an isolated authenticated Xvfb display
and the existing 120-second focused bound. Its existing stage now extends two
authentic full-UAO 503/376 workflows through trusted bank and ordinary whole/split-
colour edits, clipped row-shaped Paste, overlapping clipped Move and complete
Undo/Redo, editable save/genuine Close/reopen/continued bank editing/second
save/reopen, and decoded PNG exact-artwork RGBA plus visible selection and floating,
styled, nonzero guide/zoom/reference/bank UI. The other four authentic
original/diagnostic workflows remain. Independent Sol review approved after fixing
selection and guide coverage; no findings remain. Test-only calibration skips for
Paste, Move and continued-save fail the expected assertions. Earlier harness syntax
and fractional computed-border fixture failures were corrected without product
code changes. Final current-source configured690/690 and all six focused bank stages
pass; public689 pass/one optional skip. This does not automate the user's desktop or replace human Linux
interaction acceptance. Five scoped desktop workflows are user-reported accepted;
ordinary plain-start desktop confirmation was subsequently user-confirmed (see
`../superpowers/plans/2026-10-10-p2e-normal-launch-closeout.md`).

OS-level Traditional Chinese IME is optional future work and remains unvalidated/
unsupported. Windows/macOS,
public-release font/derived-asset licensing, BBS fidelity and faithful ANSI export
remain separate work. Full mapping coverage is not proof of those capabilities.

Custom favourites and F-key banks are implemented preferences, not a future-only
feature. See the [artist workflow guide](artist-workflow.md). The repertoire counts
above are recorded availability evidence, not an exhaustive P4f visual audit or visual
acceptance; they are distinct from the 393-pair P1a corpus baseline.
