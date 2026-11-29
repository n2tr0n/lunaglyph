const {blankCell, validateDimensions, validateState} = require("./model");
const {freeze} = require("./util");

function resizeState(state, columns, rows, profile) {
    validateDimensions(columns, rows);
    validateState(state, profile);
    if (columns === state.columns && rows === state.rows) return state;

    const cells = Array.from({length: columns * rows}, (_, owner) => blankCell(owner));
    const width = Math.min(columns, state.columns);
    const height = Math.min(rows, state.rows);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width;) {
            const source = y * state.columns + x;
            const span = state.cells[source].bytes.length;
            if (x + span > width) break;
            const owner = y * columns + x;
            for (let half = 0; half < span; half++) {
                cells[owner + half] = {...state.cells[source + half], owner};
            }
            x += span;
        }
    }
    return freeze(structuredClone({...state, columns, rows, cells}));
}

module.exports = {resizeState};
