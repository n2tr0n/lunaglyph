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

test("Keyboard Shortcuts page provides platform-aware, selectable shortcut sections", () => {
    const html = fs.readFileSync(path.resolve(__dirname, "../../app/html/keyboard-shortcuts.html"), "utf8");
    const css = fs.readFileSync(path.resolve(__dirname, "../../app/css/keyboard-shortcuts.css"), "utf8");
    const script = fs.readFileSync(path.resolve(__dirname, "../../app/windows/keyboard-shortcuts.js"), "utf8");
    for (const section of ["Files", "Editing", "Selection &amp; placement", "Character bank", "View"]) {
        assert.match(html, new RegExp(`<h2[^>]*>${section}</h2>`));
    }
    assert.match(html, /class="platform-mac" hidden/);
    assert.match(html, /class="platform-other"/);
    assert.match(html, /data-platform-modifier/);
    assert.match(html, /F1<\/kbd>–<kbd>F12/);
    assert.match(html, /<kbd class="modifier" data-platform-modifier>Ctrl<\/kbd>\+<kbd>N<\/kbd>/);
    assert.match(html, /<kbd>Ctrl\+Y<\/kbd>/);
    assert.match(html, /<kbd>Ctrl\+Shift\+Z<\/kbd>/);
    assert.match(html, /<kbd>Cmd\+Shift\+Z<\/kbd>/);
    assert.match(html, /<kbd class="modifier" data-platform-modifier>Ctrl\+,<\/kbd>/);
    assert.match(html, /<kbd>Enter<\/kbd>/);
    assert.match(html, /<kbd>Delete<\/kbd>/);
    assert.match(html, /<kbd>C<\/kbd>.*<kbd>M<\/kbd>/s);
    assert.match(html, /opens the colour picker/);
    assert.match(html, /Toggle insert mode/);
    assert.match(html, /Ctrl\+Page Up.*Ctrl\+Page Down/);
    assert.doesNotMatch(html, /function-key characters are configurable|Windows\/Linux/);
    assert.doesNotMatch(html, /Ctrl\/Cmd/);
    assert.match(html, /<kbd>/);
    assert.match(css, /overflow-y:\s*auto/);
    assert.match(css, /user-select:\s*text/);
    assert.match(css, /font-family:\s*["']Courier New["'], Courier, monospace/);
    assert.doesNotMatch(css, /\.platform-(?:mac|other)\s*\{[^}]*display\s*:/s);
    assert.match(script, /Escape/);
});

for (const platform of ["linux", "darwin"]) {
    test(`Keyboard Shortcuts renderer presents the correct platform controls on ${platform}`, () => {
        const modifier = {textContent: "Ctrl+,"};
        const elements = {".platform-other": [{hidden: false}], ".platform-mac": [{hidden: true}], "[data-platform-modifier]": [modifier]};
        const listeners = [];
        const document = {
            querySelectorAll: selector => elements[selector],
            addEventListener: (...args) => listeners.push(args),
        };
        const closed = [];
        const file = path.resolve(__dirname, "../../app/windows/keyboard-shortcuts.js");
        vm.runInNewContext(fs.readFileSync(file, "utf8"), {
            document, process: {platform},
            require: name => {
                assert.equal(name, "@electron/remote");
                return {getCurrentWindow: () => ({close: () => closed.push(true)})};
            },
        });
        assert.equal(elements[".platform-other"][0].hidden, platform === "darwin");
        assert.equal(elements[".platform-mac"][0].hidden, platform !== "darwin");
        assert.equal(modifier.textContent, platform === "darwin" ? "Cmd+," : "Ctrl+,");
        assert.equal(listeners.length, 1);
        listeners[0][1]({key: "Escape"});
        assert.deepEqual(closed, [true]);
    });
}
