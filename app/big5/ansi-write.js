const {isDeepStrictEqual} = require("node:util");
const {validateState} = require("./model");
const {fail, hash} = require("./util");
const {scanAnsi, MAX_ANSI_BYTES, ANSI_DEFAULT_COLUMNS, ANSI_DEFAULT_ROWS} = require("./import");
const {withAnsiDimensions} = require("./ansi-sauce");

// Use reset plus supported setters. In the pinned client, SGR 25 does
// not turn blink off; reset does, even between the bytes of a Big5 pair.
function attributes(cell) {
    const params = [0];
    if (cell.fg >= 8) params.push(1);
    if (cell.blink) params.push(5);
    if (cell.fg % 8 !== 7) params.push(30 + cell.fg % 8);
    if (cell.bg !== 0) params.push(40 + cell.bg);
    return `\x1b[${params.join(";")}m`;
}

function verifiedOriginal(source, profile) {
    if (source?.importProfileId !== profile.id ||
        typeof source.bytesBase64 !== "string" || source.bytesBase64.length > Math.ceil(MAX_ANSI_BYTES / 3) * 4) {
        return null;
    }
    const bytes = Buffer.from(source.bytesBase64, "base64");
    try {
        // Rescan even a narrow project with no listed warnings: its retained
        // artwork may have an unreported orphan before a row break.
        if (hash(bytes) !== source.sha256) return null;
        return scanAnsi(bytes, profile);
    } catch (error) {
        // A project may retain source from an older importer. If the current
        // scanner rejects it, keep full-width save instead of guessing lengths.
        if (!Number.isInteger(error.offset)) throw error;
        return null;
    }
}

function isDefaultSpace(cell) {
    return cell.bytes?.[0] === 32 && cell.fg === 7 && cell.bg === 0 && !cell.blink;
}

function encodeAnsi(state, {profile, rendering}) {
    if (state.profileId !== profile.id || state.profileHash !== profile.fingerprint ||
        !isDeepStrictEqual(state.rendering, rendering)) {
        fail("ANSI_RESOURCES", "This Big5 ANSI save requires the current default mapping and rendering settings.");
    }
    const diagnostics = state.source?.diagnostics;
    const original = verifiedOriginal(state.source, profile);
    if ((diagnostics?.length || original?.diagnostics.length) &&
        (!original || !isDeepStrictEqual(original.diagnostics, diagnostics))) {
        fail("ANSI_SOURCE_DIAGNOSTICS", "The source contains retained data this Big5 ANSI save cannot reproduce.");
    }
    validateState(state, profile);

    const preserveWidths = diagnostics?.length || state.columns > ANSI_DEFAULT_COLUMNS;
    const rowWidths = preserveWidths && original?.columns === state.columns && original.rows === state.rows ?
        original.rowWidths : null;
    const parts = [];
    let previous, widestWritten = 0;
    function writeByte(byte, cell) {
        if (!previous || cell.fg !== previous.fg || cell.bg !== previous.bg || cell.blink !== previous.blink) {
            parts.push(attributes(cell));
        }
        parts.push(String.fromCharCode(byte));
        previous = cell;
    }
    for (let row = 0; row < state.rows; row++) {
        if (row) parts.push("\r\n");
        const start = row * state.columns;
        let end = start + state.columns;
        if (row === state.rows - 1 && state.legacyAnsiPadding !== true) {
            // Keep artist-written spaces, non-default attributes, and whole Big5 units.
            while (end > start && !state.cells[end - 1].explicitSpace && isDefaultSpace(state.cells[end - 1])) end--;
        } else if (rowWidths) {
            const minimum = start + (rowWidths[row] ?? 0);
            while (end > minimum && isDefaultSpace(state.cells[end - 1]) &&
                !(row === state.rows - 1 && state.cells[end - 1].explicitSpace)) end--;
        }
        widestWritten = Math.max(widestWritten, end - start);
        for (let index = start; index < end; index++) {
            const cell = state.cells[index];
            writeByte(cell.bytes[0], cell);
            if (cell.bytes.length === 2) writeByte(cell.bytes[1], state.cells[++index]);
        }
    }
    // Write the complete reset first. The incomplete source command belongs
    // at the end of the artwork, before any generated SAUCE footer.
    parts.push("\x1b[0m", original?.escapeTail ?? "");
    const artwork = Buffer.from(parts.join(""), "latin1");
    return state.columns < ANSI_DEFAULT_COLUMNS || state.rows < ANSI_DEFAULT_ROWS ||
        (state.columns > ANSI_DEFAULT_COLUMNS && widestWritten < state.columns) ?
        withAnsiDimensions(artwork, state.columns, state.rows) : artwork;
}

module.exports = {encodeAnsi};
