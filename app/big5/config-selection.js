const {fail} = require("./util");

function selectConfigPath({explicitPath, environmentPath, rememberedPath} = {}) {
    for (const [value, origin] of [[explicitPath, "explicit"], [environmentPath, "environment"], [rememberedPath, "remembered"]]) {
        if (value === undefined || value === null || value === "") continue;
        if (typeof value !== "string" || !value.trim()) fail("INVALID_RESOURCE", `Invalid ${origin} configuration path`);
        return {path: value, origin};
    }
    return {path: null, origin: "none"};
}

module.exports = {selectConfigPath};
