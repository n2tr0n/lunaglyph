const {clipboard, ClipboardItem} = require("electron");
const {fileURLToPath} = require("node:url");
const {captureRepresentations} = require("./big5/clipboard-envelope");

function registerBig5ClipboardIPC(contents, documentPath) {
    function authorize(event) {
        const frame = event.senderFrame;
        if (!frame || frame !== contents.mainFrame || frame.detached ||
            !frame.url.startsWith("file:") || fileURLToPath(frame.url) !== documentPath) {
            throw Error("Clipboard access requires the editor's main frame");
        }
    }

    contents.ipc.handle("big5_clipboard_read", async event => {
        authorize(event);
        const items = await clipboard.read();
        async function readType(type) {
            const item = items.find(entry => entry.types.includes(type));
            if (!item) return "";
            const blob = await item.getType(type);
            return new TextDecoder("utf-8", {ignoreBOM: true}).decode(await blob.arrayBuffer());
        }
        const [text, html] = await Promise.all([readType("text/plain"), readType("text/html")]);
        authorize(event);
        try {
            return {value: captureRepresentations({text, html})};
        } catch (error) {
            return {error: {code: error.code, message: error.message}};
        }
    });
    contents.ipc.handle("big5_clipboard_write", async (event, value) => {
        authorize(event);
        const {text, html} = captureRepresentations(value);
        const item = html ? {"text/plain": text, "text/html": html} : {"text/plain": text};
        await clipboard.write([new ClipboardItem(item)]);
    });
}

module.exports = {registerBig5ClipboardIPC};
