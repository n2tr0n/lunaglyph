const {createBlank, validateState, writtenSpace, GRID_LIMITS} = require("./model");
const {fail, freeze, hash} = require("./util");
const {readAnsiDimensions} = require("./ansi-sauce");

// A 300×1,000 canvas with per-cell SGR can serialize to more than 4 MiB.
const MAX_ANSI_MIB = 5;
const MAX_ANSI_BYTES = MAX_ANSI_MIB * 1024 * 1024;
const ANSI_DEFAULT_COLUMNS = 80;
const ANSI_DEFAULT_ROWS = 23;
const RECOVERED_BIG5 = "INCOMPLETE_PAIR_RECOVERED:";

function hasRecoveredBig5(source) {
    return source?.diagnostics?.some(message => message.startsWith(RECOVERED_BIG5)) ?? false;
}

// A physical-row visual profile, not a general terminal emulator.
function scanAnsi(input, profile, onUnit) {
    if (!(input instanceof Uint8Array)) fail("INVALID_INPUT", "Import requires raw bytes");
    if (input.length > MAX_ANSI_BYTES) fail("RESOURCE_LIMIT", `Raw ANSI import exceeds ${MAX_ANSI_MIB} MiB`, MAX_ANSI_BYTES);
    const original = Buffer.from(input);
    const {artwork: bytes, columns, rows} = readAnsiDimensions(original);
    const allowNulTail = bytes === original;
    const rowWidths = [];
    const diagnostics = [];
    let skipped = 0, firstSkipped;
    let escapeTail = "";
    let x = 0, y = 0, fg = 7, bg = 0, bright = false, blink = false, pending = null;
    let widest = ANSI_DEFAULT_COLUMNS;
    const attrs = () => ({fg: fg + (bright ? 8 : 0), bg, blink});
    function skipOrphan() {
        if (!pending) return;
        firstSkipped ??= {row: y + 1, offset: pending.offset};
        skipped++;
        pending = null;
    }
    function put(pair, colors, offset) {
        if (x + pair.length > (columns ?? GRID_LIMITS.columns)) fail("ROW_OVERFLOW", "Unit exceeds physical row width", offset);
        onUnit?.({x, y, bytes: pair, attrs: colors});
        x += pair.length;
        widest = Math.max(widest, x);
    }
    for (let offset = 0; offset < bytes.length; offset++) {
        const byte = bytes[offset];
        if (allowNulTail && byte === 0 && offset === bytes.length - 1 && pending === null) break;
        if (byte === 27) {
            const start = offset;
            if (bytes[offset + 1] === undefined || (bytes[offset + 1] === 91 && bytes[offset + 2] === undefined)) {
                skipOrphan();
                escapeTail = bytes.toString("latin1", start);
                diagnostics.push(`INCOMPLETE_ESCAPE_TAIL at byte offset ${start}: retained incomplete final escape; not rendered`);
                break;
            }
            if (bytes[++offset] !== 91) fail("UNSUPPORTED_CONTROL", "Only supported CSI SGR is editable", start);
            let text = "";
            while (++offset < bytes.length && bytes[offset] >= 0x30 && bytes[offset] <= 0x3b) {
                text += String.fromCharCode(bytes[offset]);
                if (text.length > 1024) fail("UNSUPPORTED_CONTROL", "Control sequence exceeds limit", start);
            }
            if (offset >= bytes.length) fail("INCOMPLETE_ESCAPE", "Incomplete escape", start);
            if (bytes[offset] !== 109 || !/^[0-9;]*$/.test(text)) fail("UNSUPPORTED_CONTROL", "Unsupported control sequence", start);
            for (const parameter of text.split(";")) {
                const value = parameter === "" ? 0 : Number(parameter);
                if (value === 0) { fg = 7; bg = 0; bright = false; blink = false; }
                else if (value === 1) bright = true;
                else if (value === 5) blink = true;
                else if (value === 25) blink = false;
                else if (value >= 30 && value <= 37) fg = value - 30;
                else if (value >= 40 && value <= 47) bg = value - 40;
                else fail("UNSUPPORTED_SGR", "Unsupported SGR parameter", start);
            }
        } else if (byte === 10 || byte === 13) {
            if (byte === 13) {
                if (bytes[offset + 1] === 10) offset++;
                else if (bytes[offset + 1] === 13 && bytes[offset + 2] === 10) offset += 2;
                else fail("UNSUPPORTED_CONTROL", "Unsupported CR sequence", offset);
            }
            skipOrphan();
            rowWidths.push(x);
            y++;
            if (y >= (rows ?? GRID_LIMITS.rows)) fail("ROW_LIMIT", "Physical rows exceed limit", offset);
            x = 0;
        } else if (pending) {
            const pair = [pending.byte, byte];
            const validTrail = (byte >= 0x40 && byte <= 0x7e) || (byte >= 0xa1 && byte <= 0xfe);
            if (!validTrail) fail("MALFORMED_PAIR", "Invalid trail byte", offset);
            if (!profile.lookup(pair)) fail("UNMAPPED_PAIR", "Pair is outside selected profile", pending.offset);
            put(pair, [pending.attrs, attrs()], pending.offset);
            pending = null;
        } else if (byte >= 0x81 && byte <= 0xfe) {
            pending = {byte, offset, attrs: attrs()};
        } else if (byte >= 32 && byte <= 126) {
            put([byte], [attrs()], offset);
        } else {
            fail("UNSUPPORTED_CONTROL", "Unsupported byte or control", offset);
        }
    }
    skipOrphan();
    if (skipped) {
        const description = skipped === 1 ? "an incomplete Big5 character" : `${skipped} incomplete Big5 characters, first`;
        diagnostics.unshift(`${RECOVERED_BIG5} Skipped ${description} on row ${firstSkipped.row} (byte offset ${firstSkipped.offset}). The original bytes were kept.`);
    }
    rowWidths.push(x);
    return {original, columns: columns ?? widest, rows: rows ?? Math.max(ANSI_DEFAULT_ROWS, y + 1),
        diagnostics, rowWidths, escapeTail};
}

function importAnsi(input, profile, rendering) {
    const units = [];
    const {original, columns, rows, diagnostics} = scanAnsi(input, profile, unit => units.push(unit));
    const state = structuredClone(createBlank({
        columns, rows, profile, rendering
    }));
    for (const unit of units) {
        const owner = unit.y * state.columns + unit.x;
        unit.attrs.forEach((color, half) => {
            const bytes = half ? null : unit.bytes;
            state.cells[owner + half] = {owner, bytes, ...color, ...writtenSpace(bytes)};
        });
    }
    state.source = {bytesBase64: original.toString("base64"), sha256: hash(original), importProfileId: profile.id, diagnostics};
    validateState(state, profile);
    return freeze(state);
}

module.exports = {importAnsi, scanAnsi, hasRecoveredBig5, MAX_ANSI_BYTES, ANSI_DEFAULT_COLUMNS, ANSI_DEFAULT_ROWS};
