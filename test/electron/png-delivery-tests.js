const assert = require("node:assert/strict");
const path = require("node:path");
let committedPixels;

async function captureArtwork() {
    const ui = await require("../../app/big5/controller").ready;
    const state = ui.session.snapshot().state;
    committedPixels = new Uint8Array(state.columns * 10 * state.rows * 20 * 4);
    let offset = 0;
    for (const canvas of document.querySelectorAll("#ice_color_container canvas")) {
        const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
        committedPixels.set(pixels, offset); offset += pixels.length;
    }
    assert.equal(offset, committedPixels.length);
}

// Runs in the renderer: faults retain real file side effects and exercise the
// production dialog/export handler, not just the session's PNG-byte command.
async function rendererCase({mode, destination}) {
    const fs = require("node:fs/promises");
    const zlib = require("node:zlib");
    const {Transform} = require("node:stream");
    const UPNG = require("upng-js");
    const ui = await require("../../app/big5/controller").ready;
    const before = ui.session.snapshot();
    const notices = () => [...document.getElementById('big5-notification-list').children].map(node => ({id: node.dataset.notificationId, text: node.textContent}));
    const earlier = notices();
    const writeFile = fs.writeFile, open = fs.open, unlink = fs.unlink;
    const deflate = Object.getOwnPropertyDescriptor(zlib, "createDeflate");
    const fault = Object.assign(Error("Injected partial PNG write"), {code: "PNG_WRITE_FAULT"});
    try {
        if (mode === "partial") {
            // Old route writes directly; the new route writes through a handle.
            fs.writeFile = async (file, bytes, options) => {
                if (path.resolve(file) !== destination) return writeFile(file, bytes, options);
                await writeFile(file, bytes.subarray(0, 8), options); throw fault;
            };
            fs.open = async (...args) => {
                const handle = await open(...args);
                if (args[1] !== "wx") return handle;
                return {async writeFile(bytes) { await handle.writeFile(bytes.subarray(0, 8)); throw fault; },
                    sync: () => handle.sync(), close: () => handle.close()};
            };
        }
        if (mode === "encoding") Object.defineProperty(zlib, "createDeflate", {...deflate, value: () =>
            new Transform({transform(bytes, encoding, done) { done(Error("Injected PNG compression failure")); }})});
        if (mode === "cleanup") fs.unlink = async file => {
            if (path.dirname(file) === path.dirname(destination) && path.basename(file).endsWith(".tmp")) {
                throw Object.assign(Error("Injected temporary cleanup failure"), {code: "PNG_CLEANUP_FAULT"});
            }
            return unlink(file);
        };
        await ui.handleCommand({type: "exportPng"});
    } finally {
        fs.writeFile = writeFile; fs.open = open; fs.unlink = unlink;
        Object.defineProperty(zlib, "createDeflate", deflate);
    }
    assert.deepEqual(ui.session.snapshot(), before, "PNG delivery must preserve artwork, history, paths, dirty state and selection");
    const afterNotices = notices();
    for (const prior of earlier) assert.deepEqual(afterNotices.find(item => item.id === prior.id), prior, "PNG actions retain earlier notifications");
    const added = afterNotices.filter(item => !earlier.some(prior => prior.id === item.id));
    assert.equal(added.length, ["success", "cancel"].includes(mode) ? 0 : 1, "This PNG outcome adds only its own notification, if any");
    const message = added.map(item => item.text).join('\n');
    if (["partial", "encoding", "cancel", "invalid"].includes(mode)) {
        await assert.rejects(fs.stat(destination), {code: "ENOENT"}, "Failure/cancellation must not leave a destination");
        if (mode === "partial") assert.match(message, /PNG export failed:.*Injected partial PNG write/);
        if (mode === "encoding") assert.match(message, /PNG_FAILED/);
        if (mode === "invalid") assert.match(message, /\.png/);
    } else if (mode === "existing") {
        assert.equal(await fs.readFile(destination, "utf8"), "existing artwork");
        assert.match(message, /PNG export failed:.*EEXIST/);
    } else {
        const bytes = await fs.readFile(destination);
        const png = UPNG.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
        const rgba = new Uint8Array(UPNG.toRGBA8(png)[0]);
        assert.ok(committedPixels, "Committed artwork was captured before the floating preview");
        assert.deepEqual(rgba, committedPixels, "Delivered PNG is exact committed artwork, without floating preview");
        assert.equal(png.width, before.state.columns * 10); assert.equal(png.height, before.state.rows * 20);
        if (mode === "cleanup") assert.match(message, /PNG saved.*temporary.*cleanup/i);
        else assert.equal(message, "");
    }
    return true;
}

async function run({scratch}) {
    const {dialog} = require("electron");
    const fs = require("node:fs/promises");
    const directory = path.join(scratch, "png-delivery"); await fs.mkdir(directory);
    const original = dialog.showSaveDialog;
    const modulePath = path.resolve(__filename);
    const win = await require("../../app/moebius").new_document_window({backend: "big5",
        configPath: path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json")});
    async function exercise(mode, name) {
        const destination = path.join(directory, name);
        dialog.showSaveDialog = async () => ({canceled: mode === "cancel", filePath: destination});
        if (mode === "existing") await fs.writeFile(destination, "existing artwork");
        await win.webContents.executeJavaScript(`require(${JSON.stringify(modulePath)}).rendererCase(${JSON.stringify({mode, destination})})`);
    }
    try {
        await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "../../app/big5/controller"))}).ready.then(async ui => {
            for (const command of [
                {type: "place", x: 0, y: 0, bytes: [0xa2, 0x69], attrs: [{fg: 9, bg: 1}, {fg: 14, bg: 4}]},
                {type: "selectRectangle", anchor: {x: 0, y: 0}, focus: {x: 1, y: 0}},
                {type: "beginCopyBlock"}, {type: "positionPreview", x: 4, y: 0}
            ]) {
                const result = await ui.command(command);
                require("node:assert/strict").equal(result.ok, true, JSON.stringify(result.error));
                if (command.type === "place") await require(${JSON.stringify(modulePath)}).captureArtwork();
            }
            require("node:assert/strict").equal(ui.session.snapshot().dirty, true);
            require("node:assert/strict").ok(ui.session.snapshot().preview);
        })`);
        await exercise("partial", "retry.png");
        assert.deepEqual(await fs.readdir(directory), [], "Failed delivery cleans its own temporary file");
        await exercise("success", "retry.png");
        await exercise("existing", "existing.png");
        await exercise("encoding", "encoding.png");
        await exercise("cancel", "canceled.png");
        await exercise("invalid", "wrong.ans");
        assert.deepEqual((await fs.readdir(directory)).sort(), ["existing.png", "retry.png"]);
        await exercise("cleanup", "delivered.png");
        const leftover = (await fs.readdir(directory)).filter(name => name.endsWith(".tmp"));
        assert.equal(leftover.length, 1, "Cleanup fault leaves only the operation's completed private sibling");
        for (const file of leftover) await fs.unlink(path.join(directory, file));
    } finally { dialog.showSaveDialog = original; win.destroy(); }
    return "PASS: production PNG dialog/file delivery partial failure, retry, no overwrite, encoding failure, cancel, extension and cleanup warning; exact artwork and unchanged session";
}
module.exports = {run, rendererCase, captureArtwork};
