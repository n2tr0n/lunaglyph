const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {loadLocalConfig} = require("../../app/big5/profile-config");
const {importAnsi} = require("../../app/big5/import");
const {unitAt} = require("../../app/big5/model");
const {rendering} = require("./helpers");

test("authentic ordinary and split fixtures retain inventory identities, source hashes and grid", {skip: !process.env.MOEB5_LOCAL_CONFIG && "local fixtures not requested; set MOEB5_LOCAL_CONFIG for mandatory local verification"}, async () => {
    const config = await loadLocalConfig(process.env.MOEB5_LOCAL_CONFIG);
    const manifest = JSON.parse(await fs.readFile(path.resolve(".local-corpus/intake-manifest.json"), "utf8"));
    for (const id of ["B5-0021", "B5-0012"]) {
        const record = manifest.files.find(f => f.sample_id === id);
        assert.ok(record, `Missing fixture inventory ${id}`);
        const bytes = await fs.readFile(path.resolve(".local-corpus/intake", record.relative_path));
        const state = importAnsi(bytes, config.profile, rendering());
        assert.equal(state.columns, 80);
        assert.equal(state.rows, 23);
        assert.equal(state.source.sha256, record.sha256_before);
        const counts = {};
        for (const cell of state.cells) {
            if (cell.bytes?.length === 2) {
                const key = Buffer.from(cell.bytes).toString("hex");
                counts[key] = (counts[key] || 0) + 1;
            }
        }
        assert.deepEqual(counts, record.raw_inspection.pair_counts);
        if (id === "B5-0021") {
            // Independently inspected opening: reset, two spaces, SGR 1;30,
            // first pairs at offsets 12/14, then 17 spaces and SGR ;30;47 at 33.
            assert.deepEqual(unitAt(state, 0, 0), {x: 0, y: 0, width: 1, bytes: [32], attrs: [{fg: 7, bg: 0, blink: false}]});
            assert.deepEqual(unitAt(state, 2, 0), {x: 2, y: 0, width: 2, bytes: [0xf9, 0xdd], attrs: [{fg: 8, bg: 0, blink: false}, {fg: 8, bg: 0, blink: false}]});
            assert.deepEqual(unitAt(state, 4, 0).bytes, [0xa1, 0x4b]);
            assert.deepEqual(unitAt(state, 23, 0), {x: 23, y: 0, width: 2, bytes: [0xa2, 0xab], attrs: [{fg: 0, bg: 7, blink: false}, {fg: 0, bg: 7, blink: false}]});
            for (let y = 0; y < 23; y++) for (let x = 0; x < 80; x++) {
                const unit = unitAt(state, x, y);
                if (unit.width === 2) assert.deepEqual(unit.attrs[0], unit.attrs[1]);
            }
        } else {
            // Existing intake example: lead offset 87, trail 96, row 2 / byte slot 12.
            // Context resets then enables brightness before the lead; interbyte 30;47.
            assert.deepEqual(unitAt(state, 11, 1), {x: 11, y: 1, width: 2, bytes: [0xa2, 0xab], attrs: [{fg: 15, bg: 0, blink: false}, {fg: 8, bg: 7, blink: false}]});
        }
    }
});
