const test = require("node:test");
const assert = require("node:assert/strict");
const {extractFace} = require("../../app/big5/font-resource");

// Original synthetic TTC with two glyph tables. Not derived from a third-party font.
function collection() {
    const bytes = Buffer.alloc(340);
    bytes.write("ttcf"); bytes.writeUInt32BE(0x00010000, 4); bytes.writeUInt32BE(2, 8);
    bytes.writeUInt32BE(20, 12); bytes.writeUInt32BE(96, 16);
    for (const [face, offset] of [[0, 20], [1, 96]]) {
        bytes.writeUInt32BE(0x00010000, offset); bytes.writeUInt16BE(4, offset + 4);
        const tables = [["head", 172 + face * 54, 54], ["glyf", 280 + face * 4, 4], ["name", 288 + face * 20, 20], ["maxp", 328 + face * 6, 6]];
        for (const [i, [tag, start, length]] of tables.entries()) {
            const row = offset + 12 + i * 16;
            bytes.write(tag, row); bytes.writeUInt32BE(start, row + 8); bytes.writeUInt32BE(length, row + 12);
        }
        bytes.fill(face + 1, 280 + face * 4, 284 + face * 4);
        const name = 288 + face * 20;
        bytes.writeUInt16BE(1, name + 2); bytes.writeUInt16BE(18, name + 4);
        bytes.writeUInt16BE(3, name + 6); bytes.writeUInt16BE(1, name + 8); bytes.writeUInt16BE(0x409, name + 10);
        bytes.writeUInt16BE(1, name + 12); bytes.writeUInt16BE(2, name + 14);
        bytes.writeUInt16BE(65 + face, name + 18);
        bytes.writeUInt16BE(2, 328 + face * 6 + 4);
    }
    return bytes;
}

function table(bytes, tag) {
    for (let i = 0; i < bytes.readUInt16BE(4); i++) {
        const row = 12 + i * 16;
        if (bytes.toString("ascii", row, row + 4) === tag) return bytes.subarray(bytes.readUInt32BE(row + 8), bytes.readUInt32BE(row + 8) + bytes.readUInt32BE(row + 12));
    }
    return null;
}

test("face extraction selects exact glyph tables without changing source bytes", () => {
    const source = collection(), original = Buffer.from(source);
    const first = extractFace(source, 0), second = extractFace(source, 1);
    assert.equal(first.faceName, "A"); assert.equal(second.faceName, "B");
    assert.deepEqual(table(first.bytes, "glyf"), Buffer.from([1, 1, 1, 1]));
    assert.deepEqual(table(second.bytes, "glyf"), Buffer.from([2, 2, 2, 2]));
    assert.deepEqual(source, original);
    assert.equal(second.bytes.subarray(0, 4).toString("hex"), "00010000");
    let sum = 0;
    for (let i = 0; i < second.bytes.length; i += 4) sum = (sum + second.bytes.readUInt32BE(i)) >>> 0;
    assert.equal(sum, 0xb1b0afba);
    const name = table(second.bytes, "name");
    assert.equal(name.readUInt16BE(2), 2);
    const row = 18;
    assert.equal(name.readUInt16BE(row + 6), 10);
    const start = name.readUInt16BE(4) + name.readUInt16BE(row + 10);
    const description = Buffer.from(name.subarray(start, start + name.readUInt16BE(row + 8)));
    description.swap16();
    assert.match(description.toString("utf16le"), /MoeB5ius.*face 1.*2026-10-06.*glyph tables unchanged/);
});

test("invalid face and malformed directories fail explicitly rather than selecting default face", () => {
    for (const face of [-1, 2, 0.5]) assert.throws(() => extractFace(collection(), face), {code: "INVALID_FONT"});
    const invalid = collection(); invalid.writeUInt32BE(1000, 40);
    assert.throws(() => extractFace(invalid, 0), {code: "INVALID_FONT"});
    const overlap = collection(); overlap.writeUInt32BE(172, 56);
    assert.throws(() => extractFace(overlap, 0), {code: "INVALID_FONT"});
    assert.throws(() => extractFace(Buffer.from("bad"), 0), {code: "INVALID_FONT"});
});

test("native SFNT binary table lookup can find uppercase tags after extraction", () => {
    const source = collection();
    // Put an uppercase table after lowercase source records; extraction must emit
    // byte-ordered tags, not locale ordering that hides tables from native readers.
    source.write("OS/2", 80, "ascii");
    const {bytes} = extractFace(source, 0);
    let low = 0, high = bytes.readUInt16BE(4) - 1, found = null;
    while (low <= high) {
        const middle = Math.floor((low + high) / 2), row = 12 + middle * 16;
        const tag = bytes.toString("ascii", row, row + 4);
        if (tag === "OS/2") { found = bytes.subarray(bytes.readUInt32BE(row + 8), bytes.readUInt32BE(row + 8) + bytes.readUInt32BE(row + 12)); break; }
        if (tag < "OS/2") low = middle + 1;
        else high = middle - 1;
    }
    assert.deepEqual(found, Buffer.from([0, 0, 0, 0, 0, 2]));
});
