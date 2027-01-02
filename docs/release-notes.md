# LunaGlyph release notes

## v0.1.0-beta.3-dev

- Switch between up to 12 named banks in Favorites with Ctrl+F1 through Ctrl+F12. Reorder or clear favourites in Favorites Manager.
- Browse favourite banks and preview characters by type in **Chooser**. Corner stars mark favourites in the character grid.
- Recolour characters in Split Colour Studio with the mouse or keyboard. Reverse colours with Ctrl+R (Cmd+R on macOS).
- Draw stair steps freehand or along lines and curves with Blocks. Auto switches step direction as you draw.
- Use Triangles for joined corners and split-colour diagonal edges.

**Unsigned builds:** Binaries are unsigned. The macOS app is not notarized.

- Sped up Blocks previews and fixed gaps in Half-width Steps on blank cells. Artwork that uses the historical converter profile renders as before.
- Half Block and Blocks can overwrite artwork. Disable this in **Settings → Tools**.
- Cycle through tools with Ctrl+Up/Down (Cmd+Up/Down on macOS).
- LunaGlyph now uses dark mode throughout.
- Improved performance with ANSI smoothing enabled.
- The preview outline stays aligned with the artwork when the viewport resizes.
- Save can recreate missing files and asks before overwriting a file changed on disk. Save As asks before replacing an existing file.
- Updated **Help → User Guide** and expanded the illustrated **Help → Keyboard Shortcuts** to six pages.
- Drawing clients can change PTT-style and smoothing settings in the shared window.
- Updated dependencies to address security issues.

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
