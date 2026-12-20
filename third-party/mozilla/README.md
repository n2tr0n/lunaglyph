# Mozilla Big5-UAO mapping source

`big5.ut` is the unchanged [Firefox 40.0 Big5 decode table][source], licensed
under the [Mozilla Public License 2.0](MPL-2.0.txt). Its SHA-256 is
`b4ededf1753cea758581c19830467cd04d5f2b3c218d916661991eec5ef50db9`.
Mozilla's table credits Big5-2003 and UAO 2.41 as inputs. See
[Mozilla bug 310299](https://bugzilla.mozilla.org/show_bug.cgi?id=310299) for
the contribution by Hung-Te Lin (piaip) and [But Ko's account][history] of
the collaboration with Witch Five.

This directory supplies the covered mapping source with LunaGlyph. The mapping
data in `app/big5/data/ruby-uao-v1.json` is distributed under MPL 2.0. It is
generated from the decode table by `scripts/build-big5-uao-profile.js` with
LunaGlyph's existing profile identifiers and picker keys. Independent
application code remains under its existing license. See the
[Ruby notices](../ruby/README.md) for the previous source and attribution.
The filename and profile ID retain `ruby` for compatibility; the generated
file is byte-for-byte identical to the previous output.

From a source checkout, run `node scripts/build-big5-uao-profile.js` to
reproduce the file offline. The SHA-256 of the generated JSON is
`7dec0290b1f39dd55dba246aaf418edc744afebe0fc71d2388030b5f0e49407f`.

[source]: https://hg.mozilla.org/releases/mozilla-release/raw-file/FIREFOX_40_0_RELEASE/intl/uconv/ucvtw/big5.ut
[history]: https://but.tw/2014/03/the-story-of-big5-uao-zhtw/
