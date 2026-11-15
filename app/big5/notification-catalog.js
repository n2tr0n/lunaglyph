// Catalogue of UI feeding routes, not an exhaustive registry of core exceptions.
// Dynamic routes deliberately preserve the actual error's code/detail at runtime.
const catalog = [];
function add(id, group, severity, cause, recovery, example, sources, limits = 'Synthetic example; no command is executed.') {
    catalog.push(Object.freeze({id, group, severity, cause, recovery, example, sources, limits}));
}
add('COMMAND_FAILURE', 'Commands · dynamic codes', 'error', 'A session command rejected its request.', 'Review the detail, correct the request and retry.', 'INVALID_COMMAND: Example request could not be applied.', ['controller.js:artworkCommand', 'session.js:resultError'], 'Dynamic code/message family, including I/O/clipboard/render errors; not every internal error is reachable.');
add('COMMAND_DRAIN', 'Commands · dynamic codes', 'error', 'Queued controller work threw.', 'Retry the operation after checking the detail.', 'Example queued operation failed.', ['controller.js:drain'], 'Dynamic thrown message; native dialog-specific validation stays in its dialog.');
add('OPEN_FAILURE', 'Files · dynamic codes', 'error', 'An open request failed reading or decoding.', 'Check the path and supported format; retain the original file.', '/example/artwork.ans\nINVALID_BYTE: Example invalid data (byte offset 3)', ['controller.js:artworkCommand', 'project-io.js'], 'Path, code, message and optional byte offset vary; examples contain no user paths.');
add('SAVE_FAILURE', 'Files · dynamic codes', 'error', 'Editable storage could not be written.', 'Choose a writable destination and retry.', 'IO_ERROR: Example save failed.', ['controller.js:artworkCommand', 'project-io.js'], 'Dynamic I/O codes/details, including OS-provided detail; no OS-error integration.');
add('RESOURCE_RESOLUTION', 'Files · dynamic codes', 'error', 'Chosen resources could not be resolved.', 'Choose the exact compatible configuration.', 'Resource resolution failed: example resource mismatch.', ['controller.js:handleCommand'], 'Persistent resource-blocked indicators remain contextual and do not expire.');
add('PNG_WRITE', 'Files · dynamic codes', 'error', 'PNG destination validation or writing failed.', 'Choose a separate writable .png destination and retry.', 'PNG export failed: example write failure; temporary file cleanup failed: example cleanup failure.', ['controller.js:handleCommand', 'png-io.js'], 'Write failure may include cleanup detail.');
add('PNG_CLEANUP', 'Files · dynamic codes', 'warning', 'PNG was saved but temporary-file cleanup failed.', 'Check the destination and remove the reported temporary file if appropriate.', 'PNG saved, but temporary file cleanup failed: example cleanup failure.', ['controller.js:handleCommand', 'png-io.js']);
for (const [id, cause, recovery, source] of [
    ['CONTROL_INPUT_REJECTED', 'Committed text contained control characters.', 'Use printable text or the editing controls.', 'text-input.js:prepareTextInput'],
    ['SUBSTITUTED_INPUT', 'A text scalar was not exactly representable and was replaced with ?.', 'Undo if unwanted; choose a supported bank character.', 'text-edit.js:planTextEdit; session-selection.js:beginPaste'],
    ['ROW_END', 'Text reached the current row boundary.', 'Move the cursor to a suitable row or cell.', 'text-edit.js:planTextEdit'],
    ['BOTTOM_TRUNCATION', 'Text reached the bottom boundary.', 'Use a location with enough space and retry.', 'text-edit.js:planTextEdit'],
    ['CHARACTER_WONT_FIT', 'A two-cell character cannot fit at the last column.', 'Choose a location with two free cells.', 'text-edit.js:planTextEdit'],
    ['IME_NOT_ENABLED', 'IME composition is not enabled in this workflow.', 'Use supported direct text or character-bank input.', 'input.js:composition start'],
    ['INPUT_ROUTE_DISABLED', 'Input was refused by a focus, composition or interaction guard.', 'Finish the active interaction, return to artwork and press a fresh key.', 'input.js:report; controller.js:artworkCommand']
]) add(id, 'Input warnings', 'warning', cause, recovery, `${id}: ${cause}`, [source, 'panel.js:update']);
for (const shape of ['FREEHAND', 'LINE', 'RECTANGLE', 'ELLIPSE']) {
    add(`${shape}_NO_FIT`, 'Drawing warnings', 'warning', 'Character skipped where it cannot fit; drawing does not wrap.', 'Reposition or choose a narrower character.', `${shape}_NO_FIT: Character skipped where it cannot fit; drawing does not wrap.`, [shape === 'FREEHAND' ? 'session-freehand.js:execute' : 'session-line.js:execute', 'panel.js:update']);
    const detail = shape === 'FREEHAND' ? 'Drawing stopped; the last rendered part was kept. Undo removes it.' : 'Preview discarded; artwork and history unchanged.';
    add(`${shape}_FAILED`, 'Drawing warnings', 'warning', detail, 'Review the failure detail and retry; Undo removes retained freehand work.', `${shape}_FAILED: ${detail}`, [shape === 'FREEHAND' ? 'session-freehand.js:execute' : 'session-line.js:execute', 'controller.js:artworkCommand']);
}
add('COLORIZE_FAILED', 'Drawing warnings', 'warning', 'Drawing stopped; the last rendered part was kept. Undo removes it.', 'Retry or Undo the retained work.', 'COLORIZE_FAILED: Drawing stopped; the last rendered part was kept. Undo removes it.', ['session-freehand.js:execute', 'controller.js:artworkCommand']);
add('REPLACE_FAILED', 'Drawing warnings', 'warning', 'Colour replacement stopped; the last rendered part was kept. Undo removes it.', 'Retry or Undo the retained work.', 'REPLACE_FAILED: Colour replacement stopped; the last rendered part was kept. Undo removes it.', ['session-freehand.js:execute', 'controller.js:artworkCommand']);
add('REPLACE_DARKENED', 'Drawing warnings', 'warning', 'Replace used dark counterparts where bright colours could not be represented safely.', 'Inspect the result; Undo removes the stroke.', 'REPLACE_DARKENED: 1 cell(s) required a dark counterpart.', ['session-freehand.js:finish', 'session-line.js:execute', 'panel.js:update']);
for (const [id, detail, recovery] of [
    ['HALF_BLOCK_APPROXIMATED', 'Half Block used corresponding dark colours only where requested bright backgrounds are unavailable.', 'Inspect amber quarter markers; Undo if unwanted.'],
    ['HALF_BLOCK_SKIPPED', 'Half Block skipped targets that cannot preserve protected artwork in both Blink phases.', 'Choose another target or colour; safe painting was retained.'],
    ['HALF_BLOCK_FAILED', 'Half Block stopped after a failure; only the last rendered part was kept.', 'Retry or Undo the retained stroke.'],
    ['HALF_BLOCK_UNAVAILABLE', 'The active profile lacks supported two-cell half/full blocks.', 'Use compatible exact resources; no profile substitution was made.']
]) add(id, 'Drawing warnings', 'warning', detail, recovery, `${id}: ${detail}`, ['session-half-block.js', 'half-block-view.js', 'panel.js:update']);
add('HALF_BLOCK_SHAPE_SUMMARY', 'Drawing warnings', 'warning', 'Half Block shape completed; unrepresentable pairs stayed unchanged.',
    'Inspect approximation/skip counts; Undo removes this shape.', 'HALF_BLOCK_SHAPE_SUMMARY: 2 quarter(s) approximated 14 → 6; 1 quarter(s) skipped.',
    ['session-line.js:execute', 'half-block-shape-view.js', 'panel.js:update'], 'Final distinct-quarter counts vary per shape; held/canceled candidates emit no completion notice.');
for (const [id, detail, recovery] of [
    ['FILL_BARRIER', 'Fill: ordinary visible text and unsupported shapes are barriers. Click a supported visible-colour region. Artwork unchanged.', 'Click a supported visible-colour region.'],
    ['FILL_NOT_REPRESENTABLE', 'This fill cannot be represented with supported Big5 blocks without changing other artwork. Nothing was changed.', 'Choose a different region or colour.'],
    ['FILL_BLOCK_UNAVAILABLE', 'The active profile has no supported two-cell full block for this fill. Nothing was changed.', 'Use compatible exact resources with supported blocks.'],
    ['FILL_SKIPPED_PARTIAL', 'Fill applied. 2 cell(s) could not be represented safely and were left unchanged.', 'Inspect unchanged cells; Undo if unwanted.'],
    ['FILL_SKIPPED_NONE', 'Fill: 2 cell(s) could not be represented safely. Nothing was changed.', 'Choose a different region or colour.']
]) add(id, 'Fill warnings', 'warning', detail, recovery, detail, ['fill-edit.js:planFill', 'fill-conversion.js', 'controller.js:artworkCommand'], id.startsWith('FILL_SKIPPED') ? 'FILL_SKIPPED has variable count and partial/none outcomes.' : 'Supported fill outcome, not proof of general block representability.');
add('BRIGHT_BACKGROUND', 'Palette / preview', 'warning', 'The profile supports background colours 0–7 only.', 'Choose background 0–7; foreground may use 0–15.', 'The current working profile supports background colors 0–7 only; bright background colors 8–15 are unavailable. Background unchanged.', ['typing-palette.js:choose']);
add('GLYPH_PREVIEW', 'Palette / preview', 'warning', 'Glyph preview rendering failed.', 'Retry the preview; artwork editing remains available.', 'Glyph preview unavailable; artwork editing remains available.', ['panel.js:updateHover']);
add('TOOL_DRAIN', 'Palette / preview', 'error', 'Drawing could not finish while changing a tool.', 'Finish or cancel drawing, then retry changing the tool.', 'Drawing could not finish; tool unchanged.', ['panel.js:requestTool'], 'Dynamic synchronous/asynchronous error messages also pass through this route.');
add('TYPING_PALETTE', 'Palette / preview', 'error', 'The queued typing-colour command rejected.', 'Finish the current interaction and retry selecting colours.', 'Example typing colour update failed.', ['panel.js:queueTypingColors'], 'Dynamic rejected command error message.');
add('FUTURE_DETAIL', 'Commands · dynamic codes', 'error', 'An unlisted future code or system detail reached an existing route.', 'Read the detail and retry only when safe.', 'EXAMPLE_FUTURE_CODE: Example system detail.', ['controller.js:drain', 'controller.js:artworkCommand'], 'Generic fallback; does not claim every core/OS error has a UI route.');
const NOTIFICATION_CATALOG = Object.freeze(catalog);
const byId = new Map(catalog.map(entry => [entry.id, entry]));
function feedbackExplanation(code) { return byId.get(code)?.cause || 'Review the input detail and choose a supported operation.'; }
module.exports = {NOTIFICATION_CATALOG, feedbackExplanation};
