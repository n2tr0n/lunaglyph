const {GRID_LIMITS} = require("./model");
const {fail} = require("./util");

const SIGNATURE = "SAUCE00";
const RECORD_SIZE = 128;

function withAnsiDimensions(artwork, columns, rows) {
    const record = Buffer.alloc(RECORD_SIZE);
    record.write(SIGNATURE);
    record.fill(32, 7, 90);
    record.writeUInt32LE(artwork.length, 90);
    record[94] = 1; // Character data
    record[95] = 1; // ANSI
    record.writeUInt16LE(columns, 96);
    record.writeUInt16LE(rows, 98);
    return Buffer.concat([artwork, Buffer.of(26), record]);
}

function readAnsiDimensions(bytes) {
    const offset = bytes.length - RECORD_SIZE;
    if (offset < 0 || bytes.toString("latin1", offset, offset + SIGNATURE.length) !== SIGNATURE) {
        return {artwork: bytes};
    }
    const record = bytes.subarray(offset);
    const comments = record[104];
    const end = offset - 1 - (comments ? 5 + comments * 64 : 0);
    const isAnsi = record[94] === 1 && record[95] === 1;
    // Printable artwork can contain the signature at this offset by chance.
    if (!isAnsi && bytes[end] !== 26) return {artwork: bytes};
    const declaredLength = record.readUInt32LE(90);
    if (end < 0 || bytes[end] !== 26 || (declaredLength !== 0 && declaredLength !== end) ||
        (comments && bytes.toString("latin1", end + 1, end + 6) !== "COMNT")) {
        fail("INVALID_ANSI_SAUCE", "Invalid SAUCE artwork boundary", offset);
    }
    const columns = record.readUInt16LE(96);
    const rows = record.readUInt16LE(98);
    if (!isAnsi || (record[105] & 1) ||
        columns > GRID_LIMITS.columns ||
        rows > GRID_LIMITS.rows || columns * rows > GRID_LIMITS.cells) {
        fail("INVALID_ANSI_SAUCE", "Unsupported SAUCE ANSI type, dimensions or iCE colours", offset);
    }
    return {artwork: bytes.subarray(0, end), columns: columns || undefined, rows: rows || undefined};
}

function hasExternalAnsiMetadata(bytes) {
    const {artwork, columns, rows} = readAnsiDimensions(bytes);
    return artwork !== bytes && (!columns || !rows || !bytes.equals(withAnsiDimensions(artwork, columns, rows)));
}

module.exports = {readAnsiDimensions, withAnsiDimensions, hasExternalAnsiMetadata};
