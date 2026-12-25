const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const {ipcRenderer} = require("electron"), UPNG = require("upng-js");
const {environment} = require("./artist-workflow-ui");
const {openManager} = require("./chooser-controls");

async function resume({file, expected, verifyOnly = false, calibration}) {
    const {ui, $, ok, tool, change, pointer} = await environment();
    await ok({type: "open", kind: "project", path: file});
    let s = ui.session.snapshot(); assert.deepEqual(s.state, expected, "Reopen exact artwork");
    assert.equal(s.dirty, false); assert.equal(s.canUndo, false); assert.equal(s.canRedo, false);
    assert.equal(s.rectangle, null); assert.equal(s.preview, null);
    assert.equal(ui.session.activeResources().profile.fingerprint, expected.profileHash);
    assert.deepEqual(ui.session.activeResources().rendering, expected.rendering);
    assert.equal(require('./draw-controls').splitEnabled(), false);
    assert.equal(require('./draw-controls').rightIndex('fg'), '7'); assert.equal(require('./draw-controls').rightIndex('bg'), '0');
    assert.deepEqual(s.typingColors,{fg:7,bg:0});
    if (verifyOnly) { console.log("PASS: artist second genuine reopen exact state/resources/fresh history"); return expected; }
    const want = structuredClone(expected), bg = expected.cells[0].bg === 5 ? 2 : 5;
    want.cells[0].bg = bg;
    await tool("draw-colorize"); await require('./draw-controls').setColorizeChannels(false,true);
    await ok({type: "setTypingColors", fg: 14, bg});
    const before = ui.session.snapshot(); await pointer("mouseDown", 0, 0); await pointer("mouseUp", 0, 0);
    assert.deepEqual(ui.session.snapshot().state, want, "Continued physical BG-only edit"); assert.equal(ui.session.snapshot().dirty, true);
    await ok({type: "undo"}); assert.deepEqual(ui.session.snapshot().state, expected); assert.equal(ui.session.snapshot().dirty, false);
    for (const field of ["cursor", "selection", "rectangle"]) assert.deepEqual(ui.session.snapshot()[field], before[field]);
    await ok({type: "redo"}); assert.deepEqual(ui.session.snapshot().state, want); assert.equal(ui.session.snapshot().dirty, true);
    if (calibration !== "save") await ok({type: "save"});
    const project = JSON.parse(fs.readFileSync(file));
    assert.equal(project.format, "moeB5ius-experiment"); assert.equal(project.version, 2);
    assert.ok(Object.keys(project).every(key => ["format","version","state","explicitSpaces","legacyAnsiPadding"].includes(key)));
    assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(file)).state, want, "Continued second save disk state");
    assert.equal(ui.session.snapshot().dirty, false);
    console.log("PASS: artist genuine reopen/continued BG/history/second durable save"); return want;
}

async function verifyPng({destination, calibration}) {
    const {ui, $, ok, click, idle} = await environment();
    const state = ui.session.snapshot().state;
    const pixels = new Uint8Array(state.columns * 10 * state.rows * 20 * 4); let offset = 0;
    for (const canvas of document.querySelectorAll("#ice_color_container canvas")) {
        const part = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data; pixels.set(part, offset); offset += part.length;
    }
    assert.equal(offset, pixels.length);
    if (calibration === "png") pixels[0] ^= 255; // Oracle-only sensitivity, never source or resource mutation.
    const exportAndCheck = async label => {
        const file = destination.replace(/\.png$/, `-${label}.png`), before = ui.session.snapshot();
        await ipcRenderer.invoke("artist_workflow_png", file);
        const bytes = fs.readFileSync(file), image = UPNG.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
        assert.equal(image.width, state.columns * 10); assert.equal(image.height, state.rows * 20);
        assert.deepEqual(new Uint8Array(UPNG.toRGBA8(image)[0]), pixels, "Delivered PNG exact committed RGBA");
        assert.deepEqual(ui.session.snapshot(), before, "Native PNG delivery preserves complete session");
    };
    await exportAndCheck("plain");
    await ok({type: "selectRectangle", anchor: {x: 2, y: 2}, focus: {x: 6, y: 4}});
    const outline = $("#big5-selection"), rect = outline.getBoundingClientRect();
    assert.equal(outline.hidden, false); assert.ok(rect.width > 0 && rect.height > 0);
    assert.equal(getComputedStyle(outline).borderTopStyle, "solid"); assert.ok(parseFloat(getComputedStyle(outline).borderTopWidth) > 0);
    await exportAndCheck("selection");
    await ok({type: "beginCopyBlock"}); await ok({type: "positionPreview", x: 40, y: 15});
    const floating = $("#big5-floating-preview").firstChild; assert.ok(floating && floating.width > 0 && floating.height > 0);
    assert.ok(floating.getContext("2d").getImageData(0, 0, floating.width, floating.height).data.some(value => value !== 0));
    await exportAndCheck("floating"); await ok({type: "cancelPreview"}); await ok({type: "deselect"});
    openManager(); await idle();
    const manager = $("#big5-personal-manager"); assert.equal(manager.hidden, false); assert.ok(manager.getBoundingClientRect().width > 0);
    if ($("[data-personal-choose]").disabled) {
        const before = ui.session.snapshot();
        $("[data-personal-name]").value = "P4f overlay"; click("[data-personal-create]"); await idle();
        assert.deepEqual(ui.session.snapshot(), before, "Overlay preference setup never edits artwork/history");
    }
    click("[data-personal-choose]"); await idle(); assert.ok($("[data-grid-entry]"));
    assert.ok($("[data-grid-entry]").getBoundingClientRect().width > 0);
    await exportAndCheck("manager-chooser"); click("[data-chooser-cancel]"); click("[data-personal-close]"); await idle();
    console.log("PASS: artist delivered native PNG files exclude visible selection/floating/manager+chooser");
}
async function comparison({file}) {
    const {ui, ok, choose, tool, change, pointer} = await environment();
    const entries = [["a262", "▁"], ["a269", "█"], ["a26a", "▏"], ["a279", "▕"],
        ["a2a8", "◢"], ["a2a9", "◣"], ["a2ab", "◤"], ["a2aa", "◥"],
        ["a27e", "╭"], ["a141", "，"], ["a4a4", "中"], ["a262", "▁"]];
    const want = structuredClone(ui.session.snapshot().state), examples = [];
    await ok({type: "setTypingColors", fg: 7, bg: 0}); await tool("stamp");
    for (let n = 0; n < entries.length; n++) {
        const [hex, unicode] = entries[n], bytes = [...Buffer.from(hex, "hex")], resources = ui.session.activeResources();
        assert.equal(resources.profile.lookup(bytes).unicode, unicode); assert.equal(resources.profile.lookup(bytes).width, 2);
        assert.equal(resources.renderer.glyphStatus(bytes).available, true, `Comparison availability ${hex}`);
        await choose(hex);
        const attrs = n === 11 ? [{fg: 12, bg: 1}, {fg: 3, bg: 6}] : [{fg: 7, bg: 0}, {fg: 7, bg: 0}];
        if (n === 11) {
            await change("#big5-drawing-split", true);
            for (const [suffix, value] of [["left-fg", 12], ["left-bg", 1], ["right-fg", 3], ["right-bg", 6]]) await change("#big5-drawing-" + suffix, value);
        }
        const x = 2 + 6 * (n % 4), y = 2 + 3 * Math.floor(n / 4), i = y * want.columns + x;
        want.cells[i] = {blink: false, owner: i, bytes, ...attrs[0]}; want.cells[i + 1] = {blink: false, owner: i, bytes: null, ...attrs[1]};
        await pointer("mouseDown", x, y); await pointer("mouseUp", x, y);
        assert.deepEqual(ui.session.snapshot().state, want, `Comparison literal encoded cells ${n + 1}`);
        examples.push({number: n + 1, hex, unicode, x, y, width: 2, attrs, available: true, userResult: "pending", drawerSettings: "unknown"});
    }
    await ok({type: "saveAs", destination: file});
    const destination = file.replace(/\.mb5$/, ".png"); await ipcRenderer.invoke("artist_workflow_png", destination);
    const bytes = fs.readFileSync(destination), image = UPNG.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    assert.equal(image.width, want.columns * 10); assert.equal(image.height, want.rows * 20);
    const pixels = [...document.querySelectorAll("#ice_color_container canvas")].flatMap(c => [...c.getContext("2d").getImageData(0, 0, c.width, c.height).data]);
    assert.deepEqual([...new Uint8Array(UPNG.toRGBA8(image)[0])], pixels);
    const record = {profileHash: want.profileHash, rendering: want.rendering, examples};
    fs.writeFileSync(file.replace(/\.mb5$/, ".json"), JSON.stringify(record, null, 2) + "\n", {flag: "wx"});
    console.log(`PASS: artist 12 comparison identities/availability/literal state/native PNG; ${destination}; user comparison pending`);
    return want;
}
module.exports = {resume, verifyPng, comparison};
