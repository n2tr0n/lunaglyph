const assert = require("node:assert/strict");
const {EventEmitter, once} = require("node:events");
const {test} = require("node:test");
const {connectDrawingWindow} = require("../../app/local-drawing-window");

test("renderer loss rejects the in-flight call and queued calls without sending them", {timeout: 1500}, async t => {
    const ipc = new EventEmitter(), win = new EventEmitter();
    win.isDestroyed = () => false;
    win.webContents = new EventEmitter();
    win.webContents.send = () => win.emit("sent");
    const bridge = connectDrawingWindow(ipc, async onWindow => onWindow(win));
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
});
