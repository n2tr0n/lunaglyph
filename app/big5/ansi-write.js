const {isDeepStrictEqual} = require("node:util");
const {validateState} = require("./model");
const {fail} = require("./util");
const {ANSI_DEFAULT_COLUMNS, ANSI_DEFAULT_ROWS} = require("./import");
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

function encodeAnsi(state, {profile, rendering}) {
    if (state.profileId !== profile.id || state.profileHash !== profile.fingerprint ||
        !isDeepStrictEqual(state.rendering, rendering)) {
        fail("ANSI_RESOURCES", "This Big5 ANSI save requires the current default mapping and rendering settings.");
    }
    if (state.source?.diagnostics?.length) {
        fail("ANSI_SOURCE_DIAGNOSTICS", "The source contains retained data this Big5 ANSI save cannot reproduce.");
    }
    validateState(state, profile);

    const parts = [];
    let previous;
    function writeByte(byte, cell) {
        if (!previous || cell.fg !== previous.fg || cell.bg !== previous.bg || cell.blink !== previous.blink) {
            parts.push(attributes(cell));
        }
        parts.push(String.fromCharCode(byte));
        previous = cell;
    }
    for (let row = 0; row < state.rows; row++) {
        if (row) parts.push("\r\n");
        const end = (row + 1) * state.columns;
        for (let index = row * state.columns; index < end; index++) {
            const cell = state.cells[index];
            writeByte(cell.bytes[0], cell);
            if (cell.bytes.length === 2) writeByte(cell.bytes[1], state.cells[++index]);
        }
    }
    parts.push("\x1b[0m");
    const artwork = Buffer.from(parts.join(""), "latin1");
    return state.columns < ANSI_DEFAULT_COLUMNS || state.rows < ANSI_DEFAULT_ROWS ?
        withAnsiDimensions(artwork, state.columns, state.rows) : artwork;
}

module.exports = {encodeAnsi};
