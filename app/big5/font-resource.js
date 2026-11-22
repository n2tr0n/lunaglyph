const {fail, hash, readBounded} = require("./util");

function requireRange(bytes, start, length) {
    if (!Number.isInteger(start) || !Number.isInteger(length) || start < 0 || length < 0 || start + length > bytes.length) fail("INVALID_FONT", "Font range is outside the source");
}

function tablesAt(bytes, offset, signature = 0x00010000) {
    requireRange(bytes, offset, 12);
    if (bytes.readUInt32BE(offset) !== signature) fail("INVALID_FONT",
        signature === 0x00010000 ? "Only TrueType outlines are supported" : "Expected standalone CFF OpenType font");
    const count = bytes.readUInt16BE(offset + 4);
    if (!count || count > 256) fail("INVALID_FONT", "Invalid font table count");
    requireRange(bytes, offset + 12, count * 16);
    const tables = new Map();
    const ranges = [];
    for (let i = 0; i < count; i++) {
        const row = offset + 12 + 16 * i;
        const tag = bytes.toString("ascii", row, row + 4);
        const start = bytes.readUInt32BE(row + 8), length = bytes.readUInt32BE(row + 12);
        requireRange(bytes, start, length);
        if ((start < offset + 12 + count * 16 && start + length > offset) || ranges.some(r => start < r.end && start + length > r.start)) fail("INVALID_FONT", "Overlapping font table data");
        ranges.push({start, end: start + length});
        if (tables.has(tag)) fail("INVALID_FONT", "Duplicate font table");
        tables.set(tag, Buffer.from(bytes.subarray(start, start + length)));
    }
    return tables;
}

function checksum(bytes) {
    let sum = 0;
    for (let i = 0; i < bytes.length; i += 4) {
        let word = 0;
        for (let j = 0; j < 4; j++) word = ((word << 8) | (bytes[i + j] || 0)) >>> 0;
        sum = (sum + word) >>> 0;
    }
    return sum;
}

function nameWithNotice(name, notice) {
    requireRange(name, 0, 6);
    if (name.readUInt16BE(0) !== 0) fail("INVALID_FONT", "Unsupported font name table format");
    const count = name.readUInt16BE(2), stringsStart = name.readUInt16BE(4);
    requireRange(name, 6, count * 12);
    if (stringsStart < 6 + count * 12 || stringsStart > name.length) fail("INVALID_FONT", "Invalid name string offset");
    let faceName = null;
    for (let i = 0; i < count; i++) {
        const row = 6 + i * 12;
        const platform = name.readUInt16BE(row), id = name.readUInt16BE(row + 6);
        const start = stringsStart + name.readUInt16BE(row + 10), length = name.readUInt16BE(row + 8);
        requireRange(name, start, length);
        if (id === 1 && (platform === 0 || platform === 3) && length % 2 === 0 && !faceName) {
            const text = Buffer.from(name.subarray(start, start + length)); text.swap16();
            faceName = text.toString("utf16le");
        }
    }
    if (!faceName) fail("INVALID_FONT", "No Unicode face name");
    const description = Buffer.from(notice, "utf16le"); description.swap16();
    const strings = name.subarray(stringsStart);
    const nextStart = 6 + (count + 1) * 12;
    if (nextStart > 65535 || strings.length > 65535 || description.length > 65535) fail("INVALID_FONT", "Name table exceeds supported range");
    const output = Buffer.alloc(nextStart + strings.length + description.length);
    output.writeUInt16BE(count + 1, 2); output.writeUInt16BE(nextStart, 4);
    name.copy(output, 6, 6, 6 + count * 12);
    const row = 6 + count * 12;
    output.writeUInt16BE(3, row); output.writeUInt16BE(1, row + 2); output.writeUInt16BE(0x409, row + 4);
    output.writeUInt16BE(10, row + 6); output.writeUInt16BE(description.length, row + 8); output.writeUInt16BE(strings.length, row + 10);
    strings.copy(output, nextStart); description.copy(output, nextStart + strings.length);
    return {bytes: output, faceName};
}

// Local-only adaptation: reconstruct one explicit TTC face as standalone SFNT.
// Outlines, metrics and cmap are copied verbatim; name gains a modification notice,
// head checksum changes, and any collection signature (DSIG) is removed.
function extractFace(input, faceIndex) {
    if (!(input instanceof Uint8Array) || input.length > 64 * 1024 * 1024 || !Number.isInteger(faceIndex) || faceIndex < 0) fail("INVALID_FONT", "Invalid font source or face");
    const source = Buffer.from(input);
    requireRange(source, 0, 12);
    let offset = 0;
    if (source.toString("ascii", 0, 4) === "ttcf") {
        const version = source.readUInt32BE(4), count = source.readUInt32BE(8);
        if (![0x00010000, 0x00020000].includes(version) || !count || count > 256 || faceIndex >= count) fail("INVALID_FONT", "Invalid collection face");
        requireRange(source, 12, count * 4);
        offset = source.readUInt32BE(12 + 4 * faceIndex);
    } else if (faceIndex !== 0) fail("INVALID_FONT", "Standalone font has only face zero");
    const tables = tablesAt(source, offset);
    if (!tables.has("head") || !tables.has("name")) fail("INVALID_FONT", "Missing required font table");
    requireRange(tables.get("head"), 0, 54);
    const notice = `MoeB5ius local experiment: face ${faceIndex} extracted on 2026-10-06; glyph tables unchanged; name notice added, checksums rebuilt, DSIG removed. Source SHA256 ${hash(source)}. Arphic Public License retained alongside local resource.`;
    const named = nameWithNotice(tables.get("name"), notice);
    tables.set("name", named.bytes); tables.delete("DSIG");
    tables.get("head").writeUInt32BE(0, 8);
    // SFNT readers binary-search four-byte tags; locale ordering is invalid here.
    const entries = Array.from(tables).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    let total = 12 + entries.length * 16;
    for (const [, bytes] of entries) total += (bytes.length + 3) & ~3;
    if (total > 64 * 1024 * 1024) fail("INVALID_FONT", "Extracted font exceeds limit");
    const output = Buffer.alloc(total);
    output.writeUInt32BE(0x00010000, 0); output.writeUInt16BE(entries.length, 4);
    const power = 2 ** Math.floor(Math.log2(entries.length));
    output.writeUInt16BE(power * 16, 6); output.writeUInt16BE(Math.log2(power), 8); output.writeUInt16BE(entries.length * 16 - power * 16, 10);
    let cursor = 12 + entries.length * 16, headOffset;
    entries.forEach(([tag, bytes], i) => {
        const row = 12 + i * 16;
        output.write(tag, row, 4, "ascii"); output.writeUInt32BE(checksum(bytes), row + 4);
        output.writeUInt32BE(cursor, row + 8); output.writeUInt32BE(bytes.length, row + 12);
        bytes.copy(output, cursor);
        if (tag === "head") headOffset = cursor;
        cursor += (bytes.length + 3) & ~3;
    });
    output.writeUInt32BE((0xb1b0afba - checksum(output)) >>> 0, headOffset + 8);
    return {bytes: output, faceName: named.faceName, sourceHash: hash(source), faceIndex, fingerprint: hash(output)};
}
function glyphLookup(bytes, cff = false) {
    const tables = tablesAt(bytes, 0, cff ? 0x4f54544f : undefined);
    const cmap = tables.get("cmap"), maxp = tables.get("maxp");
    if (cff && (!tables.has("CFF ") || tables.get("CFF ").length < 4 || tables.has("glyf"))) fail("INVALID_FONT", "Expected CFF outlines");
    if (!cmap || !maxp) fail("INVALID_FONT", "Missing glyph coverage tables");
    requireRange(maxp, 0, 6); requireRange(cmap, 0, 4);
    if (cff && maxp.readUInt32BE(0) !== 0x00005000) fail("INVALID_FONT", "Invalid CFF maxp version");
    const glyphCount = maxp.readUInt16BE(4), count = cmap.readUInt16BE(2);
    if (!glyphCount || count > 256) fail("INVALID_FONT", "Invalid glyph coverage count");
    requireRange(cmap, 4, count * 8);
    const lookups = [];
    for (let i = 0; i < count; i++) {
        const row = 4 + i * 8, platform = cmap.readUInt16BE(row), encoding = cmap.readUInt16BE(row + 2);
        if (!(platform === 0 || (platform === 3 && [1, 10].includes(encoding)))) continue;
        const start = cmap.readUInt32BE(row + 4);
        requireRange(cmap, start, 2);
        const format = cmap.readUInt16BE(start);
        if (format === 12) {
            requireRange(cmap, start, 16);
            const length = cmap.readUInt32BE(start + 4), groups = cmap.readUInt32BE(start + 12);
            requireRange(cmap, start, length);
            if (length < 16 || groups > 65536 || 16 + groups * 12 > length) fail("INVALID_FONT", "Invalid format-12 coverage");
            const ranges = [];
            for (let g = 0; g < groups; g++) {
                const pos = start + 16 + g * 12;
                const first = cmap.readUInt32BE(pos), last = cmap.readUInt32BE(pos + 4), glyph = cmap.readUInt32BE(pos + 8);
                if (last < first || last > 0x10ffff || (ranges.length && first <= ranges[ranges.length - 1].last) || glyph + last - first >= glyphCount) fail("INVALID_FONT", "Invalid coverage group");
                ranges.push({first, last, glyph});
            }
            lookups.push(point => {
                const range = ranges.find(r => point >= r.first && point <= r.last);
                return range ? range.glyph + point - range.first : 0;
            });
        } else if (format === 4) {
            requireRange(cmap, start, 14);
            const length = cmap.readUInt16BE(start + 2), doubled = cmap.readUInt16BE(start + 6), segments = doubled / 2;
            requireRange(cmap, start, length);
            if (!segments || doubled % 2 || 16 + segments * 8 > length) fail("INVALID_FONT", "Invalid format-4 coverage");
            const ends = start + 14, starts = ends + segments * 2 + 2, deltas = starts + segments * 2, offsets = deltas + segments * 2;
            const ranges = [];
            for (let s = 0; s < segments; s++) {
                const first = cmap.readUInt16BE(starts + s * 2), last = cmap.readUInt16BE(ends + s * 2);
                const delta = cmap.readInt16BE(deltas + s * 2), rangeOffset = cmap.readUInt16BE(offsets + s * 2);
                if (last < first || (ranges.length && first <= ranges[ranges.length - 1].last)) fail("INVALID_FONT", "Invalid coverage segment");
                const address = offsets + s * 2 + rangeOffset;
                if (rangeOffset && (address < offsets + segments * 2 || address + (last - first + 1) * 2 > start + length)) fail("INVALID_FONT", "Coverage glyph offset outside subtable");
                ranges.push({first, last, delta, rangeOffset, address});
            }
            lookups.push(point => {
                if (point > 0xffff) return 0;
                const range = ranges.find(r => point >= r.first && point <= r.last);
                if (!range) return 0;
                if (!range.rangeOffset) return (point + range.delta) & 0xffff;
                const glyph = cmap.readUInt16BE(range.address + 2 * (point - range.first));
                return glyph ? (glyph + range.delta) & 0xffff : 0;
            });
        }
    }
    if (!lookups.length) fail("INVALID_FONT", "No supported Unicode cmap");
    return unicode => {
        if (typeof unicode !== "string" || Array.from(unicode).length !== 1) return false;
        const point = unicode.codePointAt(0);
        if (point >= 0xd800 && point <= 0xdfff) return false;
        return lookups.some(lookup => { const glyph = lookup(point); return glyph > 0 && glyph < glyphCount; });
    };
}

async function loadFontResource(config, platform = {FontFace: globalThis.FontFace, fonts: globalThis.document?.fonts}) {
    const source = await readBounded(config.fontPath, 64 * 1024 * 1024);
    if (hash(source) !== config.fontHash) fail("RESOURCE_MISMATCH", "Pinned font fingerprint differs");
    const extracted = extractFace(source, config.faceIndex);
    const hasGlyph = glyphLookup(extracted.bytes);
    const family = `moeb5-${config.fontHash.slice(0, 16)}-${config.faceIndex}-${extracted.fingerprint.slice(0, 16)}`;
    if (!platform.FontFace || !platform.fonts) fail("FONT_LOAD_FAILED", "FontFace API unavailable");
    try {
        const face = new platform.FontFace(family, Uint8Array.from(extracted.bytes));
        await face.load();
        platform.fonts.add(face);
        await platform.fonts.ready;
    } catch (error) { fail("FONT_LOAD_FAILED", `Pinned face failed to load: ${error.message}`); }
    return Object.freeze({fontHash: config.fontHash, faceIndex: config.faceIndex, fingerprint: extracted.fingerprint, faceName: extracted.faceName, family, hasGlyph});
}
module.exports = {extractFace, loadFontResource, cffGlyphLookup: bytes => glyphLookup(bytes, true)};
