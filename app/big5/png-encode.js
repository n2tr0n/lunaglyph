"use strict";
const {Readable} = require("node:stream");
const {pipeline} = require("node:stream/promises");
const zlib = require("node:zlib");

const crcTable = Uint32Array.from({length: 256}, (_, index) => {
    let crc = index;
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    return crc;
});

function chunk(type, data) {
    const bytes = Buffer.allocUnsafe(data.length + 12);
    bytes.writeUInt32BE(data.length);
    bytes.write(type, 4, 4, "ascii");
    data.copy(bytes, 8);
    let crc = 0xffffffff;
    for (let i = 4; i < bytes.length - 4; i++) crc = crcTable[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
    bytes.writeUInt32BE((crc ^ 0xffffffff) >>> 0, bytes.length - 4);
    return bytes;
}

// The renderer supplies opaque RGBA strips in artwork order. Feed one zlib
// stream across the IDAT chunks; only the compressed file is retained.
async function encodePng(width, height, strips) {
    const header = Buffer.alloc(13);
    header.writeUInt32BE(width);
    header.writeUInt32BE(height, 4);
    header[8] = 8;
    header[9] = 2; // RGB
    const parts = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header)];
    function* scanlines() {
        const rgbaStride = width * 4, rgbStride = width * 3 + 1;
        for (const rgba of strips) {
            const rows = rgba.length / rgbaStride;
            const filtered = Buffer.allocUnsafe(rows * rgbStride);
            for (let row = 0; row < rows; row++) {
                let target = row * rgbStride;
                filtered[target++] = 0; // No filter; zlib can reuse identical regions.
                const end = (row + 1) * rgbaStride;
                for (let source = row * rgbaStride; source < end; source += 4) {
                    filtered[target++] = rgba[source];
                    filtered[target++] = rgba[source + 1];
                    filtered[target++] = rgba[source + 2];
                }
            }
            yield filtered;
        }
    }
    await pipeline(Readable.from(scanlines(), {objectMode: false}), zlib.createDeflate(), async source => {
        for await (const bytes of source) parts.push(chunk("IDAT", bytes));
    });
    parts.push(chunk("IEND", Buffer.alloc(0)));
    return Buffer.concat(parts);
}

module.exports = {encodePng};
