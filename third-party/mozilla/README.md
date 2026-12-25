# Mozilla Big5-UAO mapping source

`big5.ut` is the unchanged [Firefox 40.0 Big5 decode table][source], licensed
under the [Mozilla Public License 2.0](MPL-2.0.txt). Its SHA-256 is
`b4ededf1753cea758581c19830467cd04d5f2b3c218d916661991eec5ef50db9`.
Mozilla's table credits Big5-2003 and UAO 2.41 as inputs. See
[Mozilla bug 310299](https://bugzilla.mozilla.org/show_bug.cgi?id=310299) for
the contribution by Hung-Te Lin (piaip) and [But Ko's account][history] of
the collaboration with Witch Five.

LunaGlyph ships the source table here and distributes the generated
`app/big5/data/ruby-uao-v1.json` under MPL 2.0. Independent application
code retains its existing licence. The filename, profile ID and picker keys
retain compatibility with the [previous Ruby source](../ruby/README.md).
The generated output is byte-for-byte identical.

To regenerate offline from `big5.ut`, run `node scripts/build-big5-uao-profile.js`
at the checkout root. JSON SHA-256:
`7dec0290b1f39dd55dba246aaf418edc744afebe0fc71d2388030b5f0e49407f`.

[source]: https://hg.mozilla.org/releases/mozilla-release/raw-file/FIREFOX_40_0_RELEASE/intl/uconv/ucvtw/big5.ut
[history]: https://but.tw/2014/03/the-story-of-big5-uao-zhtw/
