const {loadLocalConfig} = require("./big5/profile-config");
const {loadFontResource} = require("./big5/font-resource");

// Main supplies the exact hash-checked extracted face, never a renderer claim or
// renderer-supplied script. A separate world keeps page-level FontFace overrides
// out of this validation. Reuse the requesting renderer; do not spawn a window.
const FONT_VALIDATION_WORLD = 1003;
async function validateBig5Config(configPath, sender) {
    const config = await loadLocalConfig(configPath);
    class NativeFontFace {
        constructor(family, bytes) { this.family = family; this.bytes = bytes; }
        async load() {
            const code = `(async () => {
                try {
                    const bytes = Uint8Array.from(atob(${JSON.stringify(Buffer.from(this.bytes).toString("base64"))}), c => c.charCodeAt(0));
                    const face = await new FontFace(${JSON.stringify(this.family)}, bytes).load();
                    return {ok: face.status === 'loaded'};
                } catch (error) { return {ok: false, message: String(error.message)}; }
            })()`;
            const result = await sender.executeJavaScriptInIsolatedWorld(FONT_VALIDATION_WORLD, [{code}]);
            if (result?.ok !== true) throw new Error(result?.message || "Native font validation failed");
            return this;
        }
    }
    // Validation does not install a font into the artist's document. The load()
    // above performs the genuine native load; only registration is omitted.
    await loadFontResource(config, {FontFace: NativeFontFace, fonts: {add() {}, ready: Promise.resolve()}});
    return config.profile;
}

module.exports = {validateBig5Config};
