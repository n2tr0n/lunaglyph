const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs/promises");
async function run({scratch}) {
    const doc = require("../../app/document/doc");
    assert.ok(require.cache[require.resolve("../../app/legacy-controller")]);
    await doc.new_document({columns: 80, rows: 25});
    doc.undo_history.start_chunk(); doc.change_data(0, 0, 219, 14, 1);
    assert.deepEqual(doc.at(0, 0), {code: 219, fg: 14, bg: 1});
    assert.equal(document.getElementById("ice_color_container").querySelectorAll("canvas").length > 0, true);
    const png = path.join(scratch, "legacy.png"), file = path.join(scratch, "legacy.ans");
    doc.export_as_png(png); doc.file = file; await doc.save();
    assert.equal((await fs.readFile(png)).subarray(1, 4).toString(), "PNG");
    assert.ok((await fs.stat(file)).size > 0);
    const controls = require("../../app/document/ui/workspace-controls").createWorkspaceControls({webContents: require("@electron/remote").getCurrentWebContents(), elements: {zoom: document.getElementById("zoom")}});
    controls.zoomIn(); controls.actualSize();
    assert.equal(require("@electron/remote").getCurrentWebContents().zoomFactor, 1);
    return "PASS: concurrent legacy startup, stamping, shared viewport/zoom, ANSI save and PNG export";
}
module.exports = {run};
