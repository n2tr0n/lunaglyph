const assert = require("node:assert/strict");
const {spawn} = require("node:child_process");
const {once} = require("node:events");
const path = require("node:path");
const {createInterface} = require("node:readline");
const {app} = require("electron");
app.setName(require("../../package.json").productName);
const {new_document_window} = require("../../app/moebius");
const menu = require("../../app/menu");

const root = path.resolve(__dirname, "../..");
const controller = JSON.stringify(path.join(root, "app/big5/controller"));
const runInEditor = (win, script) => win.webContents.executeJavaScript(`require(${controller}).ready.then(async ui => { ${script} })`);

app.whenReady().then(async () => {
    const target = await new_document_window(), other = await new_document_window();
    const toggleClient = win => Promise.all(menu.listeners("toggle_drawing_client").map(listener => listener(win)));
    await runInEditor(target, `await ui.command({type:"place", x:0, y:0, bytes:[65], attrs:[{fg:1,bg:0}]});`);
    await runInEditor(other, `await ui.command({type:"place", x:0, y:0, bytes:[66], attrs:[{fg:1,bg:0}]});`);
    await toggleClient(target);
    const client = spawn(process.execPath, [root, "--mcp-attach"], {cwd: root, stdio: ["pipe", "pipe", "pipe"]});
    const lines = createInterface({input: client.stdout});
    let stderr = "";
    client.stderr.setEncoding("utf8").on("data", chunk => { stderr += chunk; });
    const responses = lines[Symbol.asyncIterator]();
    let id = 0;
    const send = value => client.stdin.write(`${JSON.stringify({jsonrpc: "2.0", ...value})}\n`);
    async function request(method, params) {
        send({method, params, id: ++id});
        const line = await responses.next();
        assert.equal(line.done, false, stderr);
        const response = JSON.parse(line.value);
        assert.equal(response.id, id);
        assert.equal(response.error, undefined, JSON.stringify(response.error));
        return response.result;
    }
    const call = async (name, args) => {
        const result = await request("tools/call", {name, arguments: args});
        assert.equal(result.isError, undefined, JSON.stringify(result));
        return result.structuredContent;
    };
    try {
        await request("initialize", {clientInfo: {name: "desktop-test", version: "1"}, protocolVersion: "2025-11-25", capabilities: {}});
        send({method: "notifications/initialized"});
        const canvas = await call("canvas", {x: 0, y: 0, width: 1, height: 1});
        assert.equal(canvas.windowId, target.id);
        assert.equal(canvas.dirty, true);
        assert.deepEqual(canvas.units[0].bytes, [65]);
        const replacement = await request("tools/call", {name: "editor", arguments: {action: "new", discard: true}});
        assert.equal(replacement.structuredContent.error?.code, "ATTACHED_DOCUMENT_ONLY");
        const {previewId} = await call("editor", {action: "previewRecolor", mask: [{x: 0, y: 0, length: 1}], replacements: {fg: {"1": 2}}});
        assert.equal((await call("editor", {action: "applyRecolor", previewId})).affectedCells, 1);
        const exited = once(client, "exit");
        client.stdin.end();
        assert.equal((await exited)[0], 0);
        await toggleClient(target);
        target.focus();
        await runInEditor(target, `ui.focusArtwork();`);
        const modifiers = [process.platform === "darwin" ? "meta" : "control"];
        target.webContents.sendInputEvent({type: "keyDown", keyCode: "Z", modifiers});
        target.webContents.sendInputEvent({type: "keyUp", keyCode: "Z", modifiers});
        for (let attempt = 0; attempt < 40; attempt++) {
            if (await runInEditor(target, `await ui.idle(); return ui.session.snapshot().state.cells[0].fg === 1;`)) break;
            await new Promise(resolve => setTimeout(resolve, 25));
        }
        assert.deepEqual(await runInEditor(target, `return ui.session.snapshot().state.cells[0]`),
            {owner: 0, bytes: [65], fg: 1, bg: 0, blink: false});
        assert.deepEqual(await runInEditor(other, `return ui.session.snapshot().state.cells[0]`),
            {owner: 0, bytes: [66], fg: 1, bg: 0, blink: false});
    } finally { lines.close(); if (client.exitCode === null) client.kill(); }
    app.exit(0);
}).catch(error => { console.error(error); app.exit(1); });
