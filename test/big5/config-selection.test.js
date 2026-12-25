const assert = require("node:assert/strict");
const test = require("node:test");
const {selectConfigPath} = require("../../app/big5/config-selection");

test("precedence_explicit_env_remembered_none", () => {
    assert.deepEqual(selectConfigPath({explicitPath: "/explicit", environmentPath: "/env", rememberedPath: "/saved"}), {path: "/explicit", origin: "explicit"});
    assert.deepEqual(selectConfigPath({environmentPath: "/env", rememberedPath: "/saved"}), {path: "/env", origin: "environment"});
    assert.deepEqual(selectConfigPath({rememberedPath: "/saved"}), {path: "/saved", origin: "remembered"});
    assert.deepEqual(selectConfigPath({}), {path: null, origin: "none"});
});

test("invalid_selected_path_does_not_fall_back", () => {
    for (const explicitPath of [42, false, " "]) {
        assert.throws(() => selectConfigPath({explicitPath, environmentPath: "/env", rememberedPath: "/saved"}), {code: "INVALID_RESOURCE"});
    }
});

test("application default supplies full setup instead of remembered development profiles", () => {
    assert.deepEqual(selectConfigPath({defaultPath: "/application", rememberedPath: "/old-profile"}), {path: "/application", origin: "default"});
    assert.deepEqual(selectConfigPath({defaultPath: "/application"}), {path: "/application", origin: "default"});
    assert.deepEqual(selectConfigPath({defaultPath: "/application", rememberedPath: {obsolete: true}}), {path: "/application", origin: "default"});
    assert.deepEqual(selectConfigPath({explicitPath: "/explicit", environmentPath: "/env", defaultPath: "/application"}), {path: "/explicit", origin: "explicit"});
    assert.deepEqual(selectConfigPath({environmentPath: "/env", defaultPath: "/application"}), {path: "/env", origin: "environment"});
    assert.throws(() => selectConfigPath({environmentPath: " ", defaultPath: "/application"}), {code: "INVALID_RESOURCE"});
});

test("override_does_not_write_preferences", () => {
    const {createBig5PreferenceStore} = require("../../app/big5/preference-store");
    const preferences = {big5_default_config_path: "/saved", sentinel: true};
    const io = new Proxy({}, {get() { throw Error("selection must not perform preference I/O"); }});
    const store = createBig5PreferenceStore({file: "preferences.json", preferences, io});
    const selected = selectConfigPath({explicitPath: "/temporary", rememberedPath: store.peek("big5_default_config_path")});
    assert.equal(selected.path, "/temporary");
    assert.deepEqual(preferences, {big5_default_config_path: "/saved", sentinel: true});
});
