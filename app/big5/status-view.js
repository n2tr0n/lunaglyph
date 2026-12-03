const {unitAt} = require('./model');

// Consume the validated selection footprint, including row extensions and holes.
// Rectangle selection deliberately does not move the unit cursor.
function selectionStatus(status) {
    if (status.preview) {
        const name = `${status.preview.kind} preview`;
        return status.preview.valid ? {kind: 'preview', label: name, detail: name} :
            {kind: 'preview', label: `${name}: No whole character fits; reposition or cancel`, detail: `${name} · no fit`};
    }
    if (status.rectangle) {
        const shape = status.rectangle.footprint || status.rectangle.bounds;
        const selected = [];
        for (let i = 0; i < shape.columns * shape.rows && selected.length < 3; i++) {
            if (!shape.mask || shape.mask[i]) selected.push({x: shape.x + i % shape.columns, y: shape.y + Math.floor(i / shape.columns)});
        }
        if (selected.length) {
            const first = selected[0], unit = unitAt(status.state, first.x, first.y);
            if (selected.length === 1 && unit.width === 1) return {kind: 'single', label: 'Single-cell character'};
            if (selected.length === 2 && unit.width === 2 && first.x === unit.x && selected[1].x === unit.x + 1 && selected[1].y === unit.y) return {kind: 'double', label: 'Two-cell character'};
        }
        const detail = `${shape.columns} × ${shape.rows}`;
        return {kind: 'range', label: `${detail} cell range`, detail, displayCells: Math.min(5, Math.max(2, shape.columns))};
    }
    const unit = unitAt(status.state, status.selection.x, status.selection.y);
    if (unit.width === 1) return {kind: 'single', label: 'Single-cell character'};
    return {kind: 'double', label: 'Two-cell character'};
}

function createStatusView({document}) {
    const bar = document.getElementById('statusbar');
    const selection = document.createElement('div'); selection.id = 'big5-selection-status';
    const caption = document.createElement('span'); caption.textContent = 'Selection:';
    const graphic = document.createElement('span'); graphic.id = 'big5-selection-graphic'; graphic.setAttribute('role', 'img');
    const detail = document.createElement('span'); detail.id = 'big5-selection-detail'; detail.setAttribute('aria-hidden', 'true');
    selection.append(caption, graphic, detail); bar.prepend(selection);
    const rightInfo = document.getElementById('right_info');
    const save = document.createElement('div'); save.id = 'big5-save-status'; save.setAttribute('role', 'status');
    bar.insertBefore(save, rightInfo);
    const insertMode = document.getElementById('insert_mode');
    const cursorPosition = document.getElementById('cursor_position');
    rightInfo.insertBefore(insertMode, cursorPosition);
    return {update(status) {
        const value = selectionStatus(status);
        graphic.dataset.kind = value.kind; graphic.setAttribute('aria-label', value.label); graphic.title = value.label;
        graphic.style.width = `${(value.displayCells || 2) * 9}px`;
        detail.textContent = value.detail || '';
        save.textContent = status.saving ? 'Saving…' : status.projectPath && !status.dirty ? 'Saved' : 'Unsaved';
    }, dispose() {
        selection.remove(); save.remove();
        rightInfo.appendChild(insertMode);
    }};
}
module.exports = {createStatusView};
