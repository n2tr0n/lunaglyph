const fs = require("node:fs");
const path = require("node:path");
const {hash} = require("../app/big5/util");
const {createProfile} = require("../app/big5/profile");

const SOURCE_SHA256 = "b4ededf1753cea758581c19830467cd04d5f2b3c218d916661991eec5ef50db9";
const ID = "converter-ruby-uao-v1";
const PICKER = ["a262", "a265", "a268", "a269", "a2a8", "a2a9", "a2ab", "a2aa", "a277", "a278"];

function parseMozillaUAOTable(bytes) {
    if (!Buffer.isBuffer(bytes) || hash(bytes) !== SOURCE_SHA256) throw new Error("Mozilla UAO source SHA-256 mismatch");
    // Mozilla includes a readable dump of its generated table. Format 0 is a
    // consecutive run, 1 lists literal destinations, and 2 is a single pair.
    const entries = bytes.toString("ascii").matchAll(/^Begin of Item [\dA-F]+ *\n([\s\S]*?)^End of Item/gm);
    const pairs = new Map();
    for (const [, entry] of entries) {
        const header = /^ Format ([012])\n  srcBegin = ([\dA-F]{4})\n(?:  srcEnd = ([\dA-F]{4})\n)?/.exec(entry);
        if (!header) throw new Error("Invalid Mozilla UAO entry");
        const [, format, start, end] = header;
        const first = parseInt(start, 16);
        const count = parseInt(end ?? start, 16) - first + 1;
        const body = entry.slice(header[0].length).trim();
        const mapping = format === "1"
            ? /^mappingOffset = [\dA-F]{4}\s+Mapping  =\s+([\dA-F\s]+)$/.exec(body)
            : /^destBegin = ([\dA-F]{4})$/.exec(body);
        if (!mapping || count < 1) throw new Error("Invalid Mozilla UAO range");
        const points = format === "1"
            ? mapping[1].trim().split(/\s+/).map(point => parseInt(point, 16))
            : Array.from({length: count}, (_, offset) => parseInt(mapping[1], 16) + offset);
        if (points.length !== count) throw new Error("Invalid Mozilla UAO range");
        for (const [offset, point] of points.entries()) {
            const code = first + offset;
            // The existing profile handles single bytes itself. U+FFFD marks
            // holes in Mozilla's dense ranges, not Big5 character assignments.
            if (code <= 0xff || point === 0xfffd) continue;
            const lead = code >> 8, trail = code & 0xff;
            if (lead < 0x81 || lead > 0xfe || !((trail >= 0x40 && trail <= 0x7e) || (trail >= 0xa1 && trail <= 0xfe))) throw new Error("Illegal Big5-UAO byte pair");
            if (pairs.has(code)) throw new Error("Duplicate Big5-UAO byte pair");
            if (point > 0xffff || (point >= 0xd800 && point <= 0xdfff)) throw new Error("Illegal Unicode scalar");
            pairs.set(code, String.fromCodePoint(point));
        }
    }
    if (pairs.size !== 19782) throw new Error("Unexpected Mozilla UAO table entry count");
    return Object.fromEntries([...pairs].sort(([a], [b]) => a - b).map(([code, point]) => [code.toString(16), point]));
}

function buildUAOProfile(bytes) {
    const definition = {id: ID, pairs: parseMozillaUAOTable(bytes), picker: [...PICKER]};
    createProfile(definition);
    return definition;
}

if (require.main === module) {
    const sourcePath = path.join(__dirname, "../third-party/mozilla/big5.ut");
    const outputPath = path.join(__dirname, "../app/big5/data/ruby-uao-v1.json");
    const data = Buffer.from(`${JSON.stringify(buildUAOProfile(fs.readFileSync(sourcePath)), null, 2)}\n`);
    if (data.length > 1024 * 1024) throw new Error("Generated profile exceeds 1 MiB");
    fs.mkdirSync(path.dirname(outputPath), {recursive: true});
    fs.writeFileSync(outputPath, data);
}

module.exports = {buildUAOProfile, SOURCE_SHA256};
