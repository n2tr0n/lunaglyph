const {ipcRenderer} = require("electron");

module.exports = {
    async read() {
        const {value, error} = await ipcRenderer.invoke("big5_clipboard_read");
        if (error) throw Object.assign(Error(error.message), {code: error.code});
        return value;
    },
    write: value => ipcRenderer.invoke("big5_clipboard_write", value),
    writeText(text) { return this.write({text, html: ""}); }
};
