# Curated Drawing glyphs — paused for desktop offset

**Resolved 2026-11-24:** Decorative symbols initially sent the strip to All
types, putting the first symbol on F5. The [shared-order follow-up](2026-11-24-picker-strip-order.md)
fixed the source mismatch across built-in categories and records the user's
acceptance. The pause notes below are historical.

The user reported “things are offset by one” in desktop use of the new
Drawing glyphs chooser and F1–F12 strip and asked to pause until tomorrow.
Do not mark the integrated feature accepted. The exact action, direction of
the offset, and expected versus observed glyph/slot/page are not yet known.
No diagnosis or fix was attempted after the report.

Before resuming, recheck Git status, branch and log. At pause the feature
changes were unstaged on `P5.1.b---fix-characters`; preserve the earlier
`docs/final-polish.md` edit and let the user manage Git.

- [Agreed design](../specs/2026-11-23-curated-drawing-categories-design.md):
  one shared order, 96 entries per chooser page and 12 slots per F-key page;
  exact-byte matching and untouched personal banks.
- [Implementation and verification](2026-11-23-curated-drawing-categories.md):
  1,415 core passes, three optional skips, zero failures; six configured
  bank stages and both selector profiles passed on Linux/Xvfb. This does not
  supersede the desktop report.
- Next: clarify or reproduce the exact desktop interaction before changing
  code. Record the selected byte key, chooser page and position, highlighted
  F-key/page, and key or slot that actually types it. Use the tracked
  headless wrapper and pinned fonts for an automated reproduction once the
  failing interaction is known. Keep broader packaging and BBS work separate.
