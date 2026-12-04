const {blankCell, validateDimensions, validateState, captureState, sealState} = require("./model");

function resizeState(state, columns, rows, profile) {
    validateDimensions(columns, rows);
    validateState(state, profile);
    if (columns === state.columns && rows === state.rows) return state;
    state = captureState(state, profile);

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
    return sealState({...state, columns, rows, cells}, profile);
}

module.exports = {resizeState};
