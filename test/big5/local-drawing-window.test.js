const assert = require("node:assert/strict");
const {EventEmitter, once} = require("node:events");
const {test} = require("node:test");
const {connectDrawingWindow} = require("../../app/local-drawing-window");

test("renderer loss rejects the in-flight call and queued calls without sending them", {timeout: 1500}, async t => {
    const ipc = new EventEmitter(), win = new EventEmitter();
    win.isDestroyed = () => false;
    win.webContents = new EventEmitter();
    win.webContents.send = () => win.emit("sent");
    let disconnected = false;
    const bridge = connectDrawingWindow(ipc, async onWindow => onWindow(win), {onDisconnected() { disconnected = true; }});
    t.after(() => bridge.dispose());
    const sent = once(win, "sent"), signal = new AbortController().signal;
    const first = bridge.invoke("canvas", {}, signal);
    const second = bridge.invoke("canvas", {}, signal);
    const rejected = Promise.all([
        assert.rejects(first, {code: "WINDOW_CLOSED"}),
        assert.rejects(second, {code: "WINDOW_CLOSED"})
    ]);
    await sent;
    win.webContents.emit("render-process-gone");
    await rejected;
    assert.equal(disconnected, true);
});

test("a reply from an old connection cannot satisfy a new call to the same window", {timeout: 1500}, async () => {
    const ipc = new EventEmitter(), win = new EventEmitter();
    win.isDestroyed = () => false;
    win.webContents = new EventEmitter();
    win.webContents.mainFrame = {};
    win.webContents.send = (_channel, id) => win.emit("sent", id);
    const bound = async bind => bind(win);
    const signal = new AbortController().signal;
    const old = connectDrawingWindow(ipc, bound);
    const firstSent = once(win, "sent");
    const oldCall = assert.rejects(old.invoke("canvas", {}, signal), {code: "WINDOW_CLOSED"});
    const [oldId] = await firstSent;
    old.dispose();
    await oldCall;
    const current = connectDrawingWindow(ipc, bound);
    const nextSent = once(win, "sent");
    const call = current.invoke("canvas", {}, signal);
    const [currentId] = await nextSent;
    const event = {sender: win.webContents, senderFrame: win.webContents.mainFrame};
    ipc.emit("lunaglyph_mcp_reply", event, oldId, {ok: true, columns: 1});
    ipc.emit("lunaglyph_mcp_reply", event, currentId, {ok: true, columns: 80});
    assert.equal((await call).columns, 80);
    current.dispose();
});
