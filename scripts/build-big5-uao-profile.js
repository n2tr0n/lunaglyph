const fs = require("node:fs");
const path = require("node:path");
const {hash} = require("../app/big5/util");
const {createProfile} = require("../app/big5/profile");

const SOURCE_SHA256 = "0df109a29faadef504c4339b07adb81951c4ebfad129419570a5b0b5592e99cb";
const ID = "converter-ruby-uao-v1";
const PICKER = ["a262", "a265", "a268", "a269", "a2a8", "a2a9", "a2ab", "a2aa", "a277", "a278"];
const PAIR = /^  \["([0-9A-F]{4})",0x([0-9A-F]{4,6})\],$/;

function parseRubyUAOTable(bytes) {
    if (!Buffer.isBuffer(bytes) || hash(bytes) !== SOURCE_SHA256) throw new Error("Ruby UAO source SHA-256 mismatch");
    const source = bytes.toString("ascii");
    if (!Buffer.from(source, "ascii").equals(bytes)) throw new Error("Ruby UAO source is not ASCII");
    const lines = source.replace(/\n$/, "").split("\n");
    if (lines.shift() !== "BIG5_UAO_TO_UCS_TBL = [" || lines.pop() !== "]") throw new Error("Malformed Ruby UAO table");
    const pairs = {};
    let count = 0;
    for (const line of lines) {
        const entry = PAIR.exec(line);
        if (!entry) throw new Error("Malformed Ruby UAO table row");
        const key = entry[1].toLowerCase();
        const [lead, trail] = [parseInt(key.slice(0, 2), 16), parseInt(key.slice(2), 16)];
        if (lead < 0x81 || lead > 0xfe || !((trail >= 0x40 && trail <= 0x7e) || (trail >= 0xa1 && trail <= 0xfe))) throw new Error("Illegal Big5-UAO byte pair");
        if (Object.hasOwn(pairs, key)) throw new Error("Duplicate Big5-UAO byte pair");
        const point = parseInt(entry[2], 16);
        if (point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)) throw new Error("Illegal Unicode scalar");
        pairs[key] = String.fromCodePoint(point);
        count++;
    }
    if (count !== 19782) throw new Error("Unexpected Ruby UAO table entry count");
    return Object.fromEntries(Object.entries(pairs).sort(([a], [b]) => a.localeCompare(b)));
}

function buildUAOProfile(bytes) {
    const definition = {id: ID, pairs: parseRubyUAOTable(bytes), picker: [...PICKER]};
    createProfile(definition);
    return definition;
}

if (require.main === module) {
    const sourcePath = path.join(__dirname, "../third-party/ruby/big5-uao-tbl.rb");
    const outputPath = path.join(__dirname, "../app/big5/data/ruby-uao-v1.json");
    const data = Buffer.from(`${JSON.stringify(buildUAOProfile(fs.readFileSync(sourcePath)), null, 2)}\n`);
    if (data.length > 1024 * 1024) throw new Error("Generated profile exceeds 1 MiB");
    fs.mkdirSync(path.dirname(outputPath), {recursive: true});
    fs.writeFileSync(outputPath, data);
}

module.exports = {parseRubyUAOTable, buildUAOProfile, SOURCE_SHA256};
