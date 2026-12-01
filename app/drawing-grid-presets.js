const drawingGridPresets = Object.freeze([4, 6, 8, 12, 16].map(columns => {
    const rows = columns / 2;
    return Object.freeze({id: `${columns}x${rows}`, columns, rows});
}));

module.exports = {drawingGridPresets};
