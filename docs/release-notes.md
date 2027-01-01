# LunaGlyph release notes

## v0.1.0-beta.3

In development.

- Switch between up to 12 named favorite banks with Ctrl+F1 through Ctrl+F12 from anywhere in the editor.
- Open Favorites Manager directly with the Select toolbar button or Ctrl+F.
- Open the character picker for the current bank with the Select toolbar’s Chooser button.
- Recolour one character with Split Colour Studio using the mouse or keyboard, with a fallback when there is no editable glyph under the cursor.
- Made the Reverse arrow larger and centered it beside its label in Split Colour Studio.
- Browse named banks in the character picker.
- Browse grouped character types in a fixed side list with live previews, or switch to Favorites to browse your banks.
- Close the character picker after selecting a type to switch to that type’s first bank row.
- Favorites Manager auto-close is on by default and toggleable in Settings.
- Choose Light, Dark, or Follow OS theme in Settings. Follow OS theme is the default.
- Refreshed the Favorites layout and scrolling, added corner stars in the picker, and made favorites easier to reorder and clear.
- Cycle through toolbox tools with Ctrl+Up/Down (Cmd+Up/Down on Mac).
- Paint stair steps freehand, along lines, or along curves with the Blocks tool. Use Triangles for joined corners and split-colour diagonal edges.
- Use Auto in Blocks to choose horizontal or vertical stair steps, including both directions along one curve.
- Blocks previews respond faster, and Half-width Steps uses a regular step to close gaps on blank cells.
- Half Block and Blocks can overwrite existing artwork. Turn this off under Settings → Tools.
- Fixed poor performance with ANSI smoothing enabled.
- Save can recreate missing ANSI files and offers Overwrite or Save As when the file changed on disk.
- Save As can overwrite an existing ANSI file after confirmation.
- Rewrote **Help → User Guide** as a quick reference to the editor controls.
- Updated **Help → Keyboard Shortcuts** for Split Colour Studio, Favorites, Blocks and the character chooser.
- Updated Electron and build tools to address security issues.

## v0.1.0-beta.2

- Improved reference image handling.
- Artwork open dialogs remember their last folders across restarts.
- Updated dependencies to address security issues.
- Made local drawing connections more reliable on shared Linux and macOS computers.
- Added a LunaGlyph website with versioned downloads and project links.
- Fixed copying and pasting cells when LunaGlyph is launched from a lowercase Windows drive letter.
- Fixed keyboard typing after changing character banks.
- The eyedropper can now reveal the sampled glyph in Select/Text; turn this off in Settings.
- Added PTT-style display controls and improved ANSI artwork rendering.

## v0.1.0-beta.1

- Added x64 DEB and RPM downloads for Linux.
- Draw Taiwanese Big5-UAO ANSI art freehand or with lines, shapes and half blocks.
- Set foreground, background and blink independently on each half of a two-cell character.
- Trace reference images, save favourites and use custom character banks with F1–F12.
- Sample characters and colours, fill areas or replace a colour.
- Move, copy, flip or stamp selections, and undo or redo edits.
- Connect an AI drawing client via MCP to draw in the same window and share undo history.
- Open and save editable ANSI art, or export it as PNG.
