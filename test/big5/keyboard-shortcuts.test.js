"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {createRequire} = require("node:module");
const vm = require("node:vm");
const path = require("node:path");

function loadMenu(platform) {
    const buildFromTemplate = items => ({items, getMenuItemById(id) {
        for (const item of items) {
            if (item.id === id) return item;
            const found = item.submenu && buildFromTemplate(item.submenu).getMenuItemById(id);
            if (found) return found;
        }
    }});
    const module = {exports: {}}, events = [];
    const file = path.resolve(__dirname, "../../app/menu.js");
    const menuRequire = createRequire(file);
    vm.runInNewContext(fs.readFileSync(file, "utf8"), {
        module, process: {platform},
        require: name => name === "electron" ? {Menu: {buildFromTemplate}} : menuRequire(name)
    });
    module.exports.on("show_keyboard_shortcuts", () => events.push("show"));
    return {menu: module.exports.document_menu({id: 1, send() {}}, false), events};
}

for (const platform of ["linux", "darwin", "win32"]) {
    test(`Help opens Keyboard Shortcuts without a native accelerator on ${platform}`, () => {
        const {menu, events} = loadMenu(platform);
        const help = menu.items.find(item => item.label === "Help").submenu;
        const item = help.find(entry => entry.id === "keyboard_shortcuts");
        assert.equal(item.label, "Keyboard Shortcuts");
        assert.equal(item.accelerator, undefined);
        item.click();
        assert.deepEqual(events, ["show"]);
    });
}

test("Editable Big5 shortcut pages retain their dimensions and show the current controls", async () => {
    const root = path.resolve(__dirname, "../..");
    const {loadLocalConfig} = require("../../app/big5/profile-config");
    const {importAnsi} = require("../../app/big5/import");
    const {rendering} = require("./helpers");
    const {profile} = await loadLocalConfig(path.join(root, "app/big5/data/private-slots-default-config.json"));
    for (const [page, number, labels] of [
        ["drawing", 1, ["DRAWING & CHARACTER BANKS", "P+Up/Down       Prev/next tool", "F1-F12", "P+[ / P+]"]],
        ["editing", 2, ["Copy selection/cell", "Paste cell / block", "Clear selection", "Extend to row edge",
            "P+D          Split Colour Studio", "(Select/Text, page 6)"]],
        ["floating", 3, ["FLOATING BLOCKS", "Stamp; keep floating", "Switch to Underneath", "Return to Over"]],
        ["workspace", 4, ["Ctrl+Alt+P", "Toggle artwork preview", "Ctrl+Tab", "Enter           Finish curve"]],
        ["dialogs", 5, ["DIALOGS & macOS", "Cmd+Option+H", "Esc (Favorites)"]],
        ["studio", 6, ["SPLIT COLOUR STUDIO", "F1-F2", "F1-F12", "P+R             Reverse colours", "Enter / Esc",
            "Preview type", "Ctrl+F          Favorites Manager", "Ctrl+F1-F12     Switch named bank", "Alt+Up/Down     Move favorite",
            "Toggle favorite", "Remove favorite"]],
    ]) {
        const file = path.join(root, "assets", "ansi", "shortcuts", `${page}.ans`);
        const state = importAnsi(fs.readFileSync(file), profile, rendering());
        assert.deepEqual([state.columns, state.rows], [80, 28]);
        assert.deepEqual(state.source.diagnostics, []);
        const text = state.cells.map(({bytes}) =>
            bytes?.length === 1 ? String.fromCharCode(bytes[0]) : " ").join("");
        assert.ok(text.includes(`PAGE ${number} / 6`), `${page} has its page number`);
        const row = index => text.slice(index * 80, (index + 1) * 80);
        for (const title of [2, 4]) assert.equal(row(title + 1).trim(), "", `${page} has a blank row after its title`);
        for (const [start, end] of [[2, 40], [40, 78]]) {
            for (let index = 6; index < 23; index++) {
                const section = row(index).slice(start, end).trim();
                if (!/^\d{2}  [A-Z]/.test(section)) continue;
                assert.equal(row(index + 1).slice(start, end).trim(), "", `${page}: blank row after ${section}`);
                assert.notEqual(row(index + 2).slice(start, end).trim(), "", `${page}: content follows ${section}`);
            }
        }
        const diamonds = state.cells.slice(26 * 80, 27 * 80)
            .filter(cell => cell.bytes?.[0] === 0xa1 && cell.bytes[1] === 0xbb);
        assert.deepEqual(diamonds.map(cell => cell.fg), [1, 2, 3, 4, 5, 6].map(index => index === number ? 11 : 8));
        for (const label of labels) assert.ok(text.includes(label), `${page} includes ${label}`);
    }
});
