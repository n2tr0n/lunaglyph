const assert = require("node:assert/strict");
const fs = require("node:fs");
const {importAnsi} = require("../../app/big5/import");
const {loadLocalConfig} = require("../../app/big5/profile-config");
const {assertAnsiGrid} = require("../ansi-grid.cjs");

function assertReopenedAnsi(actual, expected) {
    assert.deepEqual([actual.columns, actual.rows, actual.profileHash, actual.rendering],
        [expected.columns, expected.rows, expected.profileHash, expected.rendering]);
    assertAnsiGrid(expected.cells, actual.cells);
}

async function assertSavedAnsi(file, expected, profile) {
    const mapping = profile ?? (await loadLocalConfig(process.env.MOEB5_LOCAL_CONFIG)).profile;
    const actual = importAnsi(fs.readFileSync(file), mapping, expected.rendering);
    assertReopenedAnsi(actual, expected);
    return actual;
}

module.exports = {assertReopenedAnsi, assertSavedAnsi};
