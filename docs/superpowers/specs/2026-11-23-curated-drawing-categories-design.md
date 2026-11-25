# Curated drawing categories

The [picker/strip ordering follow-up](../plans/2026-11-24-picker-strip-order.md)
supersedes the Drawing-only strip and navigation scope below: all built-in
categories now use shared order.

## Agreed outcome

Organize the existing character chooser by what artists do with glyphs. Replace
the separate Blocks, Lines/frames and Triangles/diagonals chooser filters with
one **Drawing glyphs** filter: a single ordered set, with no internal quick
jumps. The built-in F1–F12 strip pages through the same order when a glyph is
chosen from Drawing glyphs. Give **Arrows & pointers** its own filter. Every exact encoded identity
in the active profile must appear in at least one named category other than
**All types**, except the intentionally blank private-use slots, which remain
exclusive to **Private-use slots**.

## Categories and order

1. **Drawing glyphs:** the existing blocks (horizontal, then vertical);
   structural lines and junctions (grouped by compatible stroke family);
   corner triangles and diagonals; geometric shapes; spacers and detail marks.
   Also consider the proposed punctuation and symbol crossovers against native
   cell renders: `— ｜ ／ ＼ ＿ ∕`, both widths of space, and `· ・ • ×`.
   Keep line-like candidates here only if they contribute a useful join, edge
   or distinct drawing detail in the pinned renderer. Include all members of
   the original three structural groups. Deduplicate repeated list placements
   by exact byte key within this filter, never by Unicode.
2. **Arrows & pointers:** cardinal directions first, then diagonals, double
   ends and heavier forms; include directional markers and pointing hands
   where present. Deliberate overlap with Drawing glyphs is allowed.
3. **Punctuation & brackets**, **ASCII**, **Full-width Latin & digits**,
   **Math & technical symbols**, **Decorative symbols**, then the existing
   Han, Hiragana, Katakana and Bopomofo filters. **Other characters** is the
   fallback for entries with no other named membership. It is not a duplicate
   of every non-Han/script-filter entry.
4. Keep the existing **UMing HK glyphs** and **Private-use slots** filters
   where supported. Renderable HK glyphs are not blank private-use slots.

Unavailable mapped entries remain visible but disabled in an appropriate
category. Do not create an entry for a character not mapped in the active
profile. Coverage is tested by bytes, not by displayed glyph, and is checked
for both the normal default and older profiles.

## Approaches and bounds

- **Chosen by the user:** one ordered Drawing glyphs set rather than separate
  structural filters or nested quick jumps. Useful combinations stay together
  across existing grid pages.
- **Chosen by the user:** the Drawing glyphs strip uses consecutive 12-slot
  pages from the same ordered list as the chooser. Choosing an available
  Drawing glyph highlights its exact slot on the matching page without
  typing. If a mapped entry lacks a glyph, its position remains visible but
  disabled. This changes built-in F-key positions intentionally; it does not
  change Favorites, custom assignments, Hiragana paging, or unrelated built-in
  banks. Other new chooser categories do not create new F-key banks in this slice.
- A saved position in the old Blocks, Lines or Triangles bank does not refer
  to a meaningful page in the new order. Restore that legacy selection to
  the first Drawing glyphs page. Keep valid saved pages for unaffected banks;
  keep profile scoping, strict validation and atomic writes. Browsing and
  Cancel leave the committed navigation unchanged. A settings read alone
  does not rewrite old preferences.
- No changes to mapping, glyph rendering, editing, document resources, saved
  artwork, package assets, or BBS compatibility claims.
